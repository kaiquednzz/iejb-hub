// Monitor de erros do app (D89). O app manda pra cá os erros de JavaScript
// que acontecem no celular das pessoas (no máximo 5 por abertura, sem
// repetir o mesmo). Nada vai pro banco: só o log da função
// (Supabase > Edge Functions > erro-do-app > Logs). Não leva nome, e-mail
// nem id de ninguém: só a mensagem, onde aconteceu, a tela e o aparelho.
//
// Aberta (verify_jwt desligado): o erro pode acontecer antes do login.
// Pior caso de abuso: alguém enche o log. Por isso corta o tamanho.
Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: {
            'Access-Control-Allow-Origin': 'https://app.iejb.com.br',
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'content-type',
        } });
    }
    if (req.method !== 'POST') return new Response(null, { status: 405 });
    try {
        const e = JSON.parse((await req.text()).slice(0, 4000));
        const corta = (v: unknown, n: number) => String(v ?? '').slice(0, n);
        console.log(JSON.stringify({
            erro: corta(e.mensagem, 300),
            onde: corta(e.onde, 200),
            pilha: corta(e.pilha, 1200),
            tela: corta(e.tela, 60),
            versao: corta(e.versao, 40),
            navegador: corta(req.headers.get('user-agent'), 160),
        }));
    } catch {
        console.log('erro ilegível');
    }
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': 'https://app.iejb.com.br' } });
});
