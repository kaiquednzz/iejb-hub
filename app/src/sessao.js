// Quem está usando o app e em que pé está a conta dele.
//
// Importante: isto aqui decide só QUAL TELA mostrar. Não é segurança.
// Mesmo que alguém altere o JS no navegador e force a tela da escala,
// o banco (RLS) devolve vazio para conta pendente. A tela é conveniência;
// a trava de verdade está no Postgres.
import { supabase } from './supabase.js';
import { guardarConta, contaGuardada, eErroDeRede } from './offline.js';

// Sem internet, usa a última conta conhecida deste aparelho (se houver)
export async function carregarConta(idUsuario) {
    const resultado = await buscarConta(idUsuario);
    if (resultado.conta) {
        guardarConta(resultado.conta);
        return resultado;
    }
    const copia = eErroDeRede(resultado.erro) ? contaGuardada(idUsuario) : null;
    return copia ? { conta: copia, offline: true } : resultado;
}

async function buscarConta(idUsuario) {
    const { data, error } = await supabase
        .from('conta')
        .select(`id, login, estado, e_administrador, senha_temporaria, nome_informado, apresentou_em, foto_informada, criado_em,
                 pessoa:pessoa_id ( id, nome, apelido, foto, titulo, aniversario_dia, aniversario_mes, visual,
                   membro_ministerio ( e_lider, ativo, ministerio_id, ministerio ( nome ) ), cargo_pessoa ( cargo ),
                   escalado:escala_item ( id, funcao_midia ) )`)
        .eq('id', idUsuario)
        .maybeSingle()
        // O supabase-js tenta de novo sozinho em erro de rede (espera 1s, 2s, 4s).
        // Ótimo no 4G instável; inútil quando o aparelho já sabe que está sem
        // internet: aí só atrasaria a cópia offline em 7 segundos.
        .retry(navigator.onLine);

    if (error) return { erro: error };
    // Não deveria acontecer: o gatilho criar_conta cria a linha junto com o usuário
    if (!data) return { erro: new Error('Conta não encontrada.') };
    return { conta: data };
}

// Líder de louvor: quem monta a escala. Desde o D71 há outros ministérios
// (a líder do Kids não monta escala do Louvor). Cópia offline antiga, sem o
// nome do ministério, conta como Louvor (era o único).
export function eLiderDeLouvor(conta) {
    return !!conta?.pessoa?.membro_ministerio?.some((m) => m.e_lider && m.ativo && (m.ministerio?.nome ?? 'Louvor') === 'Louvor');
}
// Permissões reutilizáveis por ministério (escala de Mídia e próximos módulos).
export const serveNoMinisterio = (conta, nome) =>
    !!conta?.pessoa?.membro_ministerio?.some((m) => m.ativo && m.ministerio?.nome === nome);
export const eLiderNoMinisterio = (conta, nome) =>
    !!conta?.pessoa?.membro_ministerio?.some((m) => m.e_lider && m.ativo && m.ministerio?.nome === nome);
export const serveNoLouvor = (conta) =>
    !!conta?.pessoa?.membro_ministerio?.some((m) => m.ativo && (m.ministerio?.nome ?? 'Louvor') === 'Louvor');
// Pastor é título (D71), não permissão: recebe oração e publica no mural
export const ePastor = (conta) => conta?.pessoa?.titulo === 'pastor' || conta?.pessoa?.titulo === 'pastora';
// Escala do Louvor (D90): quem serve no Louvor, quem já foi escalado (a Mesa
// costuma ser gente de fora do Louvor), o pastor e o admin. Os outros
// membros veem só os repertórios e quem serve (a escala é do time).
// Quem só foi escalado na Mídia (tem função de Mídia) não ganha a do Louvor (D177).
export const veEscalaDoLouvor = (conta) => serveNoLouvor(conta)
    || !!conta?.pessoa?.escalado?.some((item) => !item.funcao_midia)
    || ePastor(conta) || !!conta?.e_administrador;

// Permissões no app (D45, D71): tesouraria, ve_financeiro, comunicacao.
// A tela só esconde o que não é da pessoa; quem barra de verdade é o banco.
export function temCargo(conta, cargo) {
    return !!conta?.pessoa?.cargo_pessoa?.some((c) => c.cargo === cargo);
}
export const veFinanceiro = (conta) => temCargo(conta, 'tesouraria') || temCargo(conta, 've_financeiro');
export const cuidaDosEventos = (conta) => !!conta?.e_administrador || temCargo(conta, 'comunicacao');

// Como a pessoa quer ser chamada: apelido, senão o primeiro nome
export function nomeCurto(pessoa, reserva = '') {
    if (!pessoa) return reserva;
    return pessoa.apelido?.trim() || pessoa.nome.trim().split(/\s+/)[0];
}

// Traduz os erros do Supabase Auth que a pessoa pode ver
export function mensagemDeErro(erro) {
    const texto = erro?.message ?? '';
    if (/invalid login credentials/i.test(texto)) return 'E-mail ou senha incorretos.';
    if (/email not confirmed/i.test(texto)) return 'Este e-mail ainda não foi liberado. Fale com o administrador do Hub.';
    if (/user already registered/i.test(texto)) return 'Já existe um pedido com este e-mail. Tente entrar.';
    if (/password should be at least/i.test(texto)) return 'A senha precisa ter pelo menos 8 caracteres.';
    if (/different from the old password/i.test(texto)) return 'A nova senha precisa ser diferente da atual.';
    if (/rate limit|too many/i.test(texto)) return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
    if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. Confira sua internet.';
    return 'Algo deu errado. Tente de novo em instantes.';
}
