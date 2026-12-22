// Tudo que é PWA fora do service worker: registrar o SW, descobrir em que
// aparelho estamos, se o app já está instalado, e guardar o pedido de
// instalação do Android.

// --- Em que aparelho estamos -------------------------------------------------

const ua = navigator.userAgent;

// iPadOS 13+ se apresenta como Mac; o que entrega é ter tela de toque
const ehIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ehAndroid = /Android/.test(ua);

// Navegadores embutidos em outros apps (abrir o link pelo WhatsApp, Instagram...)
// não instalam PWA. A pessoa precisa abrir no navegador de verdade.
const ehNavegadorDeApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|GSA\//.test(ua);

export const aparelho = {
    ios: ehIOS,
    android: ehAndroid,
    celular: ehIOS || ehAndroid,
    navegadorDeApp: ehNavegadorDeApp,
};

export function estaInstalado() {
    return matchMedia('(display-mode: standalone)').matches
        || matchMedia('(display-mode: fullscreen)').matches
        || navigator.standalone === true; // Safari do iPhone
}

// Regra do projeto: no celular, só instalado (é o que permite o push no
// iPhone, que só chega para app da tela de início). No computador, livre.
// No `npm run dev` a trava fica desligada: pelo IP da rede local não existe
// HTTPS, então nem dá para instalar enquanto desenvolve.
export function precisaInstalar() {
    if (import.meta.env.DEV) return false;
    return aparelho.celular && !estaInstalado();
}

// --- Pedido de instalação do Android (Chrome, Edge, Samsung) -----------------
// O navegador dispara "beforeinstallprompt" quando acha que o site pode ser
// instalado. Isso pode acontecer antes da tela de instalação existir, então
// guardamos o evento aqui (módulo carregado logo no início) e avisamos quem
// estiver ouvindo.

let pedidoGuardado = null;
const ouvintes = new Set();

window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault(); // nós mostramos o nosso botão, não o banner padrão
    pedidoGuardado = evento;
    ouvintes.forEach((ouvinte) => ouvinte('disponivel'));
});

window.addEventListener('appinstalled', () => {
    pedidoGuardado = null;
    ouvintes.forEach((ouvinte) => ouvinte('instalado'));
});

export function podeInstalarDireto() {
    return pedidoGuardado !== null;
}

export function aoMudarInstalacao(ouvinte) {
    ouvintes.add(ouvinte);
    return () => ouvintes.delete(ouvinte);
}

// Abre a janelinha nativa "Instalar app?". Devolve true se a pessoa aceitou.
export async function pedirInstalacao() {
    if (!pedidoGuardado) return false;
    const pedido = pedidoGuardado;
    pedidoGuardado = null; // o mesmo evento só pode ser usado uma vez
    await pedido.prompt();
    const { outcome } = await pedido.userChoice;
    return outcome === 'accepted';
}

// --- Deploy com o app aberto -------------------------------------------------
// As telas pesadas vêm em pedaços (main.js, pedacos.js). Quem está com o app
// aberto numa versão antiga e toca numa delas pede um arquivo do build velho,
// que o servidor já não tem depois de um deploy. O Vite avisa com o evento
// vite:preloadError: recarregar a página traz o build novo, e a pessoa cai
// na mesma tela (a rota está no #). A marca no sessionStorage evita um laço
// de recarregar se o problema for outro (servidor fora do ar): uma segunda
// falha no mesmo minuto deixa a tela mostrar o aviso (pedacos.js).
const MARCA_RECARREGOU = 'iejb-recarregou-por-pedaco';

// Recarrega o app uma vez por minuto, no máximo (a marca evita laço).
// Devolve true se vai recarregar.
// Hora da última queda de internet: um pedaço que falhou enquanto estava sem
// rede pode avisar só depois que ela volta, e isso não é deploy.
let caiuEm = 0;
addEventListener('offline', () => { caiuEm = Date.now(); });

export function recarregarUmaVez() {
    // Sem internet (ou acabou de voltar) não é deploy: recarregar não adianta, a tela avisa
    if (navigator.onLine === false || Date.now() - caiuEm < 15_000) return false;
    let ultima = 0;
    try { ultima = Number(sessionStorage.getItem(MARCA_RECARREGOU)) || 0; } catch { /* sem armazenamento */ }
    if (Date.now() - ultima < 60_000) return false;
    try { sessionStorage.setItem(MARCA_RECARREGOU, String(Date.now())); } catch { return false; } // sem a marca, nada de recarregar (laço)
    location.reload();
    return true;
}

export function recarregarSeFaltarPedaco() {
    window.addEventListener('vite:preloadError', (evento) => {
        if (recarregarUmaVez()) evento.preventDefault();
    });
}

// --- Service worker ----------------------------------------------------------

export function registrarServiceWorker() {
    // Em dev o Vite serve módulos soltos que mudam a cada salvamento: um SW
    // guardando cópias ali só atrapalharia.
    if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((erro) => {
            console.error('Service worker não registrou:', erro);
        });
    });
}
