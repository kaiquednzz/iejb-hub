// Histórias dos eventos (I3): os círculos do Início abrem uma tela cheia, uma
// história por evento, como nas redes sociais. Toque à direita avança, à
// esquerda volta, segurar pausa, arrastar para baixo (ou Esc) fecha. Avança
// sozinha a cada 7 s, menos para quem pediu para reduzir movimento.
import { h, icone } from './dom.js';
import { partesDaData, rotuloDoDia, formatarHorario } from './datas.js';
import { urlDaImagem } from './eventos.js';

const DURACAO = 7000;

export function abrirHistorias(eventos, inicio = 0, { aoVerDetalhes } = {}) {
    if (!eventos.length) return;
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const voltarPara = document.activeElement;
    let atual = Math.min(Math.max(inicio, 0), eventos.length - 1);

    const barras = h('div', { class: 'historia-barras', 'aria-hidden': 'true' },
        eventos.map(() => h('span', { class: 'historia-barra' }, h('i'))));
    const palco = h('div', { class: 'historia-palco' });
    const fechar = h('button', { type: 'button', class: 'historia-fechar', 'aria-label': 'Fechar' }, icone('fechar'));
    const anterior = h('button', { type: 'button', class: 'historia-zona historia-zona-volta', 'aria-label': 'Evento anterior' });
    const proximo = h('button', { type: 'button', class: 'historia-zona historia-zona-vai', 'aria-label': 'Próximo evento' });
    const fundo = []; // o resto do app fica inerte enquanto a história está aberta (Tab não escapa)
    const raiz = h('div', { class: `historia${parado ? ' sem-movimento' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Eventos da igreja' },
        barras, fechar, palco, anterior, proximo);

    function desenhar() {
        const e = eventos[atual];
        const p = partesDaData(e.data);
        const imagem = urlDaImagem(e.imagem);
        const quando = e.data_fim ? `${rotuloDoDia(e.data)} a ${rotuloDoDia(e.data_fim)} · ${formatarHorario(e.horario)}` : `${rotuloDoDia(e.data)} · ${formatarHorario(e.horario)}`;
        const onde = e.local_nome ? `${e.local_nome}${e.local_cidade ? ` · ${e.local_cidade}` : ''}` : 'Na IEJB';
        [...barras.children].forEach((b, i) => {
            b.classList.toggle('feita', i < atual);
            b.classList.toggle('agora', i === atual);
            // reinicia a animação da barra atual
            const miolo = b.firstChild; miolo.style.animation = 'none'; void miolo.offsetWidth; miolo.style.animation = '';
        });
        const detalhes = h('button', { type: 'button', class: 'botao-principal botao-largo historia-ver' }, 'Ver detalhes');
        detalhes.addEventListener('click', () => { encerrar(); aoVerDetalhes?.(e); });
        palco.replaceChildren(...[
            imagem && h('img', { class: 'historia-fundo', src: imagem, alt: '', decoding: 'async' }),
            h('div', { class: 'historia-conteudo' },
                h('div', { class: 'historia-data', 'aria-hidden': 'true' }, h('b', null, p.dia), h('span', null, p.mes)),
                e.categoria && h('p', { class: 'historia-categoria' }, e.categoria),
                h('h2', { class: 'historia-titulo' }, e.situacao === 'agora' ? `${e.titulo}` : e.titulo),
                e.situacao === 'agora' && h('p', { class: 'historia-agora' }, 'Acontecendo agora'),
                h('ul', { class: 'historia-fatos' },
                    h('li', null, icone('calendario', 'icone icone-p'), quando),
                    h('li', null, icone('local', 'icone icone-p'), onde)),
                e.descricao && h('p', { class: 'historia-texto' }, e.descricao),
                detalhes)].filter(Boolean));
        raiz.setAttribute('aria-label', `Evento ${atual + 1} de ${eventos.length}: ${e.titulo}`);
        anterior.hidden = atual === 0;
    }

    function ir(delta) {
        const novo = atual + delta;
        if (novo < 0) return;
        if (novo >= eventos.length) return encerrar();
        atual = novo;
        desenhar();
    }

    function encerrar() {
        document.removeEventListener('keydown', teclas);
        raiz.classList.add('saindo');
        fundo.forEach((el) => { el.inert = false; });
        voltarPara?.focus?.(); // já: quem abrir uma folha em seguida guarda este foco, não o do botão que vai sumir
        setTimeout(() => { raiz.remove(); document.documentElement.classList.remove('historia-aberta'); }, 220);
    }
    const teclas = (ev) => {
        if (ev.key === 'Escape') encerrar();
        else if (ev.key === 'ArrowRight') ir(1);
        else if (ev.key === 'ArrowLeft') ir(-1);
    };

    // A barra atual termina: próxima história. Segurar pausa (CSS: .segurando).
    barras.addEventListener('animationend', () => ir(1));
    for (const zona of [anterior, proximo]) {
        let desde = 0;
        zona.addEventListener('pointerdown', () => { desde = Date.now(); raiz.classList.add('segurando'); });
        const soltar = () => raiz.classList.remove('segurando');
        zona.addEventListener('pointerup', soltar); zona.addEventListener('pointerleave', soltar); zona.addEventListener('pointercancel', soltar);
        // Teclado e leitor de tela clicam sem pointerdown (desde = 0): valem sempre; só o segurar-para-pausar não vale
        zona.addEventListener('click', () => { if (!desde || Date.now() - desde < 350) ir(zona === proximo ? 1 : -1); desde = 0; });
    }
    fechar.addEventListener('click', encerrar);
    // Arrastar para baixo fecha
    let y0 = null;
    raiz.addEventListener('touchstart', (ev) => { y0 = ev.touches[0].clientY; }, { passive: true });
    raiz.addEventListener('touchmove', (ev) => {
        if (y0 === null) return;
        const dy = ev.touches[0].clientY - y0;
        if (dy > 0) raiz.style.setProperty('--arrasto', `${dy}px`);
    }, { passive: true });
    raiz.addEventListener('touchend', () => {
        const dy = parseFloat(raiz.style.getPropertyValue('--arrasto')) || 0;
        raiz.style.removeProperty('--arrasto'); y0 = null;
        if (dy > 110) encerrar();
    });

    document.documentElement.classList.add('historia-aberta');
    for (const el of document.body.children) { if (!el.inert) { el.inert = true; fundo.push(el); } }
    document.body.append(raiz);
    document.addEventListener('keydown', teclas);
    desenhar();
    fechar.focus();
}
