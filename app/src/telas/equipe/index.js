// Tela "Equipe": pedidos de acesso, pessoas e grupos do Louvor.
//
// Todo integrante entra aqui (para ver quem é quem; o contato, só quem serve: D68).
// Os botões de mexer aparecem conforme o papel, mas quem garante a regra é o
// banco: se alguém forçar um botão escondido, o RLS recusa.
import { h } from '../../util/dom.js';
import { cabecalhoApp, navLouvor } from '../moldura.js';
import { carregarEquipe } from './dados.js';
import { secaoPedidos } from './pedidos.js';
import { secaoPessoas } from './pessoas.js';
import { secaoGrupos } from './grupos.js';
import { mensagemDoBanco } from '../../util/erros.js';
import { vazio } from './pecas.js';
import { botaoConvite } from '../convite.js';
import { lembrado, lembrar } from '../../util/memoria.js';
import { eLiderDeLouvor } from '../../sessao.js';

// A mesma tela serve dois lugares:
//   - Louvor > Equipe: pessoas e grupos do Louvor;
//   - Pessoas (só admin, D63): pedidos de acesso e o cadastro de todo mundo,
//     direto do Início, sem precisar entrar no Louvor.
export function telaEquipe(conta, { area = 'louvor' } = {}) {
    const ePessoas = area === 'pessoas';
    const LEMBRAR = ePessoas ? 'iejb-hub-pessoas-aba' : 'iejb-hub-equipe-aba';
    const lugar = h('div', { class: 'equipe-area', 'aria-busy': 'true' }, esqueleto(conta, ePessoas));
    const abas = h('div', { class: 'segmentos', role: 'tablist', 'aria-label': 'Partes da equipe' });
    let dados = null;
    let atual = sessionStorage.getItem(LEMBRAR);

    const tela = h('div', { class: `tela tela-app${ePessoas ? ' tela-cadastro' : ''}` },
        cabecalhoApp(conta, { modulo: ePessoas ? 'Cadastro e acessos' : 'Louvor' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            ePessoas ? h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Cadastro e acessos') : navLouvor(conta, '#/equipe'),
            ePessoas && botaoConvite(), // QR de convite (D69): sempre à mão, com ou sem pedido esperando
            abas,
            lugar,
        ),
    );

    const ctx = { conta, recarregar: carregar, dados: () => dados, area };
    // Já viu nesta sessão: aparece na hora e atualiza por trás
    const chave = `equipe:${area}:${conta.id}`;
    const vista = lembrado(chave);
    if (vista) mostrar(vista);
    else desenharAbas(); // as abas já nascem no lugar (D121): o conteúdo não desce quando chega
    carregar();
    return tela;

    async function carregar() {
        const resultado = await carregarEquipe(conta);
        lugar.removeAttribute('aria-busy');
        if (resultado.erro) {
            console.error(resultado.erro);
            if (dados) return; // falhou: fica o que já estava na tela
            const botao = h('button', { type: 'button', class: 'botao-principal' }, 'Tentar de novo');
            botao.addEventListener('click', () => { lugar.setAttribute('aria-busy', 'true'); lugar.replaceChildren(esqueleto(conta, ePessoas)); carregar(); });
            lugar.replaceChildren(vazio('Não foi possível carregar a equipe.', mensagemDoBanco(resultado.erro), botao));
            return;
        }
        // Só redesenha se mudou: quem está no meio da lista não perde o lugar
        if (lembrar(chave, resultado.dados) || !dados) mostrar(resultado.dados);
    }

    function mostrar(novos) {
        lugar.removeAttribute('aria-busy');
        dados = novos;
        desenharAbas();
        desenharSecao();
    }

    function secoesVisiveis() {
        const pendentes = dados?.pedidos.filter((p) => p.estado === 'pendente').length ?? 0;
        return ePessoas
            ? [{ id: 'pedidos', nome: 'Pedidos', contador: pendentes }, { id: 'pessoas', nome: 'Cadastro' }]
            : [{ id: 'pessoas', nome: 'Pessoas' }, { id: 'grupos', nome: 'Grupos' }];
    }

    function desenharAbas() {
        const secoes = secoesVisiveis();
        // Primeira visita: admin com pedido esperando cai direto em Pedidos.
        // Antes do dado chegar não dá para saber: mostra Pessoas sem decidir.
        if (dados && !secoes.some((s) => s.id === atual)) atual = secoes.find((s) => s.contador)?.id ?? 'pessoas';
        const marcada = secoes.some((s) => s.id === atual) ? atual : 'pessoas';
        abas.style.setProperty('--n', secoes.length);
        abas.style.setProperty('--ativo', secoes.findIndex((s) => s.id === marcada));
        abas.replaceChildren(...secoes.map((s, i) => {
            const botao = h('button', {
                type: 'button', role: 'tab', id: `aba-${s.id}`,
                'aria-selected': String(s.id === marcada),
                'aria-controls': dados ? 'painel-equipe' : null, // antes do dado não há painel
                tabindex: s.id === marcada ? 0 : -1,
            }, s.nome, s.contador > 0 && h('span', { class: 'segmento-contador' }, String(s.contador)));
            botao.addEventListener('click', () => trocar(s.id));
            // Setas do teclado andam entre as abas (padrão de tablist)
            botao.addEventListener('keydown', (evento) => {
                const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
                if (!passo) return;
                const proxima = secoes[(i + passo + secoes.length) % secoes.length];
                trocar(proxima.id);
                abas.querySelector(`#aba-${proxima.id}`).focus();
            });
            return botao;
        }));
    }

    function trocar(id) {
        if (id === atual) return;
        atual = id;
        sessionStorage.setItem(LEMBRAR, id);
        desenharAbas();
        if (dados) desenharSecao(); // tocou antes de carregar: a seção vem com o dado
    }

    function desenharSecao() {
        const montar = { pedidos: secaoPedidos, pessoas: secaoPessoas, grupos: secaoGrupos }[atual];
        const painel = h('div', {
            class: 'painel-equipe', id: 'painel-equipe', role: 'tabpanel', 'aria-labelledby': `aba-${atual}`,
        }, montar(dados, ctx));
        lugar.replaceChildren(painel);
    }
}

// Esqueleto com a forma da tela pronta (D121): quem cadastra vê o lugar do
// botão de cadastrar; depois, as linhas com o rosto e duas linhas de texto
function esqueleto(conta, ePessoas) {
    const cadastra = conta.e_administrador || (!ePessoas && eLiderDeLouvor(conta));
    return h('div', { 'aria-hidden': 'true' },
        cadastra && h('span', { class: 'esq esq-botao' }),
        h('div', { class: 'lista-linhas esqueleto-lista' },
            [0, 1, 2, 3].map(() => h('div', { class: 'linha-caixa esqueleto' },
                h('span', { class: 'esq esq-rosto' }),
                h('span', { class: 'esq-textos' },
                    h('span', { class: 'esq-linha grossa', style: { width: '55%' } }),
                    h('span', { class: 'esq-linha', style: { width: '30%' } }))))));
}
