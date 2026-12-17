// Destaques do Início (D111): uma fileira de círculos no topo, como os
// stories das redes, mas feita só do que o Hub já tem. Não é conteúdo novo:
// cada círculo é um atalho para algo que antes ocupava um bloco inteiro na tela.
//
//   * Aniversário: o rosto de quem faz aniversário hoje (ou amanhã), com um
//     presentinho no canto. Tocar abre a folha com os nomes.
//   * Pergunta do dia (D171): a primeira, com anel vermelho até a pessoa
//     responder (o "visto" dela vem do banco, não do aparelho).
//   * Eventos do site (o antigo "Vem aí"): a imagem do evento, ou a data
//     quando não tem imagem. Tocar abre os mesmos detalhes de sempre.
//
// No máximo 5, porque 5 cabem num celular sem rolar para o lado: a faixa que
// rola escondida some para o pessoal mais velho (redesign v1). Em telas bem
// estreitas (< 360 px) o CSS esconde o 5º.
//
// O anel colorido marca o que a pessoa ainda não abriu; depois de aberto ele
// fica cinza, como nas redes. "Visto" fica só neste aparelho.
import { h, icone } from '../util/dom.js';
import { abrirHistorias } from '../util/historias.js';
import { abrirFolha } from '../util/folha.js';
import { partesDaData, rotuloDoDia, formatarHorario, hojeEmBrasilia } from '../util/datas.js';
import { proximosEventos, urlDaImagem } from '../util/eventos.js';
import { avatar } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { aniversariantes, faixaAniversario } from './aniversarios.js';
import { detalhesDoEvento } from './inicio-eventos.js';
import { quizDoDia, abrirQuiz } from './quiz.js';

const MAXIMO = 5;
const CHAVE_VISTOS = 'iejb-destaques-vistos';

function vistos() {
    try { return new Set(JSON.parse(localStorage.getItem(CHAVE_VISTOS) ?? '[]')); } catch { return new Set(); }
}
function marcarVisto(id) {
    try {
        const lista = [...vistos(), id].slice(-60); // só os mais recentes
        localStorage.setItem(CHAVE_VISTOS, JSON.stringify([...new Set(lista)]));
    } catch { /* sem armazenamento: o anel só não lembra */ }
}

export function faixaDeDestaques({ semEste, conta } = {}) {
    const lista = h('ul', { class: 'bolhas-lista' });
    const lugar = h('nav', { class: 'bolhas', 'aria-label': 'Destaques', hidden: true }, lista);
    carregar();
    return lugar;

    async function carregar() {
        const [aniv, eventos, doCartao, quiz] = await Promise.all([
            aniversariantes().catch(() => ({ deHoje: [], deAmanha: [] })),
            proximosEventos().catch(() => []),
            semEste ?? null,
            quizDoDia(conta).catch(() => null),
        ]);
        const jaVi = vistos();
        const itens = [];

        // A pergunta do dia vem primeiro: é o que muda todo dia
        if (quiz) {
            itens.push({
                id: null, // o "visto" é a resposta, que está no banco
                visto: quiz.respondida,
                rotulo: 'Pergunta',
                falado: quiz.respondida ? 'Pergunta do dia, já respondida' : 'Pergunta do dia, vale 1 ponto',
                miolo: h('span', { class: 'bolha-pergunta' }, icone('livro', 'icone')),
                abrir: (b) => abrirQuiz(quiz, () => b.classList.add('visto')),
            });
        }

        for (const [quando, pessoas] of [['hoje', aniv.deHoje], ['amanha', aniv.deAmanha]]) {
            if (!pessoas.length) continue;
            const id = `aniv-${quando}-${pessoas.map((p) => p.id).join('-')}-${hojeEmBrasilia()}`;
            const nome = nomeCurto(pessoas[0]) + (pessoas.length > 1 ? ` +${pessoas.length - 1}` : '');
            itens.push({
                id,
                rotulo: nome,
                falado: `${quando === 'hoje' ? 'Hoje' : 'Amanhã'} é aniversário de ${pessoas.map((p) => nomeCurto(p)).join(', ')}`,
                miolo: avatar(pessoas[0], 'pessoa-avatar bolha-rosto'),
                selo: icone('presente', 'icone'),
                quente: quando === 'hoje',
                abrir: () => abrirFolha({
                    titulo: 'Aniversários',
                    conteudo: h('div', { class: 'aniversarios' },
                        aniv.deHoje.length > 0 && faixaAniversario('hoje', aniv.deHoje),
                        aniv.deAmanha.length > 0 && faixaAniversario('amanha', aniv.deAmanha)),
                }),
            });
        }

        // O evento que já é o cartão do próximo culto não aparece de novo aqui
        const outros = eventos.filter((e) => !doCartao || e.titulo !== doCartao.titulo || e.data !== doCartao.data);
        const historias = []; // os eventos que viraram círculo, na ordem: a história anda por eles (I3)
        for (const e of outros) {
            if (itens.length >= MAXIMO) break;
            historias.push(e);
            const posicao = historias.length - 1;
            const p = partesDaData(e.data);
            const imagem = urlDaImagem(e.imagem);
            itens.push({
                id: `evento-${e.data}-${e.titulo}`,
                rotulo: e.titulo,
                falado: `${imagem ? '' : `${p.mes} ${p.dia} `}${e.titulo}${e.categoria ? `, ${e.categoria}` : ''}, ${e.situacao === 'agora' ? 'acontecendo agora' : `${rotuloDoDia(e.data)}, ${formatarHorario(e.horario)}`}`,
                miolo: imagem
                    ? h('img', { class: 'bolha-imagem', src: imagem, alt: '', loading: 'lazy', decoding: 'async' })
                    : h('span', { class: 'bolha-data' }, h('span', { class: 'bolha-mes' }, p.mes), ' ', h('span', { class: 'bolha-dia' }, p.dia)),
                quente: e.situacao === 'agora',
                abrir: () => abrirHistorias(historias, posicao, { aoVerDetalhes: detalhesDoEvento }),
            });
        }

        if (!itens.length) return;
        lista.replaceChildren(...itens.map((item, i) => {
            const visto = item.id ? jaVi.has(item.id) : item.visto;
            const b = h('button', { type: 'button', class: `bolha${visto ? ' visto' : ''}${item.quente ? ' quente' : ''}`, 'aria-label': item.falado, style: { '--i': i } },
                h('span', { class: 'bolha-anel', 'aria-hidden': 'true' },
                    h('span', { class: 'bolha-miolo' }, item.miolo),
                    item.selo && h('span', { class: 'bolha-selo' }, item.selo)), ' ',
                h('span', { class: 'bolha-rotulo', 'aria-hidden': 'true' }, item.rotulo));
            b.addEventListener('click', () => {
                if (item.id) { marcarVisto(item.id); b.classList.add('visto'); }
                item.abrir(b);
            });
            return h('li', null, b);
        }));
        lugar.hidden = false;
    }
}
