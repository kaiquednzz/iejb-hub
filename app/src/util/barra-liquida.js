// Barra de abas como a do Instagram no iOS 26 (D172).
//
// Estudado quadro a quadro numa gravação de tela (60 fps):
//   apertar   o ícone tocado acende na hora e a barra inteira cresce ~2,5%
//             (a pílula ainda não sai do lugar)
//   soltar    a pílula viaja até a aba com mola (sobra pequena), esticando no
//             sentido do movimento e afinando na altura; a barra volta
//   arrastar  a pílula vira uma lente maior e mais clara que segue o dedo 1:1;
//             os ícones NÃO mudam enquanto o dedo corre; nas pontas a lente
//             resiste (rubber band) e a barra estica para o lado do dedo
//   largar    a lente encolhe de volta em pílula sobre a aba mais perto do
//             ponto para onde o dedo ia (projeção da velocidade) e abre a tela
//
// A pílula anda NA HORA do toque, sem esperar a troca de tela (que pode
// aguardar os dados, D171). A barra é recriada a cada tela; o voo em andamento
// fica guardado aqui (`voo`) e a barra nova continua a mesma animação no mesmo
// relógio (startTime), então não há salto quando a tela troca no meio do voo.

const FOLGA_DO_TOQUE = 8;      // px até virar arrasto (menos é toque)
const CRESCER_AO_APERTAR = 1.025;
const LENTE = { x: 1.18, y: 1.14 };   // tamanho da lente sob o dedo
const ESTICAR_MAX = 0.32;      // quanto a pílula estica no voo (por aba percorrida, com teto)
const ELASTICO = 0.55;         // constante do rubber band (iOS)
const DESACELERAR = 0.99;      // projeção do gesto (0.998 = rolagem; 0.99 = mais curto)

const menosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

// Mola amortecida (resposta em s, amortecimento < 1 tem sobra) → curva linear() do CSS
function mola(amortecimento, resposta) {
    const w = (2 * Math.PI) / resposta;
    const wd = w * Math.sqrt(1 - amortecimento ** 2);
    const x = (t) => 1 - Math.exp(-amortecimento * w * t) * (Math.cos(wd * t) + (amortecimento * w / wd) * Math.sin(wd * t));
    let fim = resposta;
    while (fim < 3 && Math.abs(1 - x(fim)) + Math.abs(x(fim + 0.016) - x(fim)) > 0.001) fim += 0.01;
    const pontos = [];
    for (let i = 0; i <= 48; i++) pontos.push(+x((fim * i) / 48).toFixed(4));
    pontos[48] = 1;
    return { easing: `linear(${pontos.join(', ')})`, duracao: Math.round(fim * 1000) };
}
const VOO = mola(0.78, 0.36);      // pílula entre abas: rápida, uma sobra pequena
const ASSENTAR = mola(0.72, 0.42); // lente que encolhe e assenta ao largar
const VOLTAR_BARRA = mola(0.6, 0.34); // a barra que volta ao tamanho

// Rubber band do iOS: quanto mais além da borda, menos acompanha
const elastico = (alem, tamanho) => (alem * tamanho * ELASTICO) / (tamanho + ELASTICO * Math.abs(alem));

// Projeção do iOS: onde o gesto pararia com essa velocidade (px/s)
const projetar = (v) => ((v / 1000) * DESACELERAR) / (1 - DESACELERAR);

// Voo em andamento (sobrevive à troca de tela)
let voo = null;

export function ligarBarraLiquida(nav) {
    const abas = [...nav.querySelectorAll('.aba')];
    const pilula = nav.querySelector('.aba-gota');
    if (!pilula || abas.length < 2) return;
    const indiceDe = (aba) => abas.indexOf(aba);
    const indiceAtual = () => Number(nav.style.getPropertyValue('--i')) || 0;
    const larguraDaAba = () => (nav.clientWidth - 12) / abas.length;

    // Barra nova no meio de um voo: continua do mesmo ponto, no mesmo relógio
    if (voo && voo.para === indiceAtual() && document.timeline.currentTime - voo.inicio < voo.duracao) animarPilula(voo);

    let toque = null;      // { id, x0, t0, aba, arrastando, amostras, x }
    let ignorarClique = false;

    nav.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || toque) return;
        const aba = e.target.closest('.aba');
        if (!aba) return;
        toque = { id: e.pointerId, x0: e.clientX, aba, arrastando: false, amostras: [[e.timeStamp, e.clientX]], x: e.clientX };
        aba.classList.add('tocada');          // acende na hora (antes de soltar)
        if (!menosMovimento()) nav.classList.add('apertada');
    });

    nav.addEventListener('pointermove', (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        toque.x = e.clientX;
        toque.amostras.push([e.timeStamp, e.clientX]);
        if (toque.amostras.length > 6) toque.amostras.shift();
        if (!toque.arrastando && Math.abs(e.clientX - toque.x0) > FOLGA_DO_TOQUE) {
            toque.arrastando = true;
            nav.setPointerCapture(e.pointerId);
            toque.aba.classList.remove('tocada');   // arrastando, os ícones não mudam
            pilula.getAnimations().forEach((a) => a.cancel());
            voo = null;
            nav.classList.add('arrastando');
        }
        if (toque.arrastando) seguirDedo(e.clientX);
    });

    const terminar = (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        const t = toque;
        toque = null;
        t.aba.classList.remove('tocada');
        if (!t.arrastando) {
            // Toque simples: o clique (o link) faz o resto; a barra só volta
            soltarBarra();
            return;
        }
        ignorarClique = true;   // o "click" que o navegador manda depois do arrasto não é escolha
        setTimeout(() => { ignorarClique = false; }, 0);
        if (e.type === 'pointercancel') { assentar(indiceAtual()); return; }
        // Velocidade do fim do gesto, para escolher a aba como o iOS (para onde ia)
        const [ta, xa] = t.amostras[0];
        const [tb, xb] = t.amostras[t.amostras.length - 1];
        const v = tb > ta ? ((xb - xa) / (tb - ta)) * 1000 : 0;
        const caixa = nav.getBoundingClientRect();
        const centro = t.x + projetar(v) - caixa.left - 6;
        const destino = limitar(Math.floor(centro / larguraDaAba()), 0, abas.length - 1);
        assentar(destino);
        if (location.hash !== abas[destino].getAttribute('href')) ir(destino);
    };
    // Link arrastado vira "arrastar e soltar" do navegador e cancela o gesto
    nav.addEventListener('dragstart', (e) => e.preventDefault());
    nav.addEventListener('pointerup', terminar);
    nav.addEventListener('pointercancel', terminar);

    nav.addEventListener('click', (e) => {
        const aba = e.target.closest('.aba');
        if (!aba) return;
        if (ignorarClique) { e.preventDefault(); return; }
        // Tocar na aba da tela em que já está: volta ao topo (como no iOS)
        if (location.hash === aba.getAttribute('href')) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: menosMovimento() ? 'auto' : 'smooth' });
            soltarBarra();
            return;
        }
        voar(indiceAtual(), indiceDe(aba));   // a pílula sai agora; o link troca a tela
        soltarBarra();
    });

    // --- Movimentos -----------------------------------------------------------
    function marcar(i) {
        nav.style.setProperty('--i', i);
        abas.forEach((a, k) => a.toggleAttribute('data-escolhida', k === i));
        // a aba de antes apaga quando a pílula sai, como no Instagram
        abas.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }

    function voar(de, para) {
        if (de === para && !nav.hasAttribute('data-sem-aba')) return;
        // Vindo de uma tela fora das abas não há de onde voar: a pílula surge no lugar
        const surgir = nav.hasAttribute('data-sem-aba');
        nav.removeAttribute('data-sem-aba');
        const desloc = surgir ? 0 : (de - para) * larguraDaAba();
        marcar(para);
        if (surgir) {
            voo = { para, desloc: 0, escala: [0.6, 0.6], esticar: 0, inicio: document.timeline.currentTime, ...VOO };
            animarPilula(voo);
            return;
        }
        voo = {
            para, desloc, escala: [1, 1],
            esticar: menosMovimento() ? 0 : Math.min(ESTICAR_MAX, 0.12 + 0.1 * Math.abs(de - para)),
            inicio: document.timeline.currentTime, ...VOO,
        };
        animarPilula(voo);
    }

    // A lente (no ponto em que o dedo a deixou) encolhe e vai para a aba
    function assentar(para) {
        nav.removeAttribute('data-sem-aba');
        const atual = pilula.style.translate ? parseFloat(pilula.style.translate) : 0;
        const desloc = atual + (indiceAtual() - para) * larguraDaAba();
        const [ex, ey] = (pilula.style.scale || '1 1').split(' ').map(Number);
        pilula.style.translate = '';
        pilula.style.scale = '';
        nav.classList.remove('arrastando');
        marcar(para);
        voo = { para, desloc, escala: [ex || 1, ey || ex || 1], esticar: 0, inicio: document.timeline.currentTime, ...ASSENTAR };
        animarPilula(voo);
        soltarBarra();
    }

    function animarPilula(v) {
        pilula.getAnimations().forEach((a) => a.cancel());
        if (menosMovimento()) return;   // sem movimento: a pílula só aparece na aba nova
        const anims = [];
        if (v.desloc) anims.push(pilula.animate([{ translate: `${v.desloc}px 0` }, { translate: '0 0' }], { duration: v.duracao, easing: v.easing }));
        const [ex, ey] = v.escala;
        const s = v.esticar;
        const quadros = s
            ? [{ scale: '1 1' }, { scale: `${1 + s} ${1 - s * 0.3}`, offset: 0.32 }, { scale: `${1 - s * 0.08} ${1 + s * 0.08}`, offset: 0.72 }, { scale: '1 1' }]
            : [{ scale: `${ex} ${ey}` }, { scale: '1 1' }];
        if (s || ex !== 1 || ey !== 1) anims.push(pilula.animate(quadros, { duration: v.duracao, easing: s ? 'cubic-bezier(0.25, 0.8, 0.35, 1)' : v.easing }));
        // Mesmo relógio da barra de antes (troca de tela no meio do voo)
        anims.forEach((a) => { a.startTime = v.inicio; });
        const ultima = anims[anims.length - 1];
        ultima?.finished.then(() => { if (voo === v) voo = null; }, () => {});
    }

    function seguirDedo(x) {
        const caixa = nav.getBoundingClientRect();
        const w = larguraDaAba();
        const base = 6 + indiceAtual() * w;           // onde a pílula mora
        let alvo = x - caixa.left - w / 2;            // lente centrada no dedo
        const min = 6;
        const max = caixa.width - 6 - w;
        // Nas pontas: a lente resiste (rubber band curto), achata um pouco e a
        // cápsula estufa para o lado do dedo, sem a lente sair dela
        let alem = 0;
        if (alvo < min) alem = elastico(alvo - min, w) * 0.4;
        if (alvo > max) alem = elastico(alvo - max, w) * 0.4;
        alvo = limitar(alvo, min, max) + alem;
        const achata = Math.min(0.14, (Math.abs(alem) / w) * 0.9);
        pilula.style.translate = `${alvo - base}px 0`;
        pilula.style.scale = menosMovimento() ? '' : `${LENTE.x - achata} ${LENTE.y + achata * 0.4}`;
        const folga = Math.abs(alem) + (w * (LENTE.x - achata - 1)) / 2;   // quanto a lente passa da aba
        nav.style.setProperty('--alem-esq', alem < 0 ? folga.toFixed(1) : 0);
        nav.style.setProperty('--alem-dir', alem > 0 ? folga.toFixed(1) : 0);
    }

    function soltarBarra() {
        nav.classList.remove('apertada');
        nav.style.setProperty('--alem-esq', 0);
        nav.style.setProperty('--alem-dir', 0);
    }

    function ir(i) {
        const href = abas[i].getAttribute('href');
        if (location.hash !== href) location.hash = href;
    }
}

// Valores usados no CSS (a barra que volta usa a mesma mola)
export const MOLA_DA_BARRA = VOLTAR_BARRA;
export { CRESCER_AO_APERTAR };
