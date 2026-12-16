// Fechamento do mês (D182): o que o pastor e a tesouraria precisam saber
// quando o mês acaba, numa olhada só.
//
//   1. Como o dinheiro andou em cada conta: quanto tinha no dia 1, quanto
//      tem no último dia (ou hoje, se o mês está correndo). É o número que a
//      tesouraria confere com o extrato do banco e com o dinheiro guardado.
//   2. O que ainda falta para o mês estar "fechado": contagem esperando
//      conferência ou recusada, contagem lançada sem conferência, culto que
//      já passou sem contagem (só para a tesouraria, que lança) e quantos
//      lançamentos foram cancelados (transparência para o pastor).
//
// Tudo calculado aqui, com o que o banco já deixa tesouraria e pastor lerem:
// o saldo de hoje (resumo_financeiro) menos o que entrou e saiu depois do mês
// dá o saldo do fim do mês; menos o que andou no mês dá o do começo. As
// mesmas regras do saldo do banco: cancelado não conta, e lançamento de antes
// da data do saldo inicial da conta também não (saldo_inicial_em).
import { h, icone } from '../../util/dom.js';
import { supabase } from '../../supabase.js';
import { hojeEmBrasilia } from '../../util/datas.js';
import { reais, somarMeses, dataCurta, nomeDe, nomeConta } from './util.js';

const DIA_MES = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const diaMes = (iso) => DIA_MES.format(new Date(`${iso}T12:00:00Z`)).replace('.', '').replace(' de ', ' ');

// Quanto um lançamento mexeu numa conta (centavos, com sinal)
function efeito(l, contaId) {
    if (l.tipo === 'transferencia') return (l.conta_destino_id === contaId ? l.valor_centavos : 0) - (l.conta_id === contaId ? l.valor_centavos : 0);
    if (l.conta_id !== contaId) return 0;
    return l.tipo === 'entrada' ? Number(l.valor_centavos) : -Number(l.valor_centavos);
}

export async function carregarFechamento(mes, dados) {
    const fim = somarMeses(mes, 1);
    const hoje = hojeEmBrasilia();
    const emAndamento = hoje < fim;
    const [depois, cultos, contagens] = await Promise.all([
        // O que andou depois do mês: tirar do saldo de hoje dá o fim do mês
        supabase.from('lancamento').select('tipo, valor_centavos, data, conta_id, conta_destino_id')
            .gte('data', fim).is('cancelado_em', null),
        // Cultos que já aconteceram no mês, para achar os que ficaram sem contagem
        dados.edita
            ? supabase.from('culto').select('id, nome, data, horario').eq('estado', 'ativo')
                .gte('data', mes).lt('data', fim).lte('data', hoje).order('data').order('horario')
            : Promise.resolve({ data: [] }),
        dados.edita
            ? supabase.from('contagem').select('culto_id, estado').gte('data', mes).lt('data', fim)
            : Promise.resolve({ data: [] }),
    ]);
    const erro = depois.error || cultos.error || contagens.error;
    if (erro) throw erro;

    // Por conta: começo e fim do mês (só as contas ativas, como o saldo)
    const valido = (l, conta) => !l.cancelado_em && (!conta.saldo_inicial_em || l.data >= conta.saldo_inicial_em);
    const contas = dados.resumo.contas.map((c) => {
        const cadastro = dados.contaPorId.get(c.id) ?? {};
        const conta = { ...cadastro, ...c };
        const posterior = depois.data.filter((l) => valido(l, conta)).reduce((s, l) => s + efeito(l, c.id), 0);
        const noMes = dados.lancamentos.filter((l) => valido(l, conta)).reduce((s, l) => s + efeito(l, c.id), 0);
        const final = Number(c.saldo) - posterior;
        // Conta aberta depois do mês: não existia, fica de fora
        const aberta = !conta.saldo_inicial_em || conta.saldo_inicial_em < fim;
        return aberta ? { id: c.id, nome: c.nome, tipo: conta.tipo, inicio: final - noMes, fim: final } : null;
    }).filter(Boolean);

    // Contagens do mês que entraram sem uma segunda pessoa conferir
    const ids = new Set();
    for (const l of dados.lancamentos) if (!l.cancelado_em && l.contagem_id && l.contagem?.modo === 'sozinha') ids.add(l.contagem_id);
    const conferidas = new Set();
    for (const l of dados.lancamentos) if (!l.cancelado_em && l.contagem_id && l.contagem?.modo !== 'sozinha') conferidas.add(l.contagem_id);

    // Culto com contagem: lançada (culto_id no lançamento) ou ainda em andamento
    const comContagem = new Set([
        ...dados.lancamentos.filter((l) => !l.cancelado_em && l.culto_id).map((l) => l.culto_id),
        ...contagens.data.filter((c) => c.estado !== 'cancelada' && c.culto_id).map((c) => c.culto_id),
    ]);

    return {
        mes, fim, emAndamento,
        ultimoDia: emAndamento ? hoje : ultimoDiaDo(mes),
        contas,
        inicio: contas.reduce((s, c) => s + c.inicio, 0),
        final: contas.reduce((s, c) => s + c.fim, 0),
        conferidas: conferidas.size,
        semConferencia: ids.size,
        cultosSemContagem: cultos.data.filter((c) => !comContagem.has(c.id)),
        cancelados: dados.lancamentos.filter((l) => l.cancelado_em).length,
        // (só as do mês: a pendência de hoje não pertence a um mês que já passou)
        esperando: dados.contagens.filter((c) => c.estado === 'aguardando' && c.data >= mes && c.data < fim),
        recusadas: dados.contagens.filter((c) => c.estado === 'recusada' && c.data >= mes && c.data < fim),
    };
}

function ultimoDiaDo(mes) {
    const d = new Date(`${somarMeses(mes, 1)}T12:00:00Z`);
    d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
}

// --- Tela -------------------------------------------------------------------
export function blocoFechamento(f, dados) {
    const fimRotulo = f.emAndamento ? 'Hoje' : diaMes(f.ultimoDia);
    const variacao = f.final - f.inicio;
    // Cada conta em duas linhas: nome e saldo final; embaixo, onde conferir
    // e quanto tinha no começo
    const contas = h('ul', { class: 'fech-contas' }, f.contas.map((c, i) => h('li', { class: 'fech-conta', style: { '--i': i } },
        h('span', { class: 'fech-conta-nome' }, nomeConta(c, f.contas)),
        h('strong', { class: `fech-para${c.fim < 0 ? ' negativo' : ''}` }, reais(c.fim)),
        // A conferência é por conta: aqui o nome dela aparece (D183)
        h('span', { class: 'fech-conta-dica' }, dados.edita ? (c.tipo === 'banco' ? `Confira com o extrato do ${c.nome}` : 'Confira com o dinheiro guardado') : ''),
        h('span', { class: 'fech-de' }, `começou com ${reais(c.inicio)}`))));

    return h('section', { class: 'fech', 'aria-label': 'Fechamento do mês' },
        h('div', { class: 'fech-topo' },
            h('h3', { class: 'fech-titulo' }, f.emAndamento ? 'Saldo no mês' : 'Fechamento'),
            h('span', { class: `fech-variacao ${variacao >= 0 ? 'positivo' : 'negativo'}` },
                `${variacao >= 0 ? '+' : '−'} ${reais(Math.abs(variacao))}`,
                h('span', { class: 'sr-only' }, variacao >= 0 ? ' a mais que no começo do mês' : ' a menos que no começo do mês'))),
        h('div', { class: 'fech-linha-tempo' },
            h('div', null, h('span', null, diaMes(f.mes)), h('strong', null, reais(f.inicio))),
            h('span', { class: 'fech-trilho', 'aria-hidden': 'true' }),
            h('div', { class: 'fech-fim' }, h('span', null, fimRotulo), h('strong', null, reais(f.final)))),
        f.contas.length ? contas : null,
        blocoPendencias(f, dados));
}

// "Antes de fechar": o que falta, ou um só "tudo conferido"
function blocoPendencias(f, dados) {
    const itens = [];
    for (const c of f.esperando) {
        itens.push({ tipo: 'espera', texto: `Contagem de ${dataCurta(c.data)} esperando ${c.modo === 'qr' ? 'a testemunha' : nomeDe(c.conferente)} conferir` });
    }
    for (const c of f.recusadas) itens.push({ tipo: 'alerta', texto: `Contagem de ${dataCurta(c.data)} não foi confirmada por ${nomeDe(c.conferente)}` });
    if (f.semConferencia) {
        itens.push({ tipo: 'alerta', texto: f.semConferencia === 1 ? '1 contagem entrou sem conferência' : `${f.semConferencia} contagens entraram sem conferência` });
    }
    if (f.cultosSemContagem.length) {
        const nomes = f.cultosSemContagem.slice(0, 3).map((c) => `${c.nome} (${dataCurta(c.data)})`).join(', ');
        const mais = f.cultosSemContagem.length > 3 ? ` e mais ${f.cultosSemContagem.length - 3}` : '';
        itens.push({ tipo: 'info', texto: `Sem contagem lançada: ${nomes}${mais}` });
    }
    if (f.cancelados) itens.push({ tipo: 'info', texto: f.cancelados === 1 ? '1 lançamento cancelado, com motivo no histórico' : `${f.cancelados} lançamentos cancelados, com motivo no histórico` });

    const conferido = f.conferidas
        ? `${f.conferidas === 1 ? '1 contagem conferida' : `${f.conferidas} contagens conferidas`} por duas pessoas`
        : null;
    const pendente = itens.some((i) => i.tipo !== 'info');
    return h('div', { class: `fech-checagem${pendente ? '' : ' ok'}` },
        h('p', { class: 'fech-checagem-titulo' },
            icone(pendente ? 'relogio' : 'certo', 'icone icone-p'),
            pendente ? 'Antes de fechar' : (f.emAndamento ? 'Tudo em dia até agora' : 'Tudo conferido')),
        conferido && h('p', { class: 'fech-checagem-apoio' }, conferido),
        itens.length ? h('ul', { class: 'fech-itens' }, itens.map((i) => h('li', { class: `fech-item ${i.tipo}` },
            h('span', { class: 'sr-only' }, i.tipo === 'alerta' ? 'Atenção: ' : i.tipo === 'espera' ? 'Pendente: ' : ''), i.texto))) : null,
        !dados.edita && f.esperando.length + f.recusadas.length > 0
            && h('p', { class: 'fech-checagem-apoio' }, 'A tesouraria resolve as pendências pelo app.'));
}
