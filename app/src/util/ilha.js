// Aviso estilo Dynamic Island (D187): os avisos curtos ("Salvo", "Pedido
// aprovado") viram uma pílula escura no topo, que nasce pequena, cresce até
// caber o texto, e recolhe de volta antes de sumir. Trocar o texto com ela
// aberta só muda a largura (com mola). avisoFixo() segura a pílula aberta
// com um anel girando ("Salvando…") até alguém dizer pronto() ou erro().
//
// A largura anda por clip-path (o recorte abre do centro): nada de animar
// width. role=status: o leitor de tela lê sem roubar o foco. É um popover
// para ficar na camada de cima, acima de uma folha aberta.
import { h } from './dom.js';
import { mola, menosMovimento, desenharIcone } from './movimento.js';

const RECOLHIDA = 112;          // px: a pílula pequena (o "repouso" da ilha)
const ABRIR = mola(0.78, 0.46);
const TEMPO = 2600;             // ms na tela
let ilha = null;
let texto = null;
let icone = null;
let timer = null;
let fixo = false;
let saindo = null;

function montar() {
    if (ilha) return;
    const comPopover = typeof HTMLElement.prototype.showPopover === 'function';
    texto = h('span', { class: 'ilha-texto' });
    icone = h('span', { class: 'ilha-icone', 'aria-hidden': 'true' });
    ilha = h('div', { class: 'ilha', role: 'status', popover: comPopover ? 'manual' : null }, icone, texto);
    document.body.append(ilha);
}

const recorte = (w, larg, alt) => `inset(0px ${Math.max(0, (w - larg) / 2).toFixed(1)}px round ${alt / 2}px)`;

function mostrar(mensagem, tipo) {
    montar();
    clearTimeout(timer);
    const estavaAberta = ilha.classList.contains('aberta') && !saindo;
    saindo?.cancel();
    saindo = null;
    const larguraAntes = estavaAberta ? ilha.offsetWidth : RECOLHIDA;
    ilha.dataset.tipo = tipo;
    icone.replaceChildren(...iconeDo(tipo));
    texto.textContent = mensagem;
    if (ilha.popover) {
        // esconder e mostrar de novo põe a ilha acima da folha aberta mais recente
        if (ilha.matches(':popover-open') && !estavaAberta) ilha.hidePopover();
        if (!ilha.matches(':popover-open')) ilha.showPopover();
    }
    ilha.classList.add('aberta');
    if (tipo === 'pronto') desenharIcone(icone.querySelector('svg'), { duracao: 420, atraso: 80 });
    if (menosMovimento()) return;
    const w = ilha.offsetWidth;
    const alt = ilha.offsetHeight;
    ilha.getAnimations().forEach((a) => a.cancel());
    if (estavaAberta && larguraAntes > w) {
        // ficou menor: segura a largura antiga e fecha o recorte até a nova
        ilha.style.minWidth = `${larguraAntes}px`;
        const wv = ilha.offsetWidth;
        ilha.animate([{ clipPath: recorte(wv, wv, alt) }, { clipPath: recorte(wv, w, alt) }], { duration: ABRIR.duracao, easing: ABRIR.easing })
            .finished.then(() => { ilha.style.minWidth = ''; }, () => { ilha.style.minWidth = ''; });
    } else {
        ilha.animate(estavaAberta
            ? [{ clipPath: recorte(w, larguraAntes, alt) }, { clipPath: recorte(w, w, alt) }]
            : [{ clipPath: recorte(w, Math.min(RECOLHIDA, w), alt), transform: 'translateY(-10px) scale(0.92)', opacity: 0 },
                { clipPath: recorte(w, Math.min(RECOLHIDA, w), alt), transform: 'none', opacity: 1, offset: 0.25 },
                { clipPath: recorte(w, w, alt), transform: 'none', opacity: 1 }],
        { duration: ABRIR.duracao + (estavaAberta ? 0 : 140), easing: estavaAberta ? ABRIR.easing : 'cubic-bezier(0.25, 0.9, 0.3, 1.04)' });
    }
    // o texto chega um pouco depois da forma (não aparece espremido)
    for (const el of [texto, icone]) el.animate([{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 260, delay: estavaAberta ? 40 : 160, fill: 'backwards', easing: 'ease-out' });
}

function esconder() {
    if (!ilha?.classList.contains('aberta')) return;
    fixo = false;
    const fim = () => {
        ilha.classList.remove('aberta');
        saindo = null;
        if (ilha.popover && ilha.matches(':popover-open')) ilha.hidePopover();
    };
    if (menosMovimento()) return fim();
    const w = ilha.offsetWidth;
    const alt = ilha.offsetHeight;
    texto.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    icone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    saindo = ilha.animate([
        { clipPath: recorte(w, w, alt), transform: 'none', opacity: 1 },
        { clipPath: recorte(w, Math.min(RECOLHIDA, w), alt), transform: 'none', opacity: 1, offset: 0.6 },
        { clipPath: recorte(w, Math.min(RECOLHIDA, w), alt), transform: 'translateY(-8px) scale(0.94)', opacity: 0 },
    ], { duration: 420, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
    saindo.finished.then(() => { fim(); ilha.getAnimations({ subtree: true }).forEach((a) => a.cancel()); }, () => {});
}

function iconeDo(tipo) {
    const ns = 'http://www.w3.org/2000/svg';
    if (tipo !== 'esperando' && tipo !== 'pronto' && tipo !== 'erro') return [];
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const p = document.createElementNS(ns, tipo === 'esperando' ? 'circle' : 'path');
    if (tipo === 'esperando') Object.entries({ cx: 12, cy: 12, r: 8, pathLength: 1, class: 'ilha-anel' }).forEach(([k, v]) => p.setAttribute(k, v));
    else { p.setAttribute('d', tipo === 'pronto' ? 'M6 12.5l4 4L18 8.5' : 'M12 7v6M12 16.5v.1'); p.setAttribute('pathLength', '1'); }
    svg.append(p);
    return [svg];
}

// Aviso curto: aparece, fica 2,6 s e recolhe. Se havia um "Salvando…"
// aberto, este é o fim dele (a mesma pílula muda de texto).
export function avisarNaIlha(mensagem) {
    fixo = false;
    mostrar(mensagem, 'texto');
    timer = setTimeout(esconder, TEMPO);
}

// Aviso que fica: avisoFixo('Salvando…') → { texto(t), pronto(t), erro(t) }
export function avisoFixo(mensagem) {
    fixo = true;
    mostrar(mensagem, 'esperando');
    const vivo = () => fixo;
    return {
        texto: (t) => { if (vivo()) mostrar(t, 'esperando'); },
        pronto: (t = 'Pronto') => { fixo = false; mostrar(t, 'pronto'); timer = setTimeout(esconder, 1600); },
        erro: (t = 'Não deu certo') => { fixo = false; mostrar(t, 'erro'); timer = setTimeout(esconder, TEMPO); },
        fechar: esconder,
    };
}
