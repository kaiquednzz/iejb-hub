// Só o próprio banco (pg_cron) pode disparar as rotinas internas.
//
// O segredo é exclusivo para isso (não é a chave de serviço): se vazar, o
// máximo que alguém faz é disparar a rotina. Ele mora no ambiente da função
// (SEGREDO_INTERNO) e no Supabase Vault (segredo_interno), nunca no git.
const resumo = async (texto) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)));

export async function chamadaInterna(req, segredo) {
    // Sem segredo configurado (ou curto demais), ninguém passa
    if (!segredo || segredo.length < 32) return false;
    const [a, b] = await Promise.all([resumo(req.headers.get('x-segredo-interno') ?? ''), resumo(segredo)]);
    // Compara tudo sempre: o tempo de resposta não entrega o quanto acertou
    let diferenca = 0;
    for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
    return diferenca === 0;
}
