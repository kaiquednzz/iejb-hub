import { h, comCarregando } from '../util/dom.js';
import { mensagemDeErro } from '../sessao.js';
import { molduraEntrada, sair } from './moldura.js';

export function telaErro(erro, tentarDeNovo) {
    console.error(erro);
    const botao = h('button', { type: 'button', class: 'botao-principal botao-largo' }, 'Tentar de novo');
    botao.addEventListener('click', () => comCarregando(botao, tentarDeNovo));
    return molduraEntrada({
        titulo: 'Não foi possível abrir',
        subtitulo: mensagemDeErro(erro),
        conteudo: h('div', { class: 'form' },
            botao,
            h('button', { type: 'button', class: 'link-discreto', onclick: sair }, 'Sair'),
        ),
    });
}
