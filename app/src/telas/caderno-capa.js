// A capa do Caderno do Louvor (D91, D130): o caderno fechado em 3D que fica
// nos Repertórios e o desenho da capa, que o caderno aberto também usa.
// Mora fora de caderno.js porque os Repertórios estão no JS de entrada e o
// caderno aberto é um pedaço à parte (main.js): a capa vem sempre, o resto
// só quando a pessoa abre o caderno.
import { h } from '../util/dom.js';
import { ouvirInclinacao } from '../util/inclinacao.js';

// Abrir o caderno já num culto (resultado de busca nos Repertórios)
export const CHAVE_ABRIR_EM = 'iejb-caderno-abrir-em';
export function abrirCadernoNoCulto(cultoId) {
    try { sessionStorage.setItem(CHAVE_ABRIR_EM, cultoId); } catch { /* sem sessionStorage: abre no começo */ }
    location.hash = '#/caderno';
}

// O caderno fechado nos Repertórios (D130): um livro de verdade, em 3D e
// grande. Capa, lombada, a grossura das folhas e a contracapa são faces de
// uma caixa; só transform muda, então roda leve até em celular básico.
// Arrastar de lado gira o livro (lombada, contracapa); tocar abre. Quando
// ele aparece na tela, a capa levanta um pouco, chamando para abrir
// (duas vezes, depois para quieto). Inclinar o celular mexe o livro (D131).
export function cadernoFechado() {
    const ano = new Date().getFullYear();
    const livro = h('span', { class: 'fechado-livro', 'aria-hidden': 'true' },
        h('span', { class: 'livro-face livro-verso' },
            h('span', { class: 'capa-costura' }),
            h('span', { class: 'verso-texto' },
                h('span', { class: 'verso-ano' }, ano),
                'Cada culto que passou,', h('br'), 'página por página.'),
            h('img', { class: 'capa-marca', src: '/simbolo-fogo-iejb.png', alt: '', width: 77, height: 152, decoding: 'async' })),
        h('span', { class: 'livro-face livro-lombada' }, h('span', null, `Caderno do Louvor · ${ano}`)),
        h('span', { class: 'livro-face livro-folhas livro-folhas-dir' }),
        h('span', { class: 'livro-face livro-folhas livro-folhas-cima' }),
        h('span', { class: 'livro-face livro-folhas livro-folhas-baixo' }),
        h('span', { class: 'livro-face livro-miolo' }, h('span', { class: 'miolo-texto' }, `Caderno de ${ano}`)),
        h('span', { class: 'livro-face fechado-capa' }, capaDesenhada(ano)),
        h('span', { class: 'caderno-fita' }));
    // Por fora do livro, a inclinação do celular (D131); por dentro, o giro do dedo
    const inclina = h('span', { class: 'fechado-inclina' }, livro);
    // O nome vem do conteúdo (sem aria-label): o leitor de tela ouve o mesmo
    // "Toque para abrir" que aparece, e o desenho da capa fica de fora
    const link = h('a', { class: 'caderno-fechado', href: '#/caderno', draggable: 'false' },
        h('span', { class: 'sr-only' }, 'Abrir o Caderno do Louvor. '),
        h('span', { class: 'fechado-palco' }, inclina),
        h('span', { class: 'fechado-dica' },
            h('span', { class: 'dica-dedo', 'aria-hidden': 'true' }), 'Toque para abrir',
            h('span', { class: 'dica-girar' }, ' · arraste para girar')));
    const sensor = ouvirInclinacao(link, (x, y) => {
        inclina.style.setProperty('--incl-y', `${(x * 22).toFixed(2)}deg`);
        inclina.style.setProperty('--incl-x', `${(-y * 16).toFixed(2)}deg`);
    });
    sensor.retomar();
    girarComODedo(link, livro, sensor);
    convidar(link);
    return link;
}

// Arrastar de lado gira o livro; ao soltar ele para de frente ou de costas
// (o que estiver mais perto), com a mola. De costas, tocar vira de frente.
function girarComODedo(link, livro, sensor) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let toque = null;
    let angulo = 0;
    let girou = false;
    const pose = () => livro.style.setProperty('--giro', `${angulo}deg`);
    link.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        toque = { x: e.clientX, y: e.clientY, id: e.pointerId, base: angulo, ativo: false };
        girou = false;
    });
    link.addEventListener('pointermove', (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        const dx = e.clientX - toque.x;
        if (!toque.ativo) {
            if (Math.abs(e.clientY - toque.y) > 12) { toque = null; return; }   // é a tela rolando
            if (Math.abs(dx) < 8) return;
            toque.ativo = true;
            girou = true;
            link.setPointerCapture(e.pointerId);
            livro.classList.add('girando');
        }
        angulo = toque.base + dx * 0.7;
        pose();
    });
    const soltar = (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        const t = toque;
        toque = null;
        if (!t.ativo) return;
        livro.classList.remove('girando');
        angulo = Math.round(angulo / 180) * 180;
        pose();
        // iPhone: quem brincou de girar ganha o pedido do sensor (precisa de um toque)
        sensor.pedir();
    };
    link.addEventListener('pointerup', soltar);
    link.addEventListener('pointercancel', soltar);
    // Link e imagem não podem virar "arrastar e soltar" do navegador
    link.addEventListener('dragstart', (e) => e.preventDefault());
    link.addEventListener('click', (e) => {
        if (girou) { e.preventDefault(); girou = false; return; }
        if (Math.abs(Math.round(angulo / 180)) % 2 === 1) { e.preventDefault(); angulo += 180; pose(); }
    });
}

function convidar(link) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    let vezes = 0;
    let espera = null;
    const chamar = () => {
        if (!link.isConnected) { obs.disconnect(); return; }
        link.classList.remove('convidando');
        void link.offsetWidth;   // recomeça a animação
        link.classList.add('convidando');
        if (++vezes >= 2) obs.disconnect();
        else espera = setTimeout(chamar, 6000);
    };
    const obs = new IntersectionObserver(([e]) => {
        clearTimeout(espera);
        if (e.isIntersecting && vezes < 2) espera = setTimeout(chamar, 900);
    }, { threshold: 0.5 });
    obs.observe(link);
}

export function capaDesenhada(ano) {
    return [
        h('span', { class: 'capa-costura' }),
        h('span', { class: 'capa-etiqueta' },
            h('span', { class: 'capa-nome' }, 'Caderno', h('br'), 'do Louvor'),
            h('span', { class: 'capa-ano' }, ano)),
        // A chama da IEJB em baixo-relevo
        h('img', { class: 'capa-marca', src: '/simbolo-fogo-iejb.png', alt: '', width: 77, height: 152, decoding: 'async' }),
        h('span', { class: 'capa-elastico' }),
    ];
}
