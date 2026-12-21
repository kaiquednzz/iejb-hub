// Números que rolam, como um odômetro (D187). Cada dígito é uma fita com o
// dígito de antes e o de agora; trocou o valor, a fita rola (só transform),
// os dígitos iguais ficam parados. A direção diz para onde rolar: mês
// seguinte rola para cima, mês anterior para baixo; um número que só cresce
// rola para cima. A primeira vez na sessão, os dígitos sobem a partir do 0.
//   odometro('R$ 1.234,56', { chave: 'fin-sobrou', ordem: '2026-12' })
// O texto inteiro fica para o leitor de tela (sr-only) e é o único texto do
// elemento: os dígitos que aparecem vêm do CSS (content: attr(data-c)), então
// copiar ou ler o textContent dá o número uma vez só. Com "reduzir movimento", é só o texto.
import { h } from './dom.js';
import { mola, menosMovimento } from './movimento.js';

const vistos = new Map();       // chave → { texto, ordem }
const ROLAR = mola(0.8, 0.5);

export function odometro(texto, { chave, ordem = null } = {}) {
    texto = String(texto);
    const antes = vistos.get(chave);
    vistos.set(chave, { texto, ordem });
    const el = h('span', { class: 'odometro' }, h('span', { class: 'sr-only' }, texto));
    if (menosMovimento() || (antes && antes.texto === texto)) { el.textContent = texto; return el; }
    // Direção: pela ordem (mês) quando há; senão pelo valor
    const numero = (t) => Number(String(t).replace(/[^\d,-]/g, '').replace(',', '.')) || 0;
    const sobe = antes ? ((ordem != null && antes.ordem != null && ordem !== antes.ordem) ? ordem > antes.ordem : numero(texto) >= numero(antes.texto)) : true;
    // Alinha pela direita (os centavos com os centavos)
    const velho = antes ? antes.texto : texto.replace(/\d/g, '0');
    const tamanho = Math.max(velho.length, texto.length);
    const a = velho.padStart(tamanho, ' ');
    const b = texto.padStart(tamanho, ' ');
    let k = 0;
    for (let i = 0; i < tamanho; i++) {
        const de = a[i];
        const para = b[i];
        const preenchimento = i < tamanho - texto.length;   // só alinhamento, não é do texto novo
        if (preenchimento) continue;
        if (!/\d/.test(para) || de === para) {
            el.append(h('span', { class: 'odo-fixo', 'aria-hidden': 'true', 'data-c': para }));
            continue;
        }
        const ordemFita = sobe ? [de, para] : [para, de];
        const fita = h('span', { class: 'odo-fita' }, ordemFita.map((d) => h('span', { 'data-c': /\d/.test(d) ? d : '\u00a0' })));
        // a largura é a do dígito novo (o velho é só a passagem)
        const coluna = h('span', { class: 'odo-coluna', 'aria-hidden': 'true' }, h('span', { class: 'odo-molde', 'data-c': para }), fita);
        el.append(coluna);
        const atraso = (tamanho - i) * 22 + (antes ? 0 : 120);
        fita.animate(sobe ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-50%)' }] : [{ transform: 'translateY(-50%)' }, { transform: 'translateY(0)' }],
            { duration: ROLAR.duracao, delay: atraso, easing: ROLAR.easing, fill: 'both' });
        k += 1;
    }
    if (!k) el.textContent = texto;
    return el;
}
