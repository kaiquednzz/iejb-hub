// A logo oficial ("Uma igreja família") montada com as mesmas peças e classes
// da abertura (o estilo .marca-iejb está no index.html).
const SVG = 'http://www.w3.org/2000/svg';
const PECAS = [['c1', 'canto-1'], ['c2', 'canto-2'], ['c3', 'canto-3'], ['c4', 'canto-4'],
    ['li', 'letra-i'], ['le', 'letra-e'], ['lj', 'letra-j'], ['lb', 'letra-b'],
    ['f2', 'chama-2'], ['f3', 'chama-3'], ['f1', 'chama-1']];
const FRASE = [['UMA', 362, 272], ['IGREJA', 513, 416], ['FAMÍLIA', 665, 488]];

function svg(tag, atributos, texto) {
    const el = document.createElementNS(SVG, tag);
    for (const [nome, valor] of Object.entries(atributos)) el.setAttribute(nome, valor);
    if (texto) el.textContent = texto;
    return el;
}

export function marcaOficial() {
    const marca = document.createElement('div');
    marca.className = 'marca-iejb';
    marca.setAttribute('role', 'img');
    marca.setAttribute('aria-label', 'IEJB, uma igreja família. Atos 2:42');

    const simbolo = document.createElement('div');
    simbolo.className = 'mi-simbolo';
    for (const [classe, arquivo] of PECAS) {
        const img = document.createElement('img');
        img.className = `mi-peca mi-${classe}`;
        img.src = `/abertura/${arquivo}.png`;
        img.alt = '';
        simbolo.append(img);
    }

    const frase = svg('svg', { class: 'mi-frase', viewBox: '80 80 742 620', 'aria-hidden': 'true' });
    for (const [texto, y, largura] of FRASE) {
        frase.append(svg('text', { x: 335, y, 'font-size': 158, textLength: largura, lengthAdjust: 'spacingAndGlyphs' }, texto));
    }
    frase.append(svg('text', { class: 'mi-atos', x: 590, y: 702 }, 'ATOS 2:42'));

    marca.append(simbolo, frase);
    return marca;
}
