// Função de servidor "enviar-push" (D18, D25).
//
//   GET  → devolve a chave pública VAPID (o app precisa dela para se inscrever).
//   POST → entrega os avisos pendentes. Chamada a cada minuto pelo pg_cron,
//          só quando tem aviso esperando (privado.tem_push_pendente).
//          Falha passageira volta para a fila (devolver_push).
//
// Quem pode chamar o POST: só o pg_cron, com o segredo interno (ver
// _shared/interno.js). A função fica com verify_jwt desligado porque o GET é
// público e o banco não tem token de usuário.
//
// Chaves VAPID: geradas aqui na primeira chamada e guardadas em chave_push,
// que só a chave de serviço lê. A chave privada nunca sai do servidor.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as webpush from 'jsr:@negrel/webpush@0.5';
import { chamadaInterna } from '../_shared/interno.js';
import { classificarFalha, decidir } from '../_shared/entrega.js';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (status: number, corpo: unknown) =>
    new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const sistema = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
});

const TITULOS: Record<string, string> = {
    escala_alterada: 'Escala do Louvor',
    repertorio_alterado: 'Repertório atualizado',
    culto_cancelado: 'Culto cancelado',
    solicitacao_nova: 'Pedido de alteração',
    solicitacao_decidida: 'Seu pedido de alteração',
    presenca_alterada: 'Escala do Louvor',
    contagem_para_conferir: 'Conferir contagem',
    contagem_decidida: 'Contagem do culto',
    mural_publicacao: 'Mural da IEJB',
    oracao_pedido: 'Pedido de oração',
    oracao_orada: 'Pedido de oração',
    aniversario: 'Aniversário',
    lembrete_ensaio: 'Hora de ensaiar',
    acesso_pedido: 'Pedido de acesso',
    cargo_financeiro: 'Acesso ao caixa',
    senha_redefinida: 'Senha redefinida',
    contagem_sem_conferencia: 'Contagem sem conferência',
};

// Escala da Mídia (D177): o mesmo aviso, com o nome dela no título
function tituloDo(e: Record<string, string>): string {
    if (e.ministerio === 'Mídia' && (e.tipo === 'escala_alterada' || e.tipo === 'presenca_alterada')) return 'Escala de Mídia';
    return TITULOS[e.tipo] ?? 'IEJB Hub';
}

// Para onde o toque na notificação leva
const DESTINO: Record<string, string> = {
    solicitacao_nova: '/#/montar',
    contagem_para_conferir: '/#/inicio',
    contagem_decidida: '/#/financeiro',
    mural_publicacao: '/#/inicio',
    oracao_pedido: '/#/oracao',
    oracao_orada: '/#/oracao',
    aniversario: '/#/inicio',
    acesso_pedido: '/#/pessoas',
    cargo_financeiro: '/#/inicio',
    senha_redefinida: '/#/inicio',
    contagem_sem_conferencia: '/#/inicio',
};

// Lê o par de chaves; se ainda não existe, cria e guarda (uma vez na vida)
async function chaves(): Promise<{ par: CryptoKeyPair; publica: string }> {
    const { data } = await sistema.from('chave_push').select('publica, privada').eq('id', 1).maybeSingle();
    if (data) {
        return { par: await webpush.importVapidKeys(data.privada), publica: data.publica };
    }
    const par = await webpush.generateVapidKeys({ extractable: true });
    const publica = await webpush.exportApplicationServerKey(par);
    const privada = await webpush.exportVapidKeys(par);
    // "do nothing": se duas chamadas criarem ao mesmo tempo, vale a primeira
    await sistema.from('chave_push').upsert({ id: 1, publica, privada }, { onConflict: 'id', ignoreDuplicates: true });
    return chaves();
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

    if (req.method !== 'GET' && req.method !== 'POST') return json(405, { erro: 'Método não permitido.' });
    // Antes de qualquer acesso ao banco
    if (req.method === 'POST' && !(await chamadaInterna(req, Deno.env.get('SEGREDO_INTERNO')))) {
        return json(401, { erro: 'Não autorizado.' });
    }

    try {
        const { par, publica } = await chaves();
        if (req.method === 'GET') return json(200, { chave: publica });

        const { data: entregas, error } = await sistema.rpc('reservar_pushes', { p_limite: 200 });
        if (error) throw error;
        if (!entregas?.length) return json(200, { enviados: 0 });

        const servidor = await webpush.ApplicationServer.new({
            contactInformation: 'https://app.iejb.com.br',
            vapidKeys: par,
        });

        // Um resultado por aparelho; quem decide o que fazer é decidir()
        const resultados = await Promise.all(entregas.map(async (e: Record<string, string>) => {
            const mensagem = JSON.stringify({
                titulo: tituloDo(e),
                corpo: e.resumo,
                // Pedido novo vai para quem monta a escala; contagem, para o
                // início ou o financeiro; o resto, para a escala do ministério
                url: DESTINO[e.tipo] ?? (e.ministerio === 'Mídia' ? '/#/midia/escala' : '/#/escala'),
                // Mesma escala = mesma notificação: a mais nova substitui a antiga
                tag: e.escala_id ? `escala-${e.escala_id}` : e.tipo,
            });
            try {
                await servidor.subscribe({
                    endpoint: e.endpoint,
                    keys: { p256dh: e.chave_p256dh, auth: e.chave_auth },
                }).pushTextMessage(mensagem, {
                    ttl: 60 * 60 * 24, // se o celular estiver desligado, entrega em até 1 dia
                    // deno-lint-ignore no-explicit-any
                    urgency: 'high' as any,
                } as webpush.PushMessageOptions);
                return { destinatario: e.destinatario_id, ok: true };
            } catch (erro) {
                const status = erro instanceof webpush.PushMessageError ? erro.response.status : undefined;
                const falha = classificarFalha(status);
                if (falha === 'sumiu') {
                    // Inscrição não existe mais (app desinstalado, permissão tirada)
                    await sistema.from('dispositivo_push').update({ ativo: false }).eq('id', e.dispositivo_id);
                }
                return { destinatario: e.destinatario_id, falha, erro: String(erro).slice(0, 300) };
            }
        }));

        const { devolver, anotar } = decidir(resultados);
        const gravacoes = await Promise.all([
            ...devolver.map((d) => sistema.rpc('devolver_push', { p_destinatario: d.destinatario, p_erro: d.erro })),
            ...anotar.map((d) => sistema.from('aviso_destinatario').update({ push_erro: d.erro }).eq('id', d.destinatario)),
        ]);
        for (const g of gravacoes) if (g.error) console.error('push: não gravou a falha', g.error.message);

        const enviados = resultados.filter((r) => r.ok).length;
        return json(200, { enviados, tentativas: entregas.length });
    } catch (erro) {
        console.error(erro);
        return json(500, { erro: 'Falha ao enviar.' });
    }
});
