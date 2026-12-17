// Agenda (redesign v2, simplificada na D155): cultos da igreja, participação
// pessoal quando houver escala publicada, e eventos do site, numa lista só.
// Os grupos falam como gente: "Esta semana", "Semana que vem" e depois o mês.
// Quem serve ganha o filtro "Tudo | Meus" (só os cultos em que está escalado).
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { hojeEmBrasilia, somarDias, diasEntre } from '../util/datas.js';
import { cabecalhoApp } from './moldura.js';
import { blocoData, apoioDoDia, linhaDoEvento, detalhesDoEvento } from './inicio-eventos.js';
import { proximosEventos, eventoDoCulto } from '../util/eventos.js';
import { naoVai, funcoesDoItem, ministerioDaEscala, LOUVOR } from '../util/escala.js';
import { escalaGuardada } from '../offline.js';
import { botaoAgenda } from '../util/agenda.js';
import { marcarEscalado } from '../util/chama.js';
import { lembrado, lembrar } from '../util/memoria.js';

const SEMANAS = 10;
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const FILTROS = [['tudo', 'Tudo'], ['meus', 'Meus']];
const LEMBRAR_FILTRO = 'iejb-agenda-filtro';

export function telaAgenda(conta) {
    const lista = h('div', { class: 'agenda', id: 'agenda-lista', 'aria-busy': 'true' }, esqueleto());
    const filtro = h('div', { class: 'segmentos agenda-filtro', role: 'tablist', 'aria-label': 'O que mostrar', style: { '--n': 2 }, hidden: true });
    let atual = sessionStorage.getItem(LEMBRAR_FILTRO) === 'meus' ? 'meus' : 'tudo';
    let dados = null;
    const tela = h('div', { class: 'tela tela-app tela-agenda' },
        cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('div', { class: 'escala-topo' },
                h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Agenda'),
                botaoAgenda()),
            filtro,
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

    function desenharFiltro(temMeus) {
        filtro.hidden = !temMeus;
        if (!temMeus) return;
        filtro.style.setProperty('--ativo', FILTROS.findIndex(([id]) => id === atual));
        filtro.replaceChildren(...FILTROS.map(([id, nome]) => {
            const b = h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === atual), 'aria-controls': 'agenda-lista' }, nome);
            b.addEventListener('click', () => {
                if (atual === id) return;
                atual = id;
                sessionStorage.setItem(LEMBRAR_FILTRO, id);
                desenhar(dados);
            });
            return b;
        }));
    }

    function desenhar(novos) {
        dados = novos;
        const { cultos, eventos } = novos;
        lista.removeAttribute('aria-busy');
        const meus = cultos.filter((c) => minhasPartes(c, conta).length);
        if (!meus.length) atual = 'tudo';
        desenharFiltro(meus.length > 0);
        const soMeus = atual === 'meus';
        // Evento no horário de um culto vira uma linha só (o culto, com o nome do evento)
        const casados = new Map(cultos.map((c) => [c, eventoDoCulto(c, eventos)]));
        const usados = new Set(casados.values());
        const itens = [
            ...(soMeus ? meus : cultos).map((c) => ({ tipo: 'culto', data: c.data, hora: c.horario, c, e: casados.get(c) })),
            ...(soMeus ? [] : eventos.filter((e) => !usados.has(e)).map((e) => ({ tipo: 'evento', data: e.data, hora: e.horario, e }))),
        ].sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));

        if (!itens.length) {
            lista.replaceChildren(h('div', { class: 'estado' },
                h('span', { class: 'estado-icone' }, icone('calendario')),
                h('p', { class: 'estado-titulo' }, 'Nada na sua agenda por enquanto'),
                h('p', { class: 'estado-texto' }, 'Quando você entrar numa escala ou a igreja marcar um evento, ele aparece aqui.')));
            return;
        }

        // Agrupa como a gente fala: esta semana, a que vem, e depois por mês
        const hoje = hojeEmBrasilia();
        const grupos = new Map();
        for (const item of itens) {
            const [chave, nome, ano] = grupoDe(item.data, hoje);
            if (!grupos.has(chave)) grupos.set(chave, { nome, ano, porSemana: chave === 'esta' || chave === 'proxima', itens: [] });
            grupos.get(chave).itens.push(item);
        }
        let i = 0;
        lista.replaceChildren(...[...grupos.values()].map(({ nome, ano, porSemana, itens: doGrupo }) => {
            return h('section', { class: 'agenda-mes' },
                h('h2', { class: 'agenda-mes-nome' }, nome, ano ? h('span', null, ` ${ano}`) : null),
                h('ul', { class: 'grupo-lista' }, doGrupo.map((item, n) => {
                    // Coluna da data: hoje em destaque; mesmo dia do item de cima não repete;
                    // nas semanas, o mês aparece só quando vira (nos meses, o título já diz)
                    const dia = { hoje: item.data === hoje, repetido: n > 0 && doGrupo[n - 1].data === item.data, mes: porSemana && item.data.slice(5, 7) !== hoje.slice(5, 7) };
                    const li = h('li', { style: { '--i': i++ } }, item.tipo === 'culto' ? linhaDoCulto(item.c, conta, hoje, item.e, dia) : linhaDoEvento(item.e, dia));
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
        .select('id, nome, rotulo, data, horario, estado, escala ( estado, ministerio:ministerio_id ( nome ), escala_item ( pessoa_id, instrumento_exibido, funcao_midia, saiu_em ) )')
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

// A semana começa no domingo, como no banco (privado.domingo_da_semana).
// Devolve [chave, nome, ano (só se não for o deste ano)].
function grupoDe(dataISO, hoje) {
    const domingoQueVem = somarDias(hoje, 7 - new Date(`${hoje}T12:00:00Z`).getUTCDay());
    if (dataISO < domingoQueVem) return ['esta', 'Esta semana', null];
    if (dataISO < somarDias(domingoQueVem, 7)) return ['proxima', 'Semana que vem', null];
    const [ano, mes] = dataISO.split('-').map(Number);
    return [dataISO.slice(0, 7), MESES[mes - 1], String(ano) === hoje.slice(0, 4) ? null : ano];
}

// Os itens das escalas publicadas da pessoa neste culto: pode servir no
// Louvor e na Mídia no mesmo culto (D177)
const minhasPartes = (culto, conta) => (culto.escala ?? []).filter((e) => e.estado === 'publicada')
    .flatMap((e) => (e.escala_item ?? []).filter((i) => i.pessoa_id === conta.pessoa?.id)
        .map((i) => ({ ...i, ministerio: ministerioDaEscala(e) })));

function linhaDoCulto(culto, conta, hoje, evento, dia) {
    const partes = minhasPartes(culto, conta);
    const vao = partes.filter((i) => !naoVai(i));
    // "Você avisou que não vai" só quando não vai em nenhuma das escalas
    const eu = vao[0] ?? partes[0];
    const vai = vao.length > 0;
    const funcoes = vao.flatMap(funcoesDoItem).join(', ');
    // Quem só está na Mídia vai para a escala dela
    const noLouvor = partes.some((i) => i.ministerio === LOUVOR);
    const dias = diasEntre(hoje, culto.data);
    const nome = evento ? evento.titulo : [culto.nome, culto.rotulo].filter(Boolean).join(' · ');
    // Quem serve vai para a escala; um culto com evento abre os detalhes do
    // evento; o culto comum, sem nada a abrir, é só uma linha de leitura
    const tag = eu ? 'a' : evento ? 'button' : 'div';
    const el = h(tag, {
        class: `item-lista agenda-culto${tag === 'div' ? ' agenda-culto-informativo' : ''}${eu && !vai ? ' nao-vai' : ''}`,
        // Quem serve cai direto no culto dele na Escala, não no topo dela (D124).
        // A Escala mostra 6 semanas: culto mais longe abre a Escala no topo.
        ...(eu ? { href: !noLouvor ? '#/midia/escala' : dias < 42 ? `#/culto/${culto.id}` : '#/escala' } : evento ? { type: 'button' } : {}),
    },
        blocoData(culto.data, dia),
        h('span', { class: 'item-textos' },
            evento?.categoria ? h('span', { class: 'evento-chapeu' }, evento.categoria) : null,
            h('span', { class: 'item-nome' }, nome),
            h('span', { class: 'item-apoio' }, apoioDoDia(culto.data, culto.horario, funcoes)),
            eu ? h('span', { class: `agenda-marca${vai ? '' : ' agenda-marca-nao'}` }, vai ? 'Você serve' : 'Você avisou que não vai') : null),
        tag === 'div' ? null : icone('seta', 'icone icone-p item-seta'));
    if (tag === 'button') el.addEventListener('click', () => detalhesDoEvento(evento));
    return el;
}

// Esqueleto com a forma da tela pronta (D121): o nome do mês e as linhas
// com a coluna da data, nos mesmos tamanhos das de verdade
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
