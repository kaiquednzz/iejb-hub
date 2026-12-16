// Prestação de contas do mês em PDF (redesign v2, fase 3). Um relatório
// diagramado (capa, resultado, de onde veio, para onde foi, saldo das contas)
// para levar ao pastor ou à assembleia. Usa os mesmos números do Resumo
// (resumo.js) e sai pela impressão do sistema: no iPhone, "Imprimir" →
// compartilhar → Salvar em Arquivos vira PDF; no computador, "Salvar como PDF".
import { h, icone } from '../../util/dom.js';
import { reais, MESES, nomeContaCompleto } from './util.js';

const nomeMes = (iso) => {
    const m = MESES[Number(iso.slice(5, 7)) - 1];
    return `${m.charAt(0).toUpperCase()}${m.slice(1)} de ${iso.slice(0, 4)}`;
};

const DIA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const diaCurto = (iso) => DIA.format(new Date(`${iso}T12:00:00Z`));
// Uma frase de confiança: quantas contagens passaram por duas pessoas
function conferencia(f) {
    const partes = [];
    if (f.conferidas) partes.push(`${f.conferidas} ${f.conferidas === 1 ? 'contagem conferida' : 'contagens conferidas'} por duas pessoas`);
    if (f.semConferencia) partes.push(`${f.semConferencia} sem conferência`);
    if (f.cancelados) partes.push(`${f.cancelados} ${f.cancelados === 1 ? 'lançamento cancelado' : 'lançamentos cancelados'}, com motivo registrado`);
    return partes.length ? `Neste mês: ${partes.join('; ')}.` : '';
}

export function botaoRelatorio(r, dados) {
    const b = h('button', { type: 'button', class: 'botao-secundario botao-largo fin-relatorio-botao' },
        icone('baixar'), 'Prestação de contas (PDF)');
    b.addEventListener('click', () => imprimir(r, dados));
    return b;
}

function tabela(titulo, cats, total) {
    if (!cats.length) return null;
    return h('section', { class: 'rel-bloco' },
        h('h2', null, titulo),
        h('table', null,
            h('tbody', null, cats.filter((c) => c.total > 0).map((c) => h('tr', null,
                h('td', null, c.nome),
                h('td', { class: 'rel-pct' }, total ? `${Math.round((c.total / total) * 100)}%` : ''),
                h('td', { class: 'rel-valor' }, reais(c.total))))),
            h('tfoot', null, h('tr', null, h('td', null, 'Total'), h('td'), h('td', { class: 'rel-valor' }, reais(total))))));
}

function imprimir(r, dados) {
    const { entradas, saidas } = r.atual;
    const resultado = entradas - saidas;
    const emitido = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date());
    const contas = dados.resumo.contas ?? [];
    const f = r.fechamento;
    const doc = h('article', { class: 'impressao', 'aria-hidden': 'true' },
        h('header', { class: 'rel-capa' },
            h('p', { class: 'rel-igreja' }, 'IEJB · Igreja Evangélica do Jardim Brasil'),
            h('h1', null, 'Prestação de contas'),
            h('p', { class: 'rel-mes' }, nomeMes(r.mes), r.emAndamento ? ' (parcial, mês em andamento)' : '')),
        h('section', { class: 'rel-resultado' },
            h('div', null, h('span', null, 'Entradas'), h('strong', null, reais(entradas))),
            h('div', null, h('span', null, 'Saídas'), h('strong', null, reais(saidas))),
            h('div', { class: resultado >= 0 ? 'rel-positivo' : 'rel-negativo' },
                h('span', null, resultado >= 0 ? 'Sobrou' : 'Faltou'), h('strong', null, reais(Math.abs(resultado))))),
        tabela('I. De onde veio', r.entradas, entradas),
        tabela('II. Para onde foi', r.saidas, saidas),
        // Com o fechamento (D182): começo e fim do mês em cada conta, o que
        // a assembleia confere com o extrato. Sem ele, o saldo de hoje.
        f ? h('section', { class: 'rel-bloco' },
            h('h2', null, 'III. Saldo das contas'),
            h('table', null,
                h('thead', null, h('tr', null, h('th', null, 'Conta'), h('th', { class: 'rel-valor' }, `Em ${diaCurto(f.mes)}`),
                    h('th', { class: 'rel-valor' }, f.emAndamento ? 'Hoje' : `Em ${diaCurto(f.ultimoDia)}`))),
                h('tbody', null, f.contas.map((c) => h('tr', null, h('td', null, nomeContaCompleto(c)), h('td', { class: 'rel-valor' }, reais(c.inicio)), h('td', { class: 'rel-valor' }, reais(c.fim))))),
                h('tfoot', null, h('tr', null, h('td', null, 'Total'), h('td', { class: 'rel-valor' }, reais(f.inicio)), h('td', { class: 'rel-valor' }, reais(f.final)))))) :
        contas.length ? h('section', { class: 'rel-bloco' },
            h('h2', null, 'III. Saldo das contas hoje'),
            h('table', null,
                h('tbody', null, contas.map((c) => h('tr', null, h('td', null, c.nome), h('td'), h('td', { class: 'rel-valor' }, reais(c.saldo))))),
                h('tfoot', null, h('tr', null, h('td', null, 'Total'), h('td'), h('td', { class: 'rel-valor' }, reais(r.saldo)))))) : null,
        h('footer', { class: 'rel-rodape' },
            h('p', null, `Emitido em ${emitido}, pelo IEJB Hub.`),
            h('p', null, 'Valores lançados e conferidos pela tesouraria. Transferências entre contas e lançamentos cancelados não entram.'),
            f && h('p', null, conferencia(f)),
            h('div', { class: 'rel-assinaturas' },
                h('span', null, 'Tesouraria'), h('span', null, 'Pastor'))));

    document.querySelectorAll('.impressao').forEach((x) => x.remove()); // sobra de uma impressão anterior
    document.body.append(doc);
    document.documentElement.classList.add('imprimindo');
    const limpar = () => {
        doc.remove();
        document.documentElement.classList.remove('imprimindo');
        window.removeEventListener('afterprint', limpar);
    };
    window.addEventListener('afterprint', limpar);
    // Dá um quadro para o navegador aplicar o estilo de impressão. Na tela o
    // relatório é invisível (display: none), então se o afterprint não vier
    // (alguns celulares), ele só fica escondido até a próxima impressão.
    requestAnimationFrame(() => window.print());
}
