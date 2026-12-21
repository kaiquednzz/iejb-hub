// Escala da Mídia (D177): a mesma tela da Escala do Louvor, com as duas
// funções fixas (Foto e vídeo, Redes sociais) no lugar dos instrumentos.
// Mesmas semanas em blocos, mesmo "Sua próxima escala", mesmo "Não vou poder
// ir" (marcar_presenca avisa a liderança da Mídia). Sem repertório: é do Louvor.
import { h, icone, comCarregando } from '../../util/dom.js';
import { estado } from '../../util/estado.js';
import { supabase } from '../../supabase.js';
import { nomeCurto } from '../../sessao.js';
import { hojeEmBrasilia, somarDias, rotuloDoDia, partesDaData, formatarHorario } from '../../util/datas.js';
import { cabecalhoApp, avatar, navMidia } from '../moldura.js';
import { naoVai, cultoJaComecou, FUNCOES_MIDIA } from '../../util/escala.js';
import { iconeInstrumento } from '../../util/instrumentos.js';
import { botaoAgenda } from '../../util/agenda.js';
import { confirmar, avisar } from '../../util/folha.js';
import { mensagemDoBanco } from '../../util/erros.js';
import { chama } from '../../util/chama.js';
import { lembrado, lembrar } from '../../util/memoria.js';
import { semanasDe, semanaEmBlocos, esqueletoDasSemanas, detalheAoLado } from '../../util/semanas.js';
import { cartaoAvisos } from '../escala.js';
import { carregarMidia } from './dados.js';

const SEMANAS_A_MOSTRAR = 6;

export function telaEscalaMidia(conta) {
    const nav = navMidia('#/midia/escala', botaoAgenda());
    const lista = h('div', { class: 'lista-cultos', 'aria-busy': 'true' }, esqueletoDasSemanas());
    const destaque = h('div', { class: 'destaque-area' });
    // Computador (Fase 6): igual ao Louvor, as semanas à esquerda e o culto à direita
    const coluna = h('div', { class: 'escala-detalhe' });
    const ladoALado = h('div', { class: 'escala-lado-a-lado' },
        h('div', { class: 'escala-coluna-lista' }, destaque, // "Próximos cultos" era óbvio na Escala (4.3): fica só para o leitor de tela
            h('h2', { class: 'sr-only' }, 'Próximos cultos'), lista),
        coluna);
    const aoLado = detalheAoLado(ladoALado, coluna);
    const tela = h('div', { class: 'tela tela-app tela-midia' },
        cabecalhoApp(conta, { modulo: 'Mídia' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            nav,
            cartaoAvisos(),
            ladoALado,
        ),
    );

    // Já viu nesta sessão: aparece na hora e atualiza por trás (como no Louvor)
    const chave = `midia:${conta.id}`;
    const vista = lembrado(chave);
    if (vista) desenhar(vista);
    carregar();
    return tela;

    async function carregar() {
        lista.setAttribute('aria-busy', 'true');
        const hoje = hojeEmBrasilia();
        const resultado = await carregarMidia(conta, { inicio: hoje, fim: somarDias(hoje, SEMANAS_A_MOSTRAR * 7) });
        lista.removeAttribute('aria-busy');
        if (resultado.semMinisterio) {
            lista.replaceChildren(estadoVazio('A Mídia não está ativa.', 'Fale com o administrador do Hub.'));
            return;
        }
        if (resultado.erro) {
            console.error(resultado.erro);
            if (vista) return; // falhou: fica o que já estava na tela
            lista.replaceChildren(estadoVazio('Não foi possível carregar a escala.', 'Confira sua internet e tente de novo.',
                botaoAcao('Tentar de novo', carregar)));
            return;
        }
        const { dados } = resultado;
        // A tela é de quem serve na Mídia (e do admin). O banco já não entrega
        // nada a quem é de fora; aqui só não mostra uma tela vazia.
        if (!dados.integra && !conta.e_administrador) {
            location.hash = '#/midia/equipe';
            return;
        }
        if (lembrar(chave, dados)) desenhar(dados);
    }

    function desenhar(dados) {
        nav.mostrarAbas({ escala: true, montar: dados.lidera });
        const meuId = conta.pessoa?.id;
        const cultos = dados.cultos;
        destaque.replaceChildren(...cartaoDestaque(cultos, meuId));
        if (cultos.length === 0) {
            lista.replaceChildren(estadoVazio('Nenhum culto nas próximas semanas.', 'Quando o calendário de cultos for atualizado, ele aparece aqui.'));
            aoLado.redesenhou();
            return;
        }
        const extras = { dados, meuId, recarregar: carregar };
        let i = 0;
        lista.replaceChildren(...semanasDe(cultos).map((semana, s) => semanaEmBlocos({
            semana, indice: s, abrirPrimeiro: s === 0, aoEscolher: aoLado.aoEscolher,
            blocoDoDia: (culto, painelId) => blocoDoDia(culto, meuId, painelId),
            cartaoDoCulto: (culto) => cartaoCulto(culto, i++, extras),
        })));
        aoLado.redesenhou();
    }
}

// --- Peças --------------------------------------------------------------------

const publicada = (culto) => culto.escala?.estado === 'publicada';
// Rascunho só chega para a liderança (RLS); para os outros é "sem escala"
const meuItemNa = (culto, meuId) => culto.itens.find((i) => i.pessoa_id === meuId) ?? null;

// Mesmo cartão do Início e do Louvor: "Sua próxima escala" com a função
function cartaoDestaque(cultos, meuId) {
    if (!meuId) return [];
    for (const culto of cultos) {
        if (!culto.ativo || !publicada(culto)) continue;
        const eu = meuItemNa(culto, meuId);
        if (!eu || naoVai(eu)) continue;
        const funcao = FUNCOES_MIDIA.find((f) => f.chave === eu.funcao_midia)?.nome;
        return [h('div', { class: 'inicio-compromisso destaque' },
            h('span', { class: 'compromisso-rotulo' }, h('span', null, 'Sua próxima escala')),
            h('span', { class: 'compromisso-titulo' }, culto.nome),
            h('span', { class: 'compromisso-quando' }, `${rotuloDoDia(culto.data)} · ${formatarHorario(culto.horario)}`),
            funcao && h('span', { class: 'compromisso-chips' },
                h('span', { class: 'compromisso-chip' }, iconeInstrumento(funcao), funcao)),
        )];
    }
    return [];
}

function blocoDoDia(culto, meuId, painelId) {
    const cancelado = !culto.ativo;
    const partes = partesDaData(culto.data);
    const meu = meuItemNa(culto, meuId);
    const estou = Boolean(meu) && !naoVai(meu) && publicada(culto);
    const rostos = culto.itens.filter((i) => !naoVai(i) && i.pessoa);
    const estado = cancelado ? 'cancelado' : estou ? 'você está na escala' : culto.escala?.estado === 'rascunho' ? 'rascunho' : null;
    return h('button', {
        type: 'button',
        class: `bloco-dia${cancelado ? ' cancelado' : ''}${estou ? ' comigo' : ''}`,
        'data-culto': culto.id,
        'aria-expanded': 'false',
        'aria-controls': painelId,
        'aria-label': [`${partes.semana} ${partes.dia} ${cancelado ? 'Cancelado' : formatarHorario(culto.horario)}${estou ? ' Você' : ''}`, culto.nome, rotuloDoDia(culto.data), estado].filter(Boolean).join(', '),
    },
        h('span', { class: 'bloco-dia-semana' }, partes.semana), ' ',
        h('span', { class: 'bloco-dia-num' }, partes.dia), ' ',
        h('span', { class: 'bloco-dia-hora' }, cancelado ? 'Cancelado' : formatarHorario(culto.horario)), ' ',
        !cancelado && rostos.length > 0 && h('span', { class: 'bloco-dia-rostos' }, rostos.map((i) => avatar(i.pessoa))), ' ',
        estou && h('span', { class: 'bloco-dia-eu' }, 'Você'),
    );
}

function cartaoCulto(culto, indice, { meuId, recarregar }) {
    const cancelado = !culto.ativo;
    const datas = partesDaData(culto.data);
    const meu = meuItemNa(culto, meuId);
    const estou = Boolean(meu) && !naoVai(meu) && publicada(culto);

    let selo = null;
    if (cancelado) selo = h('span', { class: 'selo selo-cancelado' }, 'Cancelado');
    else if (culto.escala?.estado === 'rascunho') selo = h('span', { class: 'selo selo-rascunho' }, icone('olho'), 'Rascunho · só a liderança vê');
    else if (estou) selo = h('span', { class: 'selo selo-voce' }, 'Você está na escala');
    else if (meu) selo = h('span', { class: 'selo selo-cancelado' }, 'Você não vai');

    return h('article', {
        class: `cartao-culto${cancelado ? ' cancelado' : ''}${estou && !cancelado ? ' comigo' : ''}`,
        id: `culto-${culto.id}`,
        style: { '--i': Math.min(indice, 8) },
        'aria-labelledby': `titulo-${culto.id}`,
    },
        h('div', { class: 'cartao-topo' },
            h('div', { class: 'cartao-data', 'aria-hidden': 'true' },
                h('span', { class: 'cartao-data-semana' }, datas.semana),
                h('span', { class: 'cartao-data-dia' }, datas.dia),
                h('span', { class: 'cartao-data-mes' }, datas.mes)),
            h('div', { class: 'cartao-titulos' },
                h('h3', { id: `titulo-${culto.id}` }, culto.nome,
                    culto.rotulo && h('span', { class: 'rotulo-culto' }, culto.rotulo)),
                h('p', { class: 'cartao-quando' }, icone('relogio', 'icone icone-p'),
                    `${rotuloDoDia(culto.data)}, ${formatarHorario(culto.horario)}`),
                selo)),
        !cancelado && corpoDaEscala(culto, meuId),
        !cancelado && blocoPresenca(culto, meu, recarregar),
    );
}

function corpoDaEscala(culto, meuId) {
    if (!culto.escala || culto.itens.length === 0) return estado({ icone: 'calendario', texto: 'Escala ainda não publicada.', compacto: true });
    return h('div', { class: 'cartao-escala' },
        h('ul', { class: 'lista-pessoas' }, FUNCOES_MIDIA.map((f, n) => {
            const item = culto.porFuncao[f.chave];
            const souEu = item?.pessoa_id === meuId;
            const vai = item && !naoVai(item);
            return h('li', { style: { '--n': n }, class: [souEu && 'sou-eu', item && !vai && 'nao-vai'].filter(Boolean).join(' ') || null },
                // Quem está na função abre o perfil; "A definir" fica sem link
                h(item?.pessoa ? 'a' : 'div', { class: 'pessoa-link', href: item?.pessoa ? `#/pessoa/${item.pessoa_id}` : null },
                    item?.pessoa ? avatar(item.pessoa) : h('span', { class: 'pessoa-avatar', 'aria-hidden': 'true' }, '–'),
                    souEu && vai ? chama('chama-cartaz') : null,
                    h('span', { class: 'pessoa-nome' }, item?.pessoa ? nomeCurto(item.pessoa, 'Pessoa') : 'A definir',
                        souEu && h('span', { class: 'sr-only' }, ' (você)')), ' ',
                    item && !vai
                        ? h('span', { class: 'pessoa-instrumento pessoa-nao-vai' }, 'Não vai')
                        : h('span', { class: 'pessoa-instrumento' },
                            h('span', { class: 'instrumento', title: f.nome }, iconeInstrumento(f.nome), h('span', { class: 'instrumento-nome' }, f.nome)))));
        })));
}

// "Não vou poder ir" / "Vou sim" (D35), igual ao Louvor
function blocoPresenca(culto, meu, recarregar) {
    if (!meu || !publicada(culto) || cultoJaComecou(culto)) return null;
    const saiu = naoVai(meu);
    const botao = h('button', { type: 'button', class: saiu ? 'botao-principal botao-pequeno' : 'botao-secundario botao-pequeno' },
        saiu ? 'Vou poder ir sim' : 'Não vou poder ir');
    botao.addEventListener('click', async () => {
        if (!saiu) {
            const ok = await confirmar({
                titulo: 'Não vai poder ir?',
                texto: 'A liderança da Mídia recebe um aviso agora. Você continua na escala, riscado, e pode voltar atrás até o culto começar.',
                botao: 'Avisar que não vou',
                perigo: true,
            });
            if (!ok) return;
        }
        await comCarregando(botao, async () => {
            const { error } = await supabase.rpc('marcar_presenca', { p_escala: culto.escala.id, p_vai: saiu });
            if (error) return avisar(mensagemDoBanco(error));
            avisar('A liderança foi avisada.');
            await recarregar();
        });
    });
    return h('div', { class: `presenca${saiu ? ' presenca-saiu' : ''}` },
        saiu && h('p', { class: 'presenca-texto' }, 'Você avisou que não vai.'),
        botao);
}

function estadoVazio(titulo, texto, acao) {
    return h('div', { class: 'estado-vazio' },
        h('div', { class: 'estado-vazio-icone', 'aria-hidden': 'true' }, icone('imagem')),
        h('p', { class: 'estado-vazio-titulo' }, titulo),
        h('p', { class: 'estado-vazio-texto' }, texto),
        acao);
}

function botaoAcao(texto, acao) {
    const botao = h('button', { type: 'button', class: 'botao-principal' }, texto);
    botao.addEventListener('click', () => comCarregando(botao, acao));
    return botao;
}
