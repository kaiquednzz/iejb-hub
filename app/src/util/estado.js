// Estado vazio ou de erro, sempre do mesmo jeito (D171): ícone em círculo e
// uma frase, sem caixa. Erro diz o que houve e o que fazer (VOZ-DO-APP).
//   estado({ icone: 'calendario', titulo: 'Nada por aqui', texto: '...' })
//   estado({ erro: true, aoTentar: () => recarregar() })   // "Não foi possível carregar" + Tentar de novo
import { h, icone, comCarregando } from './dom.js';

export function estado({ icone: nome = 'info', titulo = null, texto = null, erro = false, aoTentar = null, compacto = false } = {}) {
    if (erro) {
        nome = 'alerta';
        titulo ??= 'Não foi possível carregar';
        texto ??= 'Confira a internet e tente de novo.';
    }
    const botao = erro && aoTentar ? h('button', { type: 'button', class: 'botao-secundario botao-pequeno' }, 'Tentar de novo') : null;
    botao?.addEventListener('click', () => comCarregando(botao, aoTentar));
    return h('div', { class: `estado${erro ? ' erro' : ''}${compacto ? ' compacto' : ''}` },
        h('span', { class: 'estado-icone', 'aria-hidden': 'true' }, icone(nome)),
        titulo && h('p', { class: 'estado-titulo' }, titulo),
        texto && h('p', { class: 'estado-texto' }, texto),
        botao);
}
