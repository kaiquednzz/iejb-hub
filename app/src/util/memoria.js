// Memória das telas (etapa 1 do UX premium): a tela que você já viu aparece
// na hora com o que tinha, e o dado novo chega por trás.
//
// É o padrão "stale-while-revalidate" dos apps nativos (Instagram, WhatsApp):
//   1. a tela abre e pergunta `lembrado(chave)`: se já viu, desenha na hora
//   2. busca no banco do mesmo jeito de sempre
//   3. `lembrar(chave, novo)` guarda e diz se mudou: só redesenha se mudou,
//      então quem não teve novidade não vê nada piscar
//
// Fica só na memória (some ao fechar o app ou sair da conta). Não é cópia
// offline: para isso já existe offline.js. E não serve para telas de quem
// edita (Montar, Financeiro), onde um dado velho na tela confunde.

const guardado = new Map(); // chave → { valor, json }

// Map e Set viram listas no JSON (senão os dois viram "{}" e a comparação erra)
const comoJson = (valor) => JSON.stringify(valor, (_, v) => (v instanceof Map || v instanceof Set ? [...v] : v));

// O último valor guardado, ou undefined se a tela ainda não foi vista
export function lembrado(chave) {
    return guardado.get(chave)?.valor;
}

// Guarda o valor novo e devolve true se ele é diferente do que estava lá
// (ou se não tinha nada): é a hora de desenhar
export function lembrar(chave, valor) {
    const json = comoJson(valor);
    const mudou = guardado.get(chave)?.json !== json;
    guardado.set(chave, { valor, json });
    return mudou;
}

export function esquecerTudo() {
    guardado.clear();
}
