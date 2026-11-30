// Enfeites da época (D150, revê a D93): o app se veste para o Natal, a
// Páscoa e as outras datas da igreja, sem frase. Três lugares:
//   * o céu da época atrás do topo do Início (marca + saudação), que se
//     dissolve no fundo antes dos cartões (ceus.js);
//   * no Natal, neve parada na borda de cima da barra de abas (sem cor, sem
//     piscar: a barra é navegação e não compete com os botões);
//   * um personagem pequeno em outra tela (no Natal, o mini Jesus na Agenda).
// E a abertura do dia: na primeira vez que a pessoa abre o app no dia, em
// qualquer dia da época, ~4 s de neve (pétalas, brasas...) pela tela toda.
// main.js chama enfeitar() a cada tela.
//
// Regras: nada cobre conteúdo nem recebe toque (pointer-events: none); só
// opacity/transform se mexem; o céu para quando sai da tela; com "reduzir
// movimento" o céu fica parado e não tem abertura; o interruptor "Enfeites
// das datas especiais" no Você desliga tudo.
import { h } from '../util/dom.js';
import { epocaAtual, primeiraVezHoje } from '../util/epocas.js';
import { hojeEmBrasilia, diasEntre } from '../util/datas.js';
import { temaDa } from './temas.js';
import { W, H } from './ceus.js';

const NS = 'http://www.w3.org/2000/svg';
const reduzir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let telaAtual = null;
let rotaAtual = null;

export function enfeitar(tela, rota) {
    telaAtual = tela;
    rotaAtual = rota;
    const epoca = epocaAtual();
    const tema = temaDa(epoca);
    const raiz = document.documentElement;
    if (!tema) {
        delete raiz.dataset.epoca;
        document.querySelector('.abertura-epoca')?.remove(); // desligou no meio da abertura
        return;
    }
    raiz.dataset.epoca = epoca.id;

    if (tema.neve) tela.querySelector('.barra-abas')?.append(neveNaBarra());
    let ceu = null;
    if (rota === '#/inicio') {
        ceu = ceuDaEpoca(epoca, tema);
        tela.prepend(ceu);
        tela.classList.add('com-ceu');
    }
    if (tema.mascote?.onde === rota) {
        tela.querySelector('.titulo-tela')?.after(mascote(tema.mascote));
    }
    if (tema.abertura && !reduzir() && primeiraVezHoje(epoca.id)) {
        requestAnimationFrame(() => abertura(tema.abertura, ceu));
    }
}

// --- Céu do Início ------------------------------------------------------------------

// Quanto os magos já andaram: 0 no 1º domingo do Advento, 1 no dia 24
// (escolhido pelo admin: do começo ao fim do período escolhido)
export function progressoDoAdvento(epoca, hoje = hojeEmBrasilia()) {
    if (epoca.teste) return 0.4;
    const fim = epoca.escolhida ? epoca.ate : `${epoca.de.slice(0, 4)}-12-24`;
    const total = Math.max(1, diasEntre(epoca.de, fim));
    return Math.min(1, Math.max(0, diasEntre(epoca.de, hoje) / total));
}

function ceuDaEpoca(epoca, tema) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    svg.setAttribute('class', 'ceu-desenho');
    svg.innerHTML = tema.ceu({ progresso: epoca.id === 'advento' ? progressoDoAdvento(epoca) : 1 });
    const el = h('div', { class: 'ceu-epoca', 'aria-hidden': 'true' }, svg);
    if (tema.particula) el.append(particulas(tema.particula, tema.particula === 'brilho' ? 14 : 18));
    // Fora da tela (rolou para baixo), o céu para de mexer
    if ('IntersectionObserver' in window) {
        const olho = new IntersectionObserver(([e]) => {
            if (!el.isConnected) return olho.disconnect();
            el.classList.toggle('ceu-quieto', !e.isIntersecting);
        });
        olho.observe(el);
    }
    return el;
}

// Partículas: posição, tamanho, tempo e deriva sorteados uma vez; o CSS só
// mexe em transform/opacity. tela = abertura do dia (cai pela tela toda, uma vez)
const CONFETE = ['#C8322B', '#F2C14E', '#4F7CB8', '#3E8E5E', '#F2A7A1'];
function particulas(tipo, n, { tela = false } = {}) {
    const caixa = h('div', { class: tela ? 'abertura-epoca' : 'ceu-particulas', 'aria-hidden': 'true' });
    for (let i = 0; i < n; i++) {
        const p = h('span', { class: `particula particula-${tipo}` });
        const s = p.style;
        s.setProperty('--x', `${(Math.random() * 100).toFixed(1)}%`);
        s.setProperty('--y', tela ? '0px' : `${Math.round(Math.random() * 200)}px`);
        s.setProperty('--t', `${(2 + Math.random() * 3).toFixed(1)}px`);
        s.setProperty('--o', (0.5 + Math.random() * 0.5).toFixed(2));
        s.setProperty('--dx', `${Math.round(Math.random() * 40 - 20)}px`);
        s.setProperty('--d', `${(tela ? 2.6 + Math.random() * 1.4 : tipo === 'brilho' ? 2.4 + Math.random() * 2 : 7 + Math.random() * 7).toFixed(1)}s`);
        s.setProperty('--a', `${(tela ? Math.random() * 1.2 : -Math.random() * 12).toFixed(2)}s`);
        if (tipo === 'confete') s.setProperty('--c', CONFETE[i % CONFETE.length]);
        caixa.append(p);
    }
    return caixa;
}

// --- Abertura do dia ---------------------------------------------------------------

function abertura(tipo, ceu) {
    if (tipo === 'sol') {
        // Páscoa: o sol nasce de trás do túmulo (só se o céu está na tela)
        ceu?.classList.add('ceu-nascendo');
        return;
    }
    const camada = particulas(tipo, 40, { tela: true });
    document.body.append(camada);
    setTimeout(() => camada.remove(), 5500);
}

// --- Neve na barra de abas -----------------------------------------------------------

function neveNaBarra() {
    // Montinhos irregulares (sempre os mesmos), esticados na largura da barra
    let d = 'M0 9';
    const alturas = [3, 1.5, 4, 2, 3.5, 1, 2.5, 4.2, 2, 3, 1.4, 3.8, 2.2, 3, 1.8, 4, 2.6, 1.2, 3.4, 2, 3.6, 1.6, 3, 2.4, 3.8];
    alturas.forEach((a, i) => { d += ` Q${i * 12 + 6} ${a} ${i * 12 + 12} ${7 + (i % 3)}`; });
    d += ' L300 14 L0 14 Z';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 14');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = `<path d="${d}"/>`;
    return h('div', { class: 'neve-barra', 'aria-hidden': 'true' }, svg);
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

// A escolha da igreja mudou (o admin salvou, ou chegou do banco): refaz os
// enfeites da tela aberta, sem redesenhar a tela
export function atualizarEnfeites() {
    if (!telaAtual?.isConnected) return;
    telaAtual.querySelectorAll('.ceu-epoca, .neve-barra, .mascote').forEach((el) => el.remove());
    telaAtual.classList.remove('com-ceu');
    enfeitar(telaAtual, rotaAtual);
}
