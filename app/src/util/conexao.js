// Faixa de conexão (D88). Sem internet, uma faixa discreta embaixo do topo
// avisa que o app está mostrando o que já estava salvo; quando a internet
// volta, ela diz "Conectado de novo" e some. Sem isso, um botão que falha
// offline parece defeito.
import { h, icone } from './dom.js';

let faixa = null;
let timer = null;

function mostrar(texto, classe) {
    clearTimeout(timer);
    if (!faixa) {
        faixa = h('div', { class: 'faixa-conexao', role: 'status', 'aria-live': 'polite' });
        document.body.append(faixa);
    }
    faixa.className = `faixa-conexao ${classe}`;
    faixa.replaceChildren(icone(classe === 'online' ? 'certo' : 'alerta', 'icone icone-p'), h('span', null, texto));
    requestAnimationFrame(() => faixa.classList.add('visivel'));
}

function esconder() {
    faixa?.classList.remove('visivel');
}

export function vigiarConexao() {
    addEventListener('offline', () => mostrar('Sem internet. Mostrando o que já estava salvo.', 'offline'));
    addEventListener('online', () => {
        if (!faixa?.classList.contains('visivel')) return;
        mostrar('Conectado de novo.', 'online');
        timer = setTimeout(esconder, 2200);
    });
    if (!navigator.onLine) mostrar('Sem internet. Mostrando o que já estava salvo.', 'offline');
}
