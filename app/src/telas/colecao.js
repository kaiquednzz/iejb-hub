// A coleção em Conquistas, no perfil e o presente do admin (D174).
// Selos com fases, edições limitadas, secretos e carteirinhas. Tocar num
// selo abre a folha dele: a escada das fases, quanto falta, quantas pessoas
// da igreja têm (só nas fases raras) e "Destacar na carteirinha".
import { h } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { avatar } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { abrirFolha, avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import {
    SELOS, CARDS, FASES, RARIDADES, emblema, nomeDoSelo, quantidade, seloPorId,
    carregarColecao, vestirCarteirinha, faixaDeSelos, faseNaColecao,
} from '../util/colecao.js';
import { mostrarNovidades } from '../util/revelacao.js';
import { interruptor } from './equipe/pecas.js';

const pessoas = (n) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
const COM_FASES = SELOS.filter((s) => s.conta);
const SECRETOS = SELOS.filter((s) => !s.conta && s.id !== 'fundador');

// "Só 3 pessoas da igreja têm" (só Chama, Fogo e o que é raro por natureza)
function frase(n) {
    if (!n) return 'Ninguém chegou aqui ainda';
    if (n === 1) return 'Só 1 pessoa da igreja tem';
    return n <= 10 ? `Só ${n} pessoas da igreja têm` : `${n} pessoas da igreja têm`;
}

export async function secaoColecao(conta) {
    const colecao = await carregarColecao();
    if (!colecao) return null;
    mostrarNovidades(colecao); // abriu Conquistas com selo novo: revela aqui também
    const lugar = h('section', { class: 'colecao' });
    const desenhar = () => lugar.replaceChildren(...conteudo(conta, colecao, desenhar));
    desenhar();
    return lugar;
}

function conteudo(conta, colecao, redesenhar) {
    const tem = COM_FASES.filter((s) => faseNaColecao(colecao, s.id)).length
        + colecao.secretos.filter((s) => s.tem).length + colecao.anos.length;
    const total = COM_FASES.length + SECRETOS.length + colecao.anos.length + (colecao.fundador_aberto ? 1 : 0);
    const fundador = colecao.selos.find((s) => s.id === 'fundador');

    const item = (id, fase, rotulo, apoio, extra) => {
        const b = h('button', { type: 'button', class: 'colecao-item' },
            emblema(id, fase, { tamanho: 64, tipo: extra?.tipo }),
            h('span', null, rotulo), apoio, extra?.barra);
        b.addEventListener('click', () => extra?.abrir?.());
        return h('li', null, b);
    };

    const grade = h('ul', { class: 'colecao-grade' }, COM_FASES.map((selo) => {
        const s = colecao.selos.find((x) => x.id === selo.id) ?? { fase: 0, valor: 0, pisos: [1, 1, 1, 1] };
        const proximo = s.fase < 4 ? s.pisos[s.fase] : null;
        const anterior = s.fase ? s.pisos[s.fase - 1] : 0;
        const barra = proximo != null && s.valor != null
            ? h('span', { class: 'colecao-falta', 'aria-hidden': 'true', style: { '--p': String(Math.min(1, Math.max(0, (s.valor - anterior) / (proximo - anterior)))) } }, h('span'))
            : null;
        return item(selo.id, s.fase, selo.nome,
            h('span', { class: 'colecao-fase', 'data-fase': String(s.fase) }, s.fase ? `${FASES[s.fase - 1]} · ${RARIDADES[s.fase - 1]}` : 'Ainda não tem'),
            { barra, abrir: () => folhaSelo(conta, colecao, selo, s, redesenhar) });
    }));

    const limitados = [
        fundador && (fundador.fase || colecao.fundador_aberto) ? item('fundador', fundador.fase, 'Fundador',
            h('span', { class: 'colecao-quantos' }, fundador.fase ? 'Edição limitada' : 'Já fechou'),
            { abrir: () => folhaEspecial(conta, colecao, 'fundador', fundador.fase, colecao.quantos['fundador:1'] ?? 0, fundador.presente, redesenhar) }) : null,
        ...colecao.anos.map((a) => item(a.id, 1, a.id.slice(4), h('span', { class: 'colecao-quantos' }, pessoas(a.quantos)),
            { abrir: () => folhaEspecial(conta, colecao, a.id, 1, a.quantos, a.presente, redesenhar) })),
    ].filter(Boolean);

    const secretos = colecao.secretos.map((s) => s.tem
        ? item(s.id, 1, seloPorId(s.id).nome, h('span', { class: 'colecao-quantos' }, pessoas(s.quantos)),
            { tipo: 'secreto', abrir: () => folhaEspecial(conta, colecao, s.id, 1, s.quantos, s.presente, redesenhar) })
        : item(null, 0, 'Secreto', h('span', { class: 'colecao-quantos' }, s.quantos ? `${pessoas(s.quantos)} ${s.quantos === 1 ? 'tem' : 'têm'}` : 'Ninguém achou'),
            { tipo: 'oculto', abrir: () => folhaSecreta(s) }));

    const escolhido = colecao.escolha.card;
    const cards = h('ul', { class: 'colecao-cards' }, CARDS.map((c) => {
        const liberado = colecao.cards.includes(c.id);
        // O nome vem do que está escrito (sem aria-label): um rótulo diferente do
        // texto visível confunde quem usa comando de voz (axe: label-content-name-mismatch)
        const b = h('button', { type: 'button', class: `card-mini${liberado ? '' : ' travado'}`, 'aria-pressed': String(escolhido === c.id) },
            miniCartao(conta, c.id),
            h('span', { class: 'card-mini-nome' }, c.nome,
                !liberado && h('span', { class: 'sr-only' }, 'travada:'),
                escolhido === c.id && h('span', { class: 'card-mini-uso' }, 'Em uso')),
            !liberado && h('span', { class: 'card-mini-como' }, c.como));
        b.addEventListener('click', () => folhaCard(conta, colecao, c, liberado, redesenhar));
        return h('li', null, b);
    }));

    return [
        h('div', { class: 'colecao-cabeca' },
            h('h2', { class: 'rotulo-secao' }, 'Coleção'),
            h('span', { class: 'colecao-contagem' }, `${tem} de ${total}`),
            h('button', { type: 'button', class: 'botao-ajuda', 'aria-label': 'Como funciona a coleção', onclick: folhaAjuda }, '?')),
        grade,
        limitados.length && h('h3', { class: 'colecao-subtitulo' }, 'Edição limitada'),
        limitados.length && h('ul', { class: 'colecao-linha' }, limitados),
        h('h3', { class: 'colecao-subtitulo' }, 'Secretos'),
        h('ul', { class: 'colecao-linha' }, secretos),
        h('h3', { class: 'colecao-subtitulo' }, 'Carteirinhas'),
        cards,
    ].filter(Boolean);
}

function miniCartao(conta, card) {
    const c = h('div', { class: 'carteirinha', 'aria-hidden': 'true' },
        h('div', { class: 'carteirinha-topo' }, h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 7, height: 14 }), h('span', null, 'IEJB')));
    vestirCarteirinha(c, card);
    return c;
}

// Destacar ou tirar um selo da carteirinha (até três)
function botaoDestaque(colecao, id, redesenhar, folha) {
    const atual = colecao.escolha.destaque ?? [];
    const esta = atual.includes(id);
    const cheio = !esta && atual.length >= 3;
    return h('button', {
        type: 'button', class: esta ? 'botao-secundario' : 'botao-principal',
        onclick: async () => {
            const novo = esta ? atual.filter((x) => x !== id) : cheio ? [...atual.slice(1), id] : [...atual, id];
            const { data, error } = await supabase.rpc('escolher_colecao', { p_card: colecao.escolha.card, p_destaque: novo });
            if (error) { avisar(mensagemDoBanco(error)); return; }
            colecao.escolha = { card: data.card, destaque: data.destaque };
            avisar(esta ? 'Saiu da carteirinha.' : 'Está na sua carteirinha.');
            folha.fechar();
            redesenhar();
        },
    }, esta ? 'Tirar da carteirinha' : cheio ? 'Destacar no lugar do mais antigo' : 'Destacar na carteirinha');
}

function quemTem(colecao, id, fase) {
    const n = colecao.quantos[`${id}:${fase}`] ?? 0;
    const rostos = fase === 4 ? (colecao.quem[id] ?? []).slice(0, 3) : [];
    return h('p', { class: 'selo-folha-quantos' },
        rostos.length ? h('span', { class: 'selo-folha-rostos', 'aria-hidden': 'true' }, rostos.map((p) => avatar(p, 'pessoa-avatar'))) : null,
        frase(n));
}

function folhaSelo(conta, colecao, selo, s, redesenhar) {
    const proprio = colecao.eu;
    const escada = h('ol', { class: 'selo-escada', 'aria-label': 'As quatro fases' }, FASES.map((nome, i) =>
        h('li', { class: s.fase === i + 1 ? 'atual' : null },
            emblema(selo.id, s.fase > i ? i + 1 : 0, { tamanho: 44 }),
            nome, h('small', null, quantidade(selo, s.pisos[i]).replace(/ (de Hub|em ministério|na Pergunta do dia|publicando|seguidas?|servidos?)$/, '')))));
    let progresso = null;
    if (proprio && s.fase < 4) {
        const alvo = s.pisos[s.fase];
        const antes = s.fase ? s.pisos[s.fase - 1] : 0;
        progresso = h('div', { class: 'selo-progresso' },
            h('span', null, `${s.valor ?? 0} de ${quantidade(selo, alvo)} para ${FASES[s.fase]}`),
            h('span', { class: 'selo-progresso-barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100,
                'aria-valuenow': Math.round(Math.min(1, ((s.valor ?? 0) - antes) / (alvo - antes)) * 100), 'aria-label': `Caminho até ${FASES[s.fase]}`,
                style: { '--p': String(Math.min(1, Math.max(0, ((s.valor ?? 0) - antes) / (alvo - antes)))) } }, h('span')));
    }
    const card = CARDS.find((c) => c.como === `${selo.nome} em Fogo`);
    let folha;
    folha = abrirFolha({
        titulo: selo.nome,
        conteudo: h('div', { class: 'selo-folha' },
            emblema(selo.id, s.fase, { tamanho: 132 }),
            h('p', { class: 'selo-folha-nome' }, s.fase ? nomeDoSelo(selo.id, s.fase) : selo.nome),
            s.fase ? h('span', { class: 'raridade', 'data-fase': String(s.fase) }, RARIDADES[s.fase - 1]) : null,
            s.fase >= 3 ? quemTem(colecao, selo.id, s.fase) : null,
            h('p', { class: 'selo-folha-passagem' }, selo.passagem),
            escada,
            progresso,
            card && h('p', { class: 'selo-folha-passagem' }, `O Fogo libera a carteirinha ${card.nome}.`),
            proprio && s.fase ? botaoDestaque(colecao, selo.id, redesenhar, { fechar: () => folha.fechar() }) : null),
    });
}

function folhaEspecial(conta, colecao, id, fase, quantos, presente, redesenhar) {
    const selo = seloPorId(id);
    const ano = id.startsWith('ano-');
    let folha;
    folha = abrirFolha({
        titulo: nomeDoSelo(id),
        conteudo: h('div', { class: 'selo-folha' },
            emblema(id, fase, { tamanho: 132, tipo: selo && !selo.conta && id !== 'fundador' ? 'secreto' : undefined }),
            h('p', { class: 'selo-folha-nome' }, nomeDoSelo(id)),
            h('span', { class: 'raridade', 'data-tipo': 'limitada' }, ano || id === 'fundador' ? 'Edição limitada' : 'Secreto'),
            fase ? h('p', { class: 'selo-folha-quantos' }, frase(quantos)) : null,
            h('p', { class: 'selo-folha-passagem' }, ano ? `Para quem serviu em pelo menos um culto em ${id.slice(4)}. Não volta.`
                : id === 'fundador' && !fase ? 'Para quem chegou no primeiro mês do app. Já fechou.' : selo.passagem),
            colecao.eu && fase ? botaoDestaque(colecao, id, redesenhar, { fechar: () => folha.fechar() }) : null),
    });
}

function folhaSecreta(s) {
    abrirFolha({
        titulo: 'Selo secreto',
        conteudo: h('div', { class: 'selo-folha' },
            emblema(null, 0, { tamanho: 132, tipo: 'oculto' }),
            h('p', { class: 'selo-folha-nome' }, 'Ainda escondido'),
            h('p', { class: 'selo-folha-quantos' }, s.quantos ? `${pessoas(s.quantos)} já ${s.quantos === 1 ? 'achou' : 'acharam'}` : 'Ninguém achou ainda'),
            h('p', { class: 'selo-folha-passagem' }, 'A regra não aparece em lugar nenhum. Só quem ganha descobre como.')),
    });
}

function folhaCard(conta, colecao, c, liberado, redesenhar) {
    const emUso = colecao.escolha.card === c.id;
    const previa = h('div', { class: 'carteirinha', 'aria-hidden': 'true' },
        h('div', { class: 'carteirinha-topo' }, h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 15, height: 30 }), h('span', null, 'IEJB')),
        h('div', { class: 'carteirinha-meio' }, h('div', null, h('p', { class: 'carteirinha-nome' }, nomeCurto(conta.pessoa)))),
        faixaDeSelos(colecao.escolha.destaque, colecao),
        h('span', { class: 'carteirinha-brilho' }));
    vestirCarteirinha(previa, c.id);
    let folha;
    const acao = !liberado ? null
        : emUso ? h('button', { type: 'button', class: 'botao-secundario', disabled: true }, 'Em uso')
        : h('button', { type: 'button', class: 'botao-principal', onclick: async () => {
            const { data, error } = await supabase.rpc('escolher_colecao', { p_card: c.id, p_destaque: colecao.escolha.destaque ?? [] });
            if (error) { avisar(mensagemDoBanco(error)); return; }
            colecao.escolha = { card: data.card, destaque: data.destaque };
            if (conta.pessoa) conta.pessoa.visual = data;
            avisar(`${c.nome} escolhida.`);
            folha.fechar();
            redesenhar();
        } }, 'Usar esta');
    folha = abrirFolha({
        titulo: c.nome,
        conteudo: h('div', { class: 'card-folha' }, previa,
            h('p', { class: 'selo-folha-passagem' }, liberado ? (c.id === 'iejb' ? 'A carteirinha de todo mundo.' : 'Liberada para você.') : `Para liberar: ${c.como}.`),
            acao),
    });
}

// --- "?": como funciona a coleção -------------------------------------------
const NUMEROS = { servir: 'Cultos servidos', constancia: 'Semanas seguidas entrando no app', palavra: 'Acertos na Pergunta do dia',
    mural: 'Semanas em que você postou no mural', ministerio: 'Meses ativo num ministério', casa: 'Tempo de app' };
const PISOS = { servir: '1 · 10 · 50 · 100', constancia: '4 · 12 · 26 · 52', palavra: '10 · 50 · 150 · 250',
    mural: '1 · 10 · 25 · 52', ministerio: '3 · 12 · 24 · 48', casa: '1 mês · 1 ano · 2 anos · 3 anos' };

export function folhaAjuda() {
    const bloco = (titulo, ...conteudo) => h('section', { class: 'ajuda-bloco' }, h('h3', { class: 'ajuda-titulo' }, titulo), ...conteudo);
    abrirFolha({
        titulo: 'Como funciona',
        conteudo: h('div', { class: 'ajuda-colecao' },
            bloco('Selos',
                h('p', null, 'Cada selo mostra uma forma de estar na igreja. Ele sobe sozinho conforme você participa, sem precisar fazer nada no app.'),
                h('ol', { class: 'ajuda-fases' }, FASES.map((f, i) => h('li', null,
                    emblema('servir', i + 1, { tamanho: 40 }), h('span', null, h('b', null, f), RARIDADES[i]))))),
            bloco('Como cada um sobe',
                h('ul', { class: 'ajuda-lista' }, COM_FASES.map((selo) => h('li', null,
                    emblema(selo.id, 3, { tamanho: 36 }),
                    h('span', null, h('b', null, selo.nome), h('span', null, NUMEROS[selo.id]), h('small', null, PISOS[selo.id])))))),
            bloco('Edição limitada',
                h('p', null, 'O Fundador é de quem chegou no primeiro mês do app. O selo do ano é de quem serviu em pelo menos um culto naquele ano. Os dois nunca mais voltam.')),
            bloco('Secretos',
                h('p', null, 'Três selos escondidos. A regra não aparece em lugar nenhum: só quem ganha descobre como.')),
            bloco('Carteirinhas',
                h('p', null, 'Chegar no Fogo de um selo libera a carteirinha dele. Escolha a sua aqui e destaque até três selos: eles aparecem na carteirinha e no seu perfil. No mural, o seu selo mais alto fica ao lado do nome.')),
            bloco('E os pontos?',
                h('p', null, 'Continuam contando para o seu nível e para o ranking do mês.')),
            bloco('Quantos têm',
                h('p', null, 'Em Chama e Fogo aparece quantas pessoas da igreja têm aquele selo. Nas fases comuns, cada um vê só o próprio caminho.'))),
    });
}

// --- No perfil de alguém: a fileira de selos com a fase de cada um ----------
export function selosDoPerfil(colecao) {
    if (!colecao || colecao.oculto) return null;
    const ids = [
        ...colecao.selos.filter((s) => s.fase).map((s) => [s.id, s.fase]),
        ...colecao.secretos.filter((s) => s.tem).map((s) => [s.id, 1]),
        ...colecao.anos.map((a) => [a.id, 1]),
    ];
    const titulo = h('h2', { class: 'rotulo-secao' }, 'Selos');
    if (!ids.length) return h('section', null, titulo, h('p', { class: 'conquistas-vazio' }, 'Nenhum selo ainda.'));
    return h('section', null, titulo,
        // A fileira rola de lado e não tem botão dentro: focável, para dar para
        // rolar pelo teclado (axe: scrollable-region-focusable)
        h('ul', { class: 'colecao-linha', tabindex: 0, 'aria-label': 'Selos' }, ids.map(([id, fase]) => h('li', null,
            h('span', { class: 'colecao-item', role: 'img', 'aria-label': nomeDoSelo(id, fase) },
                emblema(id, fase, { tamanho: 56 }),
                h('span', null, id.startsWith('ano-') ? id.slice(4) : seloPorId(id).nome),
                seloPorId(id)?.conta && h('span', { class: 'colecao-fase', 'data-fase': String(fase) }, FASES[fase - 1]))))));
}

// --- Admin dá qualquer selo, fase ou carteirinha (D174) ---------------------
// Um seletor de fases por selo (como os segmentos do app) e interruptores para
// os especiais e as carteirinhas. A medalha mostra na hora como vai ficar.
export function botaoPresentear(p) {
    const botao = h('button', { type: 'button', class: 'botao-secundario botao-largo perfil-presentear' }, 'Dar selos e carteirinhas');
    botao.addEventListener('click', async () => {
        const [colecao, dados] = await Promise.all([carregarColecao(p.id),
            supabase.from('colecao_presente').select('item, fase').eq('pessoa_id', p.id)]);
        if (dados.error) { avisar(mensagemDoBanco(dados.error)); return; }
        const dado = new Map(dados.data.map((x) => [x.item, x.fase]));
        const mudar = async (item, fase, dar) => {
            const { error } = await supabase.rpc('presentear_colecao', { p_pessoa: p.id, p_item: item, p_fase: fase, p_dar: dar });
            if (error) { avisar(mensagemDoBanco(error)); return false; }
            return true;
        };
        // a fase conquistada; com presente acima dela, o banco não diz qual era
        const selo = (id) => colecao?.selos.find((x) => x.id === id);
        const conquistou = (id) => (selo(id) && !selo(id).presente ? selo(id).fase : 0);

        const linhaFases = (s) => {
            const base = conquistou(s.id);
            let atual = dado.get(s.id) ?? 0;
            const medalha = h('span', { class: 'presente-medalha' });
            const pintar = () => medalha.replaceChildren(emblema(s.id, Math.max(base, atual), { tamanho: 44 }));
            const grupo = h('div', { class: 'segmentos presente-fases', role: 'radiogroup', 'aria-label': `Presente de ${s.nome}`, style: { '--n': 5 } });
            const opcoes = ['Nada', ...FASES].map((nome, i) => {
                const b = h('button', { type: 'button', role: 'radio' }, nome);
                b.addEventListener('click', async () => {
                    if (i === atual) return;
                    const antes = atual;
                    atual = i; marcar();
                    if (!await mudar(s.id, i || null, i > 0)) { atual = antes; marcar(); }
                });
                return b;
            });
            const marcar = () => {
                opcoes.forEach((b, i) => { b.setAttribute('aria-checked', String(i === atual)); b.setAttribute('aria-selected', String(i === atual)); });
                grupo.style.setProperty('--ativo', String(atual));
                pintar();
            };
            grupo.append(...opcoes);
            marcar();
            return h('li', { class: 'presente-selo' },
                h('div', { class: 'presente-cabeca' }, medalha,
                    h('span', { class: 'presente-nomes' }, h('span', { class: 'presente-nome' }, s.nome),
                        h('span', { class: 'presente-apoio' }, base ? `Conquistou ${FASES[base - 1]}` : selo(s.id)?.presente ? 'Tem de presente' : 'Ainda não conquistou'))),
                grupo);
        };
        const linhaLiga = (item, nome, desenho, apoio) => h('li', { class: 'presente-item' }, desenho,
            interruptor({ rotulo: nome, descricao: apoio, ligado: dado.has(item), aoMudar: (v) => mudar(item, null, v) }));

        const ano = new Date().getFullYear();
        const especiais = [...SELOS.filter((s) => !s.conta), { id: `ano-${ano}`, nome: `Selo de ${ano}` }];
        abrirFolha({
            titulo: `Dar para ${nomeCurto(p)}`,
            conteudo: h('div', { class: 'presente-folha' },
                h('p', { class: 'campo-dica' }, 'Fica igual a um conquistado e conta em "quantos têm".'),
                h('h3', { class: 'presente-secao' }, 'Selos'),
                h('ul', { class: 'presente-lista' }, COM_FASES.map(linhaFases)),
                h('h3', { class: 'presente-secao' }, 'Especiais'),
                h('ul', { class: 'presente-lista grupo-lista' }, especiais.map((s) => linhaLiga(s.id, s.nome,
                    emblema(s.id, 1, { tamanho: 40 }), s.id === 'fundador' ? 'Edição limitada' : s.id.startsWith('ano-') ? 'Edição limitada' : 'Secreto'))),
                h('h3', { class: 'presente-secao' }, 'Carteirinhas'),
                h('ul', { class: 'presente-lista grupo-lista' }, CARDS.filter((c) => c.id !== 'iejb').map((c) => {
                    const mini = h('span', { class: 'presente-card' }, miniCartao(null, c.id));
                    return linhaLiga(`card:${c.id}`, c.nome, mini, colecao?.cards.includes(c.id) && !dado.has(`card:${c.id}`) ? 'Já conquistou' : c.como);
                }))),
        });
    });
    return botao;
}
