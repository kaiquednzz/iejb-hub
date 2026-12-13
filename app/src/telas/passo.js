// Moldura das telas de acesso (D179): uma pergunta por tela, com voltar e a
// barra de progresso do cadastro (1 a 4).
import { h, icone } from '../util/dom.js';

export const PASSOS_DO_CADASTRO = 4;

export function molduraPasso(conteudo, { voltar = null, progresso = 0 } = {}) {
    const seta = [icone('seta', 'icone icone-p seta-esquerda')];
    return h('div', { class: 'tela tela-passo' },
        h('main', { id: 'conteudo', class: 'passo-palco' },
            h('div', { class: 'passo-topo' },
                typeof voltar === 'string' && h('a', { class: 'passo-voltar', href: voltar, 'aria-label': 'Voltar' }, seta),
                typeof voltar === 'function' && h('button', { type: 'button', class: 'passo-voltar', onclick: voltar, 'aria-label': 'Voltar' }, seta),
                progresso > 0 && h('div', {
                    class: 'passo-barra', role: 'progressbar', 'aria-label': 'Progresso do pedido de acesso',
                    'aria-valuemin': 0, 'aria-valuemax': PASSOS_DO_CADASTRO, 'aria-valuenow': progresso,
                }, h('i', { style: { '--p': progresso / PASSOS_DO_CADASTRO } })),
            ),
            conteudo,
        ),
    );
}

export const tituloDoPasso = (...filhos) => h('h1', { class: 'passo-titulo', tabindex: -1 }, ...filhos);
