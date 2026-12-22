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
import { estado } from '../../util/estado.js';
import { formatarHorario, somarDias, hojeEmBrasilia } from '../../util/datas.js';
import { cabecalhoApp, navLouvor } from '../moldura.js';
import { carregarMontagem, somarMes, nomeDoMes, mesSugerido, textoDoMes, linhasDaImagem } from './dados.js';
import { desenharEscalaDoMes, compartilharImagem } from '../../util/imagem-escala.js';
import { abrirCulto, folhaAdicionarCulto, grupoVazio, avisarGrupoVazio } from './culto.js';
import { proximosEventos, eventoDoCulto } from '../../util/eventos.js';
import { separarMesa } from '../../util/escala.js';
import { nomeCurto } from '../../sessao.js';
import { lembrado, lembrar } from '../../util/memoria.js';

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
    let semanaQueMudou = null; // as casas dessa semana "acendem" no próximo desenho
    // As semanas entram em cascata só na 1ª vez e ao trocar de mês; depois de
    // escalar, o calendário se atualiza parado (redesenhar tudo piscava)
    let entrar = true;

    // (montar-mes-nome: o .mes-nome do Caderno é global e deixava o mês com 48px)
    const tituloMes = h('h2', { class: 'mes-nome montar-mes-nome', 'aria-live': 'polite' });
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

    mostrarVisto();
    carregar();
    return tela;

    // Mês já visto nesta sessão: aparece na hora, mas travado (inert) até o
    // banco confirmar, para ninguém editar em cima de dado velho (D195)
    function mostrarVisto() {
        const visto = lembrado(`montar:${mes}`);
        if (!visto) return false;
        ({ dados, eventos } = visto);
        tituloMes.textContent = nomeDoMes(mes);
        entrar = false;
        area.removeAttribute('aria-busy');
        desenhar();
        area.inert = true;
        barraAcoes.inert = true;
        return true;
    }

    function trocarMes(passo) {
        mes = somarMes(mes, passo);
        sessionStorage.setItem(LEMBRAR, mes);
        area.setAttribute('aria-busy', 'true');
        area.dataset.direcao = passo > 0 ? 'frente' : 'tras';
        entrar = true;
        barraAcoes.replaceChildren();
        if (!mostrarVisto()) area.replaceChildren(esqueleto());
        carregar();
    }

    async function carregar() {
        tituloMes.textContent = nomeDoMes(mes);
        const pedido = mes;
        const [resultado, evs] = await Promise.all([carregarMontagem(mes), proximosEventos().catch(() => [])]);
        if (pedido !== mes) return; // trocou de mês no meio do caminho
        eventos = evs;
        const estavaVisto = area.inert;   // desenhado da memória, esperando o banco
        area.inert = false;
        barraAcoes.inert = false;
        area.removeAttribute('aria-busy');
        if (resultado.erro) {
            console.error(resultado.erro);
            area.replaceChildren(estado({ erro: resultado.erro, titulo: 'Não foi possível carregar o mês', aoTentar: carregar }));
            return;
        }
        const mudou = lembrar(`montar:${pedido}`, { dados: resultado.dados, eventos: evs });
        if (estavaVisto && !mudou) return;   // nada mudou: só destrava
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
        // Uma linha só (D140): montados, publicados e o que falta, sem repetir
        // a mesma conta em três lugares
        const completo = publicadosFuturos === futuros.length && futuros.length > 0;
        progressoTexto.replaceChildren(...(completo ? ['Mês completo'] : [
            `${montados} de ${futuros.length} montados · ${publicadosFuturos} publicados`,
            semGrupo > 0 ? h('span', { class: 'resumo-falta' }, ` · ${semGrupo} sem ninguém`) : null,
        ].filter(Boolean)));

        resumo.replaceChildren(...(ativos.length === 0 ? ['Nenhum culto com louvor neste mês.']
            : futuros.length === 0 && publicadas === ativos.length ? [h('span', { class: 'resumo-ok' }, 'Mês todo publicado')] : []));

        const especial = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, icone('mais'), 'Adicionar culto');
        especial.addEventListener('click', () => folhaAdicionarCulto(dados, ctx));

        area.replaceChildren(calendario(), legenda(), especial);
        semanaQueMudou = null;
        entrar = false;

        // O botão de publicar só aparece quando tem o que publicar
        if (!rascunhos.length) { barraAcoes.replaceChildren(); return; }
        const publicar = h('button', { type: 'button', class: 'botao-principal' },
            `Publicar ${rascunhos.length === 1 ? '1 culto' : `${rascunhos.length} cultos`}`);
        publicar.addEventListener('click', () => comCarregando(publicar, async () => {
            const { error } = await supabase.from('escala').update({ estado: 'publicada' })
                .in('id', rascunhos.map((c) => c.escala.id));
            if (error) return avisar(mensagemDoBanco(error));
            comemorar('Escala publicada.', 'Todo o Louvor já vê a escala, e quem foi escalado recebe o aviso.');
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
            return h('div', { class: 'cal-linha cal-semana', style: { '--i': Math.min(i, 6) } },
                botaoGrupoDaSemana(semana),
                ...Array.from({ length: 7 }, (_, k) => casaDoDia(somarDias(semana.domingo, k), hoje, semana, k)));
        });
        return h('div', { class: `cal${entrar ? ' cal-entrando' : ''}` }, cabeca, ...semanas);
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
        const b = h('button', {
            type: 'button', class: `cal-grupo estado-${g.estado}`, 'aria-haspopup': 'dialog',
            'aria-label': `Grupo da semana de ${diaMes(semana.domingo)}: ${g.estado === 'falta' ? 'falta escolher' : nome}`,
        }, nome);
        b.addEventListener('click', () => folhaDaSemana(semana, b));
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
        const descricao = cultos.length
            ? cultos.map((c) => `${c.nome}, ${NOME_DO_ESTADO[estadoDe(c)]}`).join('; ')
            : `${evento.titulo}, evento sem culto com louvor`;
        const b = h('button', {
            type: 'button', class: classes.join(' '), 'aria-haspopup': 'dialog', 'data-estado': estado,
            'aria-label': `${diaDaSemana(data)} ${numero}: ${descricao}`, style: { '--k': k },
        },
            h('span', { class: 'cal-num' }, numero),
            cultos.length ? h('span', { class: 'cal-sinal', 'aria-hidden': 'true' }, SINAL[estado]) : null,
            cultos.length > 1 ? h('span', { class: 'cal-varios', 'aria-hidden': 'true' }, cultos.length) : null);
        b.addEventListener('click', () => folhaDoDia(data, b));
        return b;
    }

    // Tocar no dia ou no grupo abre uma folha curta por cima (o calendário
    // fica parado atrás). Só o essencial: o culto, o grupo e "Mais detalhes".
    // Escolher o grupo fecha a folha e os dias da semana acendem no calendário.
    function abrirCurta(alvo, titulo, conteudo) {
        alvo.classList.add('escolhido');
        const folha = abrirFolha({ titulo, conteudo, aoFechar: () => alvo.classList.remove('escolhido') });
        return folha;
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

    function folhaDaSemana(semana, alvo) {
        const g = grupoDaSemana(semana);
        const dias = g.fixos.map((c) => diaDaSemana(c.data).toLowerCase()).join(' e ');
        let folha;
        const conteudo = h('div', { class: 'folha-curta' },
            chipsDeGrupo(g.id, async (grupo, chip) => {
                await escolherGrupo(g.fixos, grupo, chip, semana.domingo, () => folha.fechar());
            }),
            h('p', { class: 'folha-curta-dica' }, `Vale para ${dias}.`));
        folha = abrirCurta(alvo, `Semana de ${diaMes(semana.domingo)}`, conteudo);
    }

    function folhaDoDia(data, alvo) {
        const cultos = dados.cultos.filter((c) => c.data === data);
        const titulo = `${diaDaSemana(data)}, ${Number(data.slice(8))}/${data.slice(5, 7)}`;
        let folha;
        if (!cultos.length) {
            const evento = eventos.find((e) => e.data === data);
            const adicionar = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, icone('mais'), 'Adicionar culto');
            adicionar.addEventListener('click', () => { folha.fechar(); folhaAdicionarCulto(dados, ctx); });
            folha = abrirCurta(alvo, titulo, h('div', { class: 'folha-curta' },
                h('p', { class: 'folha-curta-evento' }, icone('estrela', 'icone icone-p'), `${evento.titulo} · ${formatarHorario(evento.horario)}`),
                h('p', { class: 'folha-curta-dica' }, 'Evento do site, ainda sem culto com louvor.'),
                adicionar));
            return;
        }
        const blocos = cultos.map((culto) => {
            const evento = eventoDoCulto(culto, eventos);
            const mais = h('button', { type: 'button', class: 'folha-curta-mais' }, 'Mais detalhes', icone('seta', 'icone icone-p'));
            mais.addEventListener('click', () => { folha.fechar(); abrirCulto(culto.id, ctx); });
            const podeEscalar = culto.ativo && !culto.passou;
            return h('section', { class: 'folha-curta-culto' },
                h('p', { class: 'folha-curta-nome' }, evento ? evento.titulo : culto.nome,
                    h('span', null, ` · ${formatarHorario(culto.horario)}`)),
                podeEscalar
                    ? chipsDeGrupo(culto.gruposIds.length === 1 ? culto.gruposIds[0] : null, async (grupo, chip) => {
                        await escolherGrupo([culto], grupo, chip, semanaDe(culto.data), () => folha.fechar());
                    })
                    : h('p', { class: 'folha-curta-dica' }, culto.ativo ? 'Esse culto já passou.' : 'Culto cancelado.'),
                podeEscalar ? quemToca(culto) : null,
                podeEscalar && culto.itens.length && !culto.mesa.length
                    ? h('p', { class: 'folha-curta-aviso' }, 'Ainda sem ninguém na mesa de som.') : null,
                mais);
        });
        folha = abrirCurta(alvo, titulo, h('div', { class: 'folha-curta' }, ...blocos));
    }

    // Quem está escalado, em uma linha (D140): o líder confere sem abrir os detalhes
    function quemToca(culto) {
        const { tocam } = separarMesa(culto.itens);
        if (!tocam.length) return null;
        const nomes = tocam.map((i) => dados.porId.get(i.pessoa_id)).filter(Boolean)
            .map((p) => nomeCurto(p)).sort((a, b) => a.localeCompare(b, 'pt-BR'));
        const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];
        return h('p', { class: 'folha-curta-quem' }, lista,
            culto.mesa.length ? h('span', null, `Mesa: ${culto.mesa.map((p) => nomeCurto(p)).join(', ')}`) : null);
    }

    function semanaDe(data) { return dados.semanas.find((s) => data >= s.domingo && data <= somarDias(s.domingo, 6))?.domingo ?? null; }

    async function escolherGrupo(cultos, grupo, chip, domingo, fecharFolha) {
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
        // Fecha a folha primeiro: os dias acendem com o calendário à vista
        fecharFolha?.();
        await new Promise((r) => setTimeout(r, 260));
        await carregar();
    }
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
        try { await navigator.clipboard.writeText(texto); marcarCopiado(copiar); anunciar('Escala copiada.'); } catch { avisar('Não foi possível copiar.'); }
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
