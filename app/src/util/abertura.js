import { tocarNaAbertura } from './som.js';

// Abertura (D51, redesenhada em D179): a logo se monta no index.html enquanto
// o app carrega. Ela sai quando as duas coisas acontecem: a primeira tela está
// pronta E a animação terminou (cortar no meio fica feio). Se o app demorar,
// ela espera o app; se o app for rápido, espera a animação. Nunca as duas
// somadas. Um toque pula a animação.
const DURACAO_MS = 4100;           // animação (~3,7s) + um respiro com a logo inteira
const DURACAO_SEM_MOVIMENTO_MS = 900;
const CHAMA_ACENDE_MS = 1700;

let pulou = false;
let saida = null; // temporizador da saída, quando o app já está pronto
let saindo = false;

const elemento = document.getElementById('abertura');
if (elemento) {
    // Som junto com a chama, quando o celular permite (ver som.js)
    tocarNaAbertura(CHAMA_ACENDE_MS);
    elemento.addEventListener('pointerdown', () => {
        pulou = true;
        for (const anim of elemento.getAnimations({ subtree: true })) anim.finish();
        if (saida && !saindo) { clearTimeout(saida); sair(elemento); }
    });
}

export function fecharAbertura() {
    const abertura = document.getElementById('abertura');
    if (!abertura || saida) return;
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const falta = pulou ? 0 : (semMovimento ? DURACAO_SEM_MOVIMENTO_MS : DURACAO_MS) - performance.now();
    saida = setTimeout(() => sair(abertura), Math.max(0, falta));
}

function sair(abertura) {
    saindo = true;
    const marca = abertura.querySelector('.marca-iejb');
    const destino = document.querySelector('#app [data-destino-abertura]');
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Nas boas-vindas a mesma logo sobe até o lugar dela na tela
    if (destino && marca && !semMovimento) {
        const de = marca.getBoundingClientRect();
        const para = destino.getBoundingClientRect();
        const x = para.left + para.width / 2 - (de.left + de.width / 2);
        const y = para.top + para.height / 2 - (de.top + de.height / 2);
        destino.style.visibility = 'hidden';
        abertura.classList.add('levando');
        const fim = () => { destino.style.visibility = ''; abertura.remove(); };
        marca.animate(
            [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(${para.width / de.width})` }],
            { duration: 650, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' },
        ).onfinish = fim;
        setTimeout(fim, 1200); // se o onfinish não vier (aba em segundo plano)
        return;
    }

    abertura.classList.add('saindo');
    abertura.addEventListener('transitionend', (e) => { if (e.propertyName === 'opacity') abertura.remove(); });
    setTimeout(() => abertura.remove(), 1100); // se o transitionend não vier
}
