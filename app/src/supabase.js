// Um único cliente do Supabase para o app inteiro.
// As variáveis VITE_* vêm do arquivo .env e são embutidas no build pelo Vite.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !chave) {
    throw new Error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no .env');
}

// Pedidos ao banco em andamento. A troca de tela (main.js) espera um
// instante por eles para a tela nova já entrar com o conteúdo, como num app
// nativo, em vez de entrar vazia e o conteúdo pular depois.
let pendentes = 0;
const aoZerar = new Set();
function buscar(...args) {
    pendentes++;
    return fetch(...args).finally(() => {
        pendentes--;
        if (pendentes === 0) { aoZerar.forEach((f) => f()); aoZerar.clear(); }
    });
}
// Resolve quando não há pedido em andamento ou quando o limite passa.
export function esperarRede(limite) {
    if (pendentes === 0) return Promise.resolve();
    return new Promise((ok) => {
        const t = setTimeout(() => { aoZerar.delete(fim); ok(); }, limite);
        function fim() { clearTimeout(t); ok(); }
        aoZerar.add(fim);
    });
}

export const supabase = createClient(url, chave, {
    global: { fetch: buscar },
    auth: {
        // Mantém a pessoa logada entre aberturas do app (fica no localStorage)
        persistSession: true,
        autoRefreshToken: true,
        // Login com Google (D33): ao voltar do Google o endereço traz ?code=...,
        // que o supabase-js troca pela sessão sozinho. PKCE: o segredo dessa
        // troca fica no aparelho, então um ?code= roubado não serve para nada.
        detectSessionInUrl: true,
        flowType: 'pkce',
    },
});
