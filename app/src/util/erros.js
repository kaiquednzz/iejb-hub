// Traduz erros do banco e da função de servidor para algo que dá para mostrar.
//
// As mensagens que NÓS escrevemos no SQL (raise exception 'Só contas ...') já
// estão em português e são feitas para a pessoa ler. As do próprio Postgres
// ("duplicate key value violates...") não: essas viram um texto genérico.
import { eErroDeRede } from '../offline.js';
import { TEMPO_ESGOTADO } from '../supabase.js';

// O pedido passou do tempo-limite (supabase.js): a internet existe, mas está lenta
export const eTempoEsgotado = (erro) => (erro?.message ?? '').includes(TEMPO_ESGOTADO);

const NOSSAS = new Set(['P0001', '23514', '42501', '22023']); // raise exception, check_violation, insufficient_privilege, valor inválido (nossos)

export function mensagemDoBanco(erro, reserva = 'Algo deu errado. Tente de novo.') {
    if (!erro) return reserva;
    if (eErroDeRede(erro)) return 'Sem conexão. Confira sua internet e tente de novo.';
    if (eTempoEsgotado(erro)) return 'A internet está lenta e o servidor não respondeu a tempo. Tente de novo.';
    if (NOSSAS.has(erro.code) && erro.message) return erro.message;
    if (erro.code === '23505') return 'Isso já está cadastrado.';
    if (erro.code === '23503') return 'Não dá: isso ainda está sendo usado em outro lugar.';
    if (/row-level security/i.test(erro.message ?? '')) return 'Você não tem permissão para fazer isso.';
    return reserva;
}

// Erro de supabase.functions.invoke: a mensagem útil vem no corpo da resposta
export async function mensagemDaFuncao(erro) {
    try {
        const corpo = await erro.context?.json();
        if (corpo?.erro) return corpo.erro;
    } catch { /* corpo não era JSON */ }
    if (/fetch|network/i.test(erro?.message ?? '')) return 'Sem conexão. Confira sua internet e tente de novo.';
    return 'Algo deu errado. Tente de novo.';
}

// O texto de uma tela que não carregou (util/estado.js): diz o que houve de
// verdade. Mandar conferir a internet quando o problema é do servidor faz a
// pessoa mexer no Wi-Fi à toa (VOZ-DO-APP, D85).
export function textoDoErro(erro = null) {
    if (!navigator.onLine) return 'Sem conexão. Confira sua internet e tente de novo.';
    if (!erro) return 'Algo deu errado. Tente de novo.';
    return mensagemDoBanco(erro, 'O servidor não conseguiu responder agora. Tente de novo daqui a pouco.');
}
