// Dois detalhes de rolagem (redesign v2):
//
// 1. Título que encolhe: quando o título grande da tela (h1) sai de vista,
//    o nome aparece pequeno no meio do cabeçalho, como nos apps do iPhone.
// 2. Puxar para atualizar: no app instalado (no Safari a própria página já
//    faz isso), puxar a tela para baixo no topo estica uma gota (D187) e,
//    soltando depois do ponto, recarrega a tela atual.
import { chama } from './chama.js';
import { mola } from './movimento.js';

export function ligarTituloCompacto(tela) {
    const titulo = tela.querySelector('main h1:not(.sr-only)');
    const cabecalho = tela.querySelector('.cabecalho');
    const compacto = cabecalho?.querySelector('.cabecalho-compacto');
    // no Início o título é o "Boa noite": não sobe para o cabeçalho
    if (!titulo || titulo.classList.contains('inicio-ola') || !compacto) return;
    // Nas áreas, o nome da área já está no cabeçalho; nas abas, usa o título
    if (!compacto.textContent) compacto.textContent = titulo.firstChild?.textContent?.trim() ?? titulo.textContent.trim();
    // Um comportamento só para todo título grande (D195): encolhe até virar o
    // pequeno. No computador o cabeçalho some e não há para onde ir.
    if (titulo.matches('.casa-nome, .titulo-tela') && cabecalho.offsetWidth && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        encolherTitulo(tela, titulo, cabecalho, compacto);
        return;
    }
    if (!('IntersectionObserver' in window)) return;
    const observador = new IntersectionObserver(([e]) => {
        if (!tela.isConnected) return observador.disconnect();
        cabecalho.classList.toggle('titulo-fora', !e.isIntersecting && e.boundingClientRect.top < 80);
    }, { rootMargin: '-64px 0px 0px 0px' });
    observador.observe(titulo);
}

// Título grande que encolhe ao rolar, como no iOS (D187, revisto na D195). A
// viagem começa exatamente com a tela parada no topo e termina quando o título,
// só com a rolagem, alcançaria o meio do cabeçalho: assim ele nunca nasce já
// encolhido (nas abas mais altas ele pulava 7 px logo depois de entrar) e
// encosta no lugar do pequeno sem tranco. Tudo preso à rolagem: rolar de volta
// desfaz, sem animação própria para interromper. Só transform/opacity.
const desligarTitulo = new WeakMap();
function encolherTitulo(tela, titulo, cabecalho, compacto) {
    desligarTitulo.get(tela)?.();   // tela viva que voltou: refaz as medidas
    let m = null;
    let quadro = 0;
    const medir = () => {
        titulo.style.transform = '';
        const r = titulo.getBoundingClientRect();
        const c = cabecalho.getBoundingClientRect();
        const alvo = compacto.getBoundingClientRect();
        const fonte = parseFloat(getComputedStyle(titulo).fontSize) || 34;
        const fontePequena = parseFloat(getComputedStyle(compacto).fontSize) || 16;
        const meioNoTopo = r.top + scrollY + r.height / 2;   // meio do título com a tela no topo
        m = {
            viagem: Math.max(24, meioNoTopo - (alvo.top + alvo.height / 2 - Math.max(0, c.top))),
            dx: alvo.left + alvo.width / 2 - (r.left + r.width / 2),
            fim: fontePequena / fonte,
        };
    };
    const pintar = () => {
        quadro = 0;
        if (!tela.isConnected) { desligar(); return; }
        if (!m) medir();
        const p = Math.min(1, Math.max(0, scrollY / m.viagem));
        const suave = p * p * (3 - 2 * p);
        const lado = 1 - (1 - p) ** 3;                         // vai logo para o meio: não passa por cima do "‹ Voltar"
        const troca = Math.min(1, Math.max(0, (p - 0.95) / 0.05));   // só no lugar final um apaga e o outro acende: antes, parando ali, apareciam dois títulos
        titulo.style.transform = p ? `translateX(${(m.dx * lado).toFixed(1)}px) scale(${(1 + (m.fim - 1) * suave).toFixed(4)})` : '';
        titulo.style.opacity = troca ? String(1 - troca) : '';
        titulo.classList.toggle('encolhendo', p > 0);
        compacto.style.opacity = String(troca);
        cabecalho.classList.toggle('titulo-fora', troca >= 1);
    };
    const aoRolar = () => { if (!quadro) quadro = requestAnimationFrame(pintar); };
    const aoMudar = () => { m = null; aoRolar(); };
    const desligar = () => { removeEventListener('scroll', aoRolar); removeEventListener('resize', aoMudar); cancelAnimationFrame(quadro); };
    desligarTitulo.set(tela, desligar);
    addEventListener('scroll', aoRolar, { passive: true });
    addEventListener('resize', aoMudar, { passive: true });
    compacto.style.transition = 'none';
    pintar();                                // já no primeiro quadro, não um depois
    document.fonts?.ready.then(() => { if (tela.isConnected) aoMudar(); });
}

const LIMITE = 72;   // quanto puxar (px) para valer
const RESISTENCIA = 0.45;

// Puxar para atualizar com gota (D187): puxar estica uma gota vinho pendurada
// embaixo do cabeçalho (o pescoço afina e a bola engorda conforme o dedo
// desce). Passou do ponto e soltou: o pescoço arrebenta, a bola pinga um
// pouco mais para baixo com mola, acende a chama enquanto recarrega e some
// numa onda. Não passou: tudo volta para cima.
// O pescoço é um caminho SVG que encosta na bola (a mesma cor: as duas
// formas viram uma só); a bola anda por transform.
const NS = 'http://www.w3.org/2000/svg';
const GOTA = { largura: 80, altura: 170, topo: 34, bola: [10, 17], pingo: 16 };

export function ligarPuxarParaAtualizar(recarregar) {
    const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (!instalado || !('ontouchstart' in window)) return;

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'puxar-pescoco');
    svg.setAttribute('width', GOTA.largura);
    svg.setAttribute('height', GOTA.altura);
    svg.setAttribute('aria-hidden', 'true');
    const pescoco = document.createElementNS(NS, 'path');
    svg.append(pescoco);
    const bola = Object.assign(document.createElement('span'), { className: 'puxar-bola' });
    bola.append(chama('chama-puxar'));
    const onda = Object.assign(document.createElement('span'), { className: 'puxar-onda' });
    const indicador = Object.assign(document.createElement('div'), { className: 'puxar' });
    indicador.setAttribute('role', 'status');
    indicador.setAttribute('aria-live', 'polite');
    indicador.append(svg, onda, bola);
    document.body.append(indicador);

    let inicio = null;
    let distancia = 0;
    let ocupado = false;     // gota pingando/recarregando: não começa outra
    const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const podeComecar = (alvo) => !ocupado && window.scrollY <= 0 && !document.querySelector('dialog[open]')
        && !alvo.closest('input, textarea, select, .montar-area, [data-sem-puxar]');

    document.addEventListener('touchstart', (e) => {
        inicio = e.touches.length === 1 && podeComecar(e.target) ? e.touches[0].clientY : null;
        distancia = 0;
        if (inicio === null) return;
        // pendura embaixo do cabeçalho da tela atual
        const base = document.querySelector('#app .cabecalho')?.getBoundingClientRect().bottom ?? 0;
        indicador.style.top = `${Math.max(0, base)}px`;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (inicio === null) return;
        const dy = e.touches[0].clientY - inicio;
        if (dy <= 0 || window.scrollY > 0) { distancia = 0; desenhar(0); return; }
        distancia = dy * RESISTENCIA;
        desenhar(distancia);
    }, { passive: true });

    document.addEventListener('touchend', () => {
        if (inicio === null) return;
        inicio = null;
        const d = distancia;
        distancia = 0;
        if (d >= LIMITE) pingar(d);
        else recolher(d);
    });

    // Forma da gota para uma puxada d (px)
    function forma(d) {
        const p = Math.min(d / LIMITE, 1);
        const alem = Math.max(0, d - LIMITE);
        const cx = GOTA.largura / 2;
        const r = GOTA.bola[0] + (GOTA.bola[1] - GOTA.bola[0]) * p;
        const c = 6 + Math.min(d, LIMITE * 1.4) * 0.95 - alem * 0.25;    // centro da bola
        const topo = GOTA.topo * (1 - 0.35 * p);                          // menisco que segura
        const pesc = Math.max(1.6, r * 0.75 * (1 - p * 0.82));             // meia largura do pescoço
        return { p, cx, r, c, topo, pesc };
    }

    function caminho({ cx, r, c, topo, pesc }, recuo = 0) {
        // recuo 0..1: o pescoço arrebentado sobe de volta para o menisco
        const fim = Math.max(2, (c - r * 0.2) * (1 - recuo));
        const meio = fim * 0.55;
        const t = topo / 2;
        const w = Math.max(0.5, pesc * (1 - recuo * 0.6));
        const rb = Math.min(r * 0.85, Math.max(w, r * 0.85 * (1 - recuo)));
        return `M${cx - t},0 C${cx - t},${meio * 0.35} ${cx - w},${meio * 0.6} ${cx - w},${meio} `
            + `C${cx - w},${(meio + fim) / 2} ${cx - rb},${fim - rb * 0.6} ${cx - rb},${fim} `
            + `L${cx + rb},${fim} C${cx + rb},${fim - rb * 0.6} ${cx + w},${(meio + fim) / 2} ${cx + w},${meio} `
            + `C${cx + w},${meio * 0.6} ${cx + t},${meio * 0.35} ${cx + t},0 Z`;
    }

    function desenhar(d) {
        indicador.classList.toggle('visivel', d > 4);
        indicador.classList.toggle('pronto', d >= LIMITE);
        if (d <= 4) return;
        bola.style.opacity = '';
        const f = forma(d);
        // sem movimento: só a bola, parada, acendendo conforme puxa
        pescoco.setAttribute('d', reduzido() ? '' : caminho(f));
        bola.style.transform = reduzido() ? `translateY(24px) scale(${0.6 + f.p * 0.4})` : `translateY(${f.c}px) scale(${f.r / GOTA.bola[1]})`;
        indicador.style.setProperty('--progresso', f.p.toFixed(3));
    }

    // Soltou antes do ponto: a gota volta para dentro do cabeçalho
    function recolher(d) {
        if (d <= 4) { desenhar(0); return; }
        const f = forma(d);
        if (reduzido()) { desenhar(0); return; }
        tween(220, (k) => { pescoco.setAttribute('d', caminho({ ...f, c: f.c * (1 - k), r: f.r * (1 - k * 0.6) })); });
        bola.animate([{ transform: bola.style.transform, opacity: 1 }, { transform: 'translateY(0px) scale(0.3)', opacity: 0 }],
            { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }).finished.then(() => {
            bola.style.opacity = '0';
            bola.getAnimations().forEach((a) => a.cancel());
            desenhar(0);
        }, () => {});
    }

    // Passou do ponto: arrebenta, pinga, recarrega, some numa onda
    function pingar(d) {
        ocupado = true;
        const f = forma(d);
        const desce = f.c + GOTA.pingo;
        indicador.classList.add('carregando');
        indicador.setAttribute('aria-label', 'Atualizando');
        recarregar();
        if (reduzido()) {
            setTimeout(() => { indicador.classList.remove('carregando'); desenhar(0); ocupado = false; }, 700);
            return;
        }
        // o pescoço arrebenta e o menisco sobe com uma mola curta
        tween(240, (k) => { pescoco.setAttribute('d', k >= 1 ? '' : caminho(f, k)); });
        const molaPingo = mola(0.55, 0.42);
        bola.style.transform = `translateY(${desce}px) scale(1)`;
        bola.animate([{ transform: `translateY(${f.c}px) scale(${f.r / GOTA.bola[1]}, ${(f.r / GOTA.bola[1]) * 1.12})` }, { transform: `translateY(${desce}px) scale(1)` }],
            { duration: molaPingo.duracao, easing: molaPingo.easing });
        setTimeout(() => {
            // a onda: a bola se espalha e some, um anel abre em volta
            onda.style.transform = `translateY(${desce}px)`;
            onda.animate([{ transform: `translateY(${desce}px) scale(0.6)`, opacity: 0.55 }, { transform: `translateY(${desce}px) scale(2.4)`, opacity: 0 }],
                { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
            bola.animate([{ transform: `translateY(${desce}px) scale(1)`, opacity: 1 }, { transform: `translateY(${desce}px) scale(1.35)`, opacity: 0 }],
                { duration: 300, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }).finished.then(() => {
                bola.style.opacity = '0';   // fica sumida enquanto o indicador apaga
                bola.getAnimations().forEach((a) => a.cancel());
                indicador.classList.remove('carregando');
                indicador.removeAttribute('aria-label');
                desenhar(0);
                ocupado = false;
            }, () => { ocupado = false; });
        }, 760);
    }
}

// Interpolação curta por quadro, só para o caminho do pescoço (o "d" do SVG
// não anima por CSS no Safari). Para sozinha ao chegar.
function tween(ms, aoQuadro) {
    const t0 = performance.now();
    const passo = (agora) => {
        const k = Math.min(1, (agora - t0) / ms);
        aoQuadro(1 - (1 - k) ** 3);
        if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
}
