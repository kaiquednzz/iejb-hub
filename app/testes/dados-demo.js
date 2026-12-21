// Dados fictícios para a auditoria visual (auditoria.spec.js). Toda rota da
// auditoria tem que abrir com conteúdo de verdade: tela em erro ou vazia tem
// poucos botões e passaria nas medidas sem ter sido auditada. O que já existe
// nos testes de fumaça vem de fixtures.js, para os dois não divergirem.
import { umaConta, MINISTERIOS, LOUVOR, KIDS, MIDIA } from './simulador.js';
import { PESSOAS, CONQUISTAS, RANKING, COLECAO, PERFIL_BIA, DADOS_FIN } from './fixtures.js';

const pessoa = (id, nome, apelido) => ({ id, nome, apelido, foto: null, instrumentos: [] });
const ana = pessoa('p-eu', 'Ana Martins', 'Ana');
const lucas = pessoa('p-lucas', 'Lucas Ferreira', 'Lucas');
const marina = pessoa('p-marina', 'Marina Costa', 'Marina');
const bia = pessoa('p-bia', 'Beatriz Nogueira', 'Bia');

const musicas = [
    { id: 'm-1', titulo: 'Bondade de Deus', artista: 'Isaias Saad', link: null, links_streaming: {} },
    { id: 'm-2', titulo: 'A Casa É Sua', artista: 'Casa Worship', link: null, links_streaming: {} },
    { id: 'm-3', titulo: 'Lugar Secreto', artista: 'Gabriela Rocha', link: null, links_streaming: {} },
];

// Os grupos do Louvor: a escala diz qual tocou e o Montar mostra o da semana
const G1 = { id: 'g-1', nome: 'G1', lider_pessoa_id: 'p-eu' };
const G2 = { id: 'g-2', nome: 'G2', lider_pessoa_id: 'p-lucas' };
const membrosDe = (g, ids) => ({ ...g, ministerio_id: LOUVOR, ativo: true,
    grupo_membro: ids.map((pessoa_id) => ({ id: `${g.id}-${pessoa_id}`, pessoa_id, instrumentos: [] })) });

// Culto de domingo ou terça (fixo: o Montar põe o grupo da semana na frente).
// estado: 'publicada', 'rascunho' ou null (falta escalar)
const culto = (id, nome, data, itens = [], estado = 'publicada', grupo = G1) => ({
    id, nome, rotulo: null, data, horario: '18:00:00', estado: 'ativo', tem_louvor: true,
    tipo_culto_id: 't-fixo', tipo: { gerar_sozinho: true, grupo_padrao_id: null },
    escala: estado ? [{ id: `esc-${id}`, estado,
        escala_item: [
            { id: `it-${id}-1`, pessoa_id: 'p-eu', instrumento_exibido: ['Voz'], origem_grupo_id: grupo.id, saiu_em: null, pessoa: ana },
            { id: `it-${id}-2`, pessoa_id: 'p-lucas', instrumento_exibido: ['Violão'], origem_grupo_id: grupo.id, saiu_em: null, pessoa: lucas },
            { id: `it-${id}-3`, pessoa_id: 'p-marina', instrumento_exibido: ['Teclado'], origem_grupo_id: grupo.id, saiu_em: null, pessoa: marina },
            { id: `it-${id}-4`, pessoa_id: 'p-bia', instrumento_exibido: ['Bateria'], origem_grupo_id: grupo.id, saiu_em: null, pessoa: bia },
        ], escala_grupo: [{ grupo_id: grupo.id, grupo }] }] : [],
    repertorio_item: itens.map((m, i) => ({ id: `${id}-m${i}`, posicao: i + 1, tom: ['G', 'D', 'A'][i], musica: m })),
});

// Cadastro completo (Equipe e Cadastro leem estes campos)
const membro = (ministerio_id, e_lider = false) => ({ ministerio_id, e_lider, ativo: true });
const cadastro = (p, extra = {}) => ({ ...p, ativa: true, titulo: 'membro', membro_ministerio: [], cargo_pessoa: [], conta: null,
    perfil_oculto: false, fora_do_ranking: false, ...extra });

export const contaDemo = umaConta({ nome: 'Ana Martins', apelido: 'Ana', louvor: true, lider: true });

// Perfil de outra pessoa (pessoa/p-lucas): o mesmo formato do da Bia nos testes
const PERFIS = {
    'p-bia': PERFIL_BIA,
    'p-lucas': { ...PERFIL_BIA, id: 'p-lucas', nome: 'Lucas Ferreira', apelido: 'Lucas', total: 95, membro_desde: '2026-05-04',
        ministerios: [{ nome: 'Louvor', e_lider: false }] },
};

export const dadosDemo = {
    // Com quem serve em cada um: a Ana (p-eu) está no Louvor e na Mídia, o Kids tem a Bia
    ministerio: MINISTERIOS.map((m) => ({ ...m, membro_ministerio: [
        ...(m.id === LOUVOR || m.id === MIDIA ? [{ pessoa_id: 'p-eu', ativo: true, e_lider: true }] : []),
        ...(m.id === KIDS ? [{ pessoa_id: 'p-bia', ativo: true, e_lider: false }] : []),
    ] })),
    culto: [
        culto('c-3', 'Culto de Gratidão', '2026-11-22', [musicas[0], musicas[1]]),
        culto('c-1', 'Culto de Celebração', '2026-11-29', musicas),
        culto('c-2', 'Culto de Oração', '2026-12-06', [musicas[1], musicas[2]]),
        culto('c-5', 'Culto de Oração', '2026-12-08', [], 'rascunho', G2),
        { ...culto('c-4', 'Encontro da Comunidade', '2026-12-12', [], null), tipo: { gerar_sozinho: false, grupo_padrao_id: null } },
        culto('c-6', 'Culto de Celebração', '2026-12-13', [], null),
        culto('c-7', 'Culto de Oração', '2026-12-15', [], null),
    ],
    grupo: [membrosDe(G1, ['p-eu', 'p-marina', 'p-bia']), membrosDe(G2, ['p-lucas', 'p-marina'])],
    tipo_culto: [],
    pessoa: [
        cadastro(ana, { instrumentos: ['Voz'], membro_ministerio: [membro(LOUVOR, true), membro(MIDIA, true)],
            cargo_pessoa: [{ id: 'cp-1', cargo: 'tesouraria' }, { id: 'cp-2', cargo: 'comunicacao' }],
            conta: { id: 'c-eu', login: 'ana@teste', estado: 'ativa', e_administrador: true, senha_temporaria: false } }),
        cadastro(lucas, { instrumentos: ['Violão'], membro_ministerio: [membro(LOUVOR)] }),
        cadastro(marina, { instrumentos: ['Teclado'], membro_ministerio: [membro(LOUVOR)] }),
        cadastro(bia, { instrumentos: ['Bateria'], titulo: 'diaconisa', membro_ministerio: [membro(LOUVOR), membro(KIDS)] }),
        ...PESSOAS,
    ],
    mural_publicacao: [{
        id: 'pub-demo', tipo: 'aviso', titulo: null,
        texto: 'Uma noite de música, encontro e esperança.',
        referencia: null, fotos: [], fixado_ate: '2026-12-31', criado_em: '2026-11-22T12:00:00Z',
        criado_por: 'p-marina', de_membro: true, culto: { nome: 'Encontro de Demonstração' },
        autor: { nome: 'Marina Costa', apelido: 'Marina', foto: marina.foto }, mural_reacao: [],
    }],
    // Financeiro: as contas, categorias, lançamentos e a contagem dos testes (D182/D183)
    conta_financeira: DADOS_FIN.conta_financeira,
    categoria_financeira: DADOS_FIN.categoria_financeira,
    lancamento: DADOS_FIN.lancamento,
    contagem: DADOS_FIN.contagem,
    colecao_presente: [],
    rpc: {
        eventos_do_site: [
            { id: 'ev-1', titulo: 'Encontro de Famílias', data: '2026-12-12', horario: '16:00:00', data_fim: null, imagem: null },
            { id: 'ev-2', titulo: 'Música e Comunidade', data: '2026-12-19', horario: '18:00:00', data_fim: null, imagem: null },
        ],
        resumo_financeiro: DADOS_FIN.rpc.resumo_financeiro,
        minhas_conquistas: CONQUISTAS,
        ranking_do_mes: RANKING,
        perfil_da_pessoa: ({ p_pessoa }) => PERFIS[p_pessoa] ?? { ...PERFIL_BIA, id: p_pessoa },
        // A minha coleção, ou a de outra pessoa no perfil dela
        colecao_da_pessoa: (args) => (args?.p_pessoa && args.p_pessoa !== 'p-eu' ? { ...COLECAO, eu: false } : COLECAO),
        gerar_cultos: null,
    },
};

// O que a coleção já mostrou neste aparelho: sem isso, a revelação em tela
// cheia (D174) cobriria a tela de toda rota na captura
export const COLECAO_VISTA = { servir: 3, palavra: 1, casa: 1, 'trinta-dias': 1, 'ano-2026': 1 };

export { LOUVOR };
