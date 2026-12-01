// Perfil de uma pessoa (D157), tela inteira como no Instagram: o card com o
// nível, "Serve em" (ministérios e instrumentos), "membro desde" e os posts
// que ainda estão no mural, em grade. Quem ocultou o perfil mostra só nome e
// foto. Abre ao tocar no nome ou na foto de alguém (mural, ranking, ministério).
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp, avatar } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { nomeDoTitulo } from '../util/titulos.js';
import { nivelDe } from './conquistas.js';
import { CORES, ITENS, CATEGORIAS } from '../util/visual.js';
import { abrirFolha, avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { interruptor } from './equipe/pecas.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const miniatura = (nome) => nome.replace(/\.(webp|jpg)$/, '-mini.$1');

export const linkDoPerfil = (id) => `#/pessoa/${id}`;

export function telaPessoa(conta, id) {
    const corpo = h('div', { class: 'perfil', 'aria-busy': 'true' }, h('div', { class: 'carteirinha esqueleto', 'aria-hidden': 'true' }));
    const titulo = h('h1', { class: 'sr-only', tabindex: -1 }, 'Perfil');
    const tela = h('div', { class: 'tela tela-app tela-pessoa' },
        cabecalhoApp(conta, { modulo: 'Perfil', voltar: true }),
        h('main', { id: 'conteudo', class: 'app-conteudo' }, titulo, corpo));
    carregar();
    return tela;

    async function carregar() {
        const { data: p, error } = await supabase.rpc('perfil_da_pessoa', { p_pessoa: id });
        corpo.removeAttribute('aria-busy');
        if (error || !p) {
            corpo.replaceChildren(h('div', { class: 'estado' },
                h('p', { class: 'estado-titulo' }, error?.code === 'P0002' ? 'Perfil não encontrado' : 'Não deu para abrir agora'),
                h('p', { class: 'estado-texto' }, error?.code === 'P0002' ? 'Essa pessoa não está mais no app.' : 'Confira a internet e tente de novo.')));
            return;
        }
        const nome = p.eu ? 'Você' : nomeCurto(p);
        titulo.textContent = `Perfil de ${p.nome}`;
        // Admin dá itens de presente (D159), até para quem ocultou o perfil
        const presentear = conta.e_administrador ? botaoPresentear(p) : null;
        if (presentear) tela.querySelector('main').append(presentear);
        if (p.oculto) {
            corpo.replaceChildren(cartao(p, nome, null),
                h('p', { class: 'perfil-oculto' }, icone('cadeado', 'icone icone-p'), `${nomeCurto(p)} preferiu deixar o perfil oculto.`));
            return;
        }
        // replaceChildren escreve "false" na tela: só entra o que existe
        corpo.replaceChildren(...[
            cartao(p, nome, nivelDe(p.total)),
            p.eu && p.perfil_oculto ? h('p', { class: 'perfil-oculto' }, icone('cadeado', 'icone icone-p'), 'Seu perfil está oculto: os outros veem só seu nome e sua foto.') : null,
            serveEm(p),
            await gradeDePosts(p),
        ].filter(Boolean));
    }
}

// Pessoas da igreja: todo mundo, com busca, e cada um abre o perfil (D160).
// Assim dá para ver o perfil de quem nunca postou nem reagiu.
export function telaIgreja(conta) {
    const busca = h('input', { type: 'search', class: 'busca-musica igreja-busca', placeholder: 'Buscar pelo nome', 'aria-label': 'Buscar pelo nome', autocomplete: 'off', enterkeyhint: 'search' });
    const lista = h('ul', { class: 'igreja-lista', 'aria-busy': 'true' });
    let pessoas = [];
    const sem = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const desenhar = () => {
        const t = sem(busca.value.trim());
        const achadas = pessoas.filter((x) => !t || sem(`${x.nome} ${x.apelido ?? ''}`).includes(t));
        lista.replaceChildren(...(achadas.length ? achadas.map((x) => h('li', null,
            h('a', { class: 'reagiram-pessoa', href: `#/pessoa/${x.id}` },
                avatar(x, 'pessoa-avatar'),
                h('span', { class: 'igreja-nomes' }, h('span', null, x.id === conta.pessoa?.id ? `${nomeCurto(x)} (você)` : nomeCurto(x)),
                    x.apelido && x.apelido !== x.nome && h('span', { class: 'igreja-nome-todo' }, x.nome)),
                icone('seta', 'icone icone-p igreja-seta'))))
            : [h('li', { class: 'conquistas-vazio' }, t ? 'Ninguém com esse nome.' : 'Ninguém por aqui ainda.')]));
    };
    busca.addEventListener('input', desenhar);
    supabase.from('pessoa').select('id, nome, apelido, foto').eq('ativa', true).order('nome').then(({ data, error }) => {
        lista.removeAttribute('aria-busy');
        if (error) { lista.replaceChildren(h('li', { class: 'conquistas-vazio' }, 'Não deu para carregar agora.')); return; }
        pessoas = data;
        desenhar();
    });
    return h('div', { class: 'tela tela-app tela-igreja' },
        cabecalhoApp(conta, { modulo: 'Pessoas da igreja' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Pessoas da igreja'),
            busca, lista));
}

function botaoPresentear(p) {
    const botao = h('button', { type: 'button', class: 'botao-secundario botao-largo perfil-presentear' },
        icone('estrela', 'icone icone-p'), 'Dar itens');
    botao.addEventListener('click', async () => {
        const { data, error } = await supabase.from('item_presente').select('item_id').eq('pessoa_id', p.id);
        if (error) { avisar(mensagemDoBanco(error)); return; }
        const tem = new Set(data.map((x) => x.item_id));
        const chaves = new Map();
        const mudar = async (itens, dar) => {
            const { error: erro } = await supabase.rpc('presentear_itens', { p_pessoa: p.id, p_itens: itens, p_dar: dar });
            if (erro) { avisar(mensagemDoBanco(erro)); return false; }
            return true;
        };
        const todos = (dar) => h('button', {
            type: 'button', class: dar ? 'botao-principal' : 'botao-secundario',
            onclick: async () => {
                if (!await mudar(null, dar)) return;
                chaves.forEach((entrada) => { entrada.checked = dar; });
                avisar(dar ? 'Todos os itens dados.' : 'Presentes retirados.');
            },
        }, dar ? 'Dar todos' : 'Tirar todos');
        const grupos = CATEGORIAS.map(([categoria, nomeGrupo]) => h('div', { class: 'itens-grupo' },
            h('h3', { class: 'itens-nome-grupo' }, nomeGrupo),
            ITENS.filter((i) => i.categoria === categoria).map((item) => {
                const linha = interruptor({ rotulo: item.nome, ligado: tem.has(item.id), aoMudar: (v) => mudar([item.id], v) });
                chaves.set(item.id, linha.querySelector('input'));
                return linha;
            })));
        abrirFolha({
            titulo: `Dar itens para ${nomeCurto(p)}`,
            conteudo: h('div', { class: 'form' },
                h('p', { class: 'campo-dica' }, 'O item fica liberado mesmo sem o nível. A pessoa escolhe se usa, em Conquistas.'),
                h('div', { class: 'perfil-presentear-todos' }, todos(true), todos(false)),
                grupos),
        });
    });
    return botao;
}

function cartao(p, nome, nivel) {
    const desde = p.membro_desde ? `${MESES[Number(p.membro_desde.slice(5, 7)) - 1]} de ${p.membro_desde.slice(0, 4)}` : null;
    // A carteirinha e a cor que a pessoa escolheu (D158): a cor pinta o cartão padrão
    // (sempre a dela: sem isso o cartão padrão sairia na cor de quem está olhando)
    const cor = CORES.includes(p.visual?.cor) ? p.visual.cor : 'padrao';
    return h('section', { class: 'carteirinha perfil-cartao', 'data-skin': p.visual?.card, style: { '--cor-marca-capa': `var(--capa-${cor})` }, 'aria-label': `Carteirinha de ${p.nome}` },
        h('div', { class: 'carteirinha-topo' },
            h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 15, height: 30 }),
            h('span', null, `IEJB${p.titulo ? ` · ${nomeDoTitulo(p.titulo)}` : ''}`)),
        h('div', { class: 'carteirinha-meio' },
            avatar(p, 'pessoa-avatar carteirinha-foto'),
            h('div', null,
                h('p', { class: 'carteirinha-nome' }, p.eu ? nomeCurto(p) : nome),
                nivel && h('p', { class: 'carteirinha-papel perfil-nivel' }, icone('estrela', 'icone icone-p'), `${nivel.nome} · ${p.total} pontos`))),
        desde && h('p', { class: 'carteirinha-desde' }, `No IEJB Hub desde ${desde}`),
        h('span', { class: 'carteirinha-brilho', 'aria-hidden': 'true' }));
}

function serveEm(p) {
    const itens = [
        ...p.ministerios.map((m) => h('li', { class: 'perfil-chip' }, m.nome, m.e_lider && h('span', { class: 'perfil-lider' }, ' · líder'))),
        ...(p.instrumentos ?? []).map((x) => h('li', { class: 'perfil-chip perfil-chip-instrumento' }, x)),
    ];
    return h('section', null,
        h('h2', { class: 'rotulo-secao' }, 'Serve em'),
        itens.length ? h('ul', { class: 'perfil-chips' }, itens) : h('p', { class: 'conquistas-vazio' }, 'Ainda não está em nenhum ministério.'));
}

// Os posts que ainda estão no mural (os de membro somem em 90 dias): foto vira
// miniatura; texto vira um quadradinho com o começo dele. Toca e abre no mural.
async function gradeDePosts(p) {
    const titulo = h('h2', { class: 'rotulo-secao' }, 'No mural');
    const { data: posts, error } = await supabase.from('mural_publicacao')
        .select('id, tipo, titulo, texto, fotos').eq('criado_por', p.id).order('criado_em', { ascending: false }).limit(30);
    if (error) return h('section', null, titulo, h('p', { class: 'conquistas-vazio' }, 'Os posts não carregaram agora.'));
    if (!posts.length) return h('section', null, titulo, h('p', { class: 'conquistas-vazio' }, 'Nenhum post no mural agora.'));
    const nomes = posts.filter((x) => x.fotos?.length).map((x) => miniatura(x.fotos[0]));
    const links = new Map();
    if (nomes.length) {
        const { data } = await supabase.storage.from('mural').createSignedUrls(nomes, 3600);
        for (const l of data ?? []) if (l.signedUrl) links.set(l.path, l.signedUrl);
    }
    return h('section', null, titulo,
        h('ul', { class: 'perfil-grade' }, posts.map((x) => {
            const foto = x.fotos?.length ? links.get(miniatura(x.fotos[0])) : null;
            const resumo = x.titulo || x.texto || '';
            return h('li', null, h('a', { class: `perfil-post${foto ? ' com-foto' : ''}`, href: `#/mural/${x.id}`, 'aria-label': resumo || 'Foto no mural' },
                foto ? h('img', { src: foto, alt: '', loading: 'lazy', decoding: 'async' })
                    : [icone(x.tipo === 'aviso' ? 'megafone' : 'livro', 'icone icone-p perfil-post-icone'), h('span', { class: 'perfil-post-texto' }, resumo)],
                x.fotos?.length > 1 && h('span', { class: 'perfil-post-mais', 'aria-hidden': 'true' }, icone('imagem', 'icone icone-p'))));
        })));
}
