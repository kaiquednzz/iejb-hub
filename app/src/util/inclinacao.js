// Inclinar o celular (giroscópio): a peça responde ao movimento, como o
// efeito de profundidade do iPhone (D131). Usado na carteirinha e no
// Caderno do Louvor fechado.
//
// Começa a ouvir na hora: no Android os dados já chegam. No iPhone o Safari
// só manda dados depois que a pessoa aceita, e o pedido TEM de sair de um
// toque (`pedir()` dentro do clique). Antes ninguém sabia que tinha de
// tocar, e o efeito parecia quebrado.
//
// O movimento é relativo ao jeito que a pessoa segura o celular: a posição
// de "repouso" acompanha devagar a mão, então ninguém precisa segurar o
// aparelho em pé para a peça ficar reta.
const reduzir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const precisaPedirMovimento = () => typeof window.DeviceOrientationEvent?.requestPermission === 'function';
const CHAVE = 'iejb-movimento-liberado';
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

// aoMover(x, y): x e y de -1 a 1 (direita e para baixo positivos)
export function ouvirInclinacao(alvo, aoMover) {
    if (!('DeviceOrientationEvent' in window) || reduzir()) return { disponivel: false, pedir: async () => false, retomar: async () => false, recebendo: () => false };
    let ligado = false;
    let recebendo = false;   // chegou dado do sensor (no iPhone, só depois de aceitar)
    let quadro = 0;
    let ultimo = null;
    let repouso = null;
    // O sensor treme: a peça segue um alvo suavizado em vez do dado cru (D169)
    const alvoXY = { x: 0, y: 0 };
    const atualXY = { x: 0, y: 0 };
    const desligar = () => { window.removeEventListener('deviceorientation', ouvir); ligado = false; };
    function ouvir(e) {
        if (!alvo.isConnected) { desligar(); return; }
        if (e.gamma == null || e.beta == null) return;
        recebendo = true;
        ultimo = e;
        const g = limitar(e.gamma, -40, 40);
        const b = limitar(e.beta, -10, 90);
        repouso ??= { g, b };
        // 14° de inclinação já leva ao máximo (antes 25°: pedia um giro grande)
        alvoXY.x = limitar((g - repouso.g) / 14, -1, 1);
        alvoXY.y = limitar((b - repouso.b) / 14, -1, 1);
        if (!quadro) quadro = requestAnimationFrame(aplicar);   // no máximo um ajuste por quadro
    }
    function aplicar() {
        quadro = 0;
        if (!alvo.isConnected) { desligar(); return; }
        // A posição de repouso acompanha a mão devagar
        const g = limitar(ultimo.gamma, -40, 40);
        const b = limitar(ultimo.beta, -10, 90);
        // (mais devagar que antes: o repouso comia o movimento em ~1 s)
        repouso.g += (g - repouso.g) * 0.006;
        repouso.b += (b - repouso.b) * 0.006;
        // Anda 26% do caminho por quadro: some o tremor, fica a resposta
        atualXY.x += (alvoXY.x - atualXY.x) * 0.26;
        atualXY.y += (alvoXY.y - atualXY.y) * 0.26;
        aoMover(atualXY.x, atualXY.y);
        if (Math.abs(alvoXY.x - atualXY.x) > 0.002 || Math.abs(alvoXY.y - atualXY.y) > 0.002) quadro = requestAnimationFrame(aplicar);
    }
    const ligar = () => {
        if (ligado) return;
        ligado = true;
        window.addEventListener('deviceorientation', ouvir);
    };
    ligar();
    const pedir = async () => {
        if (recebendo || !precisaPedirMovimento()) return true;
        try {
            if (await window.DeviceOrientationEvent.requestPermission() !== 'granted') return false;
        } catch { return false; }
        try { localStorage.setItem(CHAVE, 'sim'); } catch { /* pede de novo na próxima */ }
        return true;
    };
    return {
        disponivel: true,
        recebendo: () => recebendo,
        // Chamar dentro de um toque (o iPhone recusa fora dele)
        pedir,
        // Já aceitou antes: tenta ligar sem toque (se o iPhone recusar, segue
        // esperando o toque, sem mostrar nada)
        async retomar() {
            if (recebendo) return true;
            try { if (localStorage.getItem(CHAVE) !== 'sim') return false; } catch { return false; }
            return pedir();
        },
    };
}
