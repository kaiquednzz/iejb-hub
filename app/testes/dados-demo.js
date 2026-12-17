// Dados fictícios para a auditoria visual (auditoria.spec.js).
import { umaConta, MINISTERIOS, LOUVOR } from './simulador.js';

const pessoa = (id, nome, apelido, arquivo) => ({ id, nome, apelido, foto: null, instrumentos: [] });
const ana = pessoa('p-eu', 'Ana Martins', 'Ana', 'ana');
const lucas = pessoa('p-lucas', 'Lucas Ferreira', 'Lucas', 'lucas');
const marina = pessoa('p-marina', 'Marina Costa', 'Marina', 'marina');
const bia = pessoa('p-bia', 'Beatriz Nogueira', 'Bia', 'bia');

const musicas = [
    { id: 'm-1', titulo: 'Bondade de Deus', artista: 'Isaias Saad', link: null, links_streaming: {} },
    { id: 'm-2', titulo: 'A Casa É Sua', artista: 'Casa Worship', link: null, links_streaming: {} },
    { id: 'm-3', titulo: 'Lugar Secreto', artista: 'Gabriela Rocha', link: null, links_streaming: {} },
];

const culto = (id, nome, data, itens = [], equipe = true) => ({
    id, nome, rotulo: null, data, horario: '18:00:00', estado: 'ativo', tem_louvor: true,
    escala: equipe ? [{ id: `esc-${id}`, estado: 'publicada',
        escala_item: [
            { id: `it-${id}-1`, pessoa_id: 'p-eu', instrumento_exibido: ['Voz'], saiu_em: null, pessoa: ana },
            { id: `it-${id}-2`, pessoa_id: 'p-lucas', instrumento_exibido: ['Violão'], saiu_em: null, pessoa: lucas },
            { id: `it-${id}-3`, pessoa_id: 'p-marina', instrumento_exibido: ['Teclado'], saiu_em: null, pessoa: marina },
            { id: `it-${id}-4`, pessoa_id: 'p-bia', instrumento_exibido: ['Bateria'], saiu_em: null, pessoa: bia },
        ], escala_grupo: [{ grupo: { id: 'g-1', nome: 'Louvor', lider_pessoa_id: 'p-eu' } }] }] : [],
    repertorio_item: itens.map((m, i) => ({ id: `${id}-m${i}`, posicao: i + 1, tom: ['G', 'D', 'A'][i], musica: m })),
});

export const contaDemo = umaConta({ nome: 'Ana Martins', apelido: 'Ana', louvor: true, lider: true });

export const dadosDemo = {
    // Com quem serve em cada um: a Ana (p-eu) está no Louvor e na Mídia, o Kids tem a Bia
    ministerio: MINISTERIOS.map((m) => ({ ...m, membro_ministerio: [
        ...(m.id === LOUVOR || m.id === 'min-midia' ? [{ pessoa_id: 'p-eu', ativo: true, e_lider: true }] : []),
        ...(m.id === 'min-kids' ? [{ pessoa_id: 'p-bia', ativo: true, e_lider: false }] : []),
    ] })),
    culto: [
        culto('c-1', 'Culto de Celebração', '2026-11-29', musicas),
        culto('c-2', 'Culto de Oração', '2026-12-06', [musicas[1], musicas[2]]),
        culto('c-3', 'Culto de Gratidão', '2026-11-22', [musicas[0], musicas[1]]),
        culto('c-4', 'Encontro da Comunidade', '2026-12-12', [], false),
    ],
    mural_publicacao: [{
        id: 'pub-demo', tipo: 'aviso', titulo: null,
        texto: 'Uma noite de música, encontro e esperança.',
        referencia: null, fotos: [], fixado_ate: '2026-12-31', criado_em: '2026-11-22T12:00:00Z',
        criado_por: 'p-marina', de_membro: true, culto: { nome: 'Encontro de Demonstração' },
        autor: { nome: 'Marina Costa', apelido: 'Marina', foto: marina.foto }, mural_reacao: [],
    }],
    rpc: {
        eventos_do_site: [
            { id: 'ev-1', titulo: 'Encontro de Famílias', data: '2026-12-12', horario: '16:00:00', data_fim: null, imagem: null },
            { id: 'ev-2', titulo: 'Música e Comunidade', data: '2026-12-19', horario: '18:00:00', data_fim: null, imagem: null },
        ],
    },
};

export { LOUVOR };
