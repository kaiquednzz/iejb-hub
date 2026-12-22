// Sistema de movimento (D187): cinco gestos com cara de app nativo, num lugar só.
//
//   1. Botão líquido       o botão estica na direção do dedo e volta com mola
//   2. Esqueleto que vira  o esqueleto se dissolve no conteúdo, sem "piscar"
//   3. Menu que nasce      folhas crescem a partir do botão que as abriu
//   4. Ícone que desenha   o traço do ícone se desenha nos momentos-chave
//   5. Cartão que expande  o cartão tocado cresce até virar a tela de detalhe
//
// Regras do conjunto (as mesmas de docs/ANALISE-MOTION-E-VIDRO.md):
//   - só transform, opacity, filter e clip-path; nada de layout em loop
//   - tudo interrompível: cada animação nova parte do valor que está na tela
//   - nenhuma ação espera animação: o clique, a navegação e o dado vão na hora
//   - "reduzir movimento" desliga tudo (as telas continuam iguais, sem mover)
//   - sem laço ocioso: o requestAnimationFrame para quando a mola assenta
// Sem biblioteca: Web Animations API, CSS e View Transitions (com volta).
import '../estilo/movimento.css';
import { h } from './dom.js';

export const menosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

// Mola amortecida (amortecimento < 1 tem sobra; resposta em s) virando curva
// linear() do CSS, para a Web Animations API rodar no compositor.
// Mesma conta da barra de abas (D172), que agora importa daqui.
export function mola(amortecimento, resposta) {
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

// Rubber band do iOS: quanto mais longe, menos acompanha
const elastico = (alem, tamanho, c = 0.55) => (alem * tamanho * c) / (tamanho + c * Math.abs(alem));

// As molas do sistema, nomeadas pelo que fazem (amortecimento, resposta)
const MOLAS = {
    nascer: mola(0.86, 0.46),     // folha saindo do botão: firme, uma sobra mínima
    voltar: mola(1 - 1e-6, 0.3),  // folha voltando ao botão: sem sobra (está saindo)
    bloco: mola(0.84, 0.42),      // dia da escala abrindo no painel
    foto: mola(0.88, 0.44),       // foto do mural crescendo até a tela cheia
};

export function ligarMovimento() {
    ligarOrigemDoToque();
    ligarBotaoLiquido();
    ligarEsqueletoQueVira();
    ligarCartaoQueExpande();
    ligarElastico();
    ligarIndicadorQueEscorre();
    ligarReflexo();
}

// --- 1. Botão líquido ---------------------------------------------------------
// Apertar e arrastar: o botão estica para o lado do dedo (a ponta de trás fica
// ancorada), afina no outro eixo (o volume se conserva) e anda um pouco, com
// resistência. Longe demais, ele "se solta" do dedo. Ao soltar, volta com mola
// e uma ou duas ondas, carregando a velocidade do gesto.
// Dois níveis:
//  - botão principal: o contorno deforma de verdade. Enquanto o dedo puxa, o
//    fundo vermelho vira um caminho SVG (o mesmo retângulo arredondado, ponto a
//    ponto) que estica numa ponta de gota para o lado do dedo, com a parte de
//    trás afinando; ao soltar, a ponta volta com mola e ondula uma ou duas
//    vezes. Parado, o SVG some e o botão volta a ser só CSS.
//  - os outros (secundário, perigo): a versão barata, escala ancorada +
//    translação (scale/translate individuais, que somam com o "afundar" do
//    :active sem brigar com ele).
const LIQUIDO = '.botao-principal, .botao-perigo, .botao-secundario';
const BOTAO = {
    folga: 3,              // px antes de começar a esticar
    esticarMax: 0.14,      // 14% no eixo do dedo
    andarMax: 0.2,         // fração do deslocamento (com rubber band) que o botão anda
    soltarAlem: 56,        // px fora do botão: a gota se solta do dedo
    seguir: { k: 900, z: 0.78 },  // com o dedo: firme, um pouco de massa
    voltar: { k: 420, z: 0.42 },  // ao soltar: mola com sobra (líquido)
};
// A gota do botão principal (px e frações da altura do botão)
const GOTA = {
    puxarMax: 0.8,         // a ponta estica até ~80% da altura (com rubber band)
    andar: 0.1,            // o corpo todo acompanha só um pouco
    largura: 0.72,         // largura da ponta (× altura do botão)
    afinar: 0.22,          // quanto a parte de trás vem atrás (afina)
    pontos: 56,            // pontos do contorno
    voltar: { k: 360, z: 0.36 },  // a ponta volta ondulando
};

function ligarBotaoLiquido() {
    let gesto = null;

    document.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || gesto || menosMovimento()) return;
        const botao = e.target.closest?.(LIQUIDO);
        if (!botao || botao.disabled || botao.getAttribute('aria-disabled') === 'true') return;
        const r = botao.getBoundingClientRect();
        gesto = { botao, id: e.pointerId, x0: e.clientX, y0: e.clientY, w: r.width, h: r.height, r, solto: false };
        const m = estadoLiquido(botao);
        m.alvo = [0, 0, 0, 0];
        m.mola = BOTAO.seguir;
        m.gota = botao.matches('.botao-principal');
        // onde o dedo pegou (coordenadas do botão): a ponta nasce ali perto
        if (m.gota) m.pegou = [e.clientX - r.left, e.clientY - r.top];
    }, { passive: true, capture: true });

    addEventListener('pointermove', (e) => {
        if (!gesto || e.pointerId !== gesto.id || gesto.solto) return;
        const g = gesto;
        const dx = e.clientX - g.x0;
        const dy = e.clientY - g.y0;
        if (Math.hypot(dx, dy) < BOTAO.folga) return;
        const fora = Math.max(g.r.left - e.clientX, e.clientX - g.r.right, g.r.top - e.clientY, e.clientY - g.r.bottom);
        const m = estadoLiquido(g.botao);
        if (fora > BOTAO.soltarAlem) {
            // Foi longe: a gota se solta e volta sozinha (o clique já não vale)
            g.solto = true;
            m.alvo = [0, 0, 0, 0];
            m.mola = m.gota ? GOTA.voltar : BOTAO.voltar;
            animarLiquido(g.botao);
            return;
        }
        if (m.gota) {
            // A ponta puxa com resistência (rubber band) até um teto
            const teto = g.h * GOTA.puxarMax;
            const px = elastico(dx, teto * 1.6) * 0.9;
            const py = elastico(dy, teto * 1.6) * 0.9;
            const n = Math.hypot(px, py);
            const f = n > teto ? teto / n : 1;
            m.alvo = [px * f, py * f, px * f * GOTA.andar, py * f * GOTA.andar];
            g.botao.classList.add('esticando');
            animarLiquido(g.botao);
            return;
        }
        // Esticar com resistência: o eixo maior domina, o outro afina
        const ex = Math.min(BOTAO.esticarMax, Math.abs(elastico(dx, g.w)) / g.w * 0.9);
        const ey = Math.min(BOTAO.esticarMax * 1.4, Math.abs(elastico(dy, g.h * 2)) / (g.h * 2) * 0.9);
        m.alvo = [ex - ey * 0.45, ey - ex * 0.5, elastico(dx, g.w) * BOTAO.andarMax, elastico(dy, g.h) * BOTAO.andarMax * 1.4];
        // Âncora do lado oposto ao dedo: a ponta de trás fica, a da frente estica
        const ox = 50 - Math.sign(dx) * 50 * Math.min(1, Math.abs(dx) / 24);
        const oy = 50 - Math.sign(dy) * 50 * Math.min(1, Math.abs(dy) / 24);
        g.botao.style.transformOrigin = `${ox.toFixed(1)}% ${oy.toFixed(1)}%`;
        g.botao.classList.add('esticando');
        animarLiquido(g.botao);
    }, { passive: true });

    const soltar = (e) => {
        if (!gesto || e.pointerId !== gesto.id) return;
        const m = estadoLiquido(gesto.botao);
        m.alvo = [0, 0, 0, 0];
        m.mola = m.gota ? GOTA.voltar : BOTAO.voltar;
        animarLiquido(gesto.botao);
        gesto = null;
    };
    addEventListener('pointerup', soltar, { passive: true });
    addEventListener('pointercancel', soltar, { passive: true });
}

// Estado físico de cada botão: posição, velocidade e alvo das 4 molas
// (esticar x, esticar y, andar x, andar y). Integração com subpassos de
// 1/120 s; o laço para sozinho quando tudo assenta.
function estadoLiquido(botao) {
    return botao.__liquido ??= { x: [0, 0, 0, 0], v: [0, 0, 0, 0], alvo: [0, 0, 0, 0], mola: BOTAO.seguir, quadro: 0, antes: 0 };
}

function animarLiquido(botao) {
    const m = estadoLiquido(botao);
    if (m.quadro) return;
    m.antes = performance.now();
    const passo = (agora) => {
        let dt = Math.min((agora - m.antes) / 1000, 1 / 20);   // quadro longo é cortado
        m.antes = agora;
        const { k, z } = m.mola;
        const c = 2 * z * Math.sqrt(k);
        while (dt > 0) {
            const h = Math.min(dt, 1 / 120);
            for (let i = 0; i < 4; i++) {
                const a = -k * (m.x[i] - m.alvo[i]) - c * m.v[i];
                m.v[i] += a * h;
                m.x[i] += m.v[i] * h;
            }
            dt -= h;
        }
        const tol = m.gota ? [0.05, 0.05, 0.05, 0.05] : [0.0004, 0.0004, 0.05, 0.05];
        const parado = m.x.every((x, i) => Math.abs(x - m.alvo[i]) < tol[i]) && m.v.every((v, i) => Math.abs(v) < tol[i] * 10);
        const emRepouso = parado && m.alvo.every((a) => a === 0);
        if (emRepouso) {
            m.quadro = 0;
            m.x = [0, 0, 0, 0];
            m.v = [0, 0, 0, 0];
            botao.style.removeProperty('scale');
            botao.style.removeProperty('translate');
            botao.style.removeProperty('transform-origin');
            botao.classList.remove('esticando');
            if (m.gota) tirarGota(botao);
            return;
        }
        botao.style.translate = `${m.x[2].toFixed(2)}px ${m.x[3].toFixed(2)}px`;
        if (m.gota) desenharGota(botao, m);
        else botao.style.scale = `${(1 + m.x[0]).toFixed(4)} ${(1 + m.x[1]).toFixed(4)}`;
        // Com o dedo parado e a mola assentada, descansa até o próximo movimento
        m.quadro = parado ? 0 : requestAnimationFrame(passo);
    };
    m.quadro = requestAnimationFrame(passo);
}

// O contorno do botão principal como caminho: amostra o retângulo arredondado
// (mesmo raio do CSS) em pontos iguais, empurra cada ponto conforme a puxada
// (a frente estica numa ponta perto de onde o dedo pegou; a parte de trás vem
// atrás e afina) e fecha com curvas suaves (Catmull-Rom → Bézier).
function contornoDoBotao(w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    const retas = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
    const arco = (Math.PI / 2) * r;
    const total = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 4 * arco;
    const pontos = [];
    for (let i = 0; i < GOTA.pontos; i++) {
        let d = (i / GOTA.pontos) * total;
        // começa no topo, depois do canto de cima à esquerda, sentido horário
        const pedacos = [
            [retas[0], (t) => [r + t, 0, 0, -1]],
            [arco, (t) => { const a = -Math.PI / 2 + t / r; return [w - r + r * Math.cos(a), r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
            [retas[1], (t) => [w, r + t, 1, 0]],
            [arco, (t) => { const a = t / r; return [w - r + r * Math.cos(a), h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
            [retas[2], (t) => [w - r - t, h, 0, 1]],
            [arco, (t) => { const a = Math.PI / 2 + t / r; return [r + r * Math.cos(a), h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
            [retas[3], (t) => [0, h - r - t, -1, 0]],
            [arco, (t) => { const a = Math.PI + t / r; return [r + r * Math.cos(a), r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
        ];
        for (let k = 0; k < pedacos.length; k++) {
            const [tam, f] = pedacos[k];
            if (d <= tam || k === pedacos.length - 1) { pontos.push(f(Math.min(d, tam))); break; }
            d -= tam;
        }
    }
    return pontos;
}

function desenharGota(botao, m) {
    let g = botao.__gota;
    if (!g) {
        const estilo = getComputedStyle(botao);
        const w = botao.offsetWidth;
        const h = botao.offsetHeight;
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'mv-gota');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('width', w);
        svg.setAttribute('height', h);
        const caminho = document.createElementNS(ns, 'path');
        caminho.setAttribute('fill', estilo.backgroundColor);
        svg.append(caminho);
        botao.prepend(svg);
        botao.classList.add('com-gota');
        g = botao.__gota = { svg, caminho, w, h, base: contornoDoBotao(w, h, parseFloat(estilo.borderTopLeftRadius) || 0) };
    }
    const [px, py] = m.x;
    const forca = Math.hypot(px, py);
    const dir = forca > 0.01 ? [px / forca, py / forca] : [0, 0];
    const tan = [-dir[1], dir[0]];
    const [gx, gy] = m.pegou ?? [g.w / 2, g.h / 2];
    const sigma = g.h * GOTA.largura;
    const pts = g.base.map(([x, y, nx, ny]) => {
        const frente = Math.max(0, nx * dir[0] + ny * dir[1]);
        const tras = Math.max(0, -(nx * dir[0] + ny * dir[1]));
        const lado = (x - gx) * tan[0] + (y - gy) * tan[1];      // distância de lado até onde o dedo pegou
        const perto = Math.exp(-(lado * lado) / (sigma * sigma));
        const k = frente * frente * perto + tras * tras * GOTA.afinar;
        return [x + px * k, y + py * k];
    });
    // Catmull-Rom fechado → cúbicas
    const n = pts.length;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n]; const p1 = pts[i]; const p2 = pts[(i + 1) % n]; const p3 = pts[(i + 2) % n];
        d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    g.caminho.setAttribute('d', `${d}Z`);
}

function tirarGota(botao) {
    botao.__gota?.svg.remove();
    botao.__gota = null;
    // Sem a transição de cor do botão nesse quadro: o fundo de verdade volta
    // inteiro, no lugar do caminho (senão acenderia do transparente)
    botao.style.transition = 'none';
    botao.classList.remove('com-gota');
    requestAnimationFrame(() => botao.style.removeProperty('transition'));
}

// --- Elástico nas bordas (D187) ------------------------------------------------
// Puxar além do fim (o fim da página, ou o fim de uma folha, ou uma folha que
// nem rola) estica o conteúdo com resistência, e soltar volta com mola. O
// iPhone já faz isso sozinho em toda rolagem: lá fica o nativo (fazer por cima
// brigaria com ele). No resto (Android, que só tem o brilho/esticar do
// sistema) quem faz é aqui, com overscroll-behavior desligado no contêiner.
// O topo da página é do puxar para atualizar; o topo da folha, do arrastar
// para fechar: aqui só a borda de baixo.
export const iPhone = () => /iP(hone|ad|od)/.test(navigator.platform ?? '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ELASTICO = { volta: mola(0.78, 0.4), constante: 0.42 };

function ligarElastico() {
    if (!('ontouchstart' in window) || iPhone()) return;
    // A página só no app instalado: no navegador o puxar e o esticar nativos ficam
    const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    document.documentElement.classList.add('mv-elastico');
    if (instalado) document.documentElement.classList.add('mv-elastico-pagina');
    let puxada = null;   // { rolador, alvo, y0, ativo, desloc, altura }

    const noFim = (r) => (r === document.scrollingElement
        ? innerHeight + scrollY >= r.scrollHeight - 1
        : r.scrollTop + r.clientHeight >= r.scrollHeight - 1);

    addEventListener('touchstart', (e) => {
        puxada = null;
        if (e.touches.length !== 1 || menosMovimento()) return;
        const caixa = e.target.closest?.('.folha-caixa');
        const dialogoAberto = document.querySelector('dialog[open]');
        if (!caixa && (dialogoAberto || !instalado)) return;
        if (e.target.closest?.('input, textarea, select, [data-sem-puxar], .montar-area, .visor')) return;
        const rolador = caixa ?? document.scrollingElement;
        const alvo = caixa ? caixa.querySelector('.folha-conteudo') : document.querySelector('#app > .tela main');
        if (!alvo) return;
        // pega do meio: uma volta em andamento para onde está
        const atual = new DOMMatrix(getComputedStyle(alvo).transform).m42 || 0;
        alvo.getAnimations().forEach((a) => a.cancel());
        if (atual) alvo.style.transform = `translateY(${atual}px)`;
        puxada = { rolador, alvo, y0: null, desloc: atual, altura: caixa ? caixa.clientHeight : innerHeight };
    }, { passive: true });

    addEventListener('touchmove', (e) => {
        const p = puxada;
        if (!p) return;
        const y = e.touches[0].clientY;
        if (p.y0 === null) {
            if (!noFim(p.rolador)) return;
            p.y0 = y + (p.desloc ? elasticoInverso(-p.desloc, p.altura) : 0);
            if (!p.desloc) return;
        }
        const dy = y - p.y0;            // negativo = puxando para cima, além do fim
        if (dy >= 0) { p.y0 = null; if (p.desloc) { p.desloc = 0; p.alvo.style.transform = ''; } return; }
        p.desloc = -elastico(-dy, p.altura, ELASTICO.constante) * 0.5;
        p.alvo.style.transform = `translateY(${p.desloc.toFixed(1)}px)`;
    }, { passive: true });

    const soltar = () => {
        const p = puxada;
        puxada = null;
        if (!p?.desloc) return;
        p.alvo.style.transform = '';
        p.alvo.animate([{ transform: `translateY(${p.desloc}px)` }, { transform: 'translateY(0px)' }],
            { duration: ELASTICO.volta.duracao, easing: ELASTICO.volta.easing });
    };
    addEventListener('touchend', soltar, { passive: true });
    addEventListener('touchcancel', soltar, { passive: true });
}
// Quanto de dedo dá esse tanto de esticado (para retomar sem salto):
// o inverso de elastico() (com o * 0.5 desfeito)
function elasticoInverso(esticado, tamanho) {
    const c = ELASTICO.constante;
    const v = Math.min(esticado * 2, tamanho * 0.95);
    return (v * tamanho) / (c * (tamanho - v));
}

// --- Indicador que escorre (D187) ------------------------------------------------
// O fundo do segmentado (Lançamentos | Resumo) e o traço das abas de texto
// (Escala · Montar · Repertórios) não deslizam mais rígidos: a ponta da frente
// estica até a aba nova, e a de trás vem atrás e encolhe ao chegar, como uma
// gota de tinta. Bordas = translate (posição da esquerda) + scale (largura),
// com a origem na esquerda; tudo no compositor.
const ESCORRER = { estica: mola(1 - 1e-6, 0.22), assenta: mola(0.74, 0.42) };
function quadrosQueEscorrem(a, b) {
    // a, b: posição em "larguras de aba"; devolve os 3 quadros (esquerda, largura)
    const d = Math.abs(b - a);
    const direita = b > a;
    const esq = direita ? a + 0.18 * d : a - 0.88 * d;
    const dir = direita ? a + 1 + 0.88 * d : a + 1 - 0.18 * d;
    return [[a, 1], [esq, dir - esq], [b, 1]];
}

function ligarIndicadorQueEscorre() {
    // Segmentado: a posição vem da variável --ativo no style (as telas mudam)
    const observador = new MutationObserver((registros) => {
        for (const r of registros) {
            const el = r.target;
            if (!el.classList?.contains('segmentos') || menosMovimento()) continue;
            const antes = Number(/--ativo:\s*(-?[\d.]+)/.exec(r.oldValue ?? '')?.[1]);
            const agora = Number(el.style.getPropertyValue('--ativo'));
            if (!Number.isFinite(antes) || !Number.isFinite(agora) || antes === agora || !el.isConnected) continue;
            escorrerSegmento(el, antes, agora);
        }
    });
    observador.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'], attributeOldValue: true });
}

function escorrerSegmento(el, a, b) {
    el.getAnimations({ subtree: false }).forEach((x) => { if (x.effect?.pseudoElement === '::before') x.cancel(); });
    el.classList.add('mv-escorre');
    const q = quadrosQueEscorrem(a, b);
    const anim = el.animate([
        { translate: `${(q[0][0] * 100).toFixed(1)}% 0`, scale: `${q[0][1]} 1`, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        { translate: `${(q[1][0] * 100).toFixed(1)}% 0`, scale: `${q[1][1].toFixed(3)} 1`, offset: 0.36, easing: ESCORRER.assenta.easing },
        { translate: `${(q[2][0] * 100).toFixed(1)}% 0`, scale: `${q[2][1]} 1` },
    ], { duration: Math.round(ESCORRER.assenta.duracao / 0.64), pseudoElement: '::before' });
    anim.finished.then(() => el.classList.remove('mv-escorre'), () => {});
}

// Abas de texto (Escala · Montar · Repertórios): main.js mede o traço da tela
// velha, troca a tela na hora e o traço novo sai do lugar do antigo (FLIP).
// Antes ele dependia da View Transition, que congelava a tela inteira.
export function medirTraco(raiz) {
    const a = raiz.querySelector('.subnav a[aria-current="page"]');
    const nav = a?.closest('.subnav');
    const r = nav?.offsetWidth ? a.getBoundingClientRect() : null;
    return r ? { x: r.left, w: r.width, nome: nav.getAttribute('aria-label'), rolou: nav.scrollLeft } : null;
}
export function escorrerTraco(tela, antes) {
    const nav = antes && tela.querySelector('.subnav');
    const a = nav?.querySelector('a[aria-current="page"]');
    if (!a || nav.getAttribute('aria-label') !== antes.nome) return;
    nav.scrollLeft = antes.rolou;
    const r = a.getBoundingClientRect();
    if (menosMovimento() || !r.width || Math.abs(r.left - antes.x) < 2) return;
    const [x0, w0, x1, w1] = [antes.x, antes.w, r.left, r.width];
    const direita = x1 > x0;
    // a frente chega quase lá enquanto a traseira mal saiu do lugar
    const esq = direita ? x0 + 0.18 * (x1 - x0) : x0 - 0.9 * (x0 - x1);
    const dir = direita ? x0 + w0 + 0.9 * (x1 + w1 - x0 - w0) : x0 + w0 - 0.18 * (x0 + w0 - x1 - w1);
    const quadro = (x, w) => `translateX(${(x - x1).toFixed(1)}px) scaleX(${(w / w1).toFixed(4)})`;
    a.animate([
        { transform: quadro(x0, w0), easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        { transform: quadro(esq, dir - esq), offset: 0.38, easing: ESCORRER.assenta.easing },
        { transform: 'none' },
    ], { duration: 560, pseudoElement: '::after' });
}

// --- Capa vinho com reflexo de vidro (D187) ---------------------------------------
// Nas capas escuras (ministérios, compromisso, saldo, nível), o dedo acende um
// brilho que o segue, e uma faixa de reflexo anda mais devagar (parece a luz
// batendo num vidro por cima da capa). Sem giroscópio: só o dedo, ou o mouse
// passando. Uma camada própria dentro da capa (o ::before já é o grão), movida
// por transform; some quando o dedo sai.
const COM_REFLEXO = '.capa-ministerio, .inicio-compromisso:not(.vazio, .esqueleto), .fin-saldo:not(.esqueleto), .conquistas-nivel:not(.esqueleto)';
function ligarReflexo() {
    let atual = null;   // { capa, camada, mancha, faixa, quadro, x, y }
    const mouseFino = matchMedia('(hover: hover) and (pointer: fine)');

    const camadaDe = (capa) => {
        let camada = capa.querySelector(':scope > .mv-reflexo');
        if (!camada) {
            camada = h('span', { class: 'mv-reflexo', 'aria-hidden': 'true' }, h('span', { class: 'mv-reflexo-mancha' }), h('span', { class: 'mv-reflexo-faixa' }));
            capa.append(camada);
        }
        return camada;
    };
    const pintar = () => {
        const a = atual;
        if (!a) return;
        a.quadro = 0;
        const r = a.capa.getBoundingClientRect();
        const x = a.x - r.left;
        const y = a.y - r.top;
        a.mancha.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        a.faixa.style.transform = `translateX(${((x / r.width - 0.5) * r.width * 0.45).toFixed(1)}px) rotate(18deg)`;
    };
    const acender = (capa, e, forte) => {
        if (menosMovimento()) return;
        if (atual && atual.capa !== capa) apagar();
        if (!atual) {
            const camada = camadaDe(capa);
            atual = { capa, camada, mancha: camada.firstChild, faixa: camada.lastChild, quadro: 0 };
        }
        atual.camada.classList.toggle('forte', forte);
        atual.camada.classList.add('aceso');
        mover(e);
    };
    const mover = (e) => {
        if (!atual) return;
        atual.x = e.clientX;
        atual.y = e.clientY;
        if (!atual.quadro) atual.quadro = requestAnimationFrame(pintar);
    };
    const apagar = () => {
        if (!atual) return;
        cancelAnimationFrame(atual.quadro);
        atual.camada.classList.remove('aceso', 'forte');
        atual = null;
    };
    document.addEventListener('pointerdown', (e) => {
        const capa = e.target.closest?.(COM_REFLEXO);
        if (capa) acender(capa, e, true);
    }, { passive: true });
    document.addEventListener('pointermove', (e) => {
        if (atual && (e.buttons || e.pointerType !== 'mouse')) { mover(e); return; }
        if (!mouseFino.matches) return;
        const capa = e.target.closest?.(COM_REFLEXO);
        if (capa) acender(capa, e, false); else apagar();
    }, { passive: true });
    for (const fim of ['pointerup', 'pointercancel']) document.addEventListener(fim, (e) => { if (e.pointerType !== 'mouse') apagar(); else atual?.camada.classList.remove('forte'); }, { passive: true });
    addEventListener('scroll', () => { if (atual && !mouseFino.matches) apagar(); }, { passive: true });
}

// --- 3. Menu que nasce do botão ----------------------------------------------
// Quem abriu a folha? O último elemento tocado (até 1 s antes). No iPhone o
// botão nem ganha foco ao ser tocado, então activeElement não serve.
let ultimoToque = null;
function ligarOrigemDoToque() {
    document.addEventListener('pointerdown', (e) => {
        const el = e.target.closest?.('button, a, [role="button"], summary, label, .mural-foto');
        ultimoToque = el ? { el, t: performance.now() } : null;
    }, { passive: true, capture: true });
}

export function origemDoToque() {
    if (!ultimoToque || performance.now() - ultimoToque.t > 1000) return null;
    return visivel(ultimoToque.el) ? ultimoToque.el : null;
}

function visivel(el) {
    if (!el?.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
}

// Monta o "de onde": a caixa (rect F) começa recortada no tamanho do botão
// (rect B) e deslocada até ele. O recorte fica dentro da caixa, no ponto mais
// perto do botão; a translação leva esse recorte até em cima do botão.
function geometriaDoBotao(caixa, origem) {
    const F = caixa.getBoundingClientRect();
    const B = origem.getBoundingClientRect();
    const bw = Math.min(B.width, F.width);
    const bh = Math.min(B.height, F.height);
    const lx = limitar(B.left - F.left, 0, F.width - bw);
    const ly = limitar(B.top - F.top, 0, F.height - bh);
    const estilo = getComputedStyle(caixa);
    const raios = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
        .map((p) => parseFloat(estilo[p]) || 0);
    const raioBotao = Math.min(parseFloat(getComputedStyle(origem).borderTopLeftRadius) || 12, bh / 2);
    return {
        mover: `translate(${(B.left - F.left - lx).toFixed(1)}px, ${(B.top - F.top - ly).toFixed(1)}px)`,
        recorte: `inset(${ly.toFixed(1)}px ${(F.width - lx - bw).toFixed(1)}px ${(F.height - ly - bh).toFixed(1)}px ${lx.toFixed(1)}px round ${raioBotao}px)`,
        inteiro: `inset(0px 0px 0px 0px round ${raios.map((r) => `${r}px`).join(' ')})`,
    };
}

// A folha cresce do botão: o recorte abre e a caixa viaja até o lugar dela,
// com mola. O conteúdo aparece já no meio do caminho (não fica espremido).
export function nascerDoBotao(caixa, origem) {
    if (menosMovimento() || !visivel(origem)) return null;
    const g = geometriaDoBotao(caixa, origem);
    const { duracao, easing } = MOLAS.nascer;
    const corpo = caixa.animate(
        [{ transform: g.mover, clipPath: g.recorte }, { transform: 'none', clipPath: g.inteiro }],
        { duration: duracao, easing },
    );
    for (const filho of caixa.children) {
        filho.animate([{ opacity: 0 }, { opacity: 0, offset: 0.18 }, { opacity: 1 }], { duration: duracao * 0.6, easing: 'ease-out' });
    }
    return corpo;
}

// E volta para ele ao fechar, partindo de onde está agora (interrompível:
// fechar no meio da abertura não dá salto).
export function voltarAoBotao(caixa, origem) {
    if (menosMovimento() || !visivel(origem)) return null;
    const agora = getComputedStyle(caixa);
    const de = { transform: agora.transform, clipPath: agora.clipPath };
    caixa.getAnimations().forEach((a) => a.cancel());
    for (const filho of caixa.children) filho.getAnimations().forEach((a) => a.cancel());
    const g = geometriaDoBotao(caixa, origem);
    const { duracao, easing } = MOLAS.voltar;
    const dur = Math.min(duracao, 380);
    for (const filho of caixa.children) {
        filho.animate([{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], { duration: dur, fill: 'forwards' });
    }
    return caixa.animate(
        [{ transform: de.transform === 'none' ? 'none' : de.transform, clipPath: de.clipPath === 'none' ? g.inteiro : de.clipPath },
            { transform: g.mover, clipPath: g.recorte, opacity: 0.2 }],
        { duration: dur, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
    );
}

// --- 4. Ícone que se desenha --------------------------------------------------
// O caminho de cada ícone tem pathLength=1 (util/dom.js): o traço some e se
// desenha de 0 a 1. Só em momentos-chave (estado vazio, sucesso, aba que
// acende). Os momentos que nascem com o HTML estão no CSS (movimento.css);
// este é para quem precisa disparar na hora (a aba).
// inicio: tempo do document.timeline em que começou (continua numa barra
// recriada no meio do desenho, como o voo da pílula).
export function desenharIcone(svg, { atraso = 0, duracao = 520, inicio = null } = {}) {
    if (!svg || menosMovimento()) return null;
    const caminho = svg.querySelector('path');
    if (!caminho) return null;
    caminho.getAnimations().forEach((a) => a.cancel());
    const anim = caminho.animate(
        [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }],
        { duration: duracao, delay: atraso, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'backwards' },
    );
    if (inicio != null) anim.startTime = inicio;
    return anim;
}

// --- 2. Esqueleto que vira conteúdo -------------------------------------------
// Um observador só, no documento inteiro: todo contêiner com aria-busy="true"
// tem as peças do esqueleto medidas assim que aparece (posição relativa ao
// contêiner). Quando o aria-busy sai, as telas já trocaram o esqueleto pelo
// conteúdo; aqui um "fantasma" com as mesmas peças, no mesmo lugar, se
// dissolve POR CIMA do conteúdo, que já está lá. Nenhuma tela precisa mudar.
// (Antes os dois se cruzavam com desfoque: no meio do caminho nem um nem outro
// estava visível, e a tela dava uma piscada branca, D195.)
// Rede boa não vê esqueleto (D121): se o dado chegou antes de o esqueleto
// acender, o conteúdo entra direto, sem dissolver nada.
const COM_ESQUELETO = ':is(div, ul, section)[aria-busy="true"]';
const PECAS = '.esq, .esq-linha, .esqueleto:not(:has(.esq, .esq-linha))';
const ESQUELETO_VISIVEL = 220;    // ms: 150 de espera do CSS + um pouco do acender
const MAX_PECAS = 40;
const MAX_FILHOS = 14;

function ligarEsqueletoQueVira() {
    if (!('MutationObserver' in window)) return;
    const vistos = new WeakMap();   // contêiner → { desde, pecas }

    const registrar = (el) => {
        if (vistos.has(el)) return;
        const info = { desde: performance.now(), pecas: null, chave: chaveDaAltura(el) };
        vistos.set(el, info);
        // A área nasce com a altura que teve da última vez neste aparelho: o que
        // vem embaixo dela já fica no lugar certo e não é empurrado
        const altura = alturas[info.chave];
        if (altura && !el.style.minHeight && el.querySelector(PECAS)) { el.style.minHeight = `${altura}px`; info.reservou = true; }
        requestAnimationFrame(() => {
            if (el.getAttribute('aria-busy') !== 'true' || !el.isConnected) return;
            info.pecas = medirPecas(el);
        });
    };

    const observador = new MutationObserver((registros) => {
        for (const r of registros) {
            if (r.type === 'attributes') {
                const el = r.target;
                if (el.getAttribute('aria-busy') === 'true') { if (el.matches(COM_ESQUELETO)) registrar(el); }
                else if (r.oldValue === 'true' && vistos.has(el)) {
                    const info = vistos.get(el);
                    vistos.delete(el);
                    if (info.reservou) el.style.minHeight = '';
                    if (el.isConnected && !el.querySelector('.estado')) lembrarAltura(info.chave, el.offsetHeight);
                    revelar(el, info);
                }
                continue;
            }
            for (const n of r.addedNodes) {
                if (n.nodeType !== 1) continue;
                if (n.matches(COM_ESQUELETO)) registrar(n);
                if (n.firstElementChild) n.querySelectorAll(COM_ESQUELETO).forEach(registrar);
            }
        }
    });
    observador.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-busy'], attributeOldValue: true });
}

// Altura final de cada área que carrega, por rota (só números, neste aparelho)
const ALTURAS = 'iejb-hub:alturas';
let alturas = {};
try { alturas = JSON.parse(localStorage.getItem(ALTURAS)) ?? {}; } catch { /* sem cópia */ }
const chaveDaAltura = (el) => `${location.hash.split('/').slice(0, 2).join('/')} ${el.id || el.classList[0] || el.localName}`;
function lembrarAltura(chave, altura) {
    if (!altura || alturas[chave] === altura) return;
    alturas[chave] = altura;
    clearTimeout(lembrarAltura.timer);
    lembrarAltura.timer = setTimeout(() => { try { localStorage.setItem(ALTURAS, JSON.stringify(alturas)); } catch { /* cheio */ } }, 400);
}
// O mesmo para um lugar que se preenche sem esqueleto (os interruptores do Você)
export function reservarAltura(el, nome) {
    const chave = `lugar ${nome}`;
    if (alturas[chave]) el.style.minHeight = `${alturas[chave]}px`;
    return () => { el.style.minHeight = ''; requestAnimationFrame(() => lembrarAltura(chave, el.offsetHeight)); };
}

function medirPecas(el) {
    const caixa = el.getBoundingClientRect();
    const pecas = [];
    for (const p of el.querySelectorAll(PECAS)) {
        const r = p.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        pecas.push({ x: r.left - caixa.left, y: r.top - caixa.top, w: r.width, h: r.height, raio: getComputedStyle(p).borderRadius });
        if (pecas.length >= MAX_PECAS) break;
    }
    return pecas;
}

function revelar(el, info) {
    if (!info.pecas?.length || menosMovimento() || !el.isConnected) return;
    if (performance.now() - info.desde < ESQUELETO_VISIVEL) return;
    const caixa = el.getBoundingClientRect();
    if (caixa.bottom < 0 || caixa.top > innerHeight) return;   // fora da tela: nada a mostrar
    const altura = Math.min(innerHeight, Math.max(caixa.height, 1));
    const atrasoPor = (y) => Math.round(limitar(y / altura, 0, 1) * 140);

    // O fantasma: as peças no mesmo lugar, em coordenadas do documento (rola junto)
    const fantasma = document.createElement('div');
    fantasma.className = 'mv-fantasma';
    fantasma.setAttribute('aria-hidden', 'true');
    fantasma.style.left = `${caixa.left + scrollX}px`;
    fantasma.style.top = `${caixa.top + scrollY}px`;
    fantasma.style.width = `${caixa.width}px`;
    const anims = [];
    for (const p of info.pecas) {
        if (caixa.top + p.y > innerHeight || caixa.top + p.y + p.h < 0) continue;
        const peca = document.createElement('span');
        peca.className = 'mv-fantasma-peca';
        Object.assign(peca.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px`, borderRadius: p.raio });
        fantasma.append(peca);
        anims.push(peca.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 320, delay: atrasoPor(p.y), easing: 'ease-in-out', fill: 'both' },
        ));
    }
    if (!anims.length) return;
    document.body.append(fantasma);

    // O conteúdo acende por baixo, junto e sem partir do zero: nunca há vão
    let n = 0;
    for (const filho of el.children) {
        if (n >= MAX_FILHOS) break;
        const r = filho.getBoundingClientRect();
        if (!r.height || r.top > innerHeight || r.bottom < 0) continue;
        n += 1;
        filho.animate(
            [{ opacity: 0.35 }, { opacity: 1 }],
            { duration: 240, delay: atrasoPor(r.top - caixa.top) * 0.6, easing: 'ease-out', fill: 'backwards' },
        );
    }
    const tirar = () => fantasma.remove();
    Promise.all(anims.map((a) => a.finished)).then(tirar, tirar);
    setTimeout(tirar, 900);   // garantia
}

// --- 5. Cartão que expande ----------------------------------------------------
// a) Cartão que leva a outra tela (capa de ministério): View Transitions com
//    elemento compartilhado. O cartão tocado e o conteúdo da tela nova têm o
//    mesmo nome ("cartao"); o navegador faz o cartão crescer até a tela, e o
//    voltar encolhe a tela de volta no mesmo cartão. Sem View Transitions (ou
//    no computador, que tem a própria troca), fica o empurrar de sempre.
const EXPANDE = '.capa-ministerio, [data-expande]';
let expandido = null;   // { de, para }: rota de onde saiu e para onde foi

function ligarCartaoQueExpande() {
    document.addEventListener('click', (e) => {
        const cartao = e.target.closest?.(EXPANDE);
        const para = cartao?.getAttribute('href');
        if (!para?.startsWith('#/') || para === location.hash) return;
        if (!document.startViewTransition || menosMovimento() || matchMedia('(min-width: 1024px)').matches) { expandido = null; return; }
        expandido = { de: location.hash, para, cartao };
    }, true);
}

// main.js pergunta antes de trocar a tela: é uma expansão (ou o encolher de
// volta)? Se for, nomeia o lado velho agora (antes da foto da tela antiga).
export function trocaDoCartao(de, para) {
    if (!expandido) return null;
    if (de === expandido.de && para === expandido.para && expandido.cartao?.isConnected) {
        nomear(expandido.cartao);
        nomearTextos(expandido.cartao, 0);
        corDoCartao(expandido.cartao);
        return 'expande';
    }
    if (de === expandido.para && para === expandido.de) {
        const tela = document.querySelector('#app > .tela main');
        if (tela) { nomear(tela); nomearTextos(tela, 1); }
        return 'encolhe';
    }
    expandido = null;
    return null;
}

// ... e depois de pôr a tela nova, nomeia o lado novo
export function cartaoNaTelaNova(tela, troca) {
    if (troca === 'expande') {
        const main = tela.querySelector('main');
        if (main) { nomear(main); nomearTextos(main, 1, true); }
    } else if (troca === 'encolhe') {
        const href = expandido?.para;
        expandido = null;
        const cartao = href && tela.querySelector(`a[href="${CSS.escape(href)}"]:is(${EXPANDE})`);
        if (cartao) { nomear(cartao); nomearTextos(cartao, 0, true); corDoCartao(cartao); }
    }
    textosVelhos = {};
}

// O título (e o "Ministério de") viajam como um elemento só, da capa até o
// topo da tela e de volta: sem eles a capa e a tela cruzavam dois "Louvor"
// no meio do caminho. O lado novo só ganha o nome se o texto for o mesmo do
// velho (a tela de um ministério que ainda carrega o nome não tem o que casar;
// aí o título velho só some, rápido, ver movimento.css).
const TEXTOS = [['.capa-nome', '.casa-nome', 'cartao-titulo'], ['.capa-sobre', '.casa-ministerio', 'cartao-sobre']];
const textoDe = (el) => el?.firstChild?.textContent?.trim() ?? '';
let textosVelhos = {};
function nomearTextos(raiz, lado, novo = false) {
    for (const par of TEXTOS) {
        const el = raiz.querySelector(par[lado]);
        const nome = par[2];
        if (!el || !textoDe(el)) continue;
        if (novo && textosVelhos[nome] !== textoDe(el)) continue;
        if (!novo) textosVelhos[nome] = textoDe(el);
        nomear(el, nome);
    }
}

// A cor sólida do cartão enquanto ele cresce (a foto dele some logo no começo,
// senão o texto da capa cruzava com o da tela, D187)
function corDoCartao(cartao) {
    const cor = cartao.classList.contains('capa-louvor') ? 'var(--cor-marca-fundo)' : 'var(--cor-capa-vinho)';
    document.documentElement.style.setProperty('--mv-cartao-cor', cor);
}

let nomeados = [];
function nomear(el, nome = 'cartao') {
    el.style.viewTransitionName = nome;
    nomeados.push(el);
    // O nome só vale para esta troca: dois elementos com o mesmo nome na
    // próxima troca cancelariam a transição inteira
    clearTimeout(nomear.timer);
    nomear.timer = setTimeout(() => { nomeados.forEach((n) => n.style.removeProperty('view-transition-name')); nomeados = []; }, 900);
}

// b) O dia da Escala que abre no painel (util/semanas.js): o bloco "derrama"
//    no painel. Uma camada da cor do bloco cresce do bloco até o cartão do
//    culto e se dissolve enquanto o cartão aparece; fechar faz o caminho de
//    volta. Só transform/opacity numa camada fixa (o painel corta o que passa
//    da borda dele, então o efeito não pode morar lá dentro).
export function expandirBloco({ bloco, cartao, palco, abrindo }) {
    if (menosMovimento() || !visivel(bloco) || !cartao || !palco) return;
    const B = bloco.getBoundingClientRect();
    const P = palco.getBoundingClientRect();
    // offset* ignora o transform da entrada do cartão: é o lugar final dele
    const T = { left: P.left + cartao.offsetLeft, top: P.top + cartao.offsetTop, width: cartao.offsetWidth, height: Math.min(cartao.offsetHeight, innerHeight - P.top) };
    if (!T.width || T.height <= 0) return;
    const camada = document.createElement('div');
    camada.className = 'mv-bloco-camada';
    camada.setAttribute('aria-hidden', 'true');
    Object.assign(camada.style, { left: `${T.left}px`, top: `${T.top}px`, width: `${T.width}px`, height: `${T.height}px` });
    // Dentro da tela, abaixo do cabeçalho e da barra de abas: solta no body, a
    // camada tingia as duas barras enquanto crescia
    (bloco.closest('.tela') ?? document.body).append(camada);
    const noBloco = `translate(${(B.left - T.left).toFixed(1)}px, ${(B.top - T.top).toFixed(1)}px) scale(${(B.width / T.width).toFixed(4)}, ${(B.height / T.height).toFixed(4)})`;
    const { duracao, easing } = MOLAS.bloco;
    const forma = camada.animate(
        abrindo ? [{ transform: noBloco }, { transform: 'none' }] : [{ transform: 'none' }, { transform: noBloco }],
        { duration: duracao, easing },
    );
    camada.animate(
        abrindo ? [{ opacity: 0.9 }, { opacity: 0.3, offset: 0.35 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0.45, offset: 0.4 }, { opacity: 0 }],
        { duration: Math.min(duracao, 380), easing: 'ease-out', fill: 'forwards' },
    );
    const tirar = () => camada.remove();
    forma.finished.then(tirar, tirar);
    setTimeout(tirar, duracao + 200);
}

// c) Foto do mural que cresce até a tela cheia (e volta para a miniatura).
//    Uma cópia da miniatura, já no tamanho final, começa encolhida e recortada
//    no formato da miniatura (scale + clip-path) e se abre até a foto inteira.
//    A cópia mora dentro do <dialog> (na camada de cima, acima do fundo escuro).
function retanguloContido(img, caixa) {
    const proporcao = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : caixa.width / caixa.height;
    let w = caixa.width;
    let h = w / proporcao;
    if (h > caixa.height) { h = caixa.height; w = h * proporcao; }
    return { left: caixa.left + (caixa.width - w) / 2, top: caixa.top + (caixa.height - h) / 2, width: w, height: h };
}

function quadrosDaFoto(M, F, raio) {
    // M: miniatura (cortada, object-fit cover); F: foto inteira na tela
    const s = Math.max(M.width / F.width, M.height / F.height);
    const ix = (F.width - M.width / s) / 2;
    const iy = (F.height - M.height / s) / 2;
    const cx = M.left + M.width / 2 - (F.left + F.width / 2);
    const cy = M.top + M.height / 2 - (F.top + F.height / 2);
    return {
        pequena: { transform: `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) scale(${s.toFixed(4)})`, clipPath: `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${(raio / s).toFixed(1)}px)` },
        grande: { transform: 'none', clipPath: 'inset(0px 0px round 0px)' },
    };
}

function copiaDaFoto(miniatura, F) {
    const copia = document.createElement('img');
    copia.className = 'mv-foto-voo';
    copia.alt = '';
    copia.src = miniatura.currentSrc || miniatura.src;
    Object.assign(copia.style, { left: `${F.left}px`, top: `${F.top}px`, width: `${F.width}px`, height: `${F.height}px` });
    return copia;
}

export function crescerFoto({ origem, dialogo, alvo }) {
    const miniatura = origem?.querySelector?.('img');
    if (menosMovimento() || !miniatura?.complete || !miniatura.naturalWidth || !visivel(origem) || !alvo) return null;
    const M = origem.getBoundingClientRect();
    const F = retanguloContido(miniatura, alvo.closest('figure')?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth, height: innerHeight });
    const raio = parseFloat(getComputedStyle(origem).borderRadius) || 0;
    const q = quadrosDaFoto(M, F, raio);
    const copia = copiaDaFoto(miniatura, F);
    dialogo.classList.add('mv-crescendo');
    dialogo.append(copia);
    const { duracao, easing } = MOLAS.foto;
    const anim = copia.animate([q.pequena, q.grande], { duration: duracao, easing });
    const fim = () => { copia.remove(); dialogo.classList.remove('mv-crescendo'); };
    anim.finished.then(fim, fim);
    return anim;
}

export function encolherFoto({ origem, dialogo, atual }) {
    const miniatura = origem?.querySelector?.('img');
    if (menosMovimento() || !miniatura?.complete || !visivel(origem) || !atual?.complete || !atual.naturalWidth) return null;
    const M = origem.getBoundingClientRect();
    const F = atual.getBoundingClientRect();
    if (!F.width) return null;
    const raio = parseFloat(getComputedStyle(origem).borderRadius) || 0;
    const q = quadrosDaFoto(M, F, raio);
    const copia = copiaDaFoto(atual, F);
    dialogo.classList.add('mv-encolhendo');
    dialogo.append(copia);
    return copia.animate([q.grande, q.pequena], { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
}

// --- Vibração no toque (D187) -------------------------------------------------
// Só nos gestos que confirmam algo (responder arrastando, botão que vira
// confirmação, caixa que bateu). Android: navigator.vibrate. iPhone (Safari
// 18+): não tem vibrate, mas o interruptor nativo (<input type=checkbox switch>)
// dá um toque do motor quando muda; um interruptor escondido, mudado por um
// <label>, faz o papel. Só funciona dentro de um toque da pessoa (o Safari
// exige o gesto), e nunca com "reduzir movimento".
let interruptor = null;
const temSwitch = () => typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype;
export function vibrar(ms = 10) {
    if (menosMovimento()) return;
    if (typeof navigator.vibrate === 'function') { try { navigator.vibrate(ms); } catch { /* sem motor */ } return; }
    if (!temSwitch()) return;
    if (!interruptor) {
        const campo = Object.assign(document.createElement('input'), { type: 'checkbox', tabIndex: -1 });
        campo.setAttribute('switch', '');
        campo.setAttribute('aria-hidden', 'true');
        interruptor = Object.assign(document.createElement('label'), { className: 'mv-vibrar' });
        interruptor.setAttribute('aria-hidden', 'true');
        interruptor.append(campo);
        document.body.append(interruptor);
    }
    interruptor.click();
}

// --- Botão que vira confirmação (D187) ------------------------------------------
// Para os "Salvar" e "Publicar" dos formulários: ao tocar, o botão encolhe até
// um círculo (recorte, sem mexer no layout), gira enquanto o banco pensa e,
// quando dá certo, desenha o ✓ e vibra; só então a folha fecha (depois). Se
// der errado, treme e volta a ser botão (a mensagem de erro fica no aviso do
// formulário, como sempre).
//   comConfirmacao(botao, async () => { ...; return true /* deu certo */ }, () => folha.fechar())
// acao devolve true quando deu certo; false, nada ou erro lançado = não deu.
export async function comConfirmacao(botao, acao, depois = null) {
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
    const animar = !menosMovimento() && botao.isConnected;
    let camada = null;
    let recorte = null;
    if (animar) {
        const w = botao.offsetWidth;
        const h = botao.offsetHeight;
        const lado = (w - h) / 2;
        camada = criarCamadaDeEnvio();
        botao.classList.add('mv-enviando');
        botao.append(camada);
        recorte = botao.animate(
            [{ clipPath: `inset(0px 0px round ${h / 2}px)` }, { clipPath: `inset(0px ${lado}px round ${h / 2}px)` }],
            { duration: 360, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
    } else botao.classList.add('carregando');
    let ok = false;
    try { ok = Boolean(await acao()); } catch (erro) { console.error(erro); ok = false; }
    const fim = () => {
        botao.disabled = false;
        botao.removeAttribute('aria-busy');
        botao.classList.remove('carregando', 'mv-enviando', 'mv-deu-certo');
        camada?.remove();
        recorte?.cancel();
    };
    if (!animar) { fim(); if (ok) depois?.(); return ok; }
    // espera o círculo fechar antes de mostrar o resultado (resposta rápida demais piscaria)
    await recorte.finished.catch(() => {});
    if (ok) {
        botao.classList.add('mv-deu-certo');
        vibrar(14);
        await desenharIcone(camada.querySelector('.mv-envio-certo'), { duracao: 380 })?.finished.catch(() => {});
        await new Promise((r) => setTimeout(r, 260));
        depois?.();
        // se o botão continua na tela (não estava numa folha), volta a ser botão
        if (botao.isConnected) await voltarABotao(botao, recorte);
        fim();
        return true;
    }
    vibrar([8, 40, 8]);
    botao.classList.add('mv-erro');
    await botao.animate([{ translate: '0' }, { translate: '-7px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '2px 0' }, { translate: '0' }],
        { duration: 380, easing: 'ease-out' }).finished.catch(() => {});
    botao.classList.remove('mv-erro');
    botao.disabled = false;              // já volta tocável (e sem o "apagado" do desativado)
    botao.removeAttribute('aria-busy');
    await voltarABotao(botao, recorte);
    fim();
    return false;
}

function criarCamadaDeEnvio() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'mv-envio');
    svg.setAttribute('aria-hidden', 'true');
    const anel = document.createElementNS(ns, 'circle');
    Object.entries({ cx: 12, cy: 12, r: 9, pathLength: 1, class: 'mv-envio-anel' }).forEach(([k, v]) => anel.setAttribute(k, v));
    const certo = document.createElementNS(ns, 'g');
    certo.setAttribute('class', 'mv-envio-certo');
    const caminho = document.createElementNS(ns, 'path');
    caminho.setAttribute('d', 'M6.5 12.5l3.6 3.6L17.5 8.6');
    caminho.setAttribute('pathLength', '1');
    certo.append(caminho);
    svg.append(anel, certo);
    return svg;
}

function voltarABotao(botao, recorte) {
    const h = botao.offsetHeight;
    const lado = (botao.offsetWidth - h) / 2;
    recorte?.cancel();
    const volta = mola(0.7, 0.42);
    botao.classList.remove('mv-enviando', 'mv-deu-certo');
    botao.querySelector('.mv-envio')?.remove();
    return botao.animate([{ clipPath: `inset(0px ${lado}px round ${h / 2}px)` }, { clipPath: `inset(0px 0px round ${h / 2}px)` }],
        { duration: volta.duracao, easing: volta.easing }).finished.catch(() => {});
}

// --- A conferência que bateu (D187) ------------------------------------------------
// Na tela da testemunha, quando o banco diz "bateu": os dois valores que a
// pessoa digitou saem dos campos, vão para o meio e se encaixam num só (o
// total); um anel se fecha em volta e o ✓ se desenha. Um momento calmo, de
// confiança (sem confete): depois a camada se dissolve e fica a tela de fim.
// campos: os <input> de onde os valores saem; total: o texto do total.
export function momentoQueBateu({ campos, total, legenda = 'Conferido' }) {
    vibrar(18);
    const reduzido = menosMovimento();
    const ns = 'http://www.w3.org/2000/svg';
    const selo = document.createElementNS(ns, 'svg');
    selo.setAttribute('viewBox', '0 0 64 64');
    selo.setAttribute('class', 'mv-bateu-selo');
    selo.setAttribute('aria-hidden', 'true');
    const anel = document.createElementNS(ns, 'circle');
    Object.entries({ cx: 32, cy: 32, r: 29, pathLength: 1 }).forEach(([k, v]) => anel.setAttribute(k, v));
    const certo = document.createElementNS(ns, 'path');
    certo.setAttribute('d', 'M20 33l8.5 8.5L45 24');
    certo.setAttribute('pathLength', '1');
    selo.append(anel, certo);
    const valor = h('p', { class: 'mv-bateu-total' }, total);
    const texto = h('p', { class: 'mv-bateu-legenda' }, legenda);
    const camada = h('div', { class: 'mv-bateu', role: 'status' }, selo, valor, texto);
    document.body.append(camada);
    if (reduzido) return new Promise((ok) => setTimeout(() => { camada.remove(); ok(); }, 1200));

    // As duas fichas saem dos campos, param lado a lado acima do total e
    // escorregam uma para a outra até virar o total
    const centro = valor.getBoundingClientRect();
    const cx = centro.left + centro.width / 2;
    const cy = centro.top + centro.height / 2;
    const DUR = 1300;
    const voos = campos.filter((c) => c?.value).map((c, i, todos) => {
        const r = c.getBoundingClientRect();
        const ficha = h('span', { class: 'mv-bateu-ficha' }, `R$ ${c.value}`);
        camada.append(ficha);
        const f = ficha.getBoundingClientRect();
        const deX = r.left + 8 - f.left;
        const deY = r.top + r.height / 2 - f.top - f.height / 2;
        const sozinha = todos.length === 1;
        const meioX = sozinha ? cx - f.width / 2 : (i === 0 ? cx - 8 - f.width : cx + 8);   // lado a lado, um vão no meio
        const paradoX = meioX - f.left;
        const paradoY = cy - 58 - f.top - f.height / 2;
        const juntoX = cx - f.width / 2 - f.left;
        const juntoY = cy - f.top - f.height / 2;
        return ficha.animate([
            { transform: `translate(${deX}px, ${deY}px)`, opacity: 0, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
            { transform: `translate(${paradoX}px, ${paradoY}px)`, opacity: 1, offset: 0.42 },
            { transform: `translate(${paradoX}px, ${paradoY}px)`, opacity: 1, offset: 0.58, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
            { transform: `translate(${juntoX}px, ${juntoY}px) scale(0.82)`, opacity: 0 },
        ], { duration: DUR, delay: i * 60, fill: 'both' });
    });
    camada.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    const encaixe = mola(0.7, 0.4);
    valor.animate([{ opacity: 0, transform: 'scale(0.88)' }, { opacity: 1, transform: 'none' }], { duration: encaixe.duracao, delay: DUR * 0.86, easing: encaixe.easing, fill: 'backwards' });
    anel.animate([{ strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0.97, opacity: 1, offset: 0.04 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 700, delay: DUR * 0.9, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' });
    certo.animate([{ strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0.95, opacity: 1, offset: 0.05 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 420, delay: DUR * 0.9 + 560, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' });
    texto.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: DUR * 0.9 + 800, easing: 'ease-out', fill: 'backwards' });
    setTimeout(() => vibrar(12), DUR * 0.9 + 600);
    void voos;
    return new Promise((ok) => {
        let feito = false;
        const sair = () => {
            if (feito) return;
            feito = true;
            camada.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' }).finished.then(() => camada.remove(), () => camada.remove());
            ok();
        };
        camada.addEventListener('click', sair);
        setTimeout(sair, 3700);
    });
}
