// Enfeites da época (D93): o app se veste para o Natal, a Páscoa e as
// outras datas da igreja, sem frase. Três lugares (ver temas.js):
//   * a guirlanda na barra de abas (no computador, no topo da lateral);
//   * uma cena pequena no meio da barra de cima do Início (no Natal, o
//     presépio), sem ocupar espaço da tela, com toques;
//   * um personagem pequeno em outra tela (no Natal, o mini Jesus na Agenda).
// main.js chama enfeitar() a cada tela.
//
// Regras: nada cobre conteúdo nem rouba toque da navegação (a guirlanda não
// recebe toque); o que repete para sempre só mexe em opacity/transform; com
// "reduzir movimento" tudo fica parado; o interruptor "Enfeites das datas
// especiais" no Você desliga tudo.
import { h } from '../util/dom.js';
import { epocaAtual, primeiraVezHoje, diaDeFesta } from '../util/epocas.js';
import { hojeEmBrasilia } from '../util/datas.js';
import { desenhoDaEpoca, chuva } from '../telas/epoca.js';
import { temaDa } from './temas.js';

const NS = 'http://www.w3.org/2000/svg';
const reduzir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let rotaAnterior = null;

export function enfeitar(tela, rota) {
    const epoca = epocaAtual();
    const tema = temaDa(epoca);
    const raiz = document.documentElement;
    if (!tema) { delete raiz.dataset.epoca; delete raiz.dataset.guirlanda; return; }
    raiz.dataset.epoca = epoca.id === 'advento' ? 'natal' : epoca.id;
    if (tema.barra) raiz.dataset.guirlanda = ''; else delete raiz.dataset.guirlanda;
    const trocouDeTela = rotaAnterior !== null && rotaAnterior !== rota;
    rotaAnterior = rota;

    if (tema.barra) {
        tela.querySelector('.barra-abas')?.append(guirlanda(tema.barra, { gomos: 5, corrida: trocouDeTela }));
        tela.querySelector('.lateral-marca')?.after(guirlanda(tema.barra, { gomos: 3, corrida: false, classe: 'guirlanda-lateral' }));
    }
    // A cena mora no topo do Início, no meio da barra de cima: não ocupa
    // espaço nenhum da tela (some quando o título compacto aparece ao rolar)
    if (rota === '#/inicio') {
        const cena = cenaDaEpoca();
        if (cena) tela.querySelector('.cabecalho')?.append(cena);
    }
    if (tema.mascote?.onde === rota) {
        tela.querySelector('.titulo-tela')?.after(mascote(tema.mascote));
    }
    const hoje = hojeEmBrasilia();
    if (diaDeFesta(epoca, hoje) && primeiraVezHoje(epoca.id)) requestAnimationFrame(() => chuva(epoca.id));
}

// --- Guirlanda ------------------------------------------------------------------

// Peças da guirlanda, desenhadas num quadrado 12×18 (pendem do fio)
const PECAS = {
    lampada: '<rect x="4" y="0" width="4" height="4.5" rx="1" fill="#2F3A2E"/><circle class="lampada-luz" cx="6" cy="11" r="6.5" fill="currentColor" opacity="0.28"/><path d="M6 4 C9.5 4 10.5 8 10.5 11 C10.5 14.5 8.5 17 6 17 C3.5 17 1.5 14.5 1.5 11 C1.5 8 2.5 4 6 4 Z" fill="currentColor"/><ellipse cx="4.4" cy="9" rx="1.1" ry="2" fill="#FFFFFF" opacity="0.55"/>',
    estrela: '<path d="M6 2 L7.6 7.4 L12 9 L7.6 10.6 L6 16 L4.4 10.6 L0 9 L4.4 7.4 Z" fill="currentColor"/>',
    folha: '<path d="M6 0 C11 5 11 13 6 18 C1 13 1 5 6 0 Z" fill="currentColor"/><path d="M6 2 L6 16" stroke="#FFFFFF" stroke-width="0.8" opacity="0.5"/>',
    flor: '<g fill="currentColor"><circle cx="6" cy="6" r="3"/><circle cx="9.2" cy="8.6" r="3"/><circle cx="8" cy="12.4" r="3"/><circle cx="4" cy="12.4" r="3"/><circle cx="2.8" cy="8.6" r="3"/></g><circle cx="6" cy="9.6" r="1.8" fill="#F2C14E"/>',
    chama: '<path d="M6 1 C9 5 11.5 8 11.5 11.5 A5.5 5.5 0 0 1 0.5 11.5 C0.5 8 3 5 6 1 Z" fill="currentColor"/><path d="M6 8 C7.5 10 8.5 11.5 8.5 13 A2.5 2.5 0 0 1 3.5 13 C3.5 11.5 4.5 10 6 8 Z" fill="#F8DE8A"/>',
    coracao: '<path d="M6 16 C-1 11 -1 4 3 3 C5 2.6 6 4 6 5 C6 4 7 2.6 9 3 C13 4 13 11 6 16 Z" fill="currentColor"/>',
    bandeira: '<path d="M0 0 L12 0 L6 16 Z" fill="currentColor"/>',
};

function guirlanda(barra, { gomos, corrida, classe = '' }) {
    const el = h('div', { class: `guirlanda guirlanda-${barra.forma} ${classe}${corrida && !reduzir() ? ' correndo' : ''}`, 'aria-hidden': 'true' });
    // O fio: gomos que cedem no meio (curvas), esticado na largura toda
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'guirlanda-fio');
    svg.setAttribute('viewBox', '0 0 1000 28');
    svg.setAttribute('preserveAspectRatio', 'none');
    let d = 'M0 3';
    for (let k = 0; k < gomos; k++) d += ` Q${((k + 0.5) * 1000) / gomos} 25 ${((k + 1) * 1000) / gomos} 3`;
    svg.innerHTML = `<path d="${d}" fill="none" stroke="#2F3A2E" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
    el.append(svg);
    // Três peças por gomo, no ponto da curva (a altura acompanha o fio)
    let i = 0;
    for (let k = 0; k < gomos; k++) {
        for (const t of [0.25, 0.5, 0.75]) {
            const y = (1 - t) ** 2 * 3 + 2 * (1 - t) * t * 25 + t ** 2 * 3;
            const peca = h('span', { class: 'guirlanda-peca' });
            peca.style.left = `${((k + t) * 100) / gomos}%`;
            peca.style.top = `${y.toFixed(1)}px`;
            peca.style.setProperty('--i', String(i));
            peca.style.color = barra.cores[i % barra.cores.length];
            const forma = document.createElementNS(NS, 'svg');
            forma.setAttribute('viewBox', '0 0 12 18');
            forma.innerHTML = PECAS[barra.forma];
            peca.append(forma);
            el.append(peca);
            i++;
        }
    }
    return el;
}

// --- Cena do Início ---------------------------------------------------------------

function cenaDaEpoca() {
    const epoca = epocaAtual();
    const tema = temaDa(epoca);
    if (!tema?.cena) return null;
    const c = tema.cena;
    const figura = h('figure', { class: `cena-epoca cena-${c.desenho ? 'propria' : 'desenho'}${c.sobria ? ' cena-sobria' : ''}`, role: 'img', 'aria-label': c.rotulo ?? 'Enfeite da época' });
    if (c.desenho) {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', c.viewBox);
        svg.setAttribute('class', 'cena-svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = c.desenho();
        svg.querySelectorAll('[data-i]').forEach((el) => el.style.setProperty('--i', el.dataset.i));
        figura.append(svg);
        if (!c.sobria) ligarToquesDaCena(figura, svg, epoca.id);
    } else {
        const desenho = desenhoDaEpoca(c.epoca);
        if (desenho) figura.append(desenho);
        // Tocar solta um punhado de enfeites de onde o dedo tocou
        if (!c.sobria) figura.addEventListener('click', (e) => chuva(c.epoca, { quantas: 14, origem: { x: e.clientX, y: e.clientY } }));
    }
    return figura;
}

// Toques da cena. Presépio: a estrela brilha e solta faíscas até a
// manjedoura; o menino acena. As outras (e o resto do presépio): o grupo com
// data-toque="x" toca a animação .anim-x no seu .anim-alvo; data-chuva solta
// enfeites da época de onde o dedo tocou.
function ligarToquesDaCena(figura, svg, epocaId) {
    const animar = (alvo, classe) => {
        if (reduzir()) return;
        alvo.classList.remove(classe);
        void alvo.getBoundingClientRect();
        alvo.classList.add(classe);
        setTimeout(() => alvo.classList.remove(classe), 1600);
    };
    svg.addEventListener('click', (e) => {
        const peca = e.target.closest('[data-toque]');
        if (!peca) return;
        const qual = peca.dataset.toque;
        if (qual === 'estrela') { animar(figura, 'estrela-brilhando'); faiscas(figura); return; }
        if (qual === 'menino') { animar(figura, 'menino-acenando'); return; }
        animar(peca.querySelector('.anim-alvo') ?? peca, `anim-${qual}`);
        if (peca.dataset.chuva && !reduzir()) chuva(epocaId, { quantas: 12, origem: { x: e.clientX, y: e.clientY } });
    });
}

// Faíscas que descem da estrela até a manjedoura
function faiscas(figura) {
    if (reduzir()) return;
    for (let i = 0; i < 9; i++) {
        const f = h('span', { class: 'cena-faisca', 'aria-hidden': 'true' });
        f.style.setProperty('--dx', `${(Math.random() * 16 - 8).toFixed(1)}%`);
        f.style.setProperty('--atraso', `${(i * 0.07).toFixed(2)}s`);
        figura.append(f);
        f.addEventListener('animationend', () => f.remove(), { once: true });
    }
}

// --- Personagem -------------------------------------------------------------------

function mascote(m) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 64 84');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = m.desenho();
    // Um botão: tocar faz acenar de novo (e sobe um coraçãozinho)
    const b = h('button', { type: 'button', class: 'mascote acenando', 'aria-label': `${m.rotulo}. Tocar para acenar` }, svg);
    b.addEventListener('animationend', (e) => { if (e.animationName === 'mascote-acena') b.classList.remove('acenando'); });
    b.addEventListener('click', () => {
        if (reduzir()) return;
        b.classList.remove('acenando');
        void b.offsetWidth;
        b.classList.add('acenando');
        const coracao = h('span', { class: 'mascote-coracao', 'aria-hidden': 'true' });
        b.append(coracao);
        coracao.addEventListener('animationend', () => coracao.remove(), { once: true });
    });
    return b;
}
