// Pressionar e segurar com prévia (D187), como o menu de contexto do iPhone:
// segurar um culto da Escala ou um post do mural afunda o cartão de leve
// (avisa que algo vai acontecer), e aos ~0,45 s ele sobe ampliado no meio da
// tela, com o fundo desfocado e as ações embaixo. Tocar fora ou Esc devolve o
// cartão ao lugar. As ações são os próprios botões que já existem na tela
// (a prévia só toca neles): nenhuma regra nova, nada duplicado.
// Clique direito (computador) e a tecla de menu abrem direto.
import { h, icone } from './dom.js';
import { mola, menosMovimento, vibrar } from './movimento.js';

const SEGURAR = 450;      // ms até abrir
const FOLGA = 8;          // px: mexeu mais que isso, é rolagem
const AFUNDAR = 160;      // ms parado antes de o cartão começar a afundar
const SUBIR = mola(0.82, 0.42);
let aberta = null;

// el: o que se segura. opcoes() → { conteudo?: Node (o que aparece ampliado,
// padrão: uma cópia de el), acoes: [{ rotulo, icone, alvo?: botão, aoTocar?, perigo? }] }
export function ligarPrevia(el, opcoes) {
    el.dataset.previa = '';
    let espera = null;
    let aviso = null;
    let carga = null;
    let inicio = null;
    let abriu = false;

    const cancelar = () => {
        clearTimeout(espera);
        clearTimeout(aviso);
        espera = null;
        aviso = null;
        carga?.cancel();
        carga = null;
        inicio = null;
    };

    el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || aberta) return;
        inicio = [e.clientX, e.clientY];
        // O cartão afunda devagar enquanto segura: o aviso de que vai abrir.
        // Só começa depois de AFUNDAR ms parado: animar o cartão no instante do
        // toque pode tirar do carrossel de fotos o gesto de passar para o lado
        // (no iPhone, arrastar parou de passar as fotos depois da prévia).
        aviso = setTimeout(() => {
            aviso = null;
            if (inicio && !menosMovimento()) carga = el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.965)' }], { duration: SEGURAR - AFUNDAR, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' });
        }, AFUNDAR);
        espera = setTimeout(() => { abriu = performance.now(); cancelar(); abrir(el, opcoes(), false); }, SEGURAR);
    });
    // Rolou alguma coisa dentro do cartão (as fotos, por exemplo): não é segurar
    el.addEventListener('scroll', () => { if (espera) cancelar(); }, { capture: true, passive: true });
    el.addEventListener('pointermove', (e) => {
        if (inicio && Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > FOLGA) cancelar();
    });
    for (const fim of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(fim, () => { if (espera) cancelar(); });
    // o toque que abriu a prévia não vale como clique no cartão
    el.addEventListener('click', (e) => { if (abriu && performance.now() - abriu < 1500 && e.isTrusted) { e.preventDefault(); e.stopPropagation(); abriu = false; } }, true);
    // clique direito, tecla de menu e o "segurar" do próprio sistema
    el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (aberta) return;
        cancelar();
        // tecla de menu não tem posição; clique direito e o segurar do sistema têm
        abrir(el, opcoes(), !(e.clientX || e.clientY));
    });
}

function abrir(origem, { conteudo = null, acoes = [], aoMostrar = null }, peloTeclado) {
    vibrar(10);
    const copia = conteudo ?? origem.cloneNode(true);
    copia.removeAttribute?.('id');
    copia.querySelectorAll?.('[id]').forEach((n) => n.removeAttribute('id'));
    // A cópia é só para ver: nada nela é clicável nem recebe foco. Não usa
    // inert, para as fotos continuarem passando de lado com o dedo.
    copia.setAttribute('aria-hidden', 'true');
    copia.querySelectorAll?.('a, button, input, textarea, select, [tabindex]').forEach((n) => { n.tabIndex = -1; });
    const cartao = h('div', { class: 'segurar-cartao' }, copia);
    const menu = h('div', { class: 'segurar-menu', role: 'menu' }, acoes.filter(Boolean).map((a) => {
        const b = h('button', { type: 'button', role: 'menuitem', class: `segurar-acao${a.perigo ? ' perigo' : ''}` },
            h('span', null, a.rotulo), a.icone && icone(a.icone));
        b.addEventListener('click', () => fechar(() => (a.aoTocar ? a.aoTocar() : a.alvo?.click())));
        return b;
    }));
    const dialogo = h('dialog', { class: 'segurar', 'aria-label': 'Prévia' }, h('div', { class: 'segurar-palco' }, cartao, menu));
    // Soltar o dedo que abriu a prévia pode virar clique no que estiver embaixo
    // dele: só vale clique que começou com um toque novo aqui dentro
    let toqueNovo = false;
    dialogo.addEventListener('pointerdown', () => { toqueNovo = true; }, true);
    dialogo.addEventListener('click', (e) => { if (!toqueNovo && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } }, true);
    dialogo.addEventListener('click', (e) => { if (e.target === dialogo || e.target.classList.contains('segurar-palco')) fechar(); });
    dialogo.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
    document.body.append(dialogo);
    dialogo.showModal();
    // Pelo teclado, o foco vai no primeiro item (com o anel). No toque, fica no
    // menu sem anel: o anel no primeiro item parecia uma faixa vermelha solta.
    menu.tabIndex = -1;
    (peloTeclado ? menu.querySelector('button') : menu)?.focus({ preventScroll: true });
    aoMostrar?.(copia);
    aberta = dialogo;

    // a prévia sai do lugar do cartão e cresce até o meio (FLIP)
    const de = origem.getBoundingClientRect();
    const para = cartao.getBoundingClientRect();
    const noLugar = `translate(${(de.left - para.left).toFixed(1)}px, ${(de.top - para.top).toFixed(1)}px) scale(${(de.width / para.width).toFixed(4)}, ${(de.height / Math.max(para.height, 1)).toFixed(4)})`;
    origem.style.visibility = 'hidden';   // um cartão só na tela
    if (!menosMovimento()) {
        cartao.animate([{ transform: noLugar, opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: SUBIR.duracao, easing: SUBIR.easing });
        menu.animate([{ transform: 'scale(0.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 150, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
    }

    let fechando = false;
    function fechar(depois = null) {
        if (fechando) return;
        fechando = true;
        let feito = false;
        const terminar = () => {
            if (feito) return;
            feito = true;
            dialogo.close();
            dialogo.remove();
            origem.style.visibility = '';
            aberta = null;
            depois?.();
        };
        if (menosMovimento()) return terminar();
        dialogo.classList.add('saindo');
        const agora = cartao.getBoundingClientRect();
        const volta = origem.getBoundingClientRect();
        const lugar = `translate(${(volta.left - agora.left).toFixed(1)}px, ${(volta.top - agora.top).toFixed(1)}px) scale(${(volta.width / agora.width).toFixed(4)}, ${(volta.height / Math.max(agora.height, 1)).toFixed(4)})`;
        menu.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.92)' }], { duration: 160, fill: 'forwards' });
        cartao.animate([{ transform: getComputedStyle(cartao).transform === 'none' ? 'none' : getComputedStyle(cartao).transform }, { transform: lugar, opacity: depois ? 0.4 : 1 }],
            { duration: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }).finished.then(terminar, terminar);
        setTimeout(terminar, 420);
    }
}
