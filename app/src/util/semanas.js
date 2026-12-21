// A escala em semanas (D43): cada semana é uma linha de blocos (DOM 15 · TER 17)
// e tocar num dia abre o cartão dele num painel embaixo, sem empilhar tudo.
//
// O Louvor e a Mídia (D177) usam a mesma peça: cada tela só diz como é o bloco
// do dia e o cartão do culto; o abrir, fechar, trocar de dia e a altura que
// desliza moram aqui, para as duas escalas se comportarem igual.
import { h } from './dom.js';
import { hojeEmBrasilia, somarDias } from './datas.js';
import { expandirBloco } from './movimento.js';
import { ligarPrevia } from './previa.js';
import { abrirLeque } from './leque.js';

const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';
const reduzirMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// A semana começa no domingo, como na planilha do líder e na tela Montar
export function semanasDe(cultos) {
    const semanas = [];
    for (const c of cultos) {
        const dia = new Date(`${c.data}T12:00:00Z`).getUTCDay();
        const domingo = somarDias(c.data, -dia);
        if (semanas.at(-1)?.domingo !== domingo) semanas.push({ domingo, cultos: [] });
        semanas.at(-1).cultos.push(c);
    }
    return semanas;
}

const DIA_MES = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const diaMes = (d) => DIA_MES.format(new Date(`${d}T12:00:00Z`)).replace('.', '').replace(' de ', ' ');
export function tituloDaSemana(semana) {
    const hoje = hojeEmBrasilia();
    const fim = somarDias(semana.domingo, 6);
    if (hoje >= semana.domingo && hoje <= fim) return 'Esta semana';
    if (somarDias(hoje, 7) >= semana.domingo && somarDias(hoje, 7) <= fim) return 'Semana que vem';
    // "6 a 12 de dez"; virando o mês, "27 dez a 2 jan" (D141)
    if (semana.domingo.slice(5, 7) === fim.slice(5, 7)) return `${Number(semana.domingo.slice(8))} a ${diaMes(fim).replace(' ', ' de ')}`;
    return `${diaMes(semana.domingo)} a ${diaMes(fim)}`;
}

// semana: { domingo, cultos }. blocoDoDia(culto, painelId) devolve o botão do
// dia; cartaoDoCulto(culto, j) o cartão que abre. etiqueta: o texto à direita
// do título ("G2" no Louvor). seletores: culto.id → abre o bloco dele.
export function semanaEmBlocos({ semana, indice, blocoDoDia, cartaoDoCulto, etiqueta = null, seletores = null, abrirPrimeiro = false }) {
    const painelId = `painel-semana-${semana.domingo}`;
    const blocos = semana.cultos.map((culto) => blocoDoDia(culto, painelId));
    const detalhes = semana.cultos.map((culto, j) => {
        const cartao = cartaoDoCulto(culto, j);
        cartao.dataset.culto = culto.id;
        cartao.inert = true;
        return cartao;
    });
    const palco = h('div', { class: 'palco-semana' }, detalhes);
    const painel = h('div', { class: 'painel-semana', id: painelId }, h('div', { class: 'painel-semana-dentro' }, palco));

    let escolhido = null;
    let ultimo = null; // continua no fluxo enquanto o painel fecha
    function escolher(id, manter = false, tocado = null) {
        const novo = escolhido === id && !manter ? null : id;
        const antes = escolhido;
        const alturaAntes = escolhido ? palco.offsetHeight : 0;
        escolhido = novo;
        if (novo) ultimo = novo;
        for (const b of blocos) {
            const on = b.dataset.culto === escolhido;
            b.classList.toggle('sel', on);
            b.setAttribute('aria-expanded', String(on));
        }
        for (const d of detalhes) {
            const on = d.dataset.culto === escolhido;
            d.classList.toggle('vis', on);
            d.classList.toggle('no-fluxo', d.dataset.culto === ultimo);
            d.inert = !on;
        }
        painel.classList.toggle('aberto', Boolean(escolhido));
        // Tocou num dia: o bloco derrama no painel (e fechando, volta para ele) (D187)
        if (tocado) {
            const id = escolhido ?? antes;
            expandirBloco({ bloco: tocado, palco, abrindo: Boolean(escolhido), cartao: detalhes.find((d) => d.dataset.culto === id) });
        }
        // Trocar de dia com o painel aberto: a altura desliza em vez de pular
        if (alturaAntes && escolhido && !reduzirMovimento()) {
            const alturaDepois = palco.offsetHeight;
            if (alturaAntes !== alturaDepois) {
                palco.animate([{ height: `${alturaAntes}px` }, { height: `${alturaDepois}px` }], { duration: 480, easing: EASE_IOS });
            }
        }
    }
    blocos.forEach((b) => b.addEventListener('click', () => escolher(b.dataset.culto, false, b)));
    // No dia escolhido, tocar nos rostinhos abre a equipe em leque (D187)
    blocos.forEach((b) => b.querySelector('.bloco-dia-rostos')?.addEventListener('click', (e) => {
        if (escolhido !== b.dataset.culto) return;   // o primeiro toque escolhe o dia
        const pessoas = [...(detalhes.find((d) => d.dataset.culto === b.dataset.culto)?.querySelectorAll('.pessoa-link') ?? [])];
        if (!pessoas.length) return;
        e.stopPropagation();
        abrirLeque(e.currentTarget, pessoas);
    }));
    // Segurar o dia abre a prévia do culto com as ações dele (D187)
    blocos.forEach((b) => ligarPrevia(b, () => {
        const cartao = detalhes.find((d) => d.dataset.culto === b.dataset.culto);
        const presenca = cartao?.querySelector('.presenca button');
        return { conteudo: cartao?.cloneNode(true), acoes: [
            { rotulo: 'Abrir', icone: 'seta', aoTocar: () => { if (escolhido !== b.dataset.culto) b.click(); } },
            presenca && { rotulo: presenca.textContent, icone: presenca.classList.contains('botao-principal') ? 'certo' : 'fechar', alvo: presenca, perigo: !presenca.classList.contains('botao-principal') },
        ] };
    }));
    if (seletores) for (const c of semana.cultos) seletores.set(c.id, () => escolher(c.id, true));
    if (abrirPrimeiro) {
        const proximo = semana.cultos.find((c) => c.estado !== 'cancelado') ?? semana.cultos[0];
        if (proximo) escolher(proximo.id);
    }

    return h('section', { class: 'semana-escala', style: { '--i': Math.min(indice, 6) } }, // sem aria-label: o h2 já nomeia, e duas semanas podem ter o mesmo título
        h('header', { class: 'semana-escala-topo' },
            h('h2', { class: 'semana-escala-titulo' }, tituloDaSemana(semana)),
            etiqueta && h('span', { class: 'semana-escala-grupo' }, etiqueta)),
        h('div', { class: 'dias-semana' }, blocos),
        painel,
    );
}

// Esqueleto com a forma da tela pronta (D121): semanas com os blocos dos
// dias, a primeira com o dia escolhido mais largo. Nada pula quando chega.
export function esqueletoDasSemanas() {
    return [0, 1, 2].map((s) => h('section', { class: 'semana-escala esqueleto', 'aria-hidden': 'true' },
        h('div', { class: 'semana-escala-topo' }, h('span', { class: 'esq-linha', style: { width: '38%' } })),
        h('div', { class: 'dias-semana' },
            h('span', { class: `esq esq-dia${s === 0 ? ' largo' : ''}` }),
            h('span', { class: 'esq esq-dia' }))));
}
