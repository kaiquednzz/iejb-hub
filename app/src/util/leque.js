// Equipe em leque (D187): no dia escolhido da Escala, tocar nos rostinhos
// ("A L M +1") abre a equipe em leque: cada rosto sai voando do montinho até
// a sua linha, com o nome e o instrumento, um depois do outro; tocar de novo
// (ou fora, ou Esc) recolhe todo mundo de volta ao montinho.
// As pessoas vêm do próprio cartão do culto (a formação que já está na tela).
import { h } from './dom.js';
import { mola, menosMovimento } from './movimento.js';

const SAIR = mola(0.72, 0.42);
let aberto = null;
let fechouEm = 0;     // o toque que fechou (fora) não reabre no mesmo gesto

// rostos: o montinho tocado; pessoas: os links .pessoa-link da formação
export function abrirLeque(rostos, pessoas) {
    if (aberto) { aberto.fechar(); return; }
    if (performance.now() - fechouEm < 450) return;
    const lista = pessoas.filter((p) => !p.querySelector('.pessoa-nao-vai'));
    if (!lista.length) return;
    const linhas = lista.map((p) => h('li', { class: 'leque-linha' },
        p.querySelector('.pessoa-avatar')?.cloneNode(true),
        h('span', { class: 'leque-textos' },
            h('span', { class: 'leque-nome' }, p.querySelector('.pessoa-nome')?.firstChild?.textContent ?? ''),
            h('span', { class: 'leque-instrumento' }, p.querySelector('.pessoa-instrumento')?.textContent ?? ''))));
    const caixa = h('div', { class: 'leque', role: 'dialog', 'aria-label': 'Quem serve neste culto' }, h('ul', null, linhas));
    // Um fundo invisível na camada de cima: o toque fora só fecha (não abre outra coisa por baixo)
    const fundo = h('div', { class: 'leque-fundo', popover: 'manual' }, caixa);
    document.body.append(fundo);
    fundo.showPopover?.();

    // Onde abrir: embaixo dos rostos (ou em cima, se não couber)
    const r = rostos.getBoundingClientRect();
    const alto = caixa.offsetHeight;
    const largo = caixa.offsetWidth;
    const cima = r.bottom + 8 + alto > innerHeight - 90;
    const x = Math.min(Math.max(8, r.left - 6), innerWidth - largo - 8);
    const y = cima ? r.top - 8 - alto : r.bottom + 8;
    Object.assign(caixa.style, { left: `${x}px`, top: `${y}px` });

    // Cada linha sai do montinho (o meio dos rostos) com mola, uma depois da outra
    const origem = [r.left + r.width / 2, r.top + r.height / 2];
    const voo = (li) => {
        const b = li.getBoundingClientRect();
        return `translate(${(origem[0] - b.left - 19).toFixed(1)}px, ${(origem[1] - b.top - b.height / 2).toFixed(1)}px) scale(0.5)`;
    };
    if (!menosMovimento()) {
        caixa.style.transformOrigin = `${(origem[0] - x).toFixed(0)}px ${(origem[1] - y).toFixed(0)}px`;
        caixa.animate([{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'none' }], { duration: SAIR.duracao, easing: SAIR.easing });
        linhas.forEach((li, i) => li.animate([{ transform: voo(li), opacity: 0 }, { transform: 'none', opacity: 1 }],
            { duration: SAIR.duracao, delay: i * 40, easing: SAIR.easing, fill: 'backwards' }));
    }
    rostos.classList.add('leque-aberto');

    const tecla = (e) => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla);
    fundo.addEventListener('click', fechar);

    function fechar() {
        if (!aberto) return;
        aberto = null;
        fechouEm = performance.now();
        document.removeEventListener('keydown', tecla);
        rostos.classList.remove('leque-aberto');
        const tirar = () => fundo.remove();
        fundo.style.pointerEvents = 'none';   // já devolve o toque para a tela
        if (menosMovimento()) return tirar();
        const n = linhas.length;
        const ultimas = linhas.map((li, i) => li.animate([{ transform: 'none', opacity: 1 }, { transform: voo(li), opacity: 0 }],
            { duration: 240, delay: (n - 1 - i) * 25, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }));
        caixa.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.5)' }], { duration: 260, delay: 60, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
        Promise.all(ultimas.map((a) => a.finished)).then(tirar, tirar);
        setTimeout(tirar, 600);
    }
    aberto = { fechar };
}
