// Agenda (redesign v2): cultos da igreja, participação pessoal quando houver
// escala publicada, e eventos do site, numa linha do tempo só por mês.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { hojeEmBrasilia, somarDias, formatarHorario, partesDaData, diasEntre } from '../util/datas.js';
import { cabecalhoApp } from './moldura.js';
import { blocoData, linhaDoEvento, detalhesDoEvento } from './inicio-eventos.js';
import { proximosEventos, eventoDoCulto } from '../util/eventos.js';
import { naoVai, FUNCAO_MESA } from '../util/escala.js';
import { escalaGuardada } from '../offline.js';
import { botaoAgenda } from '../util/agenda.js';
import { marcarEscalado } from '../util/chama.js';
import { lembrado, lembrar } from '../util/memoria.js';

const SEMANAS = 10;
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export function telaAgenda(conta) {
    const lista = h('div', { class: 'agenda', 'aria-busy': 'true' }, esqueleto());
    const tela = h('div', { class: 'tela tela-app tela-agenda' },
        cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('div', { class: 'escala-topo' },
                h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Agenda'),
                botaoAgenda()),
            h('p', { class: 'subtitulo-tela' }, 'Onde você toca e o que vem aí na igreja.'),
            lista,
        ),
    );
    // Já viu a Agenda nesta sessão: aparece na hora e atualiza por trás
    const chave = `agenda:${conta.id}`;
    const vista = lembrado(chave);
    if (vista) desenhar(vista);
    carregar();
    return tela;

    async function carregar() {
        if (vista && !navigator.onLine) return; // sem internet: fica o que já estava na tela
        const [cultos, eventos] = await Promise.all([cultosDaIgreja(conta), proximosEventos().catch(() => [])]);
        if (lembrar(chave, { cultos, eventos })) desenhar({ cultos, eventos });
    }

    function desenhar({ cultos, eventos }) {
        lista.removeAttribute('aria-busy');
        // Evento no horário de um culto vira uma linha só (o culto, com o nome do evento)
        const casados = new Map(cultos.map((c) => [c, eventoDoCulto(c, eventos)]));
        const usados = new Set(casados.values());
        const itens = [
            ...cultos.map((c) => ({ tipo: 'culto', data: c.data, hora: c.horario, c, e: casados.get(c) })),
            ...eventos.filter((e) => !usados.has(e)).map((e) => ({ tipo: 'evento', data: e.data, hora: e.horario, e })),
        ].sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));

        if (!itens.length) {
            lista.replaceChildren(h('div', { class: 'estado' },
                h('span', { class: 'estado-icone' }, icone('calendario')),
                h('p', { class: 'estado-titulo' }, 'Nada na sua agenda por enquanto'),
                h('p', { class: 'estado-texto' }, 'Quando você entrar numa escala ou a igreja marcar um evento, ele aparece aqui.')));
            return;
        }

        // Agrupa por mês: cada mês é uma "seção" do boletim
        const meses = new Map();
        for (const item of itens) {
            const chave = item.data.slice(0, 7);
            if (!meses.has(chave)) meses.set(chave, []);
            meses.get(chave).push(item);
        }
        const hoje = hojeEmBrasilia();
        let i = 0;
        lista.replaceChildren(...[...meses].map(([chave, doMes]) => {
            const [ano, mes] = chave.split('-').map(Number);
            const esteAno = Number(hoje.slice(0, 4)) === ano;
            return h('section', { class: 'agenda-mes', 'aria-label': `${MESES[mes - 1]}${esteAno ? '' : ` de ${ano}`}` },
                h('h2', { class: 'agenda-mes-nome' }, MESES[mes - 1], esteAno ? null : h('span', null, ` ${ano}`)),
                h('ul', { class: 'grupo-lista' }, doMes.map((item) => {
                    const li = h('li', { style: { '--i': i++ } }, item.tipo === 'culto' ? linhaDoCulto(item.c, conta, hoje, item.e) : linhaDoEvento(item.e));
                    if (item.tipo === 'evento') li.firstChild.classList.add('agenda-evento');
                    return li;
                })));
        }));
    }
}

// Cultos ativos da igreja nas próximas semanas. A escala embutida fica
// filtrada para a pessoa atual, mas não remove da lista os cultos sem escala dela.
export async function cultosDaIgreja(conta) {
    const meuId = conta.pessoa?.id;
    const hoje = hojeEmBrasilia();
    let consulta = supabase.from('culto')
        .select('id, nome, rotulo, data, horario, estado, escala ( estado, escala_item ( pessoa_id, instrumento_exibido, saiu_em ) )')
        .eq('estado', 'ativo').gte('data', hoje).lte('data', somarDias(hoje, SEMANAS * 7))
        .order('data').order('horario');
    if (meuId) consulta = consulta.eq('escala.escala_item.pessoa_id', meuId);
    const { data, error } = await consulta;
    const cultos = error ? (escalaGuardada(conta.id)?.cultos ?? []).filter((c) => c.data >= hoje) : data;
    const minhaEscala = (c) => c.escala?.some((e) => e.estado === 'publicada'
        && e.escala_item.some((it) => it.pessoa_id === meuId && !naoVai(it)));
    marcarEscalado(cultos.find(minhaEscala)?.data ?? null);
    return cultos;
}

function linhaDoCulto(culto, conta, hoje, evento = null) {
    const eu = (culto.escala ?? []).filter((e) => e.estado === 'publicada')
        .flatMap((e) => e.escala_item ?? []).find((i) => i.pessoa_id === conta.pessoa?.id);
    const vai = Boolean(eu) && !naoVai(eu);
    const funcoes = (eu?.instrumento_exibido ?? []).map((x) => (x === FUNCAO_MESA ? 'Mesa de som' : x)).join(', ');
    const p = partesDaData(culto.data);
    const dias = diasEntre(hoje, culto.data);
    const quando = dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : `${p.semana.charAt(0).toUpperCase()}${p.semana.slice(1)}`;
    const nome = evento ? evento.titulo : [culto.nome, culto.rotulo].filter(Boolean).join(' · ');
    // Quem serve vai para a escala; um culto com evento abre os detalhes do
    // evento; o culto comum, sem nada a abrir, é só uma linha de leitura
    const tag = eu ? 'a' : evento ? 'button' : 'div';
    const el = h(tag, {
        class: `item-lista agenda-culto${tag === 'div' ? ' agenda-culto-informativo' : ''}${eu && !vai ? ' nao-vai' : ''}`,
        // Quem serve cai direto no culto dele na Escala, não no topo dela (D124).
        // A Escala mostra 6 semanas: culto mais longe abre a Escala no topo.
        ...(eu ? { href: dias < 42 ? `#/culto/${culto.id}` : '#/escala' } : evento ? { type: 'button' } : {}),
    },
        blocoData(culto.data),
        h('span', { class: 'item-textos' },
            evento?.categoria ? h('span', { class: 'evento-chapeu' }, evento.categoria) : null,
            h('span', { class: 'item-nome' }, nome),
            h('span', { class: 'item-apoio' }, `${quando} · ${formatarHorario(culto.horario)}${funcoes ? ` · ${funcoes}` : ''}`),
            eu ? h('span', { class: `agenda-marca${vai ? '' : ' agenda-marca-nao'}` }, vai ? 'Você serve' : 'Você avisou que não vai')
                : evento ? null : h('span', { class: 'agenda-marca agenda-marca-igreja' }, 'Culto da igreja')),
        tag === 'div' ? null : icone('seta', 'icone icone-p item-seta'));
    if (tag === 'button') el.addEventListener('click', () => detalhesDoEvento(evento));
    return el;
}

// Esqueleto com a forma da tela pronta (D121): o nome do mês e as linhas
// com a folhinha da data, nos mesmos tamanhos das de verdade
function esqueleto() {
    return h('div', { class: 'agenda-mes', 'aria-hidden': 'true' },
        h('span', { class: 'esq esq-mes' }),
        h('ul', { class: 'grupo-lista' }, [0, 1, 2, 3].map(() => h('li', null,
            h('div', { class: 'item-lista esqueleto' },
                h('span', { class: 'esq esq-data' }),
                h('span', { class: 'esq-textos' },
                    h('span', { class: 'esq-linha grossa', style: { width: '62%' } }),
                    h('span', { class: 'esq-linha', style: { width: '38%' } })))))));
}
