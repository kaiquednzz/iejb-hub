// Monitor de erros (D89): quando algo quebra no celular de alguém, o erro
// chega no log da função `erro-do-app` antes da pessoa precisar reclamar.
// Sem dados pessoais. No máximo 5 por abertura, sem repetir. Em
// desenvolvimento e nos testes não manda nada.
const ENDERECO = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/erro-do-app`;
const vistos = new Set();
let enviados = 0;

function enviar(mensagem, onde, pilha) {
    if (import.meta.env.DEV || navigator.webdriver) return;
    const chave = `${mensagem}|${onde}`;
    if (vistos.has(chave) || enviados >= 5) return;
    vistos.add(chave);
    enviados += 1;
    const corpo = JSON.stringify({ mensagem, onde, pilha, tela: location.hash.split('/').slice(0, 2).join('/'), versao: __VERSAO__ });
    try {
        // sendBeacon sobrevive ao fechar o app; sem ele, fetch keepalive
        if (!navigator.sendBeacon?.(ENDERECO, new Blob([corpo], { type: 'text/plain' }))) {
            fetch(ENDERECO, { method: 'POST', body: corpo, keepalive: true, mode: 'no-cors' }).catch(() => {});
        }
    } catch { /* o monitor nunca derruba o app */ }
}

export function ligarMonitor() {
    addEventListener('error', (e) => {
        // Imagem ou script que não carregou também dispara "error", sem mensagem
        if (!e.message) return;
        enviar(e.message, `${e.filename ?? ''}:${e.lineno ?? ''}:${e.colno ?? ''}`, e.error?.stack);
    });
    addEventListener('unhandledrejection', (e) => {
        const r = e.reason;
        // Queda de internet não é defeito do app
        if (/fetch|network|load failed/i.test(r?.message ?? String(r))) return;
        enviar(r?.message ?? String(r), 'promessa', r?.stack);
    });
}
