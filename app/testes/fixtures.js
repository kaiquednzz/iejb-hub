// Dados fictícios compartilhados: os testes de fumaça (fumaca.spec.js) e a
// auditoria visual (dados-demo.js) usam os mesmos, para os dois não
// divergirem com o tempo. Mudar aqui muda o que os dois enxergam.
import { LOUVOR, KIDS } from './simulador.js';

// --- Cadastro da igreja toda (D71) ------------------------------------------
export const PESSOAS = [
    { id: 'p-1', nome: 'Gabi Rocha', apelido: 'Gabi', instrumentos: ['Voz'], ativa: true, foto: null, titulo: 'membro',
        membro_ministerio: [{ ministerio_id: LOUVOR, e_lider: false, ativo: true }], cargo_pessoa: [], conta: null },
    { id: 'p-2', nome: 'Bia Lima', apelido: 'Tia Bia', instrumentos: [], ativa: true, foto: null, titulo: 'diaconisa',
        membro_ministerio: [{ ministerio_id: KIDS, e_lider: true, ativo: true }], cargo_pessoa: [], conta: null },
    { id: 'p-3', nome: 'Seu Antônio', apelido: null, instrumentos: [], ativa: true, foto: null, titulo: 'presbitero',
        membro_ministerio: [], cargo_pessoa: [], conta: null },
];

// --- Conquistas (D156) e coleção (D174) --------------------------------------
export const CONQUISTAS = {
    total: 180, mes: 55, em_ministerio: false,
    extrato: [
        { motivo: 'servir', dia: '2026-11-22', pontos: 10, descricao: 'Serviu no Culto da Família, 22/11' },
        { motivo: 'servir', dia: '2026-11-15', pontos: 0, descricao: 'Serviu no Culto da Família, 15/11 (já conta nos 40 do mês)' },
        { motivo: 'acesso', dia: '2026-11-14', pontos: 1, descricao: 'Entrou no app' },
    ],
};
export const RANKING = [
    { posicao: 1, pessoa_id: 'p-a', nome: 'Bia Lima', apelido: 'Bia', foto: null, pontos: 90, eu: false },
    { posicao: 2, pessoa_id: 'p-b', nome: 'João Pedro', apelido: null, foto: null, pontos: 70, eu: false },
    { posicao: 12, pessoa_id: 'p-eu', nome: 'Ana Souza', apelido: null, foto: null, pontos: 55, eu: true },
];

// A coleção de selos (D174): Servir em Chama, Palavra em Faísca, um secreto achado
export const COLECAO = {
    oculto: false, eu: true, fundador_aberto: false,
    escolha: { card: 'iejb', destaque: ['servir'] },
    cards: ['iejb'],
    selos: [
        { id: 'servir', tipo: 'fases', pisos: [1, 10, 50, 100], fase: 3, valor: 64, presente: false },
        { id: 'constancia', tipo: 'fases', pisos: [4, 12, 26, 52], fase: 0, valor: 2, presente: false },
        { id: 'palavra', tipo: 'fases', pisos: [10, 50, 150, 250], fase: 1, valor: 12, presente: false },
        { id: 'mural', tipo: 'fases', pisos: [1, 10, 25, 52], fase: 0, valor: 0, presente: false },
        { id: 'ministerio', tipo: 'fases', pisos: [3, 12, 24, 48], fase: 0, valor: 1, presente: false },
        { id: 'casa', tipo: 'fases', pisos: [1, 12, 24, 36], fase: 1, valor: 4, presente: false },
        { id: 'fundador', tipo: 'unico', pisos: [1], fase: 0, valor: null, presente: false },
    ],
    secretos: [{ n: 1, tem: false, quantos: 2 }, { id: 'trinta-dias', tem: true, presente: false, quantos: 1 }, { n: 3, tem: false, quantos: 0 }],
    anos: [{ id: 'ano-2026', presente: false, quantos: 40 }],
    quantos: { 'servir:3': 21, 'servir:4': 3, 'trinta-dias:1': 1, 'ano-2026:1': 40 },
    quem: { servir: [{ id: 'p-bia', nome: 'Bia Lima', apelido: 'Bia', foto: null }] },
};

// --- Perfil de outra pessoa (D157) -------------------------------------------
export const PERFIL_BIA = { id: 'p-bia', nome: 'Bia Lima', apelido: 'Bia', foto: null, titulo: 'membro', oculto: false, eu: false, perfil_oculto: false,
    instrumentos: ['Violão'], membro_desde: '2026-03-10', total: 180, ministerios: [{ nome: 'Louvor', e_lider: true }, { nome: 'Kids', e_lider: false }] };

// --- Montar escala em calendário (D81) ----------------------------------------
export const cultoDoMes = (id, data, horario, nome, escala = null) => ({
    id, nome, rotulo: null, data, horario, estado: 'ativo', tipo_culto_id: 't1', tipo: { gerar_sozinho: true, grupo_padrao_id: null }, escala: escala ? [escala] : [],
});
export const DADOS_MONTAR = {
    culto: [
        cultoDoMes('c1', '2026-12-06', '18:00:00', 'Culto da Família', { id: 'e1', estado: 'publicada', escala_item: [{ id: 'i1', pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], origem_grupo_id: 'g2', saiu_em: null }], escala_grupo: [{ grupo_id: 'g2' }] }),
        cultoDoMes('c2', '2026-12-08', '19:30:00', 'Culto de Oração', { id: 'e2', estado: 'publicada', escala_item: [{ id: 'i2', pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], origem_grupo_id: 'g2', saiu_em: null }], escala_grupo: [{ grupo_id: 'g2' }] }),
        cultoDoMes('c3', '2026-12-13', '18:00:00', 'Culto da Família'),
        cultoDoMes('c4', '2026-12-15', '19:30:00', 'Culto de Oração'),
    ],
    grupo: [{ id: 'g2', nome: 'G2', grupo_membro: [{ pessoa_id: 'p-eu' }] }, { id: 'g3', nome: 'G3', grupo_membro: [{ pessoa_id: 'p-eu' }] }],
    pessoa: [{ id: 'p-eu', nome: 'Ana Souza', apelido: null, instrumentos: ['Violão'], foto: null, ativa: true, membro_ministerio: [{ ministerio_id: LOUVOR, ativo: true }] }],
    ministerio: [{ id: LOUVOR }],
    tipo_culto: [],
    rpc: { gerar_cultos: null, definir_grupos_do_culto: null, eventos_do_site: [] },
};

// --- Financeiro: fechamento do mês (D182) e em espécie / digital (D183) --------
export const CONTAS_FIN = [
    { id: 'cx', nome: 'Caixa', tipo: 'dinheiro', ordem: 1, ativa: true, saldo_inicial_centavos: 0, saldo_inicial_em: '2026-10-01' },
    { id: 'pb', nome: 'PagBank', tipo: 'banco', ordem: 2, ativa: true, saldo_inicial_centavos: 100000, saldo_inicial_em: '2026-10-01' },
];
export const lanc = (id, tipo, data, valor, conta, extra = {}) => ({ id, tipo, data, valor_centavos: valor, conta_id: conta, conta_destino_id: null,
    categoria_id: tipo === 'entrada' ? 'diz' : tipo === 'saida' ? 'agu' : null, descricao: null, forma: conta === 'cx' ? 'dinheiro' : 'pix',
    contagem_id: null, culto_id: null, cancelado_em: null, motivo_cancelamento: null, criado_em: `${data}T20:00:00Z`,
    criado: { nome: 'Marta', apelido: null }, contagem: null, ...extra });
// Hoje é 23/11. Caixa: 500 em outubro, +300 em novembro (contagem conferida), −100 levados ao PagBank.
// PagBank: 1.000 de saldo inicial, −200 da luz, +100 do depósito. Fim de novembro: 700 + 900.
export const DADOS_FIN = {
    conta_financeira: CONTAS_FIN,
    categoria_financeira: [{ id: 'diz', nome: 'Dízimos', tipo: 'entrada', papel: 'dizimos', ativa: true }, { id: 'agu', nome: 'Água e luz', tipo: 'saida', papel: null, ativa: true }],
    lancamento: [
        lanc('l1', 'entrada', '2026-10-10', 50000, 'cx'),
        lanc('l2', 'entrada', '2026-11-08', 30000, 'cx', { contagem_id: 'k1', culto_id: 'cu-8', contagem: { modo: 'conferente', testemunha_nome: null, conferente: { nome: 'Rui', apelido: null } } }),
        lanc('l3', 'saida', '2026-11-10', 20000, 'pb'),
        lanc('l4', 'transferencia', '2026-11-12', 10000, 'cx', { conta_destino_id: 'pb', forma: null, categoria_id: null }),
        lanc('l5', 'saida', '2026-11-13', 5000, 'pb', { cancelado_em: '2026-11-13T21:00:00Z', motivo_cancelamento: 'Duplicado' }),
    ],
    contagem: [{ id: 'k2', data: '2026-11-22', culto_id: 'cu-22', dizimos_centavos: 10000, ofertas_centavos: 2000, observacao: null, estado: 'aguardando', motivo: null,
        decidido_em: null, criado_em: '2026-11-22T22:00:00Z', modo: 'conferente', tentativas: 0, testemunha_nome: null, conferente: { nome: 'Rui Alves', apelido: 'Rui' } }],
    culto: [{ id: 'cu-8', nome: 'Culto da Família', data: '2026-11-08', horario: '18:00:00', estado: 'ativo' },
        { id: 'cu-15', nome: 'Culto da Família', data: '2026-11-15', horario: '18:00:00', estado: 'ativo' },
        { id: 'cu-22', nome: 'Culto da Família', data: '2026-11-22', horario: '18:00:00', estado: 'ativo' }],
    rpc: { resumo_financeiro: { contas: [{ id: 'cx', nome: 'Caixa', tipo: 'dinheiro', saldo: 70000 }, { id: 'pb', nome: 'PagBank', tipo: 'banco', saldo: 90000 }],
        entradas: 30000, saidas: 20000, por_categoria: [{ categoria_id: 'diz', nome: 'Dízimos', tipo: 'entrada', total: 30000 }, { categoria_id: 'agu', nome: 'Água e luz', tipo: 'saida', total: 20000 }] } },
};