// Voltar arrastando da borda esquerda (D88), como no iPhone. Só no app
// instalado (no Safari o próprio navegador já tem esse gesto) e só nas telas
// que têm o botão de voltar no topo. A tela acompanha o dedo; soltando depois
// de um terço da largura (ou num movimento rápido) ela volta, senão retorna
// para o lugar com mola.
const BORDA = 24;

export function ligarVoltarArrastando() {
    const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (!instalado || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let inicio = null;
    let tela = null;
    let voltar = null;
    let ativo = false;

    addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        if (e.touches.length !== 1 || t.clientX > BORDA) return;
        voltar = document.querySelector('.botao-voltar');
        tela = document.querySelector('#app > .tela');
        if (!voltar || !tela || document.querySelector('dialog[open]')) return;
        inicio = { x: t.clientX, y: t.clientY, tempo: performance.now() };
        ativo = false;
    }, { passive: true });

    addEventListener('touchmove', (e) => {
        if (!inicio) return;
        const t = e.touches[0];
        const dx = t.clientX - inicio.x;
        const dy = t.clientY - inicio.y;
        if (!ativo) {
            if (Math.abs(dy) > 12 && Math.abs(dy) > dx) { inicio = null; return; } // é rolagem
            if (dx < 8) return;
            ativo = true;
            tela.classList.add('arrastando-voltar');
        }
        e.preventDefault();
        tela.style.transform = `translateX(${Math.max(0, dx)}px)`;
    }, { passive: false });

    addEventListener('touchend', (e) => {
        if (!inicio) return;
        const dx = (e.changedTouches[0]?.clientX ?? inicio.x) - inicio.x;
        const rapido = dx / (performance.now() - inicio.tempo) > 0.5;
        const alvo = tela;
        inicio = null;
        if (!ativo) return;
        alvo.classList.remove('arrastando-voltar');
        if (dx > innerWidth / 3 || (rapido && dx > 40)) {
            alvo.classList.add('saindo-voltar');
            alvo.style.transform = `translateX(${innerWidth}px)`;
            document.documentElement.dataset.semTransicao = '1';
            setTimeout(() => voltar.click(), 220);
        } else {
            alvo.classList.add('voltando-lugar');
            alvo.style.transform = '';
            setTimeout(() => alvo.classList.remove('voltando-lugar'), 450);
        }
    });
}
