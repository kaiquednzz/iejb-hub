// Telas que chegam em pedaços (divisão do JS por tela, plano do front 3.2).
//
// As telas pesadas que pouca gente abre (Financeiro, Caderno, Montar, Mídia,
// Eventos, Equipe, Conquistas...) não vão no JS de entrada: cada uma é um
// pedaço separado, baixado na primeira vez que a pessoa abre a tela. Assim a
// abertura do app lê e compila menos código, e um deploy que mexe só no
// Financeiro não faz todo mundo baixar o app inteiro de novo.
//
// O service worker guarda todos os pedaços do build (ver public/sw.js), então
// depois da primeira visita eles chegam do cache em poucos milissegundos, e o
// app continua abrindo sem internet.
import { h } from './util/dom.js';
import { estado } from './util/estado.js';
import { cabecalhoApp } from './telas/moldura.js';
import { recarregarUmaVez } from './pwa.js';

// Uma tela que vem de um pedaço: `importar` baixa o módulo e `montar` cria a
// tela com ele. Devolve SEMPRE uma promessa de tela: se o pedaço não vem
// (sem internet e nunca baixado), a promessa vira a tela de aviso, nunca um erro solto.
export function pedaco(importar, montar, conta = null) {
    return importar().then(montar).catch((erro) => {
        console.error('Pedaço da tela não carregou:', erro);
        // Com internet, o motivo quase sempre é um deploy novo: a página aberta
        // pede um pedaço do build anterior, que o servidor já não tem. O import()
        // que falha não dispara vite:preloadError, então recarrega daqui.
        if (recarregarUmaVez()) return new Promise(() => {}); // a página vai recarregar
        return telaSemPedaco(conta);
    });
}

// Enquanto o pedaço baixa (rede lenta e nada no cache): o cabeçalho de
// sempre e blocos de esqueleto, para o toque responder na hora (D180).
// O esqueleto só acende se passar de 150 ms (esqueletos.css).
export function telaCarregando(conta) {
    return h('div', { class: 'tela tela-app tela-carregando' },
        conta && cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo', 'aria-busy': 'true' },
            h('h1', { class: 'sr-only', tabindex: -1 }, 'Carregando'),
            h('div', { class: 'esqueleto', 'aria-hidden': 'true' },
                h('span', { class: 'esq-linha grossa', style: 'width: 55%; margin-bottom: 16px;' }),
                h('span', { class: 'esq', style: 'height: 120px; margin-bottom: 12px;' }),
                h('span', { class: 'esq', style: 'height: 72px; margin-bottom: 12px;' }),
                h('span', { class: 'esq', style: 'height: 72px;' }))));
}

// O pedaço não veio. Sem internet: esta parte nunca foi baixada neste
// aparelho (a pessoa precisa saber que não é defeito, é a conexão). Com
// internet: falha do servidor; "Tentar de novo" recarrega o app, que é o
// jeito garantido de pedir o arquivo de novo (o navegador pode lembrar a
// falha de um import()).
export function telaSemPedaco(conta) {
    const offline = navigator.onLine === false;
    return h('div', { class: 'tela tela-app tela-sem-pedaco' },
        conta && cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('h1', { class: 'sr-only', tabindex: -1 }, offline ? 'Sem internet' : 'Não foi possível abrir'),
            estado({
                erro: true,
                titulo: offline ? 'Sem internet' : 'Não foi possível abrir esta tela',
                texto: offline
                    ? 'Esta parte do app ainda não foi baixada neste aparelho. Conecte-se à internet e tente de novo.'
                    : 'O app não conseguiu baixar esta parte agora. Tente de novo em instantes.',
                aoTentar: () => location.reload(),
            })));
}
