// "Montar escala" da Mídia (D177): o mesmo calendário do Montar do Louvor.
//
// O mês em semanas, cada dia com a cor e o sinal do estado (✓ publicado,
// • rascunho, ! falta escalar). Tocar no dia abre uma folha curta com as duas
// funções: um toque escolhe quem fica em cada uma e, com as duas preenchidas,
// salva sozinho (como o grupo da semana no Louvor). Nada aparece para a equipe
// até "Publicar"; depois de publicada, cada troca avisa quem foi afetado.
//
// Quem garante a regra é o banco (definir_funcoes_midia_culto e os gatilhos
// de escala): duas pessoas diferentes, integrantes ativas, só cultos com louvor.
import { h, icone, comCarregando, marcarCopiado } from '../../util/dom.js';
import { supabase } from '../../supabase.js';
import { nomeCurto } from '../../sessao.js';
import { abrirFolha, avisar, anunciar } from '../../util/folha.js';
import { comemorar } from '../../util/comemorar.js';
import { mensagemDoBanco } from '../../util/erros.js';
import { estado } from '../../util/estado.js';
import { formatarHorario, somarDias, hojeEmBrasilia, rotuloDoDia } from '../../util/datas.js';
import { botaoWhats, linkDoWhatsApp, logoWhatsApp } from '../../util/compartilhar.js';
import { FUNCOES_MIDIA, naoVai } from '../../util/escala.js';
import { avatar } from '../../util/foto.js';
import { cabecalhoApp, navMidia } from '../moldura.js';
import { intervaloDoMes, somarMes, nomeDoMes, mesSugerido } from '../montar/dados.js';
import { carregarMidia, linhasDaMidia } from './dados.js';
import { lembrado, lembrar } from '../../util/memoria.js';

const LEMBRAR = 'iejb-hub-montar-midia-mes';
const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const diaDaSemana = (iso) => DIAS_DA_SEMANA[new Date(`${iso}T12:00:00Z`).getUTCDay()];
const PESO = { vazio: 4, rascunho: 3, publicada: 2, passou: 1, cancelado: 0 };
const SINAL = { vazio: '!', rascunho: '•', publicada: '✓', passou: '', cancelado: '' };
const NOME_DO_ESTADO = { vazio: 'falta escalar', rascunho: 'rascunho', publicada: 'publicado', passou: 'passou', cancelado: 'cancelado' };

export function telaMontarMidia(conta) {
    let mes = sessionStorage.getItem(LEMBRAR) || mesSugerido();
    let dados = null;
    let diaQueMudou = null; // o dia "acende" no próximo desenho
    let entrar = true;

    const tituloMes = h('h2', { class: 'mes-nome montar-mes-nome', 'aria-live': 'polite' });
    const anterior = h('button', { type: 'button', class: 'botao-icone mes-seta', 'aria-label': 'Mês anterior' }, icone('seta', 'icone seta-esquerda'));
    const proximo = h('button', { type: 'button', class: 'botao-icone mes-seta', 'aria-label': 'Próximo mês' }, icone('seta'));
    anterior.addEventListener('click', () => trocarMes(-1));
    proximo.addEventListener('click', () => trocarMes(1));

    const progressoTexto = h('span', { class: 'mes-progresso-texto' });
    const progresso = h('div', { class: 'mes-progresso', role: 'img', hidden: true },
        h('span', { class: 'mes-progresso-trilho', 'aria-hidden': 'true' },
            h('span', { class: 'mes-progresso-montado' }), h('span', { class: 'mes-progresso-publicado' })),
        progressoTexto);
    const resumo = h('p', { class: 'mes-resumo', 'aria-live': 'polite' });
    const whatsapp = h('button', { type: 'button', class: 'botao-whats montar-whatsapp', 'aria-label': 'Mandar a escala de Mídia do mês no WhatsApp', title: 'Mandar a escala de Mídia do mês no WhatsApp' }, logoWhatsApp());
    whatsapp.addEventListener('click', () => dados && folhaWhatsApp(dados, mes));
    const area = h('div', { class: 'montar-area', 'aria-busy': 'true' }, esqueleto());
    const barraAcoes = h('div', { class: 'montar-acoes' });
    const nav = navMidia('#/midia/montar', whatsapp);

    const tela = h('div', { class: 'tela tela-app tela-montar tela-midia' },
        cabecalhoApp(conta, { modulo: 'Mídia' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            nav,
            h('div', { class: 'mes-navegacao' }, anterior, tituloMes, proximo),
            progresso,
            resumo,
            area,
        ),
        barraAcoes,
    );

    mostrarVisto();
    carregar();
    return tela;

    // Como no Montar do Louvor (D195): o mês já visto aparece na hora, travado
    // até o banco confirmar
    function mostrarVisto() {
        const visto = lembrado(`montar-midia:${mes}`);
        if (!visto) return false;
        dados = visto;
        tituloMes.textContent = nomeDoMes(mes);
        nav.mostrarAbas({ escala: true, montar: true });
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
        const { inicio, fim } = intervaloDoMes(mes);
        const resultado = await carregarMidia(conta, { inicio, fim });
        if (pedido !== mes) return; // trocou de mês no meio do caminho
        const estavaVisto = area.inert;
        area.inert = false;
        barraAcoes.inert = false;
        area.removeAttribute('aria-busy');
        if (resultado.erro || resultado.semMinisterio) {
            if (resultado.erro) console.error(resultado.erro);
            area.replaceChildren(resultado.erro
                ? estado({ erro: resultado.erro, titulo: 'Não foi possível carregar o mês', aoTentar: carregar })
                : estado({ icone: 'imagem', titulo: 'A Mídia não está ativa', texto: 'Quando o ministério for aberto, a montagem aparece aqui.' }));
            return;
        }
        // Montar é da liderança da Mídia (o banco recusa o resto de qualquer jeito)
        if (!resultado.dados.lidera) {
            location.hash = '#/midia/escala';
            return;
        }
        nav.mostrarAbas({ escala: true, montar: true });
        const novos = { ...resultado.dados, mes, inicio, fim, semanas: semanasDoMes(resultado.dados.cultos, inicio, fim) };
        const mudou = lembrar(`montar-midia:${pedido}`, novos);
        if (estavaVisto && !mudou) return;   // nada mudou: só destrava
        dados = novos;
        desenhar();
    }

    function estadoDe(c) {
        if (!c.ativo) return 'cancelado';
        const passou = c.data < hojeEmBrasilia();
        if (!c.completa) return passou ? 'passou' : 'vazio';
        return c.escala?.estado === 'publicada' ? 'publicada' : 'rascunho';
    }

    function desenhar() {
        const hoje = hojeEmBrasilia();
        const ativos = dados.cultos.filter((c) => c.ativo);
        const futuros = ativos.filter((c) => c.data >= hoje);
        const rascunhos = ativos.filter((c) => estadoDe(c) === 'rascunho');
        const montados = futuros.filter((c) => c.completa).length;
        const publicados = futuros.filter((c) => c.completa && c.escala?.estado === 'publicada').length;
        const faltam = futuros.length - montados;
        const base = futuros.length || 1;
        const completo = futuros.length > 0 && publicados === futuros.length;

        progresso.hidden = futuros.length === 0;
        progresso.style.setProperty('--montado', (montados / base).toFixed(3));
        progresso.style.setProperty('--publicado', (publicados / base).toFixed(3));
        progresso.setAttribute('aria-label', `${montados} de ${futuros.length} cultos montados, ${publicados} publicados`);
        progresso.classList.toggle('completo', completo);
        progressoTexto.replaceChildren(...(completo ? ['Mês completo'] : [
            `${montados} de ${futuros.length} montados · ${publicados} publicados`,
            faltam > 0 ? h('span', { class: 'resumo-falta' }, ` · ${faltam} sem ninguém`) : null,
        ].filter(Boolean)));
        resumo.replaceChildren(...(ativos.length === 0
            ? ['Nenhum culto com louvor neste mês. Os cultos entram quando o Louvor monta o calendário.'] : []));

        area.replaceChildren(calendario(), legenda());
        diaQueMudou = null;
        entrar = false;

        if (!rascunhos.length) { barraAcoes.replaceChildren(); return; }
        const publicar = h('button', { type: 'button', class: 'botao-principal' },
            `Publicar ${rascunhos.length === 1 ? '1 culto' : `${rascunhos.length} cultos`}`);
        publicar.addEventListener('click', () => comCarregando(publicar, async () => {
            const { error } = await supabase.from('escala').update({ estado: 'publicada' })
                .in('id', rascunhos.map((c) => c.escala.id));
            if (error) return avisar(mensagemDoBanco(error));
            comemorar('Escala publicada.', 'A equipe da Mídia já vê a escala, e quem foi escalado recebe o aviso.');
            await carregar();
        }));
        barraAcoes.replaceChildren(publicar);
    }

    // --- Calendário (sem a coluna do grupo: a Mídia escala por culto) -------
    function calendario() {
        const hoje = hojeEmBrasilia();
        const cabeca = h('div', { class: 'cal-linha cal-cabeca', 'aria-hidden': 'true' },
            ...['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => h('span', null, d)));
        const semanas = dados.semanas.map((domingo, i) => h('div', { class: 'cal-linha cal-semana', style: { '--i': Math.min(i, 6) } },
            ...Array.from({ length: 7 }, (_, k) => casaDoDia(somarDias(domingo, k), hoje, k))));
        return h('div', { class: `cal cal-sete${entrar ? ' cal-entrando' : ''}` }, cabeca, ...semanas);
    }

    function casaDoDia(data, hoje, k) {
        const cultos = dados.cultos.filter((c) => c.data === data);
        const classes = ['cal-dia'];
        if (data.slice(0, 7) !== mes) classes.push('fora');
        if (data === hoje) classes.push('hoje');
        const numero = Number(data.slice(8));
        if (!cultos.length) return h('span', { class: classes.join(' '), 'aria-hidden': 'true' }, h('span', { class: 'cal-num' }, numero));
        const estado = cultos.map(estadoDe).sort((a, b) => PESO[b] - PESO[a])[0];
        if (diaQueMudou === data) classes.push('acendeu');
        const b = h('button', {
            type: 'button', class: classes.join(' '), 'aria-haspopup': 'dialog', 'data-estado': estado,
            'aria-label': `${diaDaSemana(data)} ${numero}: ${cultos.map((c) => `${c.nome}, ${NOME_DO_ESTADO[estadoDe(c)]}`).join('; ')}`,
            style: { '--k': k },
        },
            h('span', { class: 'cal-num' }, numero),
            h('span', { class: 'cal-sinal', 'aria-hidden': 'true' }, SINAL[estado]),
            cultos.length > 1 ? h('span', { class: 'cal-varios', 'aria-hidden': 'true' }, cultos.length) : null);
        b.addEventListener('click', () => folhaDoDia(data, b));
        return b;
    }

    // --- Folha do dia: as duas funções de cada culto --------------------------
    function folhaDoDia(data, alvo) {
        alvo.classList.add('escolhido');
        const titulo = `${diaDaSemana(data)}, ${Number(data.slice(8))}/${data.slice(5, 7)}`;
        const folha = abrirFolha({ titulo, conteudo: h('div'), aoFechar: () => alvo.classList.remove('escolhido') });
        const redesenhar = () => {
            const cultos = dados.cultos.filter((c) => c.data === data);
            if (!cultos.length) return folha.fechar();
            folha.trocarConteudo(h('div', { class: 'folha-curta folha-midia' }, ...cultos.map((c) => blocoDoCulto(c, folha, redesenhar))));
        };
        redesenhar();
    }

    function blocoDoCulto(culto, folha, redesenhar) {
        const estado = estadoDe(culto);
        const cabeca = h('p', { class: 'folha-curta-nome' }, culto.nome, h('span', null, ` · ${formatarHorario(culto.horario)}`),
            ' ', h('span', { class: `estado-pill pill-${estado}` }, NOME_DO_ESTADO[estado]));
        if (!culto.ativo || culto.data < hojeEmBrasilia()) {
            return h('section', { class: 'folha-curta-culto' }, cabeca,
                h('p', { class: 'folha-curta-dica' }, culto.ativo ? 'Esse culto já passou.' : 'Culto cancelado.'));
        }
        if (dados.membros.length < 2) {
            return h('section', { class: 'folha-curta-culto' }, cabeca,
                h('p', { class: 'folha-curta-aviso' }, 'A Mídia precisa de pelo menos duas pessoas ativas para montar a escala.'));
        }

        // A escolha começa no que já está salvo; muda na tela até as duas funções estarem cheias
        const escolha = Object.fromEntries(FUNCOES_MIDIA.map((f) => [f.chave, culto.porFuncao[f.chave]?.pessoa_id ?? null]));
        const dica = h('p', { class: 'folha-curta-dica', role: 'status' });
        const grupos = FUNCOES_MIDIA.map((f) => {
            const outra = FUNCOES_MIDIA.find((o) => o.chave !== f.chave).chave;
            const chips = dados.membros.map((p) => {
                const item = culto.itens.find((i) => i.pessoa_id === p.id);
                const b = h('button', { type: 'button', role: 'radio', class: 'escolha-pessoa', 'data-pessoa': p.id },
                    avatar(p), nomeCurto(p), item && naoVai(item) ? h('span', { class: 'chip-vazio' }, 'não vai') : null);
                b.addEventListener('click', () => escolher(f.chave, outra, p.id));
                return b;
            });
            const grupo = h('div', { class: 'escolha-pessoas', role: 'radiogroup', 'aria-label': f.nome }, chips);
            return { f, grupo, chips };
        });
        const marcar = () => {
            for (const { f, chips } of grupos) {
                const outra = FUNCOES_MIDIA.find((o) => o.chave !== f.chave).chave;
                for (const b of chips) {
                    b.setAttribute('aria-checked', String(escolha[f.chave] === b.dataset.pessoa));
                    // Quem já está na outra função não pode ficar nas duas
                    b.disabled = escolha[outra] === b.dataset.pessoa;
                }
            }
            const falta = FUNCOES_MIDIA.filter((f) => !escolha[f.chave]).map((f) => f.nome);
            dica.textContent = falta.length ? `Falta escolher ${falta.join(' e ')}.` : '';
            dica.hidden = !falta.length;
        };

        async function escolher(chave, outra, pessoa) {
            if (escolha[outra] === pessoa) return;
            escolha[chave] = escolha[chave] === pessoa && !culto.completa ? null : pessoa;
            marcar();
            if (!escolha.foto_video || !escolha.redes_sociais) return;
            const igual = FUNCOES_MIDIA.every((f) => culto.porFuncao[f.chave]?.pessoa_id === escolha[f.chave]);
            if (igual) return;
            secao.classList.add('carregando-chip');
            const { error } = await supabase.rpc('definir_funcoes_midia_culto', {
                p_culto: culto.id, p_foto_video: escolha.foto_video, p_redes_sociais: escolha.redes_sociais, p_publicar: false,
            });
            secao.classList.remove('carregando-chip');
            if (error) { avisar(mensagemDoBanco(error)); return; }
            if (culto.escala?.estado === 'publicada') avisar('Escala atualizada. Quem mudou vai ser avisado.');
            else anunciar('Escala salva como rascunho.');
            diaQueMudou = culto.data;
            await carregar();
            redesenhar();
        }

        const finais = [];
        if (estado === 'rascunho') {
            const publicar = h('button', { type: 'button', class: 'botao-principal botao-largo' }, 'Publicar só este culto');
            publicar.addEventListener('click', () => comCarregando(publicar, async () => {
                const { error } = await supabase.from('escala').update({ estado: 'publicada' }).eq('id', culto.escala.id);
                if (error) return avisar(mensagemDoBanco(error));
                folha.fechar();
                comemorar('Culto publicado.', 'Quem foi escalado já recebe o aviso.');
                await carregar();
            }));
            finais.push(publicar);
        }
        if (estado === 'publicada') {
            finais.push(h('div', { class: 'acoes-compartilhar so-whats' },
                botaoWhats({ rotulo: 'Mandar esta escala no WhatsApp', href: linkDoWhatsApp(mensagemDoCulto(culto)), classe: 'botao-whats-grande' })));
        }

        const secao = h('section', { class: 'folha-curta-culto' },
            cabeca,
            ...grupos.flatMap(({ f, grupo }) => [h('h3', { class: 'bloco-titulo' }, f.nome), grupo]),
            dica,
            ...finais);
        marcar();
        return secao;
    }
}

// As semanas do calendário: os domingos de intervaloDoMes (como no Louvor)
function semanasDoMes(_cultos, inicio, fim) {
    const domingos = [];
    for (let d = inicio; d <= fim; d = somarDias(d, 7)) domingos.push(d);
    return domingos;
}

function legenda() {
    const item = (estado, sinal, texto) => h('span', { class: 'legenda-item', 'data-estado': estado },
        h('span', { class: 'legenda-marca', 'aria-hidden': 'true' }, sinal), texto);
    return h('p', { class: 'cal-legenda' },
        item('publicada', '✓', 'Publicado'), item('rascunho', '•', 'Rascunho'), item('vazio', '!', 'Falta escalar'));
}

const DIA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function quando(c) {
    const d = new Date(`${c.data}T12:00:00Z`);
    return `${DIA_CURTO[d.getUTCDay()]} ${c.data.slice(8)}/${c.data.slice(5, 7)}`;
}

function mensagemDoCulto(culto) {
    return [`*Escala de Mídia · ${culto.nome}*`, `${rotuloDoDia(culto.data, true)} · ${formatarHorario(culto.horario)}`, '',
        ...linhasDaMidia(culto).map((l) => `• ${l}`), '', `📲 ${location.origin}/#/midia/escala`].join('\n');
}

// A mensagem do mês: só o que está publicado (ou cancelado), semana a semana
function textoDoMes(dados, mes) {
    const linhas = [`*Escala de Mídia IEJB · ${nomeDoMes(mes)}*`];
    for (const c of dados.cultos) {
        if (!c.ativo) { linhas.push('', `~${quando(c)} · ${c.nome}~ cancelado`); continue; }
        if (c.escala?.estado !== 'publicada') continue;
        linhas.push('', `*${quando(c)}* · ${c.nome} ${formatarHorario(c.horario)}`, ...linhasDaMidia(c).map((l) => `• ${l}`));
    }
    linhas.push('', `Quem faz o quê: ${location.origin}/#/midia/escala`);
    return linhas.join('\n');
}

function folhaWhatsApp(dados, mes) {
    const emRascunho = dados.cultos.filter((c) => c.ativo && c.completa && c.escala?.estado === 'rascunho').length;
    const texto = textoDoMes(dados, mes);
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
            h('div', { class: 'acoes-compartilhar' },
                botaoWhats({ rotulo: 'Abrir no WhatsApp', href: linkDoWhatsApp(texto), classe: 'botao-whats-grande' }),
                copiar)),
    });
}

function esqueleto() {
    return h('div', { class: 'cal cal-sete cal-esqueleto', 'aria-hidden': 'true' },
        [0, 1, 2, 3, 4].map(() => h('div', { class: 'cal-linha' }, ...Array.from({ length: 7 }, () => h('span', { class: 'esqueleto cal-dia' })))));
}
