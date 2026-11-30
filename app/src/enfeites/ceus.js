// Céus das épocas (D150): o desenho que mora atrás do topo do Início.
//
// Cada função devolve o miolo de um <svg viewBox="0 0 360 260"> (o fundo
// escala para cobrir a largura e fica preso embaixo). As cores NÃO estão
// aqui: cada peça tem uma classe (c-* para preenchimento, t-* para traço) e
// enfeites.css pinta com os tokens da época (--ceu-1, --ceu-silhueta...),
// que têm valor no claro e no escuro. Trocar o tema não redesenha nada.
//
// Peças que mexem sozinhas levam uma classe de movimento (pisca, respira,
// gira, balanca, deriva, fogo, sobe-balao). Para mexer, o movimento fica num
// <g> de dentro e a posição num <g transform> de fora: animação de transform
// por CSS apaga o transform do atributo.
//
// O que é colorido de propósito (bandeirinhas, pipas, balões) usa CORES, que
// funcionam no claro e no escuro.

export const W = 360;
export const H = 260;
const CORES = ['#C8322B', '#F2C14E', '#4F7CB8', '#3E8E5E', '#F2A7A1'];

// Sorteio com semente: o céu é sempre o mesmo (estrelas não "pulam")
function sorteio(semente) {
    let s = semente;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

let id = 0;
// Céu em degradê + o halo (luz da estrela, do sol...). ids únicos: na troca
// de tela as duas telas convivem por um instante.
function fundo() {
    id += 1;
    const g = `ceu-g${id}`, halo = `ceu-h${id}`;
    return {
        halo: `url(#${halo})`,
        svg: `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="c-ceu1"/><stop offset="0.6" class="c-ceu2"/><stop offset="1" class="c-ceu3"/></linearGradient>
<radialGradient id="${halo}"><stop offset="0" class="c-halo"/><stop offset="1" class="c-halo-fim"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${g})"/>`,
    };
}

const estrelinhas = (n, ate, semente = 7) => {
    const r = sorteio(semente);
    let s = '';
    for (let i = 0; i < n; i++) {
        s += `<circle class="c-estrela pisca" style="--a:${(-r() * 3).toFixed(2)}s" cx="${(r() * W).toFixed(1)}" cy="${(r() * ate).toFixed(1)}" r="${(0.5 + r() * 1.1).toFixed(1)}"/>`;
    }
    return s;
};
// Estrela de quatro pontas; "baixo" estica a ponta de baixo (a de Belém aponta)
const estrela4 = (x, y, r, baixo = 1) =>
    `<path class="c-brilho" d="M${x} ${y - r} L${x + r * 0.16} ${y - r * 0.16} L${x + r} ${y} L${x + r * 0.16} ${y + r * 0.16} L${x} ${y + r * baixo} L${x - r * 0.16} ${y + r * 0.16} L${x - r} ${y} L${x - r * 0.16} ${y - r * 0.16} Z"/>`;
const nuvem = (x, y, s, op = 0.8) =>
    `<g class="c-nuvem" opacity="${op}" transform="translate(${x} ${y}) scale(${s})"><ellipse rx="22" ry="9"/><circle cx="-8" cy="-6" r="9"/><circle cx="6" cy="-9" r="11"/></g>`;

// Um mago no camelo, de perfil, olhando para a direita (pés em 0,0)
const camelo = (x, y, s) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})">
<path class="c-sil" d="M-12 -12 Q-12 -20 -5 -20 Q-2 -27 3 -20 Q8 -20 9 -14 L14 -22 Q16 -26 19 -25 L20 -22 L16 -20 L12 -11 Q10 -8 6 -8 L-10 -8 Q-13 -8 -12 -12Z"/>
<path class="t-sil" stroke-width="1.8" stroke-linecap="round" d="M-9 -9 L-10 0 M-5 -9 L-4 0 M4 -9 L3 0 M8 -9 L9 0"/>
<path class="c-sil" d="M-5 -20 L1 -20 L0 -31 Q-2 -33 -4 -31 Z"/><circle class="c-sil" cx="-2" cy="-34" r="2.4"/>
<path class="c-brilho" d="M-4.4 -36 l0.9 -2.4 0.9 1.4 0.9 -1.4 0.9 1.4 0.9 -1.4 0.5 2.4 z"/></g>`;

// Os três magos; t = 0 no 1º domingo do Advento, 1 quando chegam (24/12)
const magos = (t, chao) => {
    const x = 30 + t * 150;
    return camelo(x, chao - t * 6, 0.85) + camelo(x - 26, chao + 2 - t * 6, 0.8) + camelo(x - 50, chao + 4 - t * 5, 0.75);
};

// Belém ao longe: casas de teto reto, uma cúpula e janelas acesas
const belem = (x0, base) => {
    const casas = [[0, 26, 18], [16, 20, 26], [38, 30, 16], [64, 22, 22], [84, 28, 30], [108, 24, 20]];
    let s = '';
    casas.forEach(([dx, w, h], i) => {
        s += `<rect class="c-sil2" x="${x0 + dx}" y="${base - h}" width="${w}" height="${h}"/>`;
        if (i % 2 === 0) s += `<rect class="c-janela pisca" style="--a:${-i}s" x="${x0 + dx + w / 2 - 2}" y="${base - h + 6}" width="4" height="5"/>`;
    });
    return s + `<circle class="c-sil2" cx="${x0 + 99}" cy="${base - 30}" r="9"/><rect class="c-sil2" x="${x0 + 47}" y="${base - 44}" width="6" height="16"/>`;
};

// --- Natal ------------------------------------------------------------------------

// Advento: a estrela aponta Belém; os magos vêm vindo (progresso 0..1)
export function advento({ progresso = 0 } = {}) {
    const f = fundo();
    return `${f.svg}${estrelinhas(34, 160)}
<circle class="respira" cx="250" cy="96" r="62" fill="${f.halo}"/>
<path class="c-facho" d="M250 110 L218 205 L282 205 Z"/>
${estrela4(250, 96, 15, 2.1)}
<path class="c-sil2" d="M0 200 Q76 168 170 188 T360 176 V260 H0Z"/>${belem(226, 196)}
<path class="c-sil" d="M0 228 Q116 204 222 222 T360 214 V260 H0Z"/>
${magos(Math.min(1, Math.max(0, progresso)), 222)}`;
}

// Natal: a estrela parada sobre a estrebaria acesa; os magos chegaram
export function natal() {
    const f = fundo();
    return `${f.svg}${estrelinhas(34, 160)}
<circle class="respira" cx="272" cy="92" r="70" fill="${f.halo}"/>
<path class="c-facho c-facho-forte" d="M272 104 L250 196 L294 196 Z"/>
${estrela4(272, 92, 15, 2)}
<path class="c-sil2" d="M0 200 Q76 170 170 190 T360 180 V260 H0Z"/>
<path class="c-sil" d="M0 228 Q116 204 222 222 T360 214 V260 H0Z"/>
<ellipse class="respira" cx="272" cy="214" rx="46" ry="10" fill="${f.halo}"/>
<g transform="translate(272 216)"><path class="c-sil" d="M-30 0 V-26 L0 -46 L30 -26 V0 Z"/><path class="t-sil" stroke-width="4" fill="none" stroke-linejoin="round" d="M-34 -24 L0 -50 L34 -24"/>
<path class="c-brilho" d="M-11 0 V-17 Q0 -27 11 -17 V0Z"/><path class="c-sil" opacity="0.7" d="M-6 -4 h12 l-2 -5 h-8z"/></g>
${magos(1, 222)}`;
}

// --- Ano Novo ---------------------------------------------------------------------

export function anoNovo() {
    const f = fundo();
    const fogo = (x, y, r, a, n = 14) => {
        let s = `<g transform="translate(${x} ${y})"><g class="fogo" style="--a:${a}s">`;
        for (let k = 0; k < n; k++) {
            const ang = (k / n) * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
            s += `<line class="t-brilho" stroke-width="1.6" stroke-linecap="round" x1="${(c * r * 0.35).toFixed(1)}" y1="${(sn * r * 0.35).toFixed(1)}" x2="${(c * r).toFixed(1)}" y2="${(sn * r).toFixed(1)}"/><circle class="c-part" cx="${(c * r * 1.12).toFixed(1)}" cy="${(sn * r * 1.12).toFixed(1)}" r="1.3"/>`;
        }
        return `${s}</g></g>`;
    };
    return `${f.svg}${estrelinhas(26, 140)}${fogo(258, 128, 30, 0)}${fogo(110, 116, 22, -1.2, 12)}${fogo(320, 166, 16, -2.4, 10)}${fogo(60, 168, 14, -0.6, 10)}
<path class="c-sil2" d="M0 214 H360 V260 H0Z"/>
<g class="c-sil"><rect x="20" y="186" width="40" height="30"/><rect x="66" y="176" width="34" height="40"/><rect x="246" y="182" width="44" height="34"/><rect x="298" y="190" width="44" height="26"/>
<path d="M150 216 V176 L180 154 L210 176 V216 Z"/><rect x="174" y="118" width="12" height="40"/><path d="M172 120 L180 104 L188 120 Z"/><rect x="179" y="92" width="2" height="12"/><rect x="175" y="96" width="10" height="2"/></g>
<rect class="c-janela pisca" x="176" y="190" width="8" height="12" rx="4"/>`;
}

// --- Semana Santa, Sexta-feira Santa, Páscoa, Pentecostes ---------------------------

// Folha de palmeira: nervura curva com folíolos dos dois lados
const palma = (x, y, ang, comp, atraso) => {
    let s = `<g transform="translate(${x} ${y}) rotate(${ang})"><g class="balanca" style="--a:${atraso}s"><path class="t-folha" stroke-width="2.4" fill="none" stroke-linecap="round" d="M0 0 Q${comp * 0.5} ${comp * 0.12} ${comp} ${comp * 0.36}"/>`;
    for (let i = 1; i <= 13; i++) {
        const t = i / 14, px = comp * t, py = comp * 0.12 * 2 * t * (1 - t) + comp * 0.36 * t * t;
        const l = 26 * Math.sin(Math.PI * (0.25 + t * 0.7));
        const [a, b] = i % 2 ? ['t-folha', 't-folha2'] : ['t-folha2', 't-folha'];
        s += `<path class="${a}" stroke-width="3" fill="none" stroke-linecap="round" d="M${px.toFixed(1)} ${py.toFixed(1)} q${(l * 0.3).toFixed(1)} ${(-l * 0.9).toFixed(1)} ${(l * 0.75).toFixed(1)} ${(-l * 1.05).toFixed(1)}"/>`
            + `<path class="${b}" stroke-width="3" fill="none" stroke-linecap="round" d="M${px.toFixed(1)} ${py.toFixed(1)} q${(l * 0.5).toFixed(1)} ${(l * 0.5).toFixed(1)} ${(l * 0.95).toFixed(1)} ${(l * 0.55).toFixed(1)}"/>`;
    }
    return `${s}</g></g>`;
};

// Domingo de Ramos: manhã, a muralha e o portão de Jerusalém, palmas pelos cantos
export function semanaSanta() {
    const f = fundo();
    return `${f.svg}<circle class="c-brilho" opacity="0.35" cx="80" cy="96" r="30"/>
<path class="c-sil" d="M0 206 H360 V260 H0Z"/>
<g class="c-sil2"><circle cx="222" cy="166" r="16"/><rect x="206" y="166" width="32" height="20"/><rect x="128" y="150" width="14" height="40"/><path d="M126 150 L135 138 L144 150Z"/></g>
<path class="c-sil" d="M0 214 V184 h10 v-6 h8 v6 h10 v-6 h8 v6 h10 v-6 h8 v6 h10 v-6 h8 v6 H360 V214 Z"/>
<path class="c-ceu1" opacity="0.6" d="M160 214 V196 Q180 176 200 196 V214 Z"/>
${palma(-14, 122, 4, 134, 0)}${palma(374, 96, 160, 130, -1.6)}
<path class="t-folha" stroke-width="3" fill="none" stroke-linecap="round" d="M40 224 q30 -8 60 0 M230 226 q34 -9 70 -1"/>`;
}

// Sexta-feira Santa: as três cruzes no monte, nada mexe
export function sextaSanta() {
    const f = fundo();
    const cruz = (x, y, h, w) => `<rect class="c-sil" x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}"/><rect class="c-sil" x="${x - h * 0.28}" y="${y - h * 0.78}" width="${h * 0.56}" height="${w * 0.8}"/>`;
    return `${f.svg}<path class="c-sil2" d="M0 230 Q180 150 360 230 V260 H0Z"/>${cruz(180, 182, 70, 6)}${cruz(136, 200, 46, 4)}${cruz(224, 200, 46, 4)}`;
}

// Páscoa: o sol nasce de trás do túmulo vazio; lírios na frente
export function pascoa() {
    const f = fundo();
    let raios = '';
    for (let k = 0; k < 16; k++) raios += `<path class="c-raio" d="M0 0 L-5 -150 L5 -150 Z" transform="rotate(${(k / 16) * 360})"/>`;
    const lirio = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="t-verde" stroke-width="2" d="M0 0 V-34"/>
<path class="c-lirio" stroke-width="0.8" d="M0 -34 Q-9 -40 -10 -52 Q-3 -46 0 -48 Q3 -46 10 -52 Q9 -40 0 -34Z"/><path class="c-verde" d="M0 -14 q-10 -4 -12 -14 q8 2 12 10"/></g>`;
    return `${f.svg}<g class="sol"><g transform="translate(244 186)"><g class="gira">${raios}</g></g><circle cx="244" cy="186" r="70" fill="${f.halo}"/><circle class="c-brilho" cx="244" cy="186" r="30"/></g>
<path class="c-sil2" d="M130 260 C140 196 190 168 250 168 C310 168 360 200 360 200 V260Z"/>
<path class="c-sil" d="M206 230 V206 C206 190 220 182 232 182 C244 182 258 190 258 206 V230Z"/>
<circle class="c-sil2 t-sil" stroke-width="2" cx="292" cy="216" r="20"/>
<path class="c-verde" d="M0 226 Q180 210 360 230 V260 H0Z"/>${lirio(40, 236, 1)}${lirio(62, 238, 0.85)}${lirio(86, 240, 0.7)}`;
}

// Pentecostes: a pomba no alto, vento e as línguas de fogo
export function pentecostes() {
    const f = fundo();
    const linguas = [70, 125, 180, 235, 290].map((x, i) => `<g class="respira" style="--a:${-i * 0.8}s"><path class="c-brilho" d="M${x} ${202 - (i % 2) * 6} c-6 0 -9 -5 -9 -10 c0 -8 6 -12 7 -19 c2 5 2 8 5 11 c2 -3 3 -5 3 -8 c4 5 4 10 4 16 c0 6 -4 10 -10 10z"/></g>`).join('');
    const vento = [0, 1, 2].map((i) => `<path class="t-part deriva" style="animation-duration:${18 + i * 6}s" stroke-width="1.4" fill="none" opacity="0.4" stroke-linecap="round" d="M${-20 + i * 40} ${90 + i * 34} q60 -18 120 0 t120 0"/>`).join('');
    return `${f.svg}<circle class="respira" cx="260" cy="100" r="70" fill="${f.halo}"/>${vento}
<g transform="translate(260 100)"><path class="c-pomba" d="M0 0 C-14 -4 -34 -18 -46 -10 C-34 -6 -24 2 -12 6 C-20 10 -20 18 -16 22 C-8 16 0 12 4 8 C8 12 12 20 22 18 C18 12 16 6 14 2 C26 -4 40 -18 48 -12 C36 -18 18 -8 0 0Z"/><circle class="c-sil" cx="20" cy="2" r="1.4"/></g>
<path class="c-sil" d="M0 226 Q180 214 360 226 V260 H0Z"/>${linguas}`;
}

// --- Datas da família e da igreja -----------------------------------------------------

const flor = (x, y, r, classe) => {
    let s = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`;
    for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        s += `<circle class="${classe}" cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${(r * 0.85).toFixed(1)}"/>`;
    }
    return `${s}<circle class="c-brilho" r="${(r * 0.6).toFixed(1)}"/></g>`;
};

// Dia das Mães: céu rosado e um canteiro de flores
export function maes() {
    const f = fundo();
    const r = sorteio(3);
    let canteiro = '';
    for (let i = 0; i < 17; i++) {
        const x = 10 + i * 21 + r() * 8, y = 194 + r() * 12;
        canteiro += `<path class="t-sil" stroke-width="2" d="M${x.toFixed(1)} ${(y + 30).toFixed(1)} V${y.toFixed(1)}"/>${flor(x, y, 4 + r() * 3, i % 3 ? 'c-part' : 'c-lirio')}`;
    }
    return `${f.svg}${nuvem(80, 116, 1.1, 0.6)}${nuvem(236, 104, 0.9, 0.5)}<path class="c-sil2" d="M0 206 Q180 190 360 206 V260 H0Z"/>${canteiro}`;
}

// Namorados: dois passarinhos no galho, ao entardecer
export function namorados() {
    const f = fundo();
    const passaro = (x, y, s, vira) => `<g transform="translate(${x} ${y}) scale(${vira * s} ${s})"><ellipse class="c-brilho" cy="-8" rx="11" ry="8"/><circle class="c-brilho" cx="8" cy="-14" r="5.5"/><path class="c-sil" d="M13 -14 l5 1.5 -5 1.5z"/><path class="c-brilho" d="M-9 -8 l-9 -5 2 7z"/><circle class="c-sil" cx="9.5" cy="-15" r="1"/></g>`;
    return `${f.svg}<path class="t-sil" stroke-width="5" fill="none" stroke-linecap="round" d="M-10 170 Q96 160 210 180 Q240 186 262 178"/>
<path class="c-sil2" d="M126 168 q10 -14 26 -12 q-8 10 -26 12z M200 178 q14 4 20 18 q-14 -2 -20 -18z"/>
${passaro(158, 168, 1, 1)}${passaro(194, 174, 0.95, -1)}<path class="c-sil2" d="M0 240 Q180 228 360 240 V260 H0Z"/>`;
}

// Dia do Pastor (Salmo 23): pasto verde, águas tranquilas, ovelhas e o cajado
export function pastor() {
    const f = fundo();
    const ovelha = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse class="c-la" cy="-8" rx="11" ry="7.5"/><circle class="c-la" cx="-7" cy="-12" r="5"/><circle class="c-la" cx="6" cy="-13" r="5"/><ellipse class="c-cara" cx="12" cy="-9" rx="3.6" ry="4.4"/><path class="t-cara" stroke-width="1.8" d="M-6 -2 v4 M5 -2 v4"/></g>`;
    return `${f.svg}<g class="deriva">${nuvem(70, 110, 1.2, 0.7)}${nuvem(210, 100, 0.9, 0.6)}</g>
<path class="c-sil2" d="M0 196 Q96 170 190 190 T360 180 V260 H0Z"/>
<path class="c-agua" d="M160 214 Q250 200 360 212 V230 Q250 222 160 230 Z"/>
<path class="c-sil" d="M0 222 Q106 208 212 228 T360 232 V260 H0Z"/>
${ovelha(60, 226, 1)}${ovelha(100, 232, 0.8)}${ovelha(262, 196, 0.6)}
<path class="t-madeira" stroke-width="3.5" fill="none" stroke-linecap="round" d="M316 236 V170 q0 -12 -10 -12 q-10 0 -10 10"/>`;
}

// Dia dos Pais (Salmo 1): a árvore firme junto ao riacho
export function pais() {
    const f = fundo();
    const r = sorteio(5);
    let copa = '';
    for (let i = 0; i < 9; i++) copa += `<circle class="${i % 2 ? 'c-sil' : 'c-sil2'}" cx="${(244 + (r() - 0.5) * 70).toFixed(1)}" cy="${(130 + (r() - 0.5) * 50).toFixed(1)}" r="${(20 + r() * 10).toFixed(1)}"/>`;
    return `${f.svg}<circle class="c-brilho" opacity="0.8" cx="80" cy="84" r="22"/><g class="deriva">${nuvem(170, 104, 1, 0.6)}</g>
<path class="c-sil2" d="M0 206 Q180 190 360 206 V260 H0Z"/>
<path class="c-agua" d="M0 222 Q126 214 212 230 T360 226 V240 Q254 238 212 244 T0 236Z"/>
<path class="t-madeira" stroke-width="7" stroke-linecap="round" d="M240 220 V150 M240 180 l-18 -18 M242 170 l16 -14"/>
<g class="balanca" style="--origem:50% 100%">${copa}</g>
<path class="c-sil" d="M0 240 Q180 232 360 244 V260 H0Z"/>`;
}

// Dia das Crianças: pipas e balões no céu azul
export function criancas() {
    const f = fundo();
    const pipa = (x, y, c1, c2, a) => `<g class="balanca" style="--origem:50% 100%;--a:${a}s"><path fill="${c1}" d="M${x} ${y - 22} L${x + 15} ${y} L${x} ${y + 24} L${x - 15} ${y} Z"/><path stroke="${c2}" stroke-width="1" d="M${x} ${y - 22} V${y + 24} M${x - 15} ${y} H${x + 15}"/><path stroke="${c2}" stroke-width="1.2" fill="none" d="M${x} ${y + 24} q8 12 0 24 q-8 12 0 24"/></g>`;
    const balao = (x, c, a) => `<g class="sobe-balao" style="--a:${a}s"><ellipse fill="${c}" cx="${x}" cy="200" rx="11" ry="14"/><path stroke="${c}" stroke-width="1" fill="none" d="M${x} 214 q-4 10 2 22"/></g>`;
    return `${f.svg}<g class="deriva">${nuvem(60, 112, 1, 0.85)}${nuvem(210, 102, 0.8, 0.8)}</g>
${pipa(282, 124, CORES[0], '#8F0D0B', 0)}${pipa(118, 126, CORES[1], '#B07E1E', -2)}
${balao(40, CORES[2], 0)}${balao(316, CORES[0], -5)}${balao(190, CORES[3], -9)}
<path class="c-sil" d="M0 226 Q180 210 360 226 V260 H0Z"/>`;
}

// Reforma: a porta de Wittenberg com as teses, a rosa de Lutero ao fundo
export function reforma() {
    const f = fundo();
    let rosa = '<g transform="translate(282 112)"><g class="respira">';
    for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        rosa += `<circle class="c-brilho" opacity="0.16" cx="${(Math.cos(a) * 26).toFixed(1)}" cy="${(Math.sin(a) * 26).toFixed(1)}" r="22"/>`;
    }
    rosa += '<circle class="c-ceu3" opacity="0.5" r="18"/><path class="c-sil" opacity="0.35" d="M-4 -12 h8 v8 h8 v8 h-8 v12 h-8 v-12 h-8 v-8 h8z"/></g></g>';
    return `${f.svg}${rosa}<path class="c-sil2" d="M0 220 H360 V260 H0Z"/>
<g transform="translate(116 220)"><path class="c-sil" d="M-46 0 V-80 Q0 -126 46 -80 V0Z"/><path class="c-sil2" opacity="0.35" d="M-36 0 V-74 Q0 -110 36 -74 V0Z"/>
<rect class="c-papel" x="-14" y="-74" width="28" height="36"/><path class="t-texto-papel" stroke-width="1.2" d="M-9 -66 h18 M-9 -60 h18 M-9 -54 h14 M-9 -48 h18"/><circle class="c-sil" cy="-74" r="1.8"/></g>`;
}

// Aniversário da IEJB (julho): bandeirinhas atravessando o topo
export function aniversario() {
    const f = fundo();
    const fio = (y0, amp, n, atraso) => {
        let s = `<path class="t-sil" stroke-width="1.2" fill="none" opacity="0.7" d="M-10 ${y0} Q180 ${y0 + amp * 2} 370 ${y0}"/>`;
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, x = -10 + 380 * t, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * (y0 + amp * 2) + t * t * y0;
            s += `<g class="balanca" style="--origem:50% 0%;--a:${(-i * 0.4 + atraso).toFixed(1)}s"><path fill="${CORES[i % CORES.length]}" d="M${(x - 8).toFixed(1)} ${y.toFixed(1)} h16 l-8 18z"/></g>`;
        }
        return s;
    };
    return `${f.svg}${fio(112, 24, 12, 0)}${fio(156, 20, 10, -1)}<path class="c-sil2" d="M0 236 Q180 226 360 236 V260 H0Z"/>`;
}
