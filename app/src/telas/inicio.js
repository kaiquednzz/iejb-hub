// Início (D40, redesign v2): a porta de entrada do Hub. Mostra o que importa
// para a pessoa HOJE, e muda com o ritmo da semana da igreja:
//   * semana normal: o próximo culto num cartão vermelho; quem está escalado
//     vê também "Seu compromisso" ao lado (o do culto fica claro, D153);
//   * véspera ("Amanhã você toca") e dia de culto ("Hoje você toca"): o
//     cartão vira uma capa com a contagem, a ordem do louvor com os tons e
//     os rostos de quem toca junto (a cor do topo do celular fica vermelha);
//   * depois do culto: um agradecimento e o que vocês tocaram.
// Cultos são da igreja toda; a participação pessoal continua vindo da escala.
//
// Ordem da tela (D111, cara de rede social): saudação curta → destaques em
// círculos (aniversários e eventos do site) → "precisa da sua atenção" (só se
// houver: contagem para conferir, pedidos de acesso) → próximo culto (compacto
// numa semana normal) → Mural, que vira o feed e ocupa o resto da tela.
// Ministérios e áreas ficam na aba Ministérios.
import { iconeInstrumento } from '../util/instrumentos.js';
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { hojeEmBrasilia, rotuloDoDia, formatarHorario, diasEntre, partesDaData } from '../util/datas.js';
import { escalaGuardada } from '../offline.js';
import { naoVai, funcoesDoItem, escalaDoMinisterio } from '../util/escala.js';
import { cabecalhoApp } from './moldura.js';
import { blocoConferir } from './financeiro/conferir.js';
import { faixaDeDestaques } from './destaques.js';
import { blocoMural } from './mural.js';
import { pedidosSemResposta } from './oracao.js';
import { mostrarBoasVindasSePrimeiraVez } from './tour.js';
import { blocoPrimeirosPassos } from './primeiros-passos.js';
import { mostrarNovidadesSeHouver } from '../util/novidades.js';
import { marcarEscalado } from '../util/chama.js';
import { proximosEventos, eventoDoCulto } from '../util/eventos.js';

const DURACAO_DO_CULTO_MIN = 150; // depois disso o culto conta como encerrado

function saudacao() {
    const hora = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(new Date()));
    return hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
}

function dataDeHoje() {
    const t = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date());
    return t.charAt(0).toUpperCase() + t.slice(1);
}

export function telaInicio(conta) {
    const primeiroNome = conta.pessoa?.apelido?.trim() || (conta.pessoa?.nome || conta.nome_informado || '').split(' ')[0];
    // O cartão do culto avisa qual evento ele já mostra, para o "Vem aí" não repetir
    let avisarEventoDoCartao;
    const eventoDoCartao = new Promise((r) => { avisarEventoDoCartao = r; });
    const destaque = h('div', { class: 'inicio-destaque', 'aria-live': 'polite' },
        h('div', { class: 'inicio-compromisso esqueleto' }));
    const avisosAdmin = h('div', { class: 'inicio-avisos' });
    const conferir = blocoConferir(conta); // contagem esperando esta pessoa conferir (D48)

    const tela = h('div', { class: 'tela tela-app tela-inicio' },
        cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('div', { class: 'inicio-ola-area' },
                h('p', { class: 'inicio-data' }, dataDeHoje()),
                h('h1', { tabindex: -1, class: 'titulo-tela inicio-ola' }, `${saudacao()}${primeiroNome ? `, ${primeiroNome}` : ''}`)),
            // No celular o contêiner some (display: contents) e a ordem é a de sempre;
            // no computador largo vira a coluna da direita, ao lado do mural (D1)
            h('div', { class: 'inicio-rail' },
                faixaDeDestaques({ semEste: eventoDoCartao, conta }),
                conferir,
                avisosAdmin,
                destaque,
                blocoPrimeirosPassos(conta), // conta nova: foto, aniversário, avisos (D86); abaixo do compromisso, que é o que importa na semana (P1)
            ),
            blocoMural(conta),
        ),
    );

    carregarCompromisso(conta, destaque).then(avisarEventoDoCartao, () => avisarEventoDoCartao(null));
    if (conta.e_administrador) carregarPedidos(avisosAdmin);
    carregarOracao(conta, avisosAdmin);
    // Conta nova vê o tour; quem já usa vê as novidades da versão (D88)
    if (!mostrarBoasVindasSePrimeiraVez(conta)) mostrarNovidadesSeHouver();
    return tela;
}

// --- Tempo -------------------------------------------------------------------
// Minutos de agora até o começo do culto (negativo: já começou), no relógio
// de Brasília, para o celular em outro fuso não errar a contagem.
function minutosAte(culto) {
    const agora = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(new Date()).replace(' ', 'T');
    return Math.round((Date.parse(`${culto.data}T${culto.horario.slice(0, 5)}Z`) - Date.parse(`${agora}Z`)) / 60000);
}

// "em 5 dias" (hoje e amanhã já aparecem na própria data)
function quantoFalta(dataISO) {
    const dias = diasEntre(hojeEmBrasilia(), dataISO);
    if (dias <= 1) return null;
    if (dias < 7) return `em ${dias} dias`;
    const semanas = Math.round(dias / 7);
    return semanas === 1 ? 'semana que vem' : `em ${semanas} semanas`;
}

// --- Compromisso -------------------------------------------------------------
async function carregarCompromisso(conta, destaque) {
    const meuId = conta.pessoa?.id;
    const hoje = hojeEmBrasilia();
    let cultos;
    let consulta = supabase.from('culto')
        .select('id, nome, rotulo, data, horario, estado, escala ( estado, ministerio:ministerio_id ( nome ), escala_item ( pessoa_id, instrumento_exibido, funcao_midia, saiu_em ) )')
        .eq('estado', 'ativo').gte('data', hoje)
        .order('data').order('horario').limit(40);
    // O culto continua vindo mesmo sem escala da pessoa; os itens embutidos
    // ficam limitados à própria conta, como na consulta anterior.
    if (meuId) consulta = consulta.eq('escala.escala_item.pessoa_id', meuId);
    const { data, error } = await consulta;
    const offline = Boolean(error);
    cultos = offline ? (escalaGuardada(conta.id)?.cultos ?? []) : data;

    const escalado = (c) => Boolean(c.escala?.some((e) => e.estado === 'publicada' &&
        e.escala_item.some((i) => i.pessoa_id === meuId && !naoVai(i))));
    const jaAcabou = (c) => c.data === hoje && minutosAte(c) < -DURACAO_DO_CULTO_MIN;
    const proximo = cultos.find((c) => c.data >= hoje && !jaAcabou(c));
    // O próximo culto em que a pessoa serve pode não ser o próximo da igreja
    // (a EBD das 9h vem antes do culto das 18h): o cartão compacto é dele
    const meu = cultos.find((c) => c.data >= hoje && escalado(c) && !jaAcabou(c));
    marcarEscalado(meu?.data ?? null);
    // Evento do site no mesmo horário (Cantata, Ceia especial): o cartão
    // mostra o nome do evento, como a Agenda (sem rede, fica o nome do culto)
    const eventos = offline ? [] : await proximosEventos().catch(() => []);
    const comEvento = (c) => (c ? { ...c, evento: eventoDoCulto(c, eventos) } : c);

    // Antes e depois do culto, o Início não vira capa (D175): o compromisso
    // fica no cartão compacto de sempre e o repertório mora na Escala
    if (!proximo) {
        destaque.remove();
        return null;
    }
    destaque.replaceChildren(...cartoesDoProximo(comEvento(proximo), meu ? comEvento(meu) : null, meuId));
    return eventoDoCulto(proximo, eventos);
}

// O que a pessoa faz no culto: instrumentos no Louvor e/ou a função na Mídia (D177)
function meusInstrumentos(culto, meuId) {
    const meus = (culto.escala ?? []).filter((e) => e.estado === 'publicada')
        .flatMap((e) => e.escala_item).filter((i) => i.pessoa_id === meuId && !naoVai(i));
    // Mesa de som por último, como sempre
    return meus.flatMap(funcoesDoItem).sort((a, b) => (a === 'Mesa de som') - (b === 'Mesa de som'));
}

// Para onde o "Seu compromisso" leva: o culto na Escala do Louvor; quem só
// está na Mídia vai para a escala dela
function destinoDoCompromisso(culto, meuId) {
    const noLouvor = escalaDoMinisterio(culto)?.escala_item.some((i) => i.pessoa_id === meuId && !naoVai(i));
    if (!noLouvor) return '#/midia/escala';
    return diasEntre(hojeEmBrasilia(), culto.data) < 42 ? `#/culto/${culto.id}` : '#/escala';
}

// Nome que aparece: o do evento, se houver um no mesmo horário
const nomeDoCulto = (c) => (c.evento ? c.evento.titulo : [c.nome, c.rotulo].filter(Boolean).join(' · '));

function cartaoNormal(proximo, meuId, participa) {
    const falta = quantoFalta(proximo.data);
    // O cartão é sempre uma faixa compacta (D111, D175): o feed vem logo abaixo
    const instrumentos = participa ? meusInstrumentos(proximo, meuId) : [];
    return h('a', { class: 'inicio-compromisso compacto', href: participa ? '#/escala' : '#/agenda',
        'aria-label': `Próximo culto: ${nomeDoCulto(proximo)}, ${rotuloDoDia(proximo.data)} às ${formatarHorario(proximo.horario)}${falta ? `, ${falta}` : ''}${instrumentos.length ? `. Você: ${instrumentos.join(', ')}` : ''}. ${participa ? 'Ver escala e repertório' : 'Ver agenda'}` },
        h('span', { class: 'compromisso-textos' },
            h('span', { class: 'compromisso-rotulo' },
                h('span', null, 'Próximo culto'),
                falta && h('span', { class: 'compromisso-falta' }, falta)),
            h('span', { class: 'compromisso-titulo' }, nomeDoCulto(proximo)),
            h('span', { class: 'compromisso-quando' }, `${rotuloDoDia(proximo.data)} · ${formatarHorario(proximo.horario)}`)),
        instrumentos.length > 0 && h('span', { class: 'compromisso-chips' }, instrumentos.map((x) => h('span', { class: 'compromisso-chip', title: x }, iconeInstrumento(x), h('span', { class: 'compromisso-chip-nome' }, x)))),
        icone('seta', 'icone icone-p compromisso-seta'));
}

// Semana normal (D153): o próximo culto da igreja e, ao lado, quem está
// escalado ganha o "Seu compromisso": o próximo culto em que toca (pode ser
// outro, como a EBD das 9h antes do culto das 18h), com o que toca, que leva
// direto a esse culto. A pessoa pode não lembrar; o cartão lembra por ela.
// Quem não está escalado vê só o cartão do culto, como sempre.
// "Dom 6 dez"
function diaCurto(dataISO) {
    const p = partesDaData(dataISO);
    return `${p.semana.charAt(0).toUpperCase()}${p.semana.slice(1)} ${p.dia} ${p.mes}`;
}

function cartoesDoProximo(proximo, meu, meuId) {
    if (!meu) return [cartaoNormal(proximo, meuId, false)];
    const falta = quantoFalta(proximo.data);
    const faltaMeu = quantoFalta(meu.data);
    const funcoes = meusInstrumentos(meu, meuId);
    // O culto fica a até 6 semanas na Escala; mais longe, abre a Escala no topo (como a Agenda)
    const destino = destinoDoCompromisso(meu, meuId);
    // Uma linha só, da altura da faixa compacta: o culto da igreja num
    // quadradinho (abre ao tocar) e o seu compromisso numa faixa vermelha
    const p = partesDaData(proximo.data);
    const detalhes = h('span', { class: 'quadradinho-detalhes', id: 'quadradinho-detalhes' },
        h('span', { class: 'compromisso-titulo' }, nomeDoCulto(proximo)),
        h('span', { class: 'compromisso-quando' }, `${rotuloDoDia(proximo.data)} · ${formatarHorario(proximo.horario)}${falta ? ` · ${falta}` : ''}`),
        h('a', { class: 'quadradinho-agenda', href: '#/agenda' }, 'Ver agenda', icone('seta', 'icone icone-p')));
    const botao = h('button', { type: 'button', class: 'quadradinho-botao', 'aria-expanded': 'false', 'aria-controls': 'quadradinho-detalhes',
        'aria-label': `Próximo ${p.semana} ${p.dia} ${formatarHorario(proximo.horario)}: ${nomeDoCulto(proximo)}, ${rotuloDoDia(proximo.data)}` },
        h('span', { class: 'quadradinho-rotulo' }, 'Próximo'), ' ',
        h('span', { class: 'quadradinho-dia' }, `${p.semana} ${p.dia}`), ' ',
        h('span', { class: 'quadradinho-hora' }, formatarHorario(proximo.horario)));
    const quadradinho = h('div', { class: 'inicio-quadradinho' }, botao, detalhes);
    botao.addEventListener('click', () => {
        const abrir = !quadradinho.classList.contains('aberto');
        const trocar = () => { quadradinho.classList.toggle('aberto', abrir); botao.setAttribute('aria-expanded', String(abrir)); };
        if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(trocar);
        else trocar();
    });

    const compromisso = h('a', { class: 'inicio-compromisso compacto meu', href: destino,
        'aria-label': `Seu compromisso ${nomeDoCulto(meu)} ${diaCurto(meu.data)} ${formatarHorario(meu.horario)}${funcoes.length ? ` ${funcoes.join(' ')}` : ''}. ${rotuloDoDia(meu.data)}${faltaMeu ? `, ${faltaMeu}` : ''}. Ver o culto na escala` },
        // Curto para caber numa linha cada: "Dom 6 dez · 18h" (quanto falta vai só no aria)
        h('span', { class: 'compromisso-textos' },
            h('span', { class: 'compromisso-rotulo' }, 'Seu compromisso'), ' ',
            h('span', { class: 'compromisso-titulo' }, nomeDoCulto(meu)), ' ',
            h('span', { class: 'compromisso-quando' }, `${diaCurto(meu.data)} · ${formatarHorario(meu.horario)}`)),
        funcoes.length > 0 && h('span', { class: 'compromisso-chips' }, funcoes.map((x) => h('span', { class: 'compromisso-chip', title: x }, iconeInstrumento(x), h('span', { class: 'compromisso-chip-nome' }, x)))),
        icone('seta', 'icone icone-p compromisso-seta'));
    return [quadradinho, compromisso];
}

// Pastor com pedido esperando: uma linha de atenção no topo, como os pedidos de acesso
async function carregarOracao(conta, lugar) {
    const n = await pedidosSemResposta(conta);
    if (!n) return;
    lugar.append(h('a', { class: 'atencao', href: '#/oracao' },
        h('span', { class: 'atencao-ponto', 'aria-hidden': 'true' }),
        h('span', { class: 'atencao-texto' }, n === 1 ? '1 pedido de oração para você' : `${n} pedidos de oração para você`),
        icone('seta', 'icone icone-p item-seta')));
}

async function carregarPedidos(lugar) {
    const { count } = await supabase.from('conta').select('id', { count: 'exact', head: true }).eq('estado', 'pendente');
    if (!count) return;
    lugar.prepend(h('a', { class: 'atencao', href: '#/pessoas' },
        h('span', { class: 'atencao-ponto', 'aria-hidden': 'true' }),
        h('span', { class: 'atencao-texto' }, count === 1 ? '1 pessoa pedindo acesso ao Hub' : `${count} pessoas pedindo acesso ao Hub`),
        icone('seta', 'icone icone-p item-seta')));
}
