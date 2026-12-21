// Financeiro (D45 a D49): o caixa da igreja.
//
// Quem vê: tesouraria (lança e edita) e pastor (só lê). O banco garante; a
// tela só não mostra os botões de mexer para quem não pode.
//
// Desenho da tela, de cima para baixo:
//   saldo (total e por conta) → mês (entradas, saídas, resultado e por
//   categoria) → contagens esperando conferência → lançamentos do mês.
// Lançar fica num botão fixo embaixo, perto do polegar.
import { h, icone, comCarregando } from '../../util/dom.js';
import { supabase } from '../../supabase.js';
import { avisar } from '../../util/folha.js';
import { mensagemDoBanco } from '../../util/erros.js';
import { estado } from '../../util/estado.js';
import { hojeEmBrasilia } from '../../util/datas.js';
import { temCargo } from '../../sessao.js';
import { cabecalhoApp } from '../moldura.js';
import { reais, nomeDoMes, primeiroDoMes, somarMeses, dataCurta, FORMAS, nomeDe, NATUREZA, nomeConta } from './util.js';
import { blocoResumo } from './resumo.js';
import { folhaLancar, folhaDetalhe, folhaAjustes, folhaCancelarContagem, folhaQR } from './lancar.js';
import { odometro } from '../../util/odometro.js';

const DIA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const rotuloDia = (iso) => {
    const t = DIA_SEMANA.format(new Date(`${iso}T12:00:00Z`));
    return t.charAt(0).toUpperCase() + t.slice(1);
};

export function telaFinanceiro(conta) {
    const edita = temCargo(conta, 'tesouraria');
    let mes = primeiroDoMes(hojeEmBrasilia());
    // Os dados SÃO de um mês (dados.mes). Enquanto o mês novo não chega, dados
    // fica null e os botões que dependem dele ficam desligados: nunca uma
    // planilha com o nome de dezembro e os números de novembro.
    let dados = null;
    let rodada = 0;       // cada carregar() é uma rodada; resposta de rodada velha é descartada
    let jaContou = false; // o saldo conta até o valor só na 1ª vez que aparece

    const area = h('div', { class: 'fin-area', 'aria-busy': 'true' }, esqueleto());
    const tituloMes = h('h2', { class: 'fin-mes-nome', 'aria-live': 'polite' }, nomeDoMes(mes));
    const anterior = h('button', { type: 'button', class: 'fin-mes-seta', 'aria-label': 'Mês anterior' }, icone('seta', 'icone gira-180'));
    const proximo = h('button', { type: 'button', class: 'fin-mes-seta', 'aria-label': 'Próximo mês' }, icone('seta'));
    anterior.addEventListener('click', () => trocarMes(-1));
    proximo.addEventListener('click', () => trocarMes(1));

    const ajustes = edita ? h('button', { type: 'button', class: 'botao-secundario botao-pequeno' }, 'Contas e categorias') : null;
    ajustes?.addEventListener('click', () => dados && folhaAjustes(dados, carregar));
    const exportar = h('button', { type: 'button', class: 'botao-texto' }, icone('baixar', 'icone icone-p'), 'Baixar o mês (planilha)');
    exportar.addEventListener('click', () => dados && baixarCSV(dados));

    // Lançamentos | Resumo (D55). Lembra a escolha enquanto o app está aberto.
    // Quem só lê (pastor) começa pelo Resumo: é ele que responde "como foi o
    // mês"; a tesouraria começa pela lista, onde trabalha (D182).
    const guardada = sessionStorage.getItem('iejb-fin-vista');
    let vista = guardada === 'resumo' || guardada === 'lancamentos' ? guardada : (edita ? 'lancamentos' : 'resumo');
    const VISTAS = [['lancamentos', 'Lançamentos'], ['resumo', 'Resumo']];
    const segmentos = h('div', { class: 'segmentos fin-vistas', role: 'tablist', 'aria-label': 'O que ver do mês', style: { '--n': 2 } });
    function desenharSegmentos() {
        segmentos.style.setProperty('--ativo', VISTAS.findIndex(([id]) => id === vista));
        segmentos.replaceChildren(...VISTAS.map(([id, nome]) => {
            const b = h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === vista), 'aria-controls': 'fin-mes-painel' }, nome);
            b.addEventListener('click', () => {
                if (vista === id) return;
                vista = id;
                sessionStorage.setItem('iejb-fin-vista', id);
                desenharSegmentos();
                desenharMes();
            });
            return b;
        }));
    }
    desenharSegmentos();

    const lancar = edita ? h('button', { type: 'button', class: 'botao-principal fin-lancar' }, icone('mais'), 'Lançar') : null;
    lancar?.addEventListener('click', () => dados && folhaLancar(dados, conta, carregar));

    const tela = h('div', { class: 'tela tela-app tela-financeiro' },
        cabecalhoApp(conta, { modulo: 'Financeiro' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('div', { class: 'fin-topo' },
                h('h1', { tabindex: -1, class: 'titulo-tela' }, 'Financeiro'),
                !edita && h('span', { class: 'selo selo-neutro' }, icone('olho', 'icone icone-p'), 'Só leitura')),
            area,
            h('nav', { class: 'fin-mes', 'aria-label': 'Mês' }, anterior, tituloMes, proximo),
            h('div', { class: 'fin-mes-area' }, segmentos, h('div', { class: 'fin-mes-conteudo', id: 'fin-mes-painel', role: 'tabpanel' })),
            h('div', { class: 'fin-rodape' }, exportar, ajustes),
        ),
        lancar && h('div', { class: 'fin-barra' }, lancar),
    );
    const conteudoMes = tela.querySelector('.fin-mes-conteudo');
    // O que só faz sentido com o mês carregado: some quando dá erro
    const doMes = [...tela.querySelectorAll('.fin-mes, .fin-mes-area, .fin-rodape, .fin-barra')];
    const dependemDosDados = [exportar, ajustes, lancar].filter(Boolean);
    esperando();

    carregar();
    return tela;

    function desenharMes() {
        if (!dados) return;
        conteudoMes.replaceChildren(...(vista === 'resumo'
            ? [blocoResumo(dados, dados.mes, irParaMes)]
            : [blocoMes(dados, dados.mes), blocoLancamentos(dados, (l) => folhaDetalhe(l, dados, conta, carregar))]).filter(Boolean));
    }

    // O gráfico do resumo leva direto a um mês
    function irParaMes(iso) {
        const n = (Number(iso.slice(0, 4)) - Number(mes.slice(0, 4))) * 12 + Number(iso.slice(5, 7)) - Number(mes.slice(5, 7));
        if (n) trocarMes(n);
    }

    function trocarMes(n) {
        mes = somarMeses(mes, n);
        tituloMes.textContent = nomeDoMes(mes);
        // O mês velho sai na hora: embaixo do título novo, só o mês novo
        dados = null;
        esperando();
        conteudoMes.replaceChildren(esqueletoMes());
        conteudoMes.setAttribute('aria-busy', 'true');
        conteudoMes.classList.remove('entra-esq', 'entra-dir');
        void conteudoMes.offsetWidth;
        conteudoMes.classList.add(n > 0 ? 'entra-dir' : 'entra-esq');
        carregar();
    }

    // Enquanto não há dados do mês na tela, o que depende deles não responde
    function esperando() {
        for (const b of dependemDosDados) b.disabled = true;
    }

    async function carregar() {
        const minha = ++rodada;
        const mesPedido = mes;
        const fim = somarMeses(mesPedido, 1);
        const [resumo, lancamentos, contas, categorias, contagens] = await Promise.all([
            supabase.rpc('resumo_financeiro', { p_mes: mesPedido }),
            supabase.from('lancamento')
                .select(`id, tipo, valor_centavos, data, descricao, forma, conta_id, conta_destino_id, categoria_id,
                         contagem_id, culto_id, cancelado_em, motivo_cancelamento, criado_em,
                         criado:pessoa!lancamento_criado_por_fkey ( nome, apelido ),
                         contagem:contagem!lancamento_contagem_id_fkey ( modo, testemunha_nome, conferente:pessoa!contagem_conferente_id_fkey ( nome, apelido ) )`)
                .gte('data', mesPedido).lt('data', fim)
                .order('data', { ascending: false }).order('criado_em', { ascending: false }),
            supabase.from('conta_financeira').select('*').order('ordem').order('nome'),
            supabase.from('categoria_financeira').select('*').order('nome'),
            supabase.from('contagem')
                .select(`id, data, culto_id, dizimos_centavos, ofertas_centavos, observacao, estado, motivo, decidido_em, criado_em, modo, tentativas, testemunha_nome,
                         conferente:pessoa!contagem_conferente_id_fkey ( nome, apelido )`)
                .in('estado', ['aguardando', 'recusada'])
                .order('data', { ascending: false }).limit(10),
        ]);
        // Tocou na seta de novo (ou salvou algo) no meio do caminho: esta
        // resposta é velha e a da rodada nova é que vale
        if (minha !== rodada) return;
        area.removeAttribute('aria-busy');
        conteudoMes.removeAttribute('aria-busy');
        const erro = resumo.error || lancamentos.error || contas.error || categorias.error || contagens.error;
        // Sem erro do banco mas sem dados (resposta vazia): o mesmo aviso, em vez de quebrar ao ler `contas`
        const semDados = !erro && !(resumo.data?.contas && lancamentos.data && contas.data && categorias.data && contagens.data);
        if (erro || semDados) {
            console.error(erro ?? 'Financeiro: resposta sem dados');
            // Só o aviso e "Tentar de novo": mês, Lançar e Baixar sem dados
            // seriam botões que não fazem nada
            dados = null;
            for (const el of doMes) el.hidden = true;
            conteudoMes.replaceChildren();
            area.replaceChildren(estado({ erro: erro ?? true, titulo: 'Não foi possível carregar o financeiro', aoTentar: carregar }));
            return;
        }
        for (const el of doMes) el.hidden = false;
        for (const b of dependemDosDados) b.disabled = false;
        dados = {
            mes: mesPedido,
            resumo: resumo.data,
            lancamentos: lancamentos.data,
            contas: contas.data,
            contaPorId: new Map(contas.data.map((c) => [c.id, c])),
            categorias: categorias.data,
            categoriaPorId: new Map(categorias.data.map((c) => [c.id, c])),
            contagens: contagens.data,
            edita,
        };
        // replaceChildren escreve "null" na tela se receber null: filtra antes
        area.replaceChildren(...[blocoSaldo(dados, !jaContou), blocoContagens(dados, carregar, conta)].filter(Boolean));
        jaContou = true;
        desenharMes();
    }
}

// --- Saldo ------------------------------------------------------------------
// O total em cima e, embaixo, em espécie e digital (D183): somadas por
// natureza, para a igreja ter duas caixinhas fáceis mesmo com mais contas
function blocoSaldo(dados, contar) {
    const contas = dados.resumo.contas;
    const total = contas.reduce((s, c) => s + Number(c.saldo), 0);
    const grupos = Object.keys(NATUREZA).map((tipo) => {
        const doTipo = contas.filter((c) => c.tipo === tipo);
        return doTipo.length ? { nome: NATUREZA[tipo], saldo: doTipo.reduce((s, c) => s + Number(c.saldo), 0), contas: doTipo } : null;
    }).filter(Boolean);
    // Conta de um tipo que o app não conhece fica com o próprio nome
    const outras = contas.filter((c) => !NATUREZA[c.tipo]).map((c) => ({ nome: c.nome, saldo: Number(c.saldo), contas: [c] }));
    return h('section', { class: 'fin-saldo', 'aria-label': 'Saldo' },
        h('p', { class: 'fin-saldo-rotulo' }, 'Saldo da igreja hoje'),
        contar ? valorContando(total) : h('p', { class: 'fin-saldo-valor' }, reais(total)),
        h('ul', { class: 'fin-contas' }, [...grupos, ...outras].map((g) => h('li', { class: 'fin-conta' },
            h('span', { class: 'fin-conta-nome' }, g.nome),
            h('span', { class: `fin-conta-valor${g.saldo < 0 ? ' negativo' : ''}` }, reais(g.saldo)),
            g.contas.length > 1 && h('span', { class: 'fin-conta-partes' }, g.contas.map((c) => `${c.nome} ${reais(c.saldo)}`).join(' · '))))),
    );
}

// O saldo "conta" de zero até o valor ao abrir a tela. Duas camadas no mesmo
// lugar (grid de uma célula): o valor final invisível reserva a largura (nada
// pula) e é o que o leitor de tela lê; por cima, os números correndo.
// Termina sozinho em ~1 s; com "reduzir movimento", mostra o valor direto.
function valorContando(centavos) {
    const final = reais(centavos);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return h('p', { class: 'fin-saldo-valor' }, final);
    const correndo = h('span', { class: 'fin-saldo-correndo', 'aria-hidden': 'true' }, reais(0));
    const el = h('p', { class: 'fin-saldo-valor contando' }, h('span', { class: 'fin-saldo-molde' }, final), correndo);
    const DURACAO = 1100, ATRASO = 150;
    let inicio = null;
    const passo = (agora) => {
        inicio ??= agora + ATRASO;
        const t = Math.min(1, Math.max(0, (agora - inicio) / DURACAO));
        const suave = 1 - (1 - t) ** 4; // começa rápido e assenta devagar
        correndo.textContent = t < 1 ? reais(Math.round(centavos * suave)) : final;
        if (t < 1) requestAnimationFrame(passo);
        else el.classList.remove('contando');
    };
    requestAnimationFrame(passo);
    return el;
}

// --- Contagens esperando ----------------------------------------------------
function blocoContagens(dados, recarregar, conta) {
    if (!dados.contagens.length) return null;
    return h('section', { class: 'fin-contagens', 'aria-label': 'Contagens' },
        dados.contagens.map((c) => {
            const total = c.dizimos_centavos + c.ofertas_centavos;
            const recusada = c.estado === 'recusada';
            const qr = c.modo === 'qr' && !recusada;
            const cancelar = dados.edita && !recusada ? h('button', { type: 'button', class: 'botao-texto' }, 'Desistir') : null;
            cancelar?.addEventListener('click', () => folhaCancelarContagem(c, recarregar));
            // QR fechado sem ninguém conferir: mostra de novo (gera um segredo novo)
            const mostrar = qr && dados.edita ? h('button', { type: 'button', class: 'botao-texto' }, 'Mostrar o QR') : null;
            mostrar?.addEventListener('click', () => comCarregando(mostrar, async () => {
                const { data: token, error } = await supabase.rpc('renovar_testemunha', { p_contagem: c.id });
                if (error) return avisar(mensagemDoBanco(error));
                folhaQR(c.id, token, dados, conta, recarregar);
            }));
            return h('div', { class: `fin-contagem${recusada ? ' recusada' : ''}` },
                h('span', { class: 'fin-contagem-icone', 'aria-hidden': 'true' }, icone(recusada ? 'fechar' : 'relogio', 'icone icone-p')),
                h('span', { class: 'fin-contagem-textos' },
                    h('span', { class: 'fin-contagem-titulo' }, `Contagem de ${dataCurta(c.data)} · ${reais(total)}`),
                    h('span', { class: 'fin-contagem-detalhe' }, recusada
                        ? `${nomeDe(c.conferente)} não confirmou: ${c.motivo}`
                        : qr ? 'Esperando a testemunha ler o QR' : `Esperando ${nomeDe(c.conferente)} conferir`)),
                h('span', { class: 'fin-contagem-acoes' }, mostrar, cancelar));
        }));
}

// --- Mês --------------------------------------------------------------------
// Na lista do mês, só os três números (D182): para onde foi e de onde veio,
// com a comparação com os meses anteriores, ficam no Resumo, sem repetir.
function blocoMes(dados, mes) {
    const { entradas, saidas, por_categoria: cats } = dados.resumo;
    const resultado = entradas - saidas;
    // Os números rolam como odômetro ao trocar de mês, no sentido da troca (D187)
    const rola = (texto, chave) => odometro(texto, { chave, ordem: mes });
    return h('section', { class: 'fin-resumo', 'aria-label': 'Resumo do mês' },
        h('dl', { class: 'fin-numeros' },
            h('div', { class: 'entrada' }, h('dt', null, 'Entrou'), h('dd', null, rola(`+ ${reais(entradas)}`, 'fin-mes-entrou'))),
            h('div', { class: 'saida' }, h('dt', null, 'Saiu'), h('dd', null, rola(`− ${reais(saidas)}`, 'fin-mes-saiu'))),
            h('div', { class: resultado >= 0 ? 'positivo' : 'negativo' }, h('dt', null, resultado >= 0 ? 'Sobrou' : 'Faltou'), h('dd', null, rola(reais(Math.abs(resultado)), 'fin-mes-sobrou')))),
        !cats.length && h('p', { class: 'fin-vazio' }, 'Nada lançado neste mês.'),
    );
}

// --- Lançamentos ------------------------------------------------------------
function blocoLancamentos(dados, abrir) {
    const ativos = dados.lancamentos.filter((l) => !l.cancelado_em);
    const cancelados = dados.lancamentos.filter((l) => l.cancelado_em);
    if (!dados.lancamentos.length) return null;
    const porDia = new Map();
    for (const l of ativos) {
        if (!porDia.has(l.data)) porDia.set(l.data, []);
        porDia.get(l.data).push(l);
    }
    const linha = (l) => {
        const cat = dados.categoriaPorId.get(l.categoria_id);
        const conta = dados.contaPorId.get(l.conta_id);
        const destino = dados.contaPorId.get(l.conta_destino_id);
        const titulo = l.tipo === 'transferencia' ? `${nomeConta(conta, dados.contas)} → ${nomeConta(destino, dados.contas)}` : (l.descricao || cat?.nome || 'Lançamento');
        // "Em espécie · Dinheiro" diria a mesma coisa duas vezes
        const forma = l.forma === 'dinheiro' && conta?.tipo === 'dinheiro' ? null : FORMAS[l.forma];
        const detalhe = l.tipo === 'transferencia'
            ? (l.descricao || 'Transferência entre contas')
            : [l.descricao ? cat?.nome : null, nomeConta(conta, dados.contas), forma].filter(Boolean).join(' · ');
        const sinal = l.tipo === 'entrada' ? '+' : l.tipo === 'saida' ? '−' : '';
        const b = h('button', { type: 'button', class: `fin-linha ${l.tipo}${l.cancelado_em ? ' cancelado' : ''}` },
            h('span', { class: 'fin-linha-icone', 'aria-hidden': 'true' }, l.tipo === 'entrada' ? '+' : l.tipo === 'saida' ? '−' : '⇄'),
            h('span', { class: 'fin-linha-textos' },
                h('span', { class: 'fin-linha-titulo' }, titulo),
                h('span', { class: 'fin-linha-detalhe' }, l.contagem_id ? `${detalhe} · ${l.contagem?.modo === 'sozinha' ? 'sem conferência' : 'contagem conferida'}` : detalhe)),
            h('span', { class: 'fin-linha-valor' }, `${sinal}${reais(l.valor_centavos)}`));
        b.addEventListener('click', () => abrir(l));
        return h('li', null, b);
    };
    return h('section', { class: 'fin-lancamentos', 'aria-label': 'Lançamentos do mês' },
        h('h3', { class: 'fin-sub' }, 'Lançamentos'),
        [...porDia.entries()].map(([dia, itens]) => h('div', { class: 'fin-dia' },
            h('h4', { class: 'fin-dia-nome' }, rotuloDia(dia)),
            h('ul', { class: 'fin-linhas' }, itens.map(linha)))),
        cancelados.length > 0 && h('details', { class: 'grupo-recolhido' },
            h('summary', null, `Cancelados (${cancelados.length})`),
            h('ul', { class: 'fin-linhas' }, cancelados.map(linha))),
    );
}

// --- Planilha do mês (CSV que abre no Excel e no Google Planilhas) ----------
// O nome do arquivo vem do mês dos próprios dados, não do título da tela
function baixarCSV(dados) {
    const { mes } = dados;
    const campo = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const linhas = [['Data', 'Tipo', 'Categoria', 'Conta', 'Destino', 'Valor', 'Forma', 'Descrição', 'Situação']];
    for (const l of [...dados.lancamentos].reverse()) {
        const valor = ((l.tipo === 'saida' ? -1 : 1) * l.valor_centavos / 100).toFixed(2).replace('.', ',');
        linhas.push([l.data.split('-').reverse().join('/'), { entrada: 'Entrada', saida: 'Saída', transferencia: 'Transferência' }[l.tipo],
            dados.categoriaPorId.get(l.categoria_id)?.nome, dados.contaPorId.get(l.conta_id)?.nome,
            dados.contaPorId.get(l.conta_destino_id)?.nome, valor, FORMAS[l.forma], l.descricao,
            l.cancelado_em ? `Cancelado: ${l.motivo_cancelamento}` : '']);
    }
    // ";" e BOM: é o que o Excel em português abre certo, com acento
    const csv = '﻿' + linhas.map((l) => l.map(campo).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: `financeiro-iejb-${mes.slice(0, 7)}.csv` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    avisar('Planilha baixada.');
}

function esqueleto() {
    return h('div', { class: 'fin-saldo esqueleto', 'aria-hidden': 'true' });
}

// O mês trocando: os três números e umas linhas, no lugar do mês velho
function esqueletoMes() {
    return h('div', { class: 'fin-mes-esqueleto esqueleto', 'aria-hidden': 'true' },
        h('span', { class: 'esq fin-mes-esq-numeros' }),
        [0, 1, 2].map(() => h('span', { class: 'esq fin-mes-esq-linha' })));
}
