// Conquistas (D156): o seu nível, os seus pontos, o ranking do mês e o
// extrato (cada ponto com o motivo, para ninguém achar que é caixa-preta).
// Quem calcula é o banco (minhas_conquistas, ranking_do_mes); aqui é só tela.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp, avatar } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { ITENS, CATEGORIAS, aplicarVisual } from '../util/visual.js';
import { avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';

// Os estágios do fogo do logo (Q29). O total nunca cai.
export const NIVEIS = [
    ['Centelha', 0], ['Faísca', 80], ['Brasa', 250], ['Chama', 600], ['Fogueira', 1200], ['Labareda', 2400],
];

export function nivelDe(total) {
    let i = NIVEIS.length - 1;
    while (i > 0 && total < NIVEIS[i][1]) i--;
    const [nome, base] = NIVEIS[i];
    const proximo = NIVEIS[i + 1] ?? null;
    return {
        nome, indice: i,
        proximo: proximo && { nome: proximo[0], faltam: proximo[1] - total },
        progresso: proximo ? (total - base) / (proximo[1] - base) : 1,
    };
}

const pts = (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
const diaCurto = (iso) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${iso}T12:00:00Z`)).replace('.', '').replace(' de ', ' '); // "22 nov"

export function telaConquistas(conta) {
    const corpo = h('div', { class: 'conquistas', 'aria-busy': 'true' },
        h('div', { class: 'conquistas-nivel esqueleto', 'aria-hidden': 'true' }));
    const tela = h('div', { class: 'tela tela-app tela-conquistas' },
        cabecalhoApp(conta, { modulo: 'Conquistas' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Conquistas'),
            corpo));
    let oculto = false; // a pessoa ocultou o perfil: o ranking explica por que ela não aparece
    let presentes = new Set();
    carregar();
    return tela;

    async function carregar() {
        const [conq, ranking, eu, dados] = await Promise.all([supabase.rpc('minhas_conquistas'), supabase.rpc('ranking_do_mes'),
            supabase.from('pessoa').select('perfil_oculto').eq('id', conta.pessoa?.id).maybeSingle(),
            supabase.from('item_presente').select('item_id').eq('pessoa_id', conta.pessoa?.id)]);
        oculto = Boolean(eu.data?.perfil_oculto);
        presentes = new Set((dados.data ?? []).map((x) => x.item_id)); // dados pelo admin (D159)
        corpo.removeAttribute('aria-busy');
        if (conq.error) {
            console.error(conq.error);
            corpo.replaceChildren(h('div', { class: 'estado' },
                h('p', { class: 'estado-titulo' }, 'Não deu para carregar agora'),
                h('p', { class: 'estado-texto' }, 'Confira a internet e abra de novo.')));
            return;
        }
        const c = conq.data;
        // replaceChildren escreve "false" na tela: só entra o que existe
        corpo.replaceChildren(...[
            cartaoNivel(c.total, c.mes),
            c.em_ministerio ? null : h('p', { class: 'conquistas-aviso' }, icone('info', 'icone icone-p'),
                'Você ainda não está em nenhum ministério. Fale com o líder para entrar e ganhar 40 pontos por mês.'),
            h('p', { class: 'conquistas-como' },
                'Servir num culto 10 · Estar num ministério 40 por mês · Postar 5 por semana · Entrar no app 1 por dia · Semana seguida +5'),
            conta.pessoa ? secaoItens(c.total) : null,
            secaoRanking(ranking.error ? null : ranking.data),
            secaoExtrato(c.extrato),
        ].filter(Boolean));
    }

    function cartaoNivel(total, mes) {
        const n = nivelDe(total);
        const barra = h('span', { class: 'conquistas-barra-cheia' });
        barra.style.setProperty('--progresso', String(n.progresso));
        return h('section', { class: 'conquistas-nivel', 'aria-label': `Nível ${n.nome}, ${pts(total)}` },
            h('span', { class: 'conquistas-rotulo' }, `Nível ${n.indice + 1} de ${NIVEIS.length}`),
            h('span', { class: 'conquistas-nome' }, n.nome),
            h('span', { class: 'conquistas-total' }, pts(total)),
            h('span', { class: 'conquistas-barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100,
                'aria-valuenow': Math.round(n.progresso * 100), 'aria-label': n.proximo ? `Caminho até ${n.proximo.nome}` : 'Nível máximo' }, barra),
            h('span', { class: 'conquistas-falta' },
                n.proximo ? `Faltam ${pts(n.proximo.faltam)} para ${n.proximo.nome}` : 'Você chegou no nível mais alto'),
            h('span', { class: 'conquistas-mes' }, `Este mês: ${pts(mes)}`));
    }

    // Os 12 itens (D158): o que já desbloqueou dá para vestir; o resto mostra
    // o nível que libera. Quem confere de verdade é o banco (escolher_visual).
    function secaoItens(total) {
        const visual = conta.pessoa.visual ?? {};
        const grupo = ([categoria, nomeGrupo]) => {
            const botoes = [];
            const opcao = (item) => {
                const presente = item && total < item.pontos && presentes.has(item.id);
                const livre = !item || total >= item.pontos || presente;
                const nivel = item && NIVEIS.find(([, p]) => p === item.pontos)?.[0];
                const b = h('button', {
                    type: 'button', class: 'item-visual', disabled: !livre,
                    'aria-pressed': String((visual[categoria] ?? null) === (item?.id ?? null)),
                    'aria-label': item ? `${item.nome}${livre ? '' : `, libera no nível ${nivel}`}` : `${nomeGrupo}: padrão`,
                },
                    h('span', { class: 'item-amostra', style: item ? { background: item.amostra } : null },
                        !livre && icone('cadeado', 'icone icone-p')),
                    h('span', null, item?.nome ?? 'Padrão'),
                    !livre && h('span', { class: 'item-trava' }, nivel),
                    presente && h('span', { class: 'item-trava' }, 'Presente'));
                b.addEventListener('click', async () => {
                    if (b.getAttribute('aria-pressed') === 'true') return;
                    const { data, error } = await supabase.rpc('escolher_visual', { p_categoria: categoria, p_item: item?.id ?? null });
                    if (error) { avisar(mensagemDoBanco(error)); return; }
                    conta.pessoa.visual = data ?? {};
                    botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
                    aplicarVisual(conta.pessoa.visual);
                    avisar(item ? `${item.nome} escolhido.` : 'Voltou ao padrão.');
                });
                botoes.push(b);
                return h('li', null, b);
            };
            return h('div', { class: 'itens-grupo' },
                h('h3', { class: 'itens-nome-grupo' }, nomeGrupo),
                h('ul', { class: 'itens-lista' }, opcao(null), ITENS.filter((i) => i.categoria === categoria).map(opcao)));
        };
        return h('section', null,
            h('h2', { class: 'rotulo-secao' }, 'Personalizar'),
            CATEGORIAS.map(grupo));
    }

    function secaoRanking(linhas) {
        const titulo = h('h2', { class: 'rotulo-secao' }, 'Ranking do mês');
        if (!linhas) return h('section', null, titulo, h('p', { class: 'conquistas-vazio' }, 'O ranking não carregou agora.'));
        if (!linhas.length) return h('section', null, titulo, h('p', { class: 'conquistas-vazio' }, 'Ninguém pontuou este mês ainda. Seja o primeiro!'));
        const top = linhas.filter((l) => l.posicao <= 10);
        const eu = linhas.find((l) => l.eu && l.posicao > 10);
        // A linha inteira abre o perfil da pessoa (D157)
        const linha = (l) => h('li', null, h('a', { class: `ranking-linha${l.eu ? ' eu' : ''}`, href: `#/pessoa/${l.pessoa_id}` },
            h('span', { class: 'ranking-posicao' }, `${l.posicao}º`),
            avatar({ nome: l.nome, apelido: l.apelido, foto: l.foto }, 'pessoa-avatar ranking-foto'),
            h('span', { class: 'ranking-nome' }, l.eu ? 'Você' : nomeCurto(l)),
            h('span', { class: 'ranking-pontos' }, String(l.pontos))));
        return h('section', null, titulo,
            h('ol', { class: 'ranking' }, top.map(linha), eu && [h('li', { class: 'ranking-reticencias', 'aria-hidden': 'true' }, '…'), linha(eu)]),
            oculto && h('p', { class: 'conquistas-vazio' }, 'Seu perfil está oculto, então você não aparece no ranking.'));
    }

    function secaoExtrato(extrato) {
        const titulo = h('h2', { class: 'rotulo-secao' }, 'Extrato');
        if (!extrato.length) return h('section', null, titulo, h('p', { class: 'conquistas-vazio' }, 'Seus pontos aparecem aqui.'));
        return h('section', null, titulo,
            h('ul', { class: 'extrato' }, extrato.map((x) => h('li', { class: 'extrato-linha' },
                h('span', { class: 'extrato-dia' }, diaCurto(x.dia)),
                h('span', { class: 'extrato-motivo' }, x.descricao),
                h('span', { class: `extrato-pontos${x.pontos ? '' : ' zero'}` }, x.pontos ? `+${x.pontos}` : '0')))));
    }
}

// Entrar no app vale 1 ponto por dia: pede ao banco uma vez por dia por aparelho
// (o banco já ignora o repetido; aqui só evita a chamada à toa).
export function registrarAcesso() {
    const hoje = new Date().toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' });
    try { if (localStorage.getItem('iejb-acesso') === hoje) return; } catch { /* sem armazenamento: pede mesmo */ }
    supabase.rpc('registrar_acesso').then(({ error }) => {
        if (error) return console.error(error);
        try { localStorage.setItem('iejb-acesso', hoje); } catch { /* tudo bem */ }
    });
}
