// Voltar arrastando da borda esquerda (D88, D195), como no iPhone. Só no app
// instalado (no Safari o próprio navegador já tem esse gesto) e só nas telas
// que têm o botão de voltar no topo.
//
// O conteúdo acompanha o dedo e, por baixo, aparece a tela anterior DE VERDADE
// (a aba viva, no ponto em que a rolagem ficou), andando um pouco atrás.
// Cabeçalho e barra de abas não saem do lugar. Soltando depois de um terço da
// largura (ou num movimento rápido) ela volta; senão, retorna com mola.
import { telaViva, rolagens } from './telas-vivas.js';
import { mola } from './movimento.js';

const BORDA = 24;
const ATRAS = 0.28;                       // quanto a tela de baixo começa recuada (igual à troca de tela)
const VOLTA = mola(1 - 1e-6, 0.34);

export function ligarVoltarArrastando() {
    const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (!instalado || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let gesto = null;     // { x, y, amostras, tela, main, voltar, embaixo, ativo }

    addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        if (gesto || e.touches.length !== 1 || t.clientX > BORDA) return;
        const voltar = document.querySelector('#app .botao-voltar');
        const tela = document.querySelector('#app > .tela');
        const main = tela?.querySelector(':scope > main');
        if (!voltar || !main || document.querySelector('dialog[open]')) return;
        gesto = { x: t.clientX, y: t.clientY, amostras: [[e.timeStamp, t.clientX]], tela, main, voltar, embaixo: null, ativo: false };
    }, { passive: true });

    addEventListener('touchmove', (e) => {
        if (!gesto || gesto.solto) return;
        const t = e.touches[0];
        const dx = t.clientX - gesto.x;
        const dy = t.clientY - gesto.y;
        if (!gesto.ativo) {
            if (Math.abs(dy) > 12 && Math.abs(dy) > dx) { gesto = null; return; } // é rolagem
            if (dx < 8) return;
            comecar();
        }
        if (e.cancelable) e.preventDefault();
        gesto.amostras.push([e.timeStamp, t.clientX]);
        if (gesto.amostras.length > 5) gesto.amostras.shift();
        por(Math.max(0, dx - 8));
    }, { passive: false });

    const soltar = (e) => {
        if (!gesto || gesto.solto) return;
        const g = gesto;
        if (!g.ativo) { gesto = null; return; }
        g.solto = true;
        const [ta, xa] = g.amostras[0];
        const [tb, xb] = g.amostras.at(-1);
        const v = tb > ta ? (xb - xa) / (tb - ta) : 0;       // px/ms no fim do gesto
        const foi = e.type !== 'touchcancel' && (g.dx > innerWidth / 3 || (v > 0.4 && g.dx > 24)) && v > -0.2;
        const destino = foi ? innerWidth : 0;
        const opcoes = { duration: foi ? Math.min(300, Math.max(140, (innerWidth - g.dx) / Math.max(v, 1.3))) : VOLTA.duracao,
            easing: foi ? 'cubic-bezier(0.2, 0.8, 0.3, 1)' : VOLTA.easing, fill: 'forwards' };
        const anims = [g.main.animate([{ transform: `translateX(${g.dx}px)` }, { transform: `translateX(${destino}px)` }], opcoes)];
        const dentro = g.embaixo?.firstElementChild;
        if (dentro) {
            anims.push(dentro.animate([{ transform: `translateX(${recuo(g.dx)}px)` }, { transform: `translateX(${recuo(destino)}px)` }], opcoes));
            anims.push(g.embaixo.animate([{ '--sombra': 1 - g.dx / innerWidth }, { '--sombra': foi ? 0 : 1 }], opcoes));
        }
        const terminar = () => {
            if (gesto !== g) return;
            gesto = null;
            document.documentElement.removeAttribute('data-arrastando');
            if (foi) {
                // a troca é direta: a tela que entra é a que já está à vista
                document.documentElement.dataset.semTransicao = '1';
                g.voltar.click();
            }
            const limpar = () => {
                anims.forEach((a) => a.cancel());
                g.main.style.transform = '';
                if (dentro) dentro.style.transform = '';
                g.tela.classList.remove('arrastando-voltar');
                g.embaixo?.remove();
            };
            // voltar por histórico troca um instante depois: limpa quando trocou
            if (!foi || !g.tela.isConnected) return limpar();
            const fim = performance.now() + 400;
            const esperar = () => (g.tela.isConnected && performance.now() < fim ? requestAnimationFrame(esperar) : limpar());
            esperar();
        };
        anims[0].finished.then(terminar, terminar);
    };
    addEventListener('touchend', soltar);
    addEventListener('touchcancel', soltar);

    const recuo = (dx) => -(innerWidth - dx) * ATRAS;

    function comecar() {
        const { tela, voltar } = gesto;
        gesto.ativo = true;
        document.documentElement.setAttribute('data-arrastando', '');   // ninguém troca a tela por trás agora
        const rota = voltar.getAttribute('aria-label') === 'Voltar' ? null : voltar.getAttribute('href');
        const viva = rota && telaViva(rota);
        if (viva && !viva.isConnected) {
            const caixa = document.createElement('div');
            caixa.className = 'tela-embaixo';
            caixa.inert = true;
            const dentro = document.createElement('div');
            dentro.style.cssText = 'height:100%;overflow:hidden;will-change:transform';
            dentro.append(viva);
            caixa.append(dentro);
            document.getElementById('app').before(caixa);
            for (const a of viva.getAnimations({ subtree: true })) if (a.animationName && a.effect?.getTiming().iterations !== Infinity) a.finish();
            dentro.scrollTop = rolagens.get(rota) ?? 0;
            gesto.embaixo = caixa;
        }
        tela.classList.add('arrastando-voltar');
    }

    function por(dx) {
        gesto.dx = dx;
        gesto.main.style.transform = `translateX(${dx}px)`;
        if (!gesto.embaixo) return;
        gesto.embaixo.firstElementChild.style.transform = `translateX(${recuo(dx)}px)`;
        gesto.embaixo.style.setProperty('--sombra', (1 - dx / innerWidth).toFixed(3));
    }
}
