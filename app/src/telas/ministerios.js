// Ministérios (redesign v2): a "porta" de cada ministério e das áreas da
// igreja. Cada ministério tem uma capa própria (o Louvor é o primeiro); os
// que vêm aí aparecem menores. As áreas de administração seguem as mesmas
// regras de quem vê o quê de antes (sessao.js), e o banco continua conferindo.
import { h, icone, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp, contadorDePedidos, avatar, campo, caixaDeAviso } from './moldura.js';
import { linhaLista, linhaBotao } from './voce.js';
import { veFinanceiro, cuidaDosEventos, eLiderDeLouvor, nomeCurto, veEscalaDoLouvor } from '../sessao.js';
import { abrirFolha, avisar, confirmar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { nomeDoTitulo } from '../util/titulos.js';
import { lembrado, lembrar } from '../util/memoria.js';
import { hojeEmBrasilia, partesDaData, formatarHorario } from '../util/datas.js';
import { naoVai, funcoesDoItem, ministerioDaEscala, LOUVOR, MIDIA } from '../util/escala.js';
import { iconeInstrumento } from '../util/instrumentos.js';

export function telaMinisterios(conta) {
    const areas = [
        conta.e_administrador && { href: '#/pessoas', nome: 'Cadastro e acessos', nomeIcone: 'chave', id: 'pessoas' },
        cuidaDosEventos(conta) && { href: '#/eventos', nome: 'Eventos do site', texto: 'Agenda de iejb.com.br', nomeIcone: 'megafone' },
    ].filter(Boolean);
    const linhas = areas.map((a, i) => {
        const li = linhaLista(a);
        li.style.setProperty('--i', i + 2);
        if (a.id === 'pessoas') contadorDePedidos(li.querySelector('.item-nome'), 'item-contador');
        return li;
    });

    // Os ministérios (D178): primeiro as capas de onde a pessoa serve, com o
    // próximo compromisso dela em cada um; os outros numa lista. O Louvor
    // segue a mesma regra: só é capa para quem serve nele.
    const lugar = h('div', { class: 'ministerios-lista', 'aria-busy': 'true' },
        // uma capa por ministério em que a pessoa serve (a conta já diz quais)
        Array.from({ length: Math.max(1, (conta.pessoa?.membro_ministerio ?? []).filter((m) => m.ativo !== false).length) },
            () => h('div', { class: 'esqueleto ministerio-esqueleto', 'aria-hidden': 'true' })));
    carregarMinisterios(conta, lugar);

    return h('div', { class: 'tela tela-app tela-ministerios' },
        cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Ministérios'),
            lugar,
            // Todo mundo, para abrir o perfil de qualquer um (D160)
            h('ul', { class: 'grupo-lista' }, linhaLista({ href: '#/igreja', nome: 'Pessoas da igreja', nomeIcone: 'pessoas' })),
            linhas.length ? h('h2', { class: 'rotulo-secao' }, 'Administração') : null,
            linhas.length ? h('ul', { class: 'grupo-lista' }, linhas) : null,
        ),
    );
}

// Já viu nesta sessão: as capas aparecem na hora e atualizam por trás
async function carregarMinisterios(conta, lugar) {
    const chave = `ministerios:${conta.id}`;
    const vistos = lembrado(chave);
    if (vistos && lugar.hasAttribute('aria-busy')) desenharMinisterios(conta, lugar, vistos);
    const meuId = conta.pessoa?.id;
    // O vínculo vem do banco (a cópia da sessão pode ser de antes de uma
    // mudança); os cultos trazem só os itens da própria pessoa
    const [ministerios, cultos] = await Promise.all([
        supabase.from('ministerio').select('id, nome, membro_ministerio ( pessoa_id, ativo )').eq('ativo', true).order('nome'),
        meuId ? supabase.from('culto')
            .select('id, data, horario, estado, escala ( estado, ministerio:ministerio_id ( nome ), escala_item ( pessoa_id, instrumento_exibido, funcao_midia, saiu_em ) )')
            .eq('estado', 'ativo').gte('data', hojeEmBrasilia())
            .eq('escala.escala_item.pessoa_id', meuId)
            .order('data').order('horario').limit(40) : { data: [] },
    ]);
    if (ministerios.error && !lugar.hasAttribute('aria-busy')) return; // falhou: fica o que já estava
    const dados = { ministerios: ministerios.data ?? [], cultos: cultos.data ?? [] };
    if (lembrar(chave, dados) || lugar.hasAttribute('aria-busy')) desenharMinisterios(conta, lugar, dados);
}

// Para onde cada ministério leva: a primeira parte que a pessoa pode usar
function destinoDo(m, conta, serve) {
    if (m.nome === LOUVOR) return veEscalaDoLouvor(conta) ? '#/escala' : '#/repertorios';
    if (m.nome === MIDIA) return serve || conta.e_administrador ? '#/midia/escala' : '#/midia/equipe';
    return `#/ministerio/${m.id}`;
}

const pessoasNo = (m) => {
    const n = m.membro_ministerio.filter((v) => v.ativo).length;
    return n === 0 ? 'Ninguém ainda' : n === 1 ? '1 pessoa' : `${n} pessoas`;
};

// O próximo culto em que a pessoa serve neste ministério (escala publicada, vai)
function proximoCompromisso(m, cultos, meuId) {
    for (const c of cultos) {
        for (const e of c.escala ?? []) {
            if (e.estado !== 'publicada' || ministerioDaEscala(e) !== m.nome) continue;
            const eu = (e.escala_item ?? []).find((i) => i.pessoa_id === meuId && !naoVai(i));
            if (eu) return { culto: c, funcoes: funcoesDoItem(eu) };
        }
    }
    return null;
}

function capaDo(m, conta, cultos) {
    const prox = proximoCompromisso(m, cultos, conta.pessoa?.id);
    let texto;
    if (prox) {
        const p = partesDaData(prox.culto.data);
        const funcao = prox.funcoes[0];
        texto = [`${p.semana.charAt(0).toUpperCase()}${p.semana.slice(1)} ${p.dia} · ${formatarHorario(prox.culto.horario)}`,
            funcao && h('span', { class: 'capa-chip' }, iconeInstrumento(funcao, 'icone icone-p'), funcao)];
    } else if (m.nome === LOUVOR) {
        texto = [eLiderDeLouvor(conta) ? 'Escala, montar, repertórios e equipe' : 'Escala, repertórios e equipe'];
    } else {
        texto = [m.nome === MIDIA ? 'Escala e equipe' : pessoasNo(m)];
    }
    // Sem aria-label: o texto da capa já é o nome (e os espaços entre os blocos deixam o axe e o leitor lerem separado)
    return h('a', { class: `capa-ministerio ${m.nome === LOUVOR ? 'capa-louvor' : 'capa-vinho'}`, href: destinoDo(m, conta, true) },
        h('span', { class: 'capa-sobre' }, 'Ministério de'), ' ',
        h('span', { class: 'capa-nome' }, m.nome), ' ',
        h('span', { class: 'capa-texto' }, ...texto), ' ',
        h('span', { class: 'capa-acao' }, 'Entrar', icone('seta', 'icone icone-p')));
}

// O Financeiro é um ministério como os outros: capa vinho, em "Onde você serve" (quem cuida do caixa)
function capaDoFinanceiro() {
    return h('a', { class: 'capa-ministerio capa-vinho', href: '#/financeiro' },
        h('span', { class: 'capa-sobre' }, 'Ministério de'), ' ',
        h('span', { class: 'capa-nome' }, 'Financeiro'), ' ',
        h('span', { class: 'capa-texto' }, 'Caixa da igreja'), ' ',
        h('span', { class: 'capa-acao' }, 'Entrar', icone('seta', 'icone icone-p')));
}

function desenharMinisterios(conta, lugar, { ministerios, cultos }) {
    const meuId = conta.pessoa?.id;
    const sirvo = (m) => m.membro_ministerio.some((v) => v.ativo && v.pessoa_id === meuId);
    // O Louvor primeiro (é o que mais gente usa), o resto em ordem alfabética
    const ordem = (a, b) => (b.nome === LOUVOR) - (a.nome === LOUVOR) || a.nome.localeCompare(b.nome, 'pt-BR');
    const meus = ministerios.filter(sirvo).sort(ordem);
    const outros = ministerios.filter((m) => !sirvo(m)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    const linhas = outros.map((m) => linhaLista({
        href: destinoDo(m, conta, false),
        nome: m.nome,
        texto: m.nome === LOUVOR ? 'Repertórios e quem serve' : pessoasNo(m),
    }));
    if (conta.e_administrador) {
        linhas.push(linhaBotao({ nome: 'Novo ministério', nomeIcone: 'mais',
            aoTocar: () => folhaMinisterio(null, () => carregarMinisterios(conta, lugar)) }));
    }

    const capas = meus.map((m) => capaDo(m, conta, cultos));
    if (veFinanceiro(conta)) capas.push(capaDoFinanceiro());
    capas.forEach((c, i) => c.style.setProperty('--i', i));

    lugar.removeAttribute('aria-busy');
    lugar.replaceChildren(...[
        capas.length > 0 && h('div', { class: 'capas-servindo' }, capas),
        capas.length > 0 && linhas.length > 0 && h('h2', { class: 'rotulo-secao' }, 'Outros ministérios'),
        linhas.length > 0 && h('ul', { class: 'grupo-lista' }, linhas),
    ].filter(Boolean));
}

// Criar ou renomear um ministério (só o admin; o banco confere)
function folhaMinisterio(ministerio, depois) {
    const aviso = caixaDeAviso();
    const salvar = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, ministerio ? 'Salvar' : 'Criar');
    const form = h('form', { class: 'form', novalidate: true },
        campo({ rotulo: 'Nome do ministério', nome: 'nome', autocomplete: 'off', autocapitalize: 'words', maxlength: 40,
            value: ministerio?.nome ?? '', placeholder: 'Ex.: Kids, Recepção, Mídia' }),
        h('p', { class: 'campo-dica' }, 'Quem serve nele você marca na ficha de cada pessoa, em Pessoas.'),
        aviso.elemento, salvar);
    const folha = abrirFolha({ titulo: ministerio ? 'Renomear ministério' : 'Novo ministério', conteudo: form });
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        aviso.limpar();
        const nome = form.elements.nome.value.trim().replace(/\s+/g, ' ');
        if (!nome) return aviso.mostrar('Escreva o nome.');
        comCarregando(salvar, async () => {
            const { error } = ministerio
                ? await supabase.from('ministerio').update({ nome }).eq('id', ministerio.id)
                : await supabase.from('ministerio').insert({ nome });
            if (error) return aviso.mostrar(error.code === '23505' ? 'Já existe um ministério com esse nome.' : mensagemDoBanco(error));
            folha.fechar();
            avisar(ministerio ? 'Nome trocado.' : `${nome} criado.`);
            depois();
        });
    });
}

// --- Página de um ministério (fora o Louvor): quem lidera e quem serve -------
export function telaMinisterio(conta, id) {
    const lugar = h('div', { class: 'ministerio-pagina', 'aria-busy': 'true' }, h('div', { class: 'esqueleto ministerio-esqueleto' }));
    const titulo = h('h1', { class: 'casa-nome', tabindex: -1 }, ' ');
    const acoes = h('div', { class: 'casa-acoes' });
    const tela = h('div', { class: 'tela tela-app tela-ministerio' },
        cabecalhoApp(conta, { modulo: 'Ministério' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('header', { class: 'casa-topo' },
                h('div', { class: 'casa-linha' },
                    h('div', null, titulo),
                    acoes)),
            lugar));
    carregar();
    return tela;

    async function carregar() {
        const { data: m, error } = await supabase.from('ministerio')
            .select('id, nome, ativo, membro_ministerio ( e_lider, ativo, pessoa ( id, nome, apelido, foto, titulo, ativa ) )')
            .eq('id', id).maybeSingle();
        lugar.removeAttribute('aria-busy');
        if (error || !m) {
            lugar.replaceChildren(h('div', { class: 'estado-vazio' }, h('p', null, 'Ministério não encontrado.'),
                h('a', { class: 'botao-secundario', href: '#/ministerios' }, 'Voltar')));
            return;
        }
        if (m.nome === 'Louvor') { location.hash = veEscalaDoLouvor(conta) ? '#/escala' : '#/repertorios'; return; }
        // A Mídia tem casa própria (D177, D178): a equipe é uma aba dela
        if (m.nome === MIDIA) { location.hash = '#/midia/equipe'; return; }
        titulo.textContent = m.nome;

        if (conta.e_administrador) {
            const opcoes = h('button', { type: 'button', class: 'botao-icone', 'aria-label': 'Opções do ministério' }, icone('reticencias'));
            opcoes.addEventListener('click', () => folhaOpcoes(m));
            acoes.replaceChildren(opcoes);
        }
        lugar.replaceChildren(...equipeDoMinisterio(conta, m));
    }

    function folhaOpcoes(m) {
        const renomear = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, 'Renomear');
        const tirar = h('button', { type: 'button', class: 'botao-perigo botao-largo' }, 'Remover da lista');
        const folha = abrirFolha({ titulo: m.nome, conteudo: h('div', { class: 'form' }, renomear, tirar,
            h('p', { class: 'campo-dica' }, 'Remover da lista não apaga ninguém: o ministério só deixa de aparecer.')) });
        renomear.addEventListener('click', () => { folha.fechar(); folhaMinisterio(m, carregar); });
        tirar.addEventListener('click', async () => {
            folha.fechar();
            if (!await confirmar({ titulo: `Remover ${m.nome} da lista?`, texto: 'Só o suporte consegue trazer de volta.', botao: 'Remover', perigo: true })) return;
            const { error } = await supabase.from('ministerio').update({ ativo: false }).eq('id', m.id);
            if (error) return avisar(mensagemDoBanco(error));
            avisar(`${m.nome} saiu da lista.`);
            location.hash = '#/ministerios';
        });
    }
}

// Quem lidera e quem serve (D71): a página dos ministérios sem escala e a
// aba Equipe da Mídia mostram igual
export function equipeDoMinisterio(conta, m) {
    const vinculos = (m.membro_ministerio ?? []).filter((v) => v.ativo && v.pessoa?.ativa);
    const lideres = vinculos.filter((v) => v.e_lider).map((v) => v.pessoa);
    const servem = vinculos.filter((v) => !v.e_lider).map((v) => v.pessoa)
        .sort((a, b) => nomeCurto(a).localeCompare(nomeCurto(b), 'pt-BR'));
    const rosto = (p, i) => h('li', { style: { '--i': Math.min(i, 12) } },
        h('a', { class: 'mural-pessoa', href: `#/pessoa/${p.id}` }, // abre o perfil (D157)
            avatar(p, 'pessoa-avatar mural-rosto'),
            h('span', { class: 'mural-nome' }, nomeCurto(p)),
            p.titulo && p.titulo !== 'membro' && h('span', { class: 'mural-instrumentos' }, nomeDoTitulo(p.titulo))));
    return [
        h('h2', { class: 'rotulo-secao' }, 'Quem lidera'),
        lideres.length ? h('ul', { class: 'mural' }, lideres.map(rosto)) : h('p', { class: 'ministerio-vazio' }, 'Ninguém marcado como líder ainda.'),
        h('h2', { class: 'rotulo-secao' }, 'Quem serve'),
        servem.length ? h('ul', { class: 'mural' }, servem.map(rosto)) : h('p', { class: 'ministerio-vazio' }, 'Ninguém ainda.'),
        conta.e_administrador && h('p', { class: 'campo-dica ministerio-dica' },
            'Para incluir alguém ou marcar quem lidera, abra a pessoa em ', h('a', { href: '#/pessoas' }, 'Cadastro e acessos'), '.'),
    ].filter(Boolean);
}
