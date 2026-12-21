// "Ver a escala": os próximos cultos com quem toca o quê e o repertório.
//
// Uma consulta só traz tudo (culto → escala → pessoas, culto → repertório),
// usando os relacionamentos das chaves estrangeiras (o "embed" do PostgREST).
// A RLS já filtra no banco: rascunho só aparece para o líder de louvor, e
// quem não é do ministério não recebe nada. A tela só desenha o que chegou.
import { iconeInstrumento, instrumentosComIcone } from '../util/instrumentos.js';
import { botaoAgenda } from '../util/agenda.js';
import { h, icone, comCarregando } from '../util/dom.js';
import { estado } from '../util/estado.js';
import { supabase } from '../supabase.js';
import { nomeCurto } from '../sessao.js';
import { hojeEmBrasilia, somarDias, rotuloDoDia, partesDaData, formatarHorario } from '../util/datas.js';
import { cabecalhoApp, avatar, navLouvor } from './moldura.js';
import { FUNCAO_MESA, LOUVOR, separarMesa, naoVai, cultoJaComecou, escalaDoMinisterio } from '../util/escala.js';
import { confirmar, avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { blocoRepertorio } from './repertorio.js';
import { chama } from '../util/chama.js';
import { blocoAjustar } from './ajustar-escala.js';
import { estadoDoPush, ativarPush } from '../util/push.js';
import { guardarEscala, escalaGuardada, eErroDeRede } from '../offline.js';
import { lembrado, lembrar } from '../util/memoria.js';
import { semanasDe, semanaEmBlocos, esqueletoDasSemanas, detalheAoLado } from '../util/semanas.js';
import { ligarRespostaArrastando } from '../util/arrastar-resposta.js';

const SEMANAS_A_MOSTRAR = 6;
const SEMANAS_PARA_GERAR = 8;

const CONSULTA = `
    id, nome, rotulo, data, horario, estado,
    escala (
        id, estado, ministerio:ministerio_id ( nome ),
        escala_item ( id, pessoa_id, instrumento_exibido, saiu_em, pessoa:pessoa_id ( nome, apelido, foto ) ),
        escala_grupo ( grupo:grupo_id ( nome, lider_pessoa_id ) )
    ),
    repertorio_item ( id, posicao, tom, musica:musica_id ( id, titulo, artista, link, links_streaming ) )
`;

export function telaEscala(conta) {
    const lista = h('div', { class: 'lista-cultos', 'aria-busy': 'true' }, esqueletoDasSemanas());
    const destaque = h('div', { class: 'destaque-area' });
    const faixaOffline = h('div', { class: 'faixa-offline-area', role: 'status' });
    // Computador (Fase 6): as semanas à esquerda, o culto escolhido à direita
    const coluna = h('div', { class: 'escala-detalhe' });
    const ladoALado = h('div', { class: 'escala-lado-a-lado' },
        h('div', { class: 'escala-coluna-lista' }, destaque, // "Próximos cultos" era óbvio na Escala (4.3): fica só para o leitor de tela
            h('h2', { class: 'sr-only' }, 'Próximos cultos'), lista),
        coluna);
    const aoLado = detalheAoLado(ladoALado, coluna);

    const tela = h('div', { class: 'tela tela-app' },
        cabecalhoApp(conta, { modulo: 'Louvor' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            navLouvor(conta, '#/escala', botaoAgenda()),
            faixaOffline,
            cartaoAvisos(),
            ladoALado,
        ),
    );

    const seletores = new Map(); // culto.id → abre o bloco dele
    // Já viu a Escala nesta sessão: aparece na hora e atualiza por trás
    const chave = `escala:${conta.id}`;
    // Abrindo o app de novo (memória vazia): a última escala salva no aparelho
    // já desenha a tela; o banco confirma logo depois (D121)
    const vista = lembrado(chave) ?? escalaGuardada(conta.id)?.cultos.filter((c) => c.data >= hojeEmBrasilia());
    if (vista) {
        lista.removeAttribute('aria-busy');
        desenhar(vista);
    }
    carregar();
    return tela;

    async function carregar() {
        lista.setAttribute('aria-busy', 'true');
        const hoje = hojeEmBrasilia();
        const { data: cultos, error } = await supabase
            .from('culto')
            .select(CONSULTA)
            .eq('tem_louvor', true)
            .gte('data', hoje)
            .lte('data', somarDias(hoje, SEMANAS_A_MOSTRAR * 7))
            .order('data')
            .order('horario')
            .order('posicao', { referencedTable: 'repertorio_item' })
            .retry(navigator.onLine); // ver o comentário em sessao.js

        lista.removeAttribute('aria-busy');
        if (error) {
            console.error(error);
            const copia = eErroDeRede(error) ? escalaGuardada(conta.id) : null;
            if (copia) {
                desenhar(copia.cultos.filter((culto) => culto.data >= hoje), copia.salvaEm);
                return;
            }
            faixaOffline.replaceChildren();
            lista.replaceChildren(estado({ erro: error, titulo: 'Não foi possível carregar a escala.', aoTentar: carregar }));
            aoLado.redesenhou();
            return;
        }
        guardarEscala(conta.id, cultos);
        // Só redesenha se mudou: quem já está mexendo na tela não perde nada
        if (lembrar(chave, cultos)) desenhar(cultos);
    }

    // offlineDesde: quando veio da cópia local, a data dessa cópia
    function desenhar(cultos, offlineDesde) {
        faixaOffline.replaceChildren(...(offlineDesde ? [faixaSemConexao(offlineDesde, carregar)] : []));
        const meuId = conta.pessoa?.id;
        // "Sua próxima escala" só quando ela não é o culto que a 1ª semana já
        // abre logo embaixo (D141): ali seria o mesmo culto duas vezes
        const abreSozinho = cultos.find((c) => c.estado !== 'cancelado') ?? cultos[0];
        const cartao = cartaoDestaque(cultos, meuId);
        const repetido = cartao[0]?.getAttribute('href') === `#culto-${abreSozinho?.id}` && semanasDe(cultos)[0]?.cultos.includes(abreSozinho);
        destaque.replaceChildren(...(repetido ? [] : cartao));

        if (cultos.length === 0) {
            const acao = conta.e_administrador && !offlineDesde && botaoAcao(`Gerar ${SEMANAS_PARA_GERAR} semanas de cultos`, gerarCultos);
            lista.replaceChildren(estadoVazio('Nenhum culto no calendário ainda.',
                conta.e_administrador
                    ? 'Os cultos fixos (domingo e terça) são gerados a partir dos tipos de culto cadastrados.'
                    : 'Assim que a liderança montar o calendário, ele aparece aqui.',
                acao));
            aoLado.redesenhou();
            return;
        }
        // Repertório: quem pode monta ali mesmo; ao fechar o editor, recarrega
        const extras = { conta, recarregar: carregar, offline: !!offlineDesde };
        // Semana em blocos (D43): cada culto é um bloco (DOM 15 · TER 17);
        // tocar abre os detalhes embaixo, sem empilhar tudo na tela.
        // A semana atual já abre no próximo culto; as outras ficam fechadas.
        seletores.clear();
        let i = 0;
        lista.replaceChildren(...semanasDe(cultos).map((semana, s) => semanaEmBlocos({
            semana, indice: s, seletores, abrirPrimeiro: s === 0,
            etiqueta: grupoDaSemana(semana), aoEscolher: aoLado.aoEscolher,
            blocoDoDia: (culto, painelId) => blocoDoDia(culto, meuId, painelId),
            cartaoDoCulto: (culto, j) => cartaoCulto(culto, meuId, i++, { ...extras, anterior: semana.cultos[j - 1] }),
        })));
        aoLado.redesenhou();
        // O cartão "Seu próximo culto" e links #culto-... abrem o bloco certo
        destaque.querySelector('a.destaque')?.addEventListener('click', (evento) => {
            evento.preventDefault();
            focarCulto(evento.currentTarget.getAttribute('href').slice(7));
        });
        if (location.hash.startsWith('#culto-')) focarCulto(location.hash.slice(7));
        // Veio pelo link do WhatsApp (#/culto/<id>): abre o culto e o repertório.
        // Culto que já saiu da escala (passou): manda para o histórico.
        if (location.hash.startsWith('#/culto/')) {
            const id = location.hash.slice(8);
            history.replaceState(null, '', '#/escala');
            if (!focarCulto(id, true)) location.hash = '#/repertorios';
        }
    }

    function focarCulto(id, comRepertorio = false) {
        const abrir = seletores.get(id);
        if (!abrir) return false;
        abrir(true);
        const bloco = lista.querySelector(`[data-culto="${CSS.escape(id)}"]`);
        // O cartão do culto fica no palco da semana (o primeiro [data-culto]
        // é o botão do dia, que não tem repertório)
        // (no computador ele está na coluna da direita)
        const cartao = lista.querySelector(`.palco-semana [data-culto="${CSS.escape(id)}"]`)
            ?? coluna.querySelector(`.cartao-culto[data-culto="${CSS.escape(id)}"]`);
        const repertorio = comRepertorio && cartao?.querySelector('details.repertorio');
        if (repertorio) repertorio.open = true;
        // Pelo link do repertório, rola até as músicas; senão, até a semana
        // (espera o painel do culto terminar de abrir, senão a posição muda)
        const ir = () => (repertorio || bloco?.closest('.semana-escala'))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (repertorio) setTimeout(ir, 500); else ir();
        bloco?.focus({ preventScroll: true });
        return true;
    }

    async function gerarCultos() {
        const ate = somarDias(hojeEmBrasilia(), SEMANAS_PARA_GERAR * 7);
        const { error } = await supabase.rpc('gerar_cultos', { p_ate: ate });
        if (error) {
            console.error(error);
            alertaInline(lista, 'Não foi possível gerar os cultos. Só administrador e líder de louvor podem fazer isso.');
            return;
        }
        await carregar();
    }
}

// ---------------------------------------------------------------------------
// Peças
// ---------------------------------------------------------------------------

// A escala do Louvor no culto: publicada (todos) ou rascunho (só o líder vê).
// O culto pode trazer também a da Mídia (D177).
function escalaDo(culto) {
    return escalaDoMinisterio(culto);
}

function cartaoDestaque(cultos, meuId) {
    if (!meuId) return [];
    for (const culto of cultos) {
        const escala = escalaDo(culto);
        if (culto.estado !== 'ativo' || escala?.estado !== 'publicada') continue;
        const eu = escala.escala_item.find((item) => item.pessoa_id === meuId);
        if (!eu || naoVai(eu)) continue;
        // Mesmo cartão do Início (design system): o nome do culto é o título
        return [h('a', { class: 'inicio-compromisso destaque', href: `#culto-${culto.id}` },
            h('span', { class: 'compromisso-rotulo' }, h('span', null, 'Sua próxima escala')),
            h('span', { class: 'compromisso-titulo' }, culto.nome),
            h('span', { class: 'compromisso-quando' }, `${rotuloDoDia(culto.data)} · ${formatarHorario(culto.horario)}`),
            h('span', { class: 'compromisso-chips' },
                eu.instrumento_exibido.map((x) => h('span', { class: 'compromisso-chip' }, iconeInstrumento(x), x))),
        )];
    }
    return [];
}

function cartaoCulto(culto, meuId, indice, extras) {
    const escala = escalaDo(culto);
    const cancelado = culto.estado === 'cancelado';
    const datas = partesDaData(culto.data);
    const meuItem = escala?.escala_item.find((item) => item.pessoa_id === meuId);
    const estouNela = Boolean(meuItem) && !naoVai(meuItem);

    let selo = null;
    if (cancelado) selo = h('span', { class: 'selo selo-cancelado' }, 'Cancelado');
    else if (escala?.estado === 'rascunho') selo = h('span', { class: 'selo selo-rascunho' }, icone('olho'), 'Rascunho · só você vê');
    else if (estouNela) selo = h('span', { class: 'selo selo-voce' }, 'Você toca');
    else if (meuItem) selo = h('span', { class: 'selo selo-cancelado' }, 'Você não vai');

    const cartao = h('article', {
        class: `cartao-culto${cancelado ? ' cancelado' : ''}${estouNela && !cancelado ? ' comigo' : ''}`,
        id: `culto-${culto.id}`,
        style: { '--i': Math.min(indice, 8) },
        'aria-labelledby': `titulo-${culto.id}`,
    },
        h('div', { class: 'cartao-topo' },
            h('div', { class: 'cartao-data', 'aria-hidden': 'true' },
                h('span', { class: 'cartao-data-semana' }, datas.semana),
                h('span', { class: 'cartao-data-dia' }, datas.dia),
                h('span', { class: 'cartao-data-mes' }, datas.mes),
            ),
            h('div', { class: 'cartao-titulos' },
                h('h3', { id: `titulo-${culto.id}` }, culto.nome,
                    culto.rotulo && h('span', { class: 'rotulo-culto' }, culto.rotulo)),
                h('p', { class: 'cartao-quando' },
                    icone('relogio', 'icone icone-p'),
                    `${rotuloDoDia(culto.data)}, ${formatarHorario(culto.horario)}`),
                selo,
            ),
        ),
        // O repertório vem primeiro e aberto (é o que se estuda); a formação, que é só para conferir, fica logo abaixo
        !cancelado && blocoRepertorio(culto, extras.conta, extras.recarregar, extras.offline, extras.anterior),
        !cancelado && corpoDaEscala(escala, meuId, extras.anterior),
        !cancelado && !extras.offline && blocoPresenca(culto, escala, meuItem, extras.recarregar),
        !cancelado && !extras.offline && blocoAjustar(culto, extras.conta, extras.recarregar),
    );
    // Arrastar o topo do culto para responder (D187), a mesma resposta dos botões
    const presenca = cartao.querySelector('.presenca');
    if (presenca?.responder) ligarRespostaArrastando({ topo: cartao.querySelector('.cartao-topo'), cartao, saiu: naoVai(meuItem), responder: presenca.responder });
    return cartao;
}

function corpoDaEscala(escala, meuId, anterior) {
    if (!escala || escala.escala_item.length === 0) {
        return estado({ icone: 'calendario', texto: 'Escala ainda não publicada.', compacto: true });
    }
    // Mesmas pessoas (e instrumentos) do culto anterior da semana: em vez de
    // repetir a lista, uma linha que abre se a pessoa quiser conferir
    const antes = anterior && escalaDo(anterior);
    if (antes && antes.escala_item.length && anterior.estado !== 'cancelado' && mesmaEscala(antes, escala)) {
        return h('details', { class: 'mesma-escala' },
            h('summary', null, icone('certo', 'icone icone-p'), `Mesmas pessoas de ${diaDaSemana(anterior.data)}`),
            listaDaEscala(escala, meuId));
    }
    return listaDaEscala(escala, meuId);
}

function listaDaEscala(escala, meuId) {
    const grupos = escala.escala_grupo.map((g) => g.grupo?.nome).filter(Boolean).sort();
    // Quem só está pela mesa de som vai numa linha à parte, como na planilha
    const { tocam, mesa } = separarMesa(escala.escala_item);
    const pessoas = [...tocam].sort((a, b) =>
        nomeCurto(a.pessoa).localeCompare(nomeCurto(b.pessoa), 'pt-BR'));

    return h('div', { class: 'cartao-escala' },
        // "Formação · grupo Louvor" só repetia o nome do ministério: só aparece quando o grupo tem nome próprio
        grupos.some((g) => g !== LOUVOR) && h('p', { class: 'cartao-grupos' }, h('span', null, grupos.length > 1 ? 'Formação · grupos' : 'Formação · grupo'), h('strong', null, grupos.join(' + '))),
        h('ul', { class: 'lista-pessoas' },
            pessoas.map((item, n) => h('li', { style: { '--n': n }, class: [item.pessoa_id === meuId && 'sou-eu', naoVai(item) && 'nao-vai'].filter(Boolean).join(' ') || null },
                // Cada membro abre o perfil da pessoa; o texto visível é o nome acessível
                h('a', { class: 'pessoa-link', href: `#/pessoa/${item.pessoa_id}` },
                    avatar(item.pessoa),
                    // Cartaz: a chama marca você na formação
                    item.pessoa_id === meuId && !naoVai(item) ? chama('chama-cartaz') : null,
                    h('span', { class: 'pessoa-nome' },
                        nomeCurto(item.pessoa, 'Pessoa'),
                        item.pessoa_id === meuId && h('span', { class: 'sr-only' }, ' (você)')), ' ',
                    naoVai(item)
                        ? h('span', { class: 'pessoa-instrumento pessoa-nao-vai' }, 'Não vai')
                        : item.instrumento_exibido.some((i) => i !== FUNCAO_MESA)
                            ? instrumentosComIcone(item.instrumento_exibido.filter((i) => i !== FUNCAO_MESA), { classe: 'pessoa-instrumento' })
                            : h('span', { class: 'pessoa-instrumento' }, '—')),
            )),
        ),
        mesa.length > 0 && h('p', { class: 'cartao-mesa' },
            h('span', null, 'Mesa de som'),
            h('strong', null, mesa.map((item) => nomeCurto(item.pessoa, 'Pessoa')).join(', '))),
    );
}

// --- Semanas (D43): a peça é a mesma da Mídia (util/semanas.js) ------------

// Um bloco por culto: dia, hora e quem toca. O detalhe fica no painel.
function blocoDoDia(culto, meuId, painelId) {
    const escala = escalaDo(culto);
    const cancelado = culto.estado === 'cancelado';
    const partes = partesDaData(culto.data);
    const itens = escala?.escala_item ?? [];
    const meu = itens.find((item) => item.pessoa_id === meuId);
    const toco = Boolean(meu) && !naoVai(meu) && escala?.estado === 'publicada';
    const vao = itens.filter((item) => !naoVai(item));
    const rostos = vao.slice(0, 3);
    const resto = vao.length - rostos.length;
    const estado = cancelado ? 'cancelado' : toco ? 'você toca' : escala?.estado === 'rascunho' ? 'rascunho' : null;
    return h('button', {
        type: 'button',
        class: `bloco-dia${cancelado ? ' cancelado' : ''}${toco ? ' comigo' : ''}`,
        'data-culto': culto.id,
        'aria-expanded': 'false',
        'aria-controls': painelId,
        'aria-label': [`${partes.semana} ${partes.dia} ${cancelado ? 'Cancelado' : formatarHorario(culto.horario)}${!cancelado && resto > 0 ? ` +${resto}` : ''}${toco ? ' Você' : ''}`, culto.nome, rotuloDoDia(culto.data), estado].filter(Boolean).join(', '),
    },
        h('span', { class: 'bloco-dia-semana' }, partes.semana), ' ',
        h('span', { class: 'bloco-dia-num' }, partes.dia), ' ',
        h('span', { class: 'bloco-dia-hora' }, cancelado ? 'Cancelado' : formatarHorario(culto.horario)), ' ',
        // 3 rostos e "+N" (D141): mais que isso virava iniciais espremidas
        !cancelado && rostos.length > 0 && h('span', { class: 'bloco-dia-rostos' }, rostos.map((item) => avatar(item.pessoa)),
            resto > 0 ? h('span', { class: 'bloco-dia-mais' }, `+${resto}`) : null), ' ',
        toco && h('span', { class: 'bloco-dia-eu' }, 'Você'),
    );
}

// O grupo que aparece na maioria dos cultos da semana (o "grupo da semana")
function grupoDaSemana(semana) {
    const conta = new Map();
    for (const c of semana.cultos) {
        if (c.estado === 'cancelado') continue;
        const e = escalaDo(c);
        if (!e || e.estado !== 'publicada') continue;
        for (const g of e.escala_grupo) if (g.grupo?.nome) conta.set(g.grupo.nome, (conta.get(g.grupo.nome) ?? 0) + 1);
    }
    const [nome] = [...conta.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    return nome && nome !== LOUVOR ? nome : null; // o nome do ministério já está no título da tela
}
const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const diaDaSemana = (d) => DIAS_SEMANA[new Date(`${d}T12:00:00Z`).getUTCDay()];
function mesmaEscala(a, b) {
    const chave = (e) => e.escala_item.map((i) => `${i.pessoa_id}:${[...i.instrumento_exibido].sort().join(',')}:${naoVai(i)}`).sort().join('|');
    return chave(a) === chave(b);
}

// "Não vou poder ir" / "Vou sim" (D35): só para quem está na escala publicada,
// até o culto começar. Avisa o líder do grupo e o líder de louvor na hora.
function blocoPresenca(culto, escala, meuItem, recarregar) {
    if (!meuItem || escala?.estado !== 'publicada' || cultoJaComecou(culto)) return null;
    const saiu = naoVai(meuItem);
    const botao = h('button', { type: 'button', class: saiu ? 'botao-principal botao-pequeno' : 'botao-secundario botao-pequeno' },
        saiu ? 'Vou poder ir sim' : 'Não vou poder ir');
    // vai: true = "vou", false = "não vou" (botão e gesto de arrastar, D187)
    const responder = (vai, alvo = botao) => comCarregando(alvo, async () => {
        const { error } = await supabase.rpc('marcar_presenca', { p_escala: escala.id, p_vai: vai });
        if (error) return avisar(mensagemDoBanco(error));
        avisar('Os líderes foram avisados.');
        await recarregar();
    });
    botao.addEventListener('click', async () => {
        if (!saiu) {
            const ok = await confirmar({
                titulo: 'Não vai poder ir?',
                texto: 'O líder do grupo e o líder de louvor recebem um aviso agora. Você continua na escala, riscado, e pode voltar atrás até o culto começar.',
                botao: 'Avisar que não vou',
                perigo: true,
            });
            if (!ok) return;
        }
        await responder(saiu);
    });
    const bloco = h('div', { class: `presenca${saiu ? ' presenca-saiu' : ''}` },
        saiu && h('p', { class: 'presenca-texto' }, 'Você avisou que não vai.'),
        botao);
    bloco.responder = (vai) => responder(vai);
    return bloco;
}

function faixaSemConexao(salvaEm, tentarDeNovo) {
    const quando = new Intl.DateTimeFormat('pt-BR', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo',
    }).format(new Date(salvaEm));
    const botao = h('button', { type: 'button', class: 'faixa-offline-botao' }, 'Atualizar');
    botao.addEventListener('click', () => comCarregando(botao, tentarDeNovo));
    return h('div', { class: 'faixa-offline' },
        h('span', { class: 'faixa-offline-ponto', 'aria-hidden': 'true' }),
        h('span', null, h('strong', null, 'Sem conexão. '), `Mostrando a escala de ${quando}.`),
        botao,
    );
}

function estadoVazio(titulo, texto, acao) {
    return h('div', { class: 'estado-vazio' },
        h('div', { class: 'estado-vazio-icone', 'aria-hidden': 'true' }, icone('musica')),
        h('p', { class: 'estado-vazio-titulo' }, titulo),
        h('p', { class: 'estado-vazio-texto' }, texto),
        acao,
    );
}

function botaoAcao(texto, acao) {
    const botao = h('button', { type: 'button', class: 'botao-principal' }, texto);
    botao.addEventListener('click', () => comCarregando(botao, acao));
    return botao;
}

function alertaInline(onde, texto) {
    onde.querySelector('.aviso-form')?.remove();
    onde.append(h('p', { class: 'aviso-form', role: 'alert', 'data-tipo': 'erro' }, texto));
}

// "Ativar avisos": só aparece enquanto dá para ativar. No iPhone o pedido de
// permissão precisa sair de um toque, por isso é um botão e não automático.
export function cartaoAvisos() {
    if (estadoDoPush() !== 'pode-ativar') return null;
    const ativar = h('button', { type: 'button', class: 'botao-principal botao-pequeno' }, 'Ativar');
    const agoraNao = h('button', { type: 'button', class: 'cartao-avisos-fechar', 'aria-label': 'Agora não' }, icone('fechar', 'icone icone-p'));
    const cartao = h('section', { class: 'cartao-avisos', 'aria-label': 'Avisos no celular' },
        h('div', { class: 'cartao-avisos-icone', 'aria-hidden': 'true' }, icone('sino')),
        h('div', { class: 'cartao-avisos-textos' },
            h('strong', null, 'Avisos da escala'),
            h('span', null, 'Saiba quando mudar.')),
        ativar, agoraNao,
    );
    const sumir = () => {
        cartao.classList.add('saindo');
        setTimeout(() => cartao.remove(), 350);
    };
    agoraNao.addEventListener('click', () => { sessionStorage.setItem('iejb-hub-avisos-depois', '1'); sumir(); });
    ativar.addEventListener('click', () => comCarregando(ativar, async () => {
        try {
            const resposta = await ativarPush();
            if (resposta === 'default') return; // fechou a pergunta: o cartão fica
            if (resposta === 'granted') {
                cartao.replaceChildren(h('div', { class: 'cartao-avisos-icone ok', 'aria-hidden': 'true' }, icone('certo')),
                    h('div', { class: 'cartao-avisos-textos', role: 'status' }, h('strong', null, 'Avisos ativados.'),
                        h('span', null, 'Você vai saber das mudanças na hora.')));
                setTimeout(sumir, 2500);
            } else {
                cartao.replaceChildren(h('div', { class: 'cartao-avisos-textos', role: 'status' },
                    h('strong', null, 'Avisos bloqueados'),
                    h('span', null, 'Para ativar depois: Ajustes do celular → Notificações → IEJB Hub.')));
            }
        } catch (erro) {
            console.error(erro);
            cartao.querySelector('.cartao-avisos-textos span').textContent = 'Não foi possível ativar agora. Tente de novo.';
        }
    }));
    if (sessionStorage.getItem('iejb-hub-avisos-depois')) return null;
    return cartao;
}
