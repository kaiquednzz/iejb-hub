// Gota elástica da barra de abas (vidro líquido arrastável).
//
// Arrastar a barra leva a "gota" (a pílula da aba atual) junto com o dedo, e
// ao soltar ela se acomoda na aba mais próxima e abre essa tela. Tocar numa
// aba continua sendo um link comum: só vira arrasto depois de andar
// CONFIG.folgaDoToque px.
//
// Três partes, uma só mola:
//   geometria  caminho(): contorno SVG gerado por quadro a partir das duas
//              bordas (xl, xr). Todas as junções têm tangente horizontal, então
//              o contorno é contínuo (sem quinas) mesmo esticado.
//   física     cada borda é uma mola com tempo próprio: a que lidera segue o
//              dedo firme; a que vem atrás atrasa e estica o corpo (tensão).
//   óptica     a tensão e o "levantar" (--t, --lift) alimentam aro de luz,
//              sombra e brilho sob o dedo, que acompanham o contorno e
//              assentam junto com ele.
//
// Estados: idle → pressed → dragging → releasing → idle.
// Honesto sobre o material: é vidro por camadas, não refração (ver
// docs/ANALISE-MOTION-E-VIDRO.md). O loop de rAF só roda enquanto há movimento.

const CONFIG = {
    folgaDoToque: 6,        // px que o dedo anda antes de virar arrasto (menos que isso é toque)
    lider:      { rigidez: 520, amortecimento: 0.9 },   // borda que vai na frente: firme, quase sem sobra
    seguidora:  { rigidez: 190, amortecimento: 0.55 },  // borda que vem atrás: mole, é ela que estica
    solta:      { rigidez: 300, amortecimento: 0.62 },  // ao soltar: uma sobra pequena e só
    levantar:   { rigidez: 520, amortecimento: 0.8 },   // a gota "cresce" sob o dedo
    esticarMax: 1.85,       // largura máxima = esticarMax × largura da aba
    elasticoFora: 0.4,      // além da 1ª/última aba o dedo arrasta só esta fração...
    elasticoMax: 18,        // ...e nunca mais que isto (px)
    inerciaSolta: 0.12,     // s de velocidade que o dedo "empresta" à escolha da aba
    velMinSentido: 40,      // px/s para decidir qual borda lidera
    cintura: 3.2,           // px de aperto côncavo no meio do corpo, na tensão máxima
    afinaCauda: 0.16,       // quanto a ponta de trás afina na tensão máxima
    engordaProa: 0.05,      // quanto a ponta da frente engorda na tensão máxima
    crescerAoPressionar: 0.06,
    passoMax: 1 / 120,      // s; subpassos para a mola rígida não oscilar à toa
    quadroMax: 1 / 30,      // s; quadro maior que isto (aba em 2º plano) é cortado
    chegouPerto: 6,         // px: perto o bastante da aba destino para abrir a tela
    esperaMaxDaTela: 1500,  // ms: se a tela não trocar, devolve a gota à aba de antes
};

const NS = 'http://www.w3.org/2000/svg';
const KAPPA = 0.5523; // arco de quarto de círculo em Bézier cúbica
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
let contadorDeIds = 0;

// --- Geometria ---------------------------------------------------------------
// Cápsula entre as bordas xl e xr, centrada em cy. `sentido` (+1 direita, -1
// esquerda) diz qual ponta é a proa; t (0..1) é a tensão.
function caminho(xl, xr, cy, meiaAltura, sentido, t) {
    const atras = meiaAltura * (1 - CONFIG.afinaCauda * t);
    const frente = meiaAltura * (1 + CONFIG.engordaProa * t);
    const hl = sentido > 0 ? atras : frente;
    const hr = sentido > 0 ? frente : atras;
    const a = xl + hl;                       // onde acaba o arco esquerdo
    const b = Math.max(a, xr - hr);          // onde começa o arco direito
    const xm = (a + b) / 2;
    const hm = (hl + hr) / 2 - CONFIG.cintura * t;   // meia altura no meio (cintura)
    const m1 = (xm - a) / 2;
    const m2 = (b - xm) / 2;
    const k = KAPPA;
    const f = (n) => n.toFixed(2);
    return [
        `M${f(a)} ${f(cy + hl)}`,
        `C${f(a - k * hl)} ${f(cy + hl)} ${f(xl)} ${f(cy + k * hl)} ${f(xl)} ${f(cy)}`,
        `C${f(xl)} ${f(cy - k * hl)} ${f(a - k * hl)} ${f(cy - hl)} ${f(a)} ${f(cy - hl)}`,
        `C${f(a + m1)} ${f(cy - hl)} ${f(xm - m1)} ${f(cy - hm)} ${f(xm)} ${f(cy - hm)}`,
        `C${f(xm + m2)} ${f(cy - hm)} ${f(b - m2)} ${f(cy - hr)} ${f(b)} ${f(cy - hr)}`,
        `C${f(b + k * hr)} ${f(cy - hr)} ${f(xr)} ${f(cy - k * hr)} ${f(xr)} ${f(cy)}`,
        `C${f(xr)} ${f(cy + k * hr)} ${f(b + k * hr)} ${f(cy + hr)} ${f(b)} ${f(cy + hr)}`,
        `C${f(xm + m2)} ${f(cy + hr)} ${f(b - m2)} ${f(cy + hm)} ${f(xm)} ${f(cy + hm)}`,
        `C${f(xm - m1)} ${f(cy + hm)} ${f(a + m1)} ${f(cy + hl)} ${f(a)} ${f(cy + hl)}Z`,
    ].join('');
}

// --- Física ------------------------------------------------------------------
const mola = (m, alvo, { rigidez, amortecimento }, dt) => {
    const atrito = 2 * amortecimento * Math.sqrt(rigidez);
    m.v += ((alvo - m.x) * rigidez - m.v * atrito) * dt;
    m.x += m.v * dt;
};
const parou = (m, alvo, folga = 0.2, vel = 4) => Math.abs(m.x - alvo) < folga && Math.abs(m.v) < vel;

// --- Material (SVG) ----------------------------------------------------------
function criarCamada() {
    const id = `gota-${++contadorDeIds}`;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'gota-arrasto');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
        <defs>
            <linearGradient id="${id}-luz" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" class="gota-luz-topo"/><stop offset="0.55" class="gota-luz-fim"/>
            </linearGradient>
            <linearGradient id="${id}-aro" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" class="gota-aro-topo"/><stop offset="1" class="gota-aro-base"/>
            </linearGradient>
            <radialGradient id="${id}-dedo" gradientUnits="userSpaceOnUse" r="48">
                <stop offset="0" class="gota-dedo-centro"/><stop offset="1" class="gota-dedo-borda"/>
            </radialGradient>
        </defs>
        <path class="gota-corpo"/>
        <path class="gota-luz" fill="url(#${id}-luz)"/>
        <path class="gota-dedo" fill="url(#${id}-dedo)"/>
        <path class="gota-aro" stroke="url(#${id}-aro)"/>`;
    const [corpo, luz, dedo, aro] = svg.querySelectorAll('path');
    return { svg, caminhos: [corpo, luz, dedo, aro], brilhoDoDedo: svg.querySelector('radialGradient') };
}

export function ligarGotaElastica(nav) {
    let estado = 'idle';
    let camada = null;
    let raf = 0;
    let quadroAnterior = 0;
    let arrastou = false;       // o toque virou arrasto: o clique que vem depois é descartado
    let esperaDaTela = 0;

    // Medidas do toque atual (coordenadas locais da nav, imunes a zoom do html)
    let g = null;
    let toque = null;           // { id, x0, x }
    const bordaE = { x: 0, v: 0 };
    const bordaD = { x: 0, v: 0 };
    const levantar = { x: 0, v: 0 };
    let alvoLevantar = 0;
    let centroDedo = 0;         // alvo do centro enquanto arrasta (já com elástico)
    let centroAnterior = 0;
    let velCentro = 0;          // px/s, suavizada
    let sentido = 1;
    let destino = -1;
    let navegou = false;
    let ultimoMovimento = 0;

    const reduzir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    function medir() {
        const abas = [...nav.querySelectorAll('a.aba')];
        const atual = abas.findIndex((a) => a.getAttribute('aria-current') === 'page');
        if (atual < 0 || abas.length < 2) return null;
        const caixa = nav.getBoundingClientRect();
        const escala = caixa.width ? nav.offsetWidth / caixa.width : 1;
        const retas = abas.map((a) => ({ e: a.offsetLeft, d: a.offsetLeft + a.offsetWidth, c: a.offsetLeft + a.offsetWidth / 2, topo: a.offsetTop, alto: a.offsetHeight }));
        const r = retas[atual];
        return { abas, atual, retas, caixa, escala, w0: r.d - r.e, cy: r.topo + r.alto / 2, h0: r.alto,
            primeiro: retas[0].c, ultimo: retas.at(-1).c, larguraNav: nav.offsetWidth, alturaNav: nav.offsetHeight };
    }
    const local = (e) => (e.clientX - g.caixa.left) * g.escala;

    function abaSob(x) {
        let melhor = 0;
        g.retas.forEach((r, i) => { if (Math.abs(x - r.c) < Math.abs(x - g.retas[melhor].c)) melhor = i; });
        return melhor;
    }

    function mostrar() {
        if (!camada) { camada = criarCamada(); nav.append(camada.svg); }
        camada.svg.setAttribute('viewBox', `0 0 ${g.larguraNav} ${g.alturaNav}`);
        camada.svg.style.display = 'block';
        const r = g.retas[g.atual];
        bordaE.x = r.e; bordaE.v = 0;
        bordaD.x = r.d; bordaD.v = 0;
        levantar.x = 0; levantar.v = 0;
        centroDedo = centroAnterior = r.c;
        velCentro = 0;
        nav.classList.add('arrastando');
        marcarSob(g.atual);
    }
    let marcada = -1;
    function marcarSob(i) {
        if (i === marcada) return;
        g.abas[marcada]?.classList.remove('na-gota');
        g.abas[i].classList.add('na-gota');
        marcada = i;
    }
    function esconder() {
        clearTimeout(esperaDaTela);
        if (camada) camada.svg.style.display = 'none';
        nav.classList.remove('arrastando');
        g?.abas.forEach((a) => a.classList.remove('na-gota'));
        marcada = -1;
    }

    function desenhar() {
        const w0 = g.w0;
        const e = bordaE.x - 2.5 * levantar.x;
        const d = bordaD.x + 2.5 * levantar.x;
        const w = Math.max(d - e, w0 * 0.9);
        const t = limitar((w - w0) / (w0 * (CONFIG.esticarMax - 1)), 0, 1);
        // Volume quase constante: esticar afina, comprimir engorda (limitado)
        const meia = (g.h0 / 2) * (1 + CONFIG.crescerAoPressionar * levantar.x) * limitar(Math.sqrt(w0 / w), 0.88, 1.03);
        const forma = caminho(e, d, g.cy, meia, sentido, t);
        for (const p of camada.caminhos) p.setAttribute('d', forma);
        const centro = (e + d) / 2;
        camada.brilhoDoDedo.setAttribute('cx', limitar(centroDedo, e, d).toFixed(1));
        camada.brilhoDoDedo.setAttribute('cy', g.cy.toFixed(1));
        const s = camada.svg.style;
        s.setProperty('--t', t.toFixed(3));
        s.setProperty('--lift', limitar(levantar.x, 0, 1.2).toFixed(3));
        marcarSob(abaSob(centro));
    }

    function quadro(agora) {
        raf = 0;
        if (!nav.isConnected || !g) { estado = 'idle'; return; }
        const dt = Math.min((agora - quadroAnterior) / 1000 || 1 / 60, CONFIG.quadroMax);
        quadroAnterior = agora;

        if (estado === 'dragging') {
            // velocidade do alvo, suavizada, decide qual borda lidera
            velCentro += ((centroDedo - centroAnterior) / dt - velCentro) * 0.25;
            centroAnterior = centroDedo;
            if (velCentro > CONFIG.velMinSentido) sentido = 1;
            else if (velCentro < -CONFIG.velMinSentido) sentido = -1;
        }

        let alvoE; let alvoD; let molaE; let molaD;
        if (estado === 'releasing') {
            const r = g.retas[destino];
            alvoE = r.e; alvoD = r.d; molaE = molaD = CONFIG.solta;
        } else {
            alvoE = centroDedo - g.w0 / 2; alvoD = centroDedo + g.w0 / 2;
            molaE = sentido > 0 ? CONFIG.seguidora : CONFIG.lider;
            molaD = sentido > 0 ? CONFIG.lider : CONFIG.seguidora;
        }
        for (let resto = dt; resto > 0; resto -= CONFIG.passoMax) {
            const passo = Math.min(resto, CONFIG.passoMax);
            mola(bordaE, alvoE, molaE, passo);
            mola(bordaD, alvoD, molaD, passo);
            mola(levantar, alvoLevantar, CONFIG.levantar, passo);
        }
        // A cauda nunca se afasta além do limite de esticar
        const limite = g.w0 * CONFIG.esticarMax;
        if (bordaD.x - bordaE.x > limite) {
            if (sentido > 0) bordaE.x = bordaD.x - limite; else bordaD.x = bordaE.x + limite;
        }
        desenhar();

        const assentou = parou(bordaE, alvoE) && parou(bordaD, alvoD) && parou(levantar, alvoLevantar, 0.01, 0.05);
        if (estado === 'releasing') {
            const r = g.retas[destino];
            if (destino !== g.atual && !navegou && Math.abs((bordaE.x + bordaD.x) / 2 - r.c) < CONFIG.chegouPerto) abrirTela();
            if (assentou) { terminar(); return; }
        } else if (assentou) {
            // Dedo parado (apertado ou segurando): nada se move, o loop descansa
            // até o próximo movimento. Sem isto ele rodaria enquanto o dedo ficasse ali.
            velCentro = 0;
            return;
        }
        raf = requestAnimationFrame(quadro);
    }
    const ligarLoop = () => {
        if (raf) return;
        centroAnterior = centroDedo; // recomeço: sem pico de velocidade do intervalo parado
        quadroAnterior = performance.now();
        raf = requestAnimationFrame(quadro);
    };

    function abrirTela() {
        navegou = true;
        // A gota já chegou: sem a transição de tela, que a animaria de novo
        document.documentElement.dataset.semTransicao = '1';
        location.hash = g.abas[destino].getAttribute('href');
        // Se a tela não trocar (rota recusada), devolve a gota onde estava
        esperaDaTela = setTimeout(() => { if (nav.isConnected) { navegou = false; esconder(); } }, CONFIG.esperaMaxDaTela);
    }

    function terminar() {
        estado = 'idle';
        // Abriu outra tela: a gota fica à vista até a barra nova (com a gota
        // estática no mesmo lugar) tomar o lugar desta
        if (navegou) return;
        esconder();
    }

    function soltar(cancelado = false) {
        // Dedo parado antes de soltar não empurra nada
        if (performance.now() - ultimoMovimento > 80) velCentro = 0;
        // A velocidade do dedo "empurra" a escolha: um arremesso curto já vale a aba do lado.
        // Gesto cancelado (sistema tomou o toque) não escolhe nada: volta para a aba de origem.
        const projetado = (bordaE.x + bordaD.x) / 2 + limitar(velCentro, -1500, 1500) * CONFIG.inerciaSolta;
        destino = cancelado ? g.atual : abaSob(projetado);
        alvoLevantar = 0;
        estado = 'releasing';
        ligarLoop();
    }

    // --- Entrada ---------------------------------------------------------------
    nav.addEventListener('pointerdown', (e) => {
        if (estado !== 'idle' || (e.pointerType === 'mouse' && e.button !== 0) || reduzir()) return;
        g = medir();
        if (!g) return;
        arrastou = false; navegou = false; destino = -1;
        toque = { id: e.pointerId, x0: local(e) };
        estado = 'pressed';
        if (e.target.closest('a.aba') === g.abas[g.atual]) {
            // Segurar a aba atual já acorda a gota: ela cresce sob o dedo
            mostrar();
            alvoLevantar = 1;
            centroDedo = g.retas[g.atual].c;
            ligarLoop();
        }
    });

    nav.addEventListener('pointermove', (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        const x = local(e);
        if (estado === 'pressed' && Math.abs(x - toque.x0) >= CONFIG.folgaDoToque) {
            estado = 'dragging';
            arrastou = true;
            try { nav.setPointerCapture(e.pointerId); } catch { /* sem captura, segue com os eventos normais */ }
            if (!camada || camada.svg.style.display === 'none') mostrar();
            alvoLevantar = 1;
            ligarLoop();
        }
        if (estado !== 'dragging') return;
        // Fora das pontas o dedo arrasta só uma parte (elástico), com teto
        const sobra = x < g.primeiro ? x - g.primeiro : x > g.ultimo ? x - g.ultimo : 0;
        const fora = Math.sign(sobra) * Math.min(Math.abs(sobra) * CONFIG.elasticoFora, CONFIG.elasticoMax);
        centroDedo = limitar(x, g.primeiro, g.ultimo) + fora;
        ultimoMovimento = performance.now();
        ligarLoop();
    });

    const fimDoToque = (cancelado) => (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        toque = null;
        if (nav.hasPointerCapture?.(e.pointerId)) { try { nav.releasePointerCapture(e.pointerId); } catch { /* já solto */ } }
        if (estado === 'dragging' || (estado === 'pressed' && camada && camada.svg.style.display !== 'none')) soltar(cancelado);
        else estado = 'idle';
    };
    nav.addEventListener('pointerup', fimDoToque(false));
    nav.addEventListener('pointercancel', fimDoToque(true));
    // Captura perdida sem pointerup antes (ex.: a barra saiu da tela): também é cancelamento
    nav.addEventListener('lostpointercapture', fimDoToque(true));

    // Um arrasto não pode virar clique na aba em que o dedo foi solto
    nav.addEventListener('click', (e) => {
        if (!arrastou) return;
        e.preventDefault();
        e.stopPropagation();
        arrastou = false;
    }, true);
    nav.addEventListener('dragstart', (e) => e.preventDefault());
}
