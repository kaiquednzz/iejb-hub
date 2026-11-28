// "Montar escala" (só o líder de louvor, RN-02).
//
// Feita a partir da planilha que ele já manda: o mês inteiro de uma vez,
// semana por semana, e em cada culto o grupo e quem fica na mesa.
// O atalho que mais economiza: o grupo da SEMANA. Na planilha de novembro
// domingo e terça sempre têm o mesmo grupo, então um toque em "G2" na semana
// escala os dois cultos. Dá para trocar um culto só, se precisar.
//
// Nada aparece para os outros até "Publicar". Depois de publicada, cada
// mudança avisa só quem foi afetado (os gatilhos do banco cuidam disso).
import { h, icone, comCarregando, marcarCopiado } from '../../util/dom.js';
import { botaoWhats, linkDoWhatsApp, logoWhatsApp } from '../../util/compartilhar.js';
import { supabase } from '../../supabase.js';
import { abrirFolha, avisar, anunciar } from '../../util/folha.js';
import { comemorar } from '../../util/comemorar.js';
import { mensagemDoBanco } from '../../util/erros.js';
import { formatarHorario, somarDias, hojeEmBrasilia } from '../../util/datas.js';
import { nomeCurto } from '../../sessao.js';
import { cabecalhoApp, navLouvor } from '../moldura.js';
import { carregarMontagem, somarMes, nomeDoMes, mesSugerido, nomesDosGrupos, textoDoMes, linhasDaImagem } from './dados.js';
import { desenharEscalaDoMes, compartilharImagem } from '../../util/imagem-escala.js';
import { abrirCulto, folhaAdicionarCulto, grupoVazio, avisarGrupoVazio } from './culto.js';
import { proximosEventos, eventoDoCulto } from '../../util/eventos.js';

const LEMBRAR = 'iejb-hub-montar-mes';
const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const diaDaSemana = (iso) => DIAS_DA_SEMANA[new Date(`${iso}T12:00:00Z`).getUTCDay()];
// Estados do calendário (D81): o que pede mais atenção pesa mais no dia
const PESO = { vazio: 4, rascunho: 3, publicada: 2, passou: 1, cancelado: 0 };
const SINAL = { vazio: '!', rascunho: '•', publicada: '✓', passou: '', cancelado: '' };
const NOME_DO_ESTADO = { vazio: 'falta escalar', rascunho: 'rascunho', publicada: 'publicado', passou: 'passou', cancelado: 'cancelado' };


export function telaMontar(conta) {
    let mes = sessionStorage.getItem(LEMBRAR) || mesSugerido();
    let dados = null;
    let eventos = [];
    // O que está aberto no calendário (D81): um dia ou o grupo de uma semana.
    // Sobrevive ao recarregar, para o painel não fechar depois de escalar.
    let aberto = null; // { tipo: 'dia', data } | { tipo: 'semana', domingo }
    let semanaQueMudou = null; // as casas dessa semana "acendem" no próximo desenho

    const tituloMes = h('h2', { class: 'mes-nome', 'aria-live': 'polite' });
    const anterior = h('button', { type: 'button', class: 'botao-icone mes-seta', 'aria-label': 'Mês anterior' }, icone('seta', 'icone seta-esquerda'));
    const proximo = h('button', { type: 'button', class: 'botao-icone mes-seta', 'aria-label': 'Próximo mês' }, icone('seta'));
    anterior.addEventListener('click', () => trocarMes(-1));
    proximo.addEventListener('click', () => trocarMes(1));

    const resumo = h('p', { class: 'mes-resumo', 'aria-live': 'polite' });
    const progressoTexto = h('span', { class: 'mes-progresso-texto' });
    const progresso = h('div', { class: 'mes-progresso', role: 'img', hidden: true },
        h('span', { class: 'mes-progresso-trilho', 'aria-hidden': 'true' },
            h('span', { class: 'mes-progresso-montado' }), h('span', { class: 'mes-progresso-publicado' })),
        progressoTexto);
    // Mandar no WhatsApp: botão redondo no canto do título (como a agenda na Escala)
    // Abre a folha com a prévia (não manda direto): por isso não usa o botaoWhats
    const whatsapp = h('button', { type: 'button', class: 'botao-whats montar-whatsapp', 'aria-label': 'Mandar a escala do mês no WhatsApp', title: 'Mandar a escala do mês no WhatsApp' }, logoWhatsApp());
    whatsapp.addEventListener('click', () => dados && folhaWhatsApp(dados, dados.cultos.filter((c) => c.ativo && c.escala?.estado === 'rascunho' && c.itens.length > 0).length));
    const area = h('div', { class: 'montar-area', 'aria-busy': 'true' }, esqueleto());
    const barraAcoes = h('div', { class: 'montar-acoes' });

    const tela = h('div', { class: 'tela tela-app tela-montar' },
        cabecalhoApp(conta, { modulo: 'Louvor' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            navLouvor(conta, '#/montar', whatsapp),
            h('div', { class: 'mes-navegacao' }, anterior, tituloMes, proximo),
            progresso,
            resumo,
            area,
        ),
        barraAcoes,
    );

    // Contexto para a folha de cada culto
    const ctx = {
        dados: () => dados,
        recarregar: async () => { await carregar(); return dados; },
    };

    carregar();
    return tela;

    function trocarMes(passo) {
        mes = somarMes(mes, passo);
        sessionStorage.setItem(LEMBRAR, mes);
        area.setAttribute('aria-busy', 'true');
        area.dataset.direcao = passo > 0 ? 'frente' : 'tras';
        area.replaceChildren(esqueleto());
        barraAcoes.replaceChildren();
        carregar();
    }

    async function carregar() {
        tituloMes.textContent = nomeDoMes(mes);
        const pedido = mes;
        const [resultado, evs] = await Promise.all([carregarMontagem(mes), proximosEventos().catch(() => [])]);
        eventos = evs;
        if (pedido !== mes) return; // trocou de mês no meio do caminho
        area.removeAttribute('aria-busy');
        if (resultado.erro) {
            console.error(resultado.erro);
            const botao = h('button', { type: 'button', class: 'botao-principal' }, 'Tentar de novo');
            botao.addEventListener('click', () => comCarregando(botao, carregar));
            area.replaceChildren(h('div', { class: 'estado-vazio' },
                h('p', { class: 'estado-vazio-titulo' }, 'Não deu para carregar o mês.'),
                h('p', { class: 'estado-vazio-texto' }, mensagemDoBanco(resultado.erro)), botao));
            return;
        }
        dados = resultado.dados;
        desenhar();
    }

    function desenhar() {
        const ativos = dados.cultos.filter((c) => c.ativo);
        const semGrupo = ativos.filter((c) => c.itens.length === 0 && !c.passou).length;
        const rascunhos = ativos.filter((c) => c.escala?.estado === 'rascunho' && c.itens.length > 0);
        const publicadas = ativos.filter((c) => c.escala?.estado === 'publicada').length;

        // replaceChildren não achata listas nem ignora false: filtra antes
        // Só fala quando tem algo a fazer (o resto os cartões já mostram)
        // Mês completo: barra que enche com o que já foi montado e publicado
        const futuros = ativos.filter((c) => !c.passou);
        const base = futuros.length || 1;
        const montados = futuros.filter((c) => c.itens.length > 0).length;
        const publicadosFuturos = futuros.filter((c) => c.escala?.estado === 'publicada' && c.itens.length > 0).length;
        progresso.hidden = futuros.length === 0;
        progresso.style.setProperty('--montado', (montados / base).toFixed(3));
        progresso.style.setProperty('--publicado', (publicadosFuturos / base).toFixed(3));
        progresso.setAttribute('aria-label', `${montados} de ${futuros.length} cultos montados, ${publicadosFuturos} publicados`);
        progresso.classList.toggle('completo', publicadosFuturos === futuros.length && futuros.length > 0);
        progressoTexto.textContent = publicadosFuturos === futuros.length && futuros.length > 0
            ? 'Mês completo' : `${montados} de ${futuros.length} montados · ${publicadosFuturos} publicados`;

        resumo.replaceChildren(...(ativos.length === 0 ? ['Nenhum culto com louvor neste mês.']
            : semGrupo > 0 ? [h('span', { class: 'resumo-falta' }, `${semGrupo} ${semGrupo === 1 ? 'culto sem ninguém' : 'cultos sem ninguém'}`)]
            : publicadas === ativos.length ? [h('span', { class: 'resumo-ok' }, 'Mês todo publicado')] : []));

        const especial = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, icone('mais'), 'Adicionar culto');
        especial.addEventListener('click', () => folhaAdicionarCulto(dados, ctx));

        area.replaceChildren(calendario(), legenda(), especial);
        semanaQueMudou = null;

        // O botão de publicar só aparece quando tem o que publicar
        if (!rascunhos.length) { barraAcoes.replaceChildren(); return; }
        const publicar = h('button', { type: 'button', class: 'botao-principal' },
            `Publicar ${rascunhos.length === 1 ? '1 culto' : `${rascunhos.length} cultos`}`);
        publicar.addEventListener('click', () => comCarregando(publicar, async () => {
            const { error } = await supabase.from('escala').update({ estado: 'publicada' })
                .in('id', rascunhos.map((c) => c.escala.id));
            if (error) return avisar(mensagemDoBanco(error));
            comemorar('Escala publicada!', 'Todo o Louvor já vê a escala, e quem foi escalado recebe o aviso.');
            await carregar();
        }));
        barraAcoes.replaceChildren(publicar);
    }

    // --- Calendário (D81) -----------------------------------------------------
    // Cada linha é uma semana, com o grupo dela na frente: é o jeito que o líder
    // pensa (um grupo por semana). Os dias com culto têm a cor do estado e um
    // sinal (✓ publicado, • rascunho, ! falta escalar), para não depender só
    // da cor. Tocar no dia abre um painel logo abaixo da semana; tocar no
    // grupo abre a escolha do grupo da semana.
    function calendario() {
        const hoje = hojeEmBrasilia();
        const cabeca = h('div', { class: 'cal-linha cal-cabeca', 'aria-hidden': 'true' },
            h('span', { class: 'cal-grupo-rotulo' }, 'Grupo'),
            ...['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => h('span', null, d)));
        const semanas = dados.semanas.map((semana, i) => {
            const linha = h('div', { class: 'cal-linha cal-semana', style: { '--i': Math.min(i, 6) } },
                botaoGrupoDaSemana(semana),
                ...Array.from({ length: 7 }, (_, k) => casaDoDia(somarDias(semana.domingo, k), hoje, semana, k)));
            const painel = painelDaSemana(semana);
            return h('div', { class: 'cal-bloco' }, linha, painel);
        });
        return h('div', { class: 'cal' }, cabeca, ...semanas);
    }

    function fixosDa(semana) { return semana.cultos.filter((c) => c.fixo && c.ativo && !c.passou); }
    function grupoDaSemana(semana) {
        const fixos = fixosDa(semana);
        if (!fixos.length) return { fixos, id: null, estado: 'nenhum' };
        const ids = new Set(fixos.flatMap((c) => c.gruposIds));
        if (fixos.some((c) => c.gruposIds.length === 0)) return { fixos, id: null, estado: ids.size ? 'misto' : 'falta' };
        if (ids.size === 1 && fixos.every((c) => c.gruposIds.length === 1)) return { fixos, id: [...ids][0], estado: 'um' };
        return { fixos, id: null, estado: 'misto' };
    }

    function botaoGrupoDaSemana(semana) {
        const g = grupoDaSemana(semana);
        if (g.estado === 'nenhum') return h('span', { class: 'cal-grupo vazio-semana', 'aria-hidden': 'true' });
        const nome = g.estado === 'um' ? dados.grupoPorId.get(g.id)?.nome : g.estado === 'misto' ? 'Vários' : '?';
        const estaAberto = aberto?.tipo === 'semana' && aberto.domingo === semana.domingo;
        const b = h('button', {
            type: 'button', class: `cal-grupo estado-${g.estado}`, 'aria-expanded': String(estaAberto),
            'aria-label': `Grupo da semana de ${diaMes(semana.domingo)}: ${g.estado === 'falta' ? 'falta escolher' : nome}`,
        }, nome);
        b.addEventListener('click', () => alternar({ tipo: 'semana', domingo: semana.domingo }));
        return b;
    }

    // Estado de um culto e o pior estado do dia (o que pede mais atenção ganha)
    function estadoDe(c) {
        if (!c.ativo) return 'cancelado';
        if (c.itens.length === 0) return c.passou ? 'passou' : 'vazio';
        return c.escala?.estado === 'publicada' ? 'publicada' : 'rascunho';
    }

    function casaDoDia(data, hoje, semana, k) {
        const cultos = dados.cultos.filter((c) => c.data === data);
        const evento = eventos.find((e) => e.data === data);
        const foraDoMes = data.slice(0, 7) !== mes;
        const numero = Number(data.slice(8));
        const classes = ['cal-dia'];
        if (foraDoMes) classes.push('fora');
        if (data === hoje) classes.push('hoje');
        if (!cultos.length && !evento) return h('span', { class: classes.join(' '), 'aria-hidden': 'true' }, h('span', { class: 'cal-num' }, numero));

        const estado = cultos.length ? cultos.map(estadoDe).sort((a, b) => PESO[b] - PESO[a])[0] : 'evento';
        // (data-estado, não classe: "estado-vazio" é o nome do estado vazio de tela)
        if (evento) classes.push('com-evento');
        if (semanaQueMudou === semana.domingo) classes.push('acendeu');
        const estaAberto = aberto?.tipo === 'dia' && aberto.data === data;
        const descricao = cultos.length
            ? cultos.map((c) => `${c.nome}, ${NOME_DO_ESTADO[estadoDe(c)]}`).join('; ')
            : `${evento.titulo}, evento sem culto com louvor`;
        const b = h('button', {
            type: 'button', class: classes.join(' '), 'aria-expanded': String(estaAberto), 'data-estado': estado,
            'aria-label': `${diaDaSemana(data)} ${numero}: ${descricao}`, style: { '--k': k },
        },
            h('span', { class: 'cal-num' }, numero),
            cultos.length ? h('span', { class: 'cal-sinal', 'aria-hidden': 'true' }, SINAL[estado]) : null,
            cultos.length > 1 ? h('span', { class: 'cal-varios', 'aria-hidden': 'true' }, cultos.length) : null);
        b.addEventListener('click', () => alternar({ tipo: 'dia', data }));
        return b;
    }

    function alternar(alvo) {
        const mesmo = aberto && aberto.tipo === alvo.tipo && (aberto.data ?? aberto.domingo) === (alvo.data ?? alvo.domingo);
        aberto = mesmo ? null : alvo;
        // Redesenha só o calendário (sem recarregar do banco)
        const antigo = area.querySelector('.cal');
        if (antigo) antigo.replaceWith(calendario());
    }

    // Painel que abre embaixo da semana: o dia (com seus cultos) ou o grupo
    function painelDaSemana(semana) {
        const fim = somarDias(semana.domingo, 6);
        let conteudo = null;
        if (aberto?.tipo === 'semana' && aberto.domingo === semana.domingo) conteudo = painelGrupo(semana);
        if (aberto?.tipo === 'dia' && aberto.data >= semana.domingo && aberto.data <= fim) conteudo = painelDia(aberto.data);
        return h('div', { class: `cal-painel${conteudo ? ' aberto' : ''}` }, h('div', { class: 'cal-painel-dentro' }, conteudo));
    }

    function chipsDeGrupo(selecionado, aoEscolher) {
        return h('div', { class: 'chips-grupo chips-grupo-grande', role: 'group', 'aria-label': 'Grupo' },
            dados.grupos.map((g) => {
                const chip = h('button', { type: 'button', class: 'chip-grupo', 'aria-pressed': String(g.id === selecionado) },
                    g.nome, grupoVazio(g) ? h('span', { class: 'chip-vazio' }, 'vazio') : null);
                chip.addEventListener('click', () => aoEscolher(g, chip));
                return chip;
            }));
    }

    function painelGrupo(semana) {
        const g = grupoDaSemana(semana);
        const dias = g.fixos.map((c) => diaDaSemana(c.data).toLowerCase()).join(' e ');
        return h('div', { class: 'painel-grupo' },
            h('p', { class: 'painel-titulo' }, `Semana de ${diaMes(semana.domingo)} a ${diaMes(somarDias(semana.domingo, 6))}`),
            chipsDeGrupo(g.id, (grupo, chip) => escolherGrupo(g.fixos, grupo, chip, semana.domingo)),
            h('p', { class: 'painel-dica' }, `O grupo entra no ${dias}. Para mudar um culto só, toque no dia.`));
    }

    function painelDia(data) {
        const cultos = dados.cultos.filter((c) => c.data === data);
        const titulo = h('p', { class: 'painel-titulo' }, `${diaDaSemana(data)}, ${Number(data.slice(8))}/${data.slice(5, 7)}`);
        if (!cultos.length) {
            // Dia só com evento do site (ex.: sábado da Confraternização)
            const evento = eventos.find((e) => e.data === data);
            const adicionar = h('button', { type: 'button', class: 'botao-secundario' }, icone('mais'), 'Adicionar culto');
            adicionar.addEventListener('click', () => folhaAdicionarCulto(dados, ctx));
            return h('div', { class: 'painel-dia' }, titulo,
                h('div', { class: 'painel-culto' },
                    h('p', { class: 'painel-evento' }, icone('estrela', 'icone icone-p'), `${evento.titulo} · ${formatarHorario(evento.horario)}`),
                    h('p', { class: 'painel-dica' }, 'Evento do site, ainda sem culto com louvor.'),
                    adicionar));
        }
        return h('div', { class: 'painel-dia' }, titulo, ...cultos.map(painelCulto));
    }

    function painelCulto(culto) {
        const estado = estadoDe(culto);
        const evento = eventoDoCulto(culto, eventos);
        const grupos = nomesDosGrupos(culto, dados);
        const abrir = h('button', { type: 'button', class: 'botao-secundario painel-abrir' }, 'Abrir o culto', icone('seta', 'icone icone-p'));
        abrir.addEventListener('click', () => abrirCulto(culto.id, ctx));
        const pessoas = culto.itens.filter((i) => !i.saiu_em).map((i) => dados.porId.get(i.pessoa_id)).filter(Boolean);
        const unicos = [...new Map(pessoas.map((x) => [x.id, x])).values()];

        let escalados;
        if (!culto.ativo) escalados = h('p', { class: 'painel-dica' }, 'Culto cancelado.');
        else if (culto.itens.length === 0 && !culto.passou) {
            // O ponto da tela: sem ninguém, o painel já pede para escalar
            escalados = h('div', { class: 'painel-escalar' },
                h('p', { class: 'painel-falta' }, 'Ninguém escalado. Qual grupo?'),
                chipsDeGrupo(null, (grupo, chip) => escolherGrupo([culto], grupo, chip, semanaDe(culto.data))));
        } else {
            escalados = h('div', { class: 'painel-escalados' },
                h('span', { class: 'painel-grupo-nome' }, grupos.length ? grupos.join(' + ') : `${unicos.length} ${unicos.length === 1 ? 'pessoa' : 'pessoas'}`),
                h('span', { class: 'painel-rostos', 'aria-label': unicos.map((x) => nomeCurto(x)).join(', ') },
                    ...unicos.slice(0, 6).map((x, i) => h('span', { class: 'rosto', style: { '--i': i }, 'aria-hidden': 'true' }, iniciais(x))),
                    unicos.length > 6 ? h('span', { class: 'rosto rosto-mais', 'aria-hidden': 'true' }, `+${unicos.length - 6}`) : null),
                h('span', { class: `painel-mesa${culto.mesa.length ? '' : ' sem-mesa'}` },
                    culto.mesa.length ? `Mesa: ${culto.mesa.map((x) => nomeCurto(x)).join(', ')}` : 'Sem mesa de som'));
        }
        return h('div', { class: 'painel-culto' },
            h('div', { class: 'painel-culto-topo' },
                h('span', { class: 'painel-culto-nome' }, culto.nome, culto.rotulo ? h('span', { class: 'rotulo-culto' }, culto.rotulo) : null,
                    h('span', { class: 'painel-hora' }, ` · ${formatarHorario(culto.horario)}`)),
                h('span', { class: `estado-pill pill-${estado}` }, NOME_DO_ESTADO[estado].replace(/^./, (l) => l.toUpperCase()))),
            evento ? h('p', { class: 'painel-evento' }, icone('estrela', 'icone icone-p'), evento.titulo) : null,
            escalados,
            abrir);
    }

    function semanaDe(data) { return dados.semanas.find((s) => data >= s.domingo && data <= somarDias(s.domingo, 6))?.domingo ?? null; }

    async function escolherGrupo(cultos, grupo, chip, domingo) {
        if (!cultos.length) return;
        // Tocar no grupo que já está escolhido recarrega: traz quem entrou no
        // grupo depois (antes não acontecia nada e parecia defeito)
        const diferentes = cultos.filter((c) => !(c.gruposIds.length === 1 && c.gruposIds[0] === grupo.id));
        const mudar = diferentes.length ? diferentes : cultos;
        chip.classList.add('carregando-chip');
        // Cada culto separado (2 ou 3 por semana): se um falhar, os outros valem
        const resultados = await Promise.all(mudar.map((c) => supabase.rpc('definir_grupos_do_culto', {
            p_culto: c.id, p_ministerio: dados.ministerioId, p_grupos: [grupo.id],
        })));
        const erro = resultados.find((r) => r.error)?.error;
        if (erro) avisar(mensagemDoBanco(erro));
        else if (grupoVazio(grupo)) avisarGrupoVazio(grupo);
        else if (mudar.some((c) => c.escala?.estado === 'publicada')) avisar(`${grupo.nome} escalado. Quem mudou vai ser avisado.`);
        else anunciar(`${grupo.nome} escalado.`);
        semanaQueMudou = domingo;
        await carregar();
    }
}

function iniciais(p) {
    const partes = (p.apelido || p.nome || '?').trim().split(/\s+/);
    return (partes[0][0] + (partes.length > 1 && !p.apelido ? partes[partes.length - 1][0] : '')).toUpperCase();
}

function legenda() {
    const item = (estado, sinal, texto) => h('span', { class: 'legenda-item', 'data-estado': estado },
        h('span', { class: 'legenda-marca', 'aria-hidden': 'true' }, sinal), texto);
    return h('p', { class: 'cal-legenda' },
        item('publicada', '✓', 'Publicado'), item('rascunho', '•', 'Rascunho'), item('vazio', '!', 'Falta escalar'),
        h('span', { class: 'legenda-item legenda-evento' }, h('span', { class: 'legenda-estrela', 'aria-hidden': 'true' }), 'Evento'));
}

function folhaWhatsApp(dados, emRascunho) {
    const texto = textoDoMes(dados);
    // A mesma escala como imagem de boletim, para o grupo ou o status
    const linhas = linhasDaImagem(dados);
    const imagem = linhas.length > 0 && h('button', { type: 'button', class: 'botao-secundario botao-largo' }, icone('imagem'), 'Mandar como imagem');
    if (imagem) imagem.addEventListener('click', () => comCarregando(imagem, async () => {
        const blob = await desenharEscalaDoMes({ mes: nomeDoMes(dados.mes).split(' ')[0], linhas });
        const r = await compartilharImagem(blob, `escala-louvor-${dados.mes}.png`, `Escala do Louvor · ${nomeDoMes(dados.mes)}`);
        if (r === 'baixada') anunciar('Imagem salva.');
    }));
    const copiar = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, icone('copiar'), 'Copiar');
    copiar.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(texto); marcarCopiado(copiar); anunciar('Escala copiada.'); } catch { avisar('Não deu para copiar.'); }
    });
    abrirFolha({
        titulo: 'Mandar a escala',
        conteudo: h('div', { class: 'form' },
            emRascunho > 0 && h('p', { class: 'aviso-form', 'data-tipo': 'erro' },
                `${emRascunho} ${emRascunho === 1 ? 'culto ainda está' : 'cultos ainda estão'} em rascunho e não entra${emRascunho === 1 ? '' : 'm'} na mensagem. Publique antes.`),
            h('pre', { class: 'previa-whatsapp' }, texto),
            imagem,
            h('div', { class: 'acoes-compartilhar' },
                botaoWhats({ rotulo: 'Abrir no WhatsApp', href: linkDoWhatsApp(texto), classe: 'botao-whats-grande' }),
                copiar),
        ),
    });
}

function diaMes(iso) {
    return `${Number(iso.slice(8))}/${iso.slice(5, 7)}`;
}

function esqueleto() {
    return h('div', { class: 'cal cal-esqueleto', 'aria-hidden': 'true' },
        [0, 1, 2, 3, 4].map(() => h('div', { class: 'cal-linha' }, ...Array.from({ length: 8 }, () => h('span', { class: 'esqueleto cal-dia' })))));
}
