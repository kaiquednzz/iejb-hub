// O que fazer quando um push falha. Separado da função para dar para testar
// com Node, sem Deno e sem serviço de push de verdade.

// 410: a inscrição não existe mais. 429 e 5xx: o serviço pediu para tentar
// depois. Outro status 4xx: o pedido está errado e repetir não resolve.
// Sem status: não houve resposta (rede caiu, tempo esgotado).
export function classificarFalha(status) {
    if (status === 410) return 'sumiu';
    if (!status || status === 429 || status >= 500) return 'passageira';
    return 'definitiva';
}

// entregas: [{ destinatario, ok } | { destinatario, falha, erro }], uma por
// aparelho. Só volta para a fila quem não recebeu em NENHUM aparelho e teve
// ao menos uma falha passageira. Os outros erros ficam só anotados.
export function decidir(entregas) {
    const porPessoa = new Map();
    for (const e of entregas) {
        const p = porPessoa.get(e.destinatario) ?? { recebeu: false, passageira: null, erro: null };
        if (e.ok) p.recebeu = true;
        else if (e.falha === 'passageira') p.passageira = e.erro;
        else if (e.falha === 'definitiva') p.erro = e.erro;
        porPessoa.set(e.destinatario, p);
    }

    const devolver = [];
    const anotar = [];
    for (const [destinatario, p] of porPessoa) {
        if (!p.recebeu && p.passageira) devolver.push({ destinatario, erro: p.passageira });
        else if (p.passageira || p.erro) anotar.push({ destinatario, erro: p.passageira ?? p.erro });
    }
    return { devolver, anotar };
}
