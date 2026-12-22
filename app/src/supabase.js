// Um único cliente do Supabase para o app inteiro.
// As variáveis VITE_* vêm do arquivo .env e são embutidas no build pelo Vite.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !chave) {
    throw new Error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no .env');
}

// Tempo-limite dos pedidos ao banco: 12 s (decisão de 21/12/2026). Sem ele, um pedido que fica
// pendurado no Wi-Fi fraco da igreja deixa a tela no esqueleto para sempre,
// e a pessoa não sabe se espera ou desiste. Vencido o prazo, o pedido é
// cancelado e a tela mostra o erro com "Tentar de novo".
// Só para o banco (/rest/v1/, que inclui as RPCs): envio de foto (/storage/)
// pode demorar de verdade, e o login (/auth/) tem o próprio controle.
// O cancelamento sai com o nome AbortError de propósito: o supabase-js não
// repete pedido cancelado (repetiria um TimeoutError, multiplicando a espera).
export const LIMITE_DO_BANCO_MS = 12_000;
export const TEMPO_ESGOTADO = 'tempo-limite: o banco não respondeu a tempo';
// Quantos pedidos ao banco estão no ar (util/telas-vivas.js espera zerar)
let abertos = 0;
export const pedidosAbertos = () => abertos;
function buscar(endereco, opcoes = {}) {
    abertos += 1;
    return pedir(endereco, opcoes).finally(() => { abertos -= 1; });
}
function pedir(endereco, opcoes) {
    const caminho = String(endereco?.url ?? endereco);
    if (opcoes.signal || !caminho.includes('/rest/v1/')) return fetch(endereco, opcoes);
    const controle = new AbortController();
    // setTimeout (e não AbortSignal.timeout): funciona em iPhone mais antigo
    // e os testes conseguem adiantar o relógio
    const relogio = setTimeout(() => controle.abort(new DOMException(TEMPO_ESGOTADO, 'AbortError')), LIMITE_DO_BANCO_MS);
    return fetch(endereco, { ...opcoes, signal: controle.signal }).finally(() => clearTimeout(relogio));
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
