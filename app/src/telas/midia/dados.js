// Dados da Mídia (D177): o ministério com quem serve e os cultos com a escala
// dela. Usado pela Escala e pelo Montar, como montar/dados.js no Louvor.
//
// Quem pode o quê é regra do banco (RLS e definir_funcoes_midia_culto). Aqui o
// vínculo é lido de novo a cada abertura só para a tela não mostrar o que o
// banco vai recusar (a cópia da sessão pode ser de antes de uma promoção).
import { supabase } from '../../supabase.js';
import { MIDIA, ministerioDaEscala, naoVai, FUNCOES_MIDIA } from '../../util/escala.js';
import { nomeCurto } from '../../sessao.js';

const CULTO = `id, nome, rotulo, data, horario, estado,
    escala ( id, estado, ministerio_id, ministerio:ministerio_id ( nome ),
        escala_item ( id, pessoa_id, funcao_midia, saiu_em, pessoa:pessoa_id ( id, nome, apelido, foto ) ) )`;

export async function carregarMidia(conta, { inicio, fim }) {
    const { data: ministerio, error } = await supabase.from('ministerio')
        .select('id, nome, membro_ministerio ( pessoa_id, e_lider, ativo, pessoa:pessoa_id ( id, nome, apelido, foto, ativa ) )')
        .eq('nome', MIDIA).eq('ativo', true).maybeSingle();
    if (error) return { erro: error };
    if (!ministerio) return { semMinisterio: true };

    const vinculos = (ministerio.membro_ministerio ?? []).filter((v) => v.ativo && v.pessoa?.ativa);
    const meu = vinculos.find((v) => v.pessoa_id === conta.pessoa?.id);
    const membros = vinculos.map((v) => v.pessoa).sort((a, b) => nomeCurto(a).localeCompare(nomeCurto(b), 'pt-BR'));

    // Mesmos cultos do Louvor: a Mídia só entra onde tem louvor (regra do banco)
    const { data: cultos, error: erroCultos } = await supabase.from('culto')
        .select(CULTO)
        .eq('tem_louvor', true)
        .eq('escala.ministerio_id', ministerio.id)
        .gte('data', inicio).lte('data', fim)
        .order('data').order('horario');
    if (erroCultos) return { erro: erroCultos };

    const porId = new Map(membros.map((p) => [p.id, p]));
    return {
        dados: {
            ministerio,
            membros,
            porId,
            integra: Boolean(meu),
            lidera: Boolean(meu?.e_lider),
            cultos: cultos.map((c) => comEscala(c, ministerio.id, porId)),
        },
    };
}

// O culto com a escala da Mídia já separada por função
function comEscala(culto, ministerioId, porId) {
    const escala = (culto.escala ?? []).find((e) => (e.ministerio_id ? e.ministerio_id === ministerioId : ministerioDaEscala(e) === MIDIA)) ?? null;
    const itens = (escala?.escala_item ?? []).map((i) => ({ ...i, pessoa: i.pessoa ?? porId.get(i.pessoa_id) ?? null }));
    const porFuncao = Object.fromEntries(FUNCOES_MIDIA.map((f) => [f.chave, itens.find((i) => i.funcao_midia === f.chave) ?? null]));
    return {
        ...culto,
        escala,
        itens,
        porFuncao,
        completa: FUNCOES_MIDIA.every((f) => porFuncao[f.chave]),
        ativo: culto.estado === 'ativo',
    };
}

// "Foto e vídeo: Ana · Redes sociais: Bia", só quem vai
export function linhasDaMidia(culto) {
    return FUNCOES_MIDIA.map((f) => {
        const item = culto.porFuncao[f.chave];
        const quem = item?.pessoa && !naoVai(item) ? nomeCurto(item.pessoa) : 'a definir';
        return `${f.nome}: ${quem}`;
    });
}
