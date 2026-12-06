// Primeiros passos (D86): um cartão no Início para a conta nova deixar o app
// com a cara dela: foto, aniversário e avisos no celular. Cada item some
// marcado quando feito; o cartão some quando tudo está feito ou se a pessoa
// tocar em "Ocultar" (não volta). Não aparece para quem já usa o app há
// mais de 30 dias e nunca precisou dele.
import { h, icone, comCarregando } from '../util/dom.js';
import { avisar } from '../util/folha.js';
import { estadoDoPush, ativarPush } from '../util/push.js';
import { folhaAniversario } from './aniversarios.js';
import { folhaPerfil } from './voce.js';

const chave = (conta) => `iejb-primeiros-passos-ocultos-${conta.id}`;

export function blocoPrimeirosPassos(conta) {
    const pessoa = conta.pessoa;
    if (!pessoa) return null;
    try { if (localStorage.getItem(chave(conta))) return null; } catch { return null; }
    const antiga = conta.criado_em && (Date.now() - new Date(conta.criado_em).getTime()) > 30 * 864e5;

    const itens = [
        { id: 'foto', nome: 'Pôr sua foto', feito: () => Boolean(pessoa.foto), abrir: () => folhaPerfil(conta) },
        { id: 'aniversario', nome: 'Informar seu aniversário', feito: () => Boolean(pessoa.aniversario_dia), abrir: (marcar) => folhaAniversario(conta, marcar) },
        ...(['pode-ativar', 'ativo'].includes(estadoDoPush())
            ? [{ id: 'avisos', nome: 'Ativar os avisos no celular', feito: () => estadoDoPush() === 'ativo', abrir: null }] : []),
    ];
    if (itens.every((i) => i.feito()) || (antiga && itens.filter((i) => !i.feito()).length < itens.length)) return null;

    const contagem = h('span', { class: 'passos-contagem' });
    const lista = h('ul', { class: 'passos-lista' });
    const ocultar = h('button', { type: 'button', class: 'passos-fechar', 'aria-label': 'Ocultar' }, icone('fechar', 'icone icone-p'));
    // Fechado por padrão (D111): uma linha com a barra de progresso, para não
    // empurrar o feed para baixo. Tocar abre a lista ali mesmo.
    const abrir = h('button', { type: 'button', class: 'passos-abrir', 'aria-expanded': 'false', 'aria-controls': 'lista-passos' },
        h('span', { class: 'passos-titulo' }, 'Primeiros passos'), contagem, icone('seta', 'icone icone-p passos-seta'));
    lista.id = 'lista-passos';
    const cartao = h('section', { class: 'primeiros-passos', 'aria-labelledby': 'titulo-passos' },
        h('h2', { id: 'titulo-passos', class: 'sr-only' }, 'Primeiros passos'),
        h('div', { class: 'passos-topo' }, abrir, ocultar),
        h('div', { class: 'passos-barra', 'aria-hidden': 'true' }, h('span')),
        h('div', { class: 'passos-corpo' }, h('div', null, lista)));
    abrir.addEventListener('click', () => {
        const aberto = cartao.classList.toggle('aberto');
        abrir.setAttribute('aria-expanded', String(aberto));
    });

    function sumir() {
        cartao.classList.add('saindo');
        setTimeout(() => cartao.remove(), 380);
    }
    ocultar.addEventListener('click', () => { try { localStorage.setItem(chave(conta), '1'); } catch { /* sessão */ } sumir(); });

    function desenhar() {
        const feitos = itens.filter((i) => i.feito()).length;
        contagem.textContent = `${feitos} de ${itens.length}`;
        cartao.style.setProperty('--progresso', feitos / itens.length);
        lista.replaceChildren(...itens.map((item) => {
            const feito = item.feito();
            const b = h('button', { type: 'button', class: `passo${feito ? ' feito' : ''}`, disabled: feito, 'aria-label': `${item.nome}${feito ? ', feito' : ''}` },
                h('span', { class: 'passo-marca', 'aria-hidden': 'true' }, feito ? icone('certo', 'icone icone-p') : null),
                h('span', { class: 'passo-nome' }, item.nome),
                feito ? null : icone('seta', 'icone icone-p passo-seta'));
            b.addEventListener('click', () => {
                if (item.id === 'avisos') {
                    comCarregando(b, async () => {
                        const r = await ativarPush().catch(() => 'erro');
                        if (r === 'granted') { avisar('Avisos ativados.'); concluir(); }
                        else if (r === 'denied') avisar('Avisos bloqueados. Ative em Ajustes → Notificações → IEJB Hub.');
                    });
                } else item.abrir(() => concluir());
            });
            return h('li', null, b);
        }));
        if (feitos === itens.length) setTimeout(sumir, 900);
    }
    // Depois de uma folha fechar, o item pode ter sido feito
    function concluir() { desenhar(); }
    addEventListener('iejb-perfil-mudou', concluir);
    desenhar();
    return cartao;
}
