// Conquistas (D156): o seu nível, os seus pontos, o ranking do mês e o
// extrato (cada ponto com o motivo, para ninguém achar que é caixa-preta).
// Quem calcula é o banco (minhas_conquistas, ranking_do_mes); aqui é só tela.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp, avatar } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { ITENS, CATEGORIAS, aplicarVisual } from '../util/visual.js';
import { avisar, abrirFolha } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { comemorar } from '../util/comemorar.js';

// Os estágios do fogo do logo (Q29). O total nunca cai.
export const NIVEIS = [
    ['Centelha', 0], ['Faísca', 40], ['Brasa', 120], ['Chama', 250], ['Fogueira', 450], ['Labareda', 700],
    ['Fornalha', 1000], ['Fogo Consumidor', 1500], // D162: o topo em cerca de 1 ano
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
    let fora = false;   // escolheu não aparecer no ranking (D167)
    let presentes = new Set();
    carregar();
    return tela;

    async function carregar() {
        const [conq, ranking, eu, dados, escolha] = await Promise.all([supabase.rpc('minhas_conquistas'), supabase.rpc('ranking_do_mes'),
            supabase.from('pessoa').select('perfil_oculto').eq('id', conta.pessoa?.id).maybeSingle(),
            supabase.from('item_presente').select('item_id').eq('pessoa_id', conta.pessoa?.id),
            supabase.from('pessoa').select('fora_do_ranking').eq('id', conta.pessoa?.id).maybeSingle()]);
        oculto = Boolean(eu.data?.perfil_oculto);
        fora = Boolean(escolha.data?.fora_do_ranking);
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
        festejarNivel(c.total);
        // replaceChildren escreve "false" na tela: só entra o que existe
        corpo.replaceChildren(...[
            cartaoNivel(c.total, c.mes),
            c.em_ministerio ? null : h('p', { class: 'conquistas-aviso' }, icone('info', 'icone icone-p'),
                'Você não está em nenhum ministério: entrar vale 10 por mês.'),
            // as regras ficam fechadas: só abre quem quer saber (D162)
            h('details', { class: 'conquistas-como' }, h('summary', null, 'Como ganhar pontos'),
                h('ul', null, ['Servir num culto (conta pela escala publicada): 10', 'Estar num ministério: 10 por mês', 'Postar no mural: 5 por semana',
                    'Semana seguida: +5', 'Entrar no app: 1 por dia', 'Acertar a pergunta do dia: 1'].map((t) => h('li', null, t)))),
            conta.pessoa ? secaoColecao(c.total) : null,
            secaoRanking(ranking.error ? null : ranking.data),
            secaoExtrato(c.extrato),
        ].filter(Boolean));
    }

    // O que o próximo nível libera, em miniatura: para dar vontade (D161)
    function proximaRecompensa(n) {
        if (!n.proximo) return null;
        const itens = ITENS.filter((x) => x.pontos === NIVEIS[n.indice + 1][1]);
        return h('span', { class: 'conquistas-proxima' },
            h('span', null, `No nível ${n.proximo.nome}:`),
            minis(itens));
    }
    function minis(itens) { return itens.map((x) => h('span', { class: 'conquistas-mini', title: x.nome, style: { background: x.amostra } })); }

    // Subiu de nível desde a última vez que abriu: festa (o aparelho lembra o último visto)
    function festejarNivel(total) {
        const n = nivelDe(total);
        let visto = null;
        try { visto = localStorage.getItem('iejb-nivel-visto'); localStorage.setItem('iejb-nivel-visto', String(n.indice)); } catch { /* sem armazenamento */ }
        if (visto !== null && n.indice > Number(visto)) {
            const novos = ITENS.filter((x) => x.pontos > NIVEIS[Number(visto)][1] && x.pontos <= NIVEIS[n.indice][1]).length;
            comemorar(`Você chegou em ${n.nome}!`, `${novos} ${novos === 1 ? 'item novo liberado' : 'itens novos liberados'} na Coleção.`);
        }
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
            h('span', { class: 'conquistas-mes' }, `Este mês: ${pts(mes)}`),
            proximaRecompensa(n));
    }

    // A coleção (D158, ampliada na D160): os 6 níveis com o que cada um libera,
    // e os itens por categoria. Tocar num item abre a folha dele: como fica, a
    // passagem, o nível, quanto falta e "Usar". O banco confere (escolher_visual).
    function secaoColecao(total) {
        const nivelAtual = nivelDe(total).indice;
        const nomeDoNivel = (pontos) => NIVEIS.find(([, p]) => p === pontos)?.[0];
        const niveis = h('ol', { class: 'niveis', 'aria-label': 'Níveis e o que cada um libera' }, NIVEIS.map(([nome, pontos], i) => {
            const itens = ITENS.filter((x) => x.pontos === pontos);
            return h('li', { class: `nivel-linha${i === nivelAtual ? ' atual' : ''}${i > nivelAtual ? ' travado' : ''}` },
                h('span', { class: 'nivel-numero' }, String(i + 1)),
                h('span', { class: 'nivel-nome' }, nome, i === nivelAtual ? ' · você' : ''),
                h('span', { class: 'nivel-pontos' }, pontos ? pts(pontos) : 'de graça'),
                h('span', { class: 'nivel-itens', role: 'img', 'aria-label': itens.map((x) => x.nome).join(', ') }, minis(itens)));
        }));

        const grupo = ([categoria, nomeGrupo]) => {
            const botoes = [];
            const marcar = () => botoes.forEach(({ b, item }) =>
                b.setAttribute('aria-pressed', String((conta.pessoa.visual?.[categoria] ?? null) === (item?.id ?? null))));
            const usar = async (item) => {
                const { data, error } = await supabase.rpc('escolher_visual', { p_categoria: categoria, p_item: item?.id ?? null });
                if (error) { avisar(mensagemDoBanco(error)); return false; }
                conta.pessoa.visual = data ?? {};
                aplicarVisual(conta.pessoa.visual);
                marcar();
                avisar(item ? `${item.nome} escolhido.` : 'Voltou ao padrão.');
                return true;
            };
            const opcao = (item) => {
                const presente = Boolean(item && total < item.pontos && presentes.has(item.id));
                const livre = !item || total >= item.pontos || presente;
                const b = h('button', {
                    type: 'button', class: `item-visual${livre ? '' : ' travado'}${item?.pontos >= 1000 ? ' lendario' : ''}`,
                    'aria-label': item ? `${item.nome}${livre ? '' : `, nível ${nomeDoNivel(item.pontos)}`}` : `${nomeGrupo}: padrão`,
                },
                    h('span', { class: 'item-amostra', style: item ? { background: item.amostra } : null },
                        !livre && icone('cadeado', 'icone icone-p')),
                    h('span', null, item?.nome ?? 'Padrão'),
                    item && (presente || !livre) && h('span', { class: 'item-trava' }, presente ? 'Presente' : nomeDoNivel(item.pontos)));
                b.addEventListener('click', () => (item ? folhaItem(item, { livre, presente, total, usar }) : usar(null)));
                botoes.push({ b, item });
                return h('li', null, b);
            };
            const lista = h('ul', { class: 'itens-lista' }, opcao(null), ITENS.filter((i) => i.categoria === categoria).map(opcao));
            marcar();
            return h('div', { class: 'itens-grupo' }, h('h3', { class: 'itens-nome-grupo' }, nomeGrupo), lista);
        };
        return h('section', null,
            h('h2', { class: 'rotulo-secao' }, 'Coleção'),
            niveis,
            CATEGORIAS.map(grupo));
    }

    function folhaItem(item, { livre, presente, total, usar }) {
        const nivel = NIVEIS.find(([, p]) => p === item.pontos)?.[0];
        const emUso = conta.pessoa.visual?.[item.categoria] === item.id;
        const previa = item.categoria === 'card'
            ? h('div', { class: 'carteirinha', 'data-skin': item.id, 'aria-hidden': 'true' },
                h('div', { class: 'carteirinha-topo' }, h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 15, height: 30 }), h('span', null, 'IEJB')),
                h('p', { class: 'carteirinha-nome' }, nomeCurto(conta.pessoa)),
                h('span', { class: 'carteirinha-brilho' }))
            : h('span', { class: 'item-amostra', style: { background: item.amostra }, 'aria-hidden': 'true' });
        const status = presente ? 'Você ganhou de presente.'
            : livre ? 'Liberado para você.'
            : `Faltam ${pts(item.pontos - total)} para o nível ${nivel}.`;
        const acao = !livre ? null
            : emUso ? h('button', { type: 'button', class: 'botao-secundario', disabled: true }, 'Em uso')
            : h('button', { type: 'button', class: 'botao-principal', onclick: async () => { if (await usar(item)) folha.fechar(); } }, 'Usar');
        const folha = abrirFolha({
            titulo: item.nome,
            conteudo: h('div', { class: 'item-previa' }, previa,
                h('p', { class: 'item-previa-passagem' }, item.passagem),
                h('p', { class: 'item-previa-nivel' }, item.pontos ? `Nível ${nivel} · ${pts(item.pontos)}` : 'Nível Centelha · de graça'),
                h('p', { class: 'item-previa-status' }, status),
                acao),
        });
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
            oculto && h('p', { class: 'conquistas-vazio' }, 'Seu perfil está oculto, então você não aparece no ranking.'),
            !oculto && fora && h('p', { class: 'conquistas-vazio' }, 'Você escolheu não aparecer no ranking. Seus pontos continuam contando.'));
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
