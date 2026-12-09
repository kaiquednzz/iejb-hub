// Escala simples do ministério de Mídia: uma ou várias pessoas por culto.
import { h, icone, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { hojeEmBrasilia, somarDias, formatarHorario, partesDaData, rotuloDoDia } from '../util/datas.js';
import { avisar, abrirFolha } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { botaoWhats, linkDoWhatsApp } from '../util/compartilhar.js';

const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const dataMes = (data) => data.slice(0, 7);
const mesISO = (ano, mes) => `${ano}-${String(mes + 1).padStart(2, '0')}-01`;
const nomePessoa = (p) => nomeCurto(p, 'Pessoa');

export function telaEscalaMidia(conta, modo = 'escala') {
    let ministerio = null;
    let membros = [];
    let cultos = [];
    let escalas = new Map();
    let mes = dataMes(hojeEmBrasilia());
    let lidera = false;
    let ocupado = false;

    const compartilharMes = h('a', { class: 'midia-compartilhar-mes', hidden: true, target: '_blank', rel: 'noopener noreferrer' }, icone('whatsapp'), 'Compartilhar mês');
    const conteudo = h('main', { id: 'conteudo', class: 'app-conteudo midia-conteudo', 'aria-busy': 'true' },
        h('header', { class: 'midia-topo' },
            h('div', null, h('p', { class: 'casa-ministerio' }, 'Ministério de'),
                h('h1', { class: 'casa-nome' }, 'Mídia'),
                h('p', { class: 'subtitulo-tela' }, 'Quem está servindo em cada culto.')),
            h('nav', { class: 'subnav midia-subnav', 'aria-label': 'Partes da escala de Mídia' },
                h('a', { href: '#/midia/escala', 'aria-current': modo === 'escala' ? 'page' : null }, 'Escala'),
                liderNavLink()),
            h('div', { class: 'midia-acoes-topo' }, compartilharMes,
                h('a', { class: 'midia-voltar', href: '#/ministerios' }, 'Ministérios'))),
        h('div', { class: 'midia-mes' },
            botaoSeta(-1), h('div', { class: 'midia-mes-titulo', 'aria-live': 'polite' }, 'Carregando…'), botaoSeta(1)),
        h('div', { class: 'midia-resumo' }),
        h('section', { class: 'midia-lista', 'aria-label': 'Cultos do mês' },
            h('p', { class: 'ministerio-vazio' }, 'Carregando escala…')),
    );
    const tela = h('div', { class: 'tela tela-app tela-midia' }, cabecalhoApp(conta, { modulo: 'Mídia' }), conteudo);
    carregar();
    return tela;

    function botaoSeta(delta) {
        const b = h('button', { type: 'button', class: 'botao-icone', 'aria-label': delta < 0 ? 'Mês anterior' : 'Próximo mês' }, icone(delta < 0 ? 'seta' : 'seta'));
        if (delta < 0) b.classList.add('midia-seta-volta');
        b.addEventListener('click', () => {
            const [a, m] = mes.split('-').map(Number);
            const d = new Date(Date.UTC(a, m - 1 + delta, 1));
            mes = mesISO(d.getUTCFullYear(), d.getUTCMonth());
            carregarCultos();
        });
        return b;
    }

    function liderNavLink() {
        return h('a', { href: '#/midia/montar', 'aria-current': modo === 'montar' ? 'page' : null, hidden: !lidera }, 'Montar');
    }

    async function carregar() {
        const { data: m, error } = await supabase.from('ministerio')
            .select('id, nome, ativo, membro_ministerio ( pessoa_id, e_lider, ativo, pessoa:pessoa_id ( id, nome, apelido, foto, ativa ) )')
            .eq('nome', 'Mídia').eq('ativo', true).maybeSingle();
        if (error || !m) return falha('Não foi possível abrir o ministério de Mídia.');
        ministerio = m;
        const vinculos = (m.membro_ministerio ?? []).filter((v) => v.ativo && v.pessoa?.ativa);
        membros = vinculos.map((v) => v.pessoa).sort((a,b) => nomePessoa(a).localeCompare(nomePessoa(b), 'pt-BR'));
        lidera = vinculos.some((v) => v.pessoa_id === conta.pessoa?.id && v.e_lider);
        const linkMontar = conteudo.querySelector('.midia-subnav a[href="#/midia/montar"]');
        if (linkMontar) linkMontar.hidden = !lidera;
        if (modo === 'montar' && !lidera) { location.hash = '#/midia/escala'; return; }
        await carregarCultos();
    }

    async function carregarCultos() {
        const [ano, numeroMes] = mes.split('-').map(Number);
        const inicio = mesISO(ano, numeroMes - 1);
        const fim = somarDias(mesISO(ano, numeroMes), -1);
        const lista = conteudo.querySelector('.midia-lista');
        lista.setAttribute('aria-busy', 'true');
        conteudo.querySelector('.midia-mes-titulo').textContent = `${MESES[numeroMes - 1]} de ${ano}`;
        const { data, error } = await supabase.from('culto')
            .select('id, nome, rotulo, data, horario, estado, escala ( id, ministerio_id, estado, escala_item ( id, pessoa_id, pessoa:pessoa_id ( id, nome, apelido, foto ) ) )')
            .gte('data', inicio).lte('data', fim).order('data').order('horario');
        lista.removeAttribute('aria-busy');
        if (error) return falha(mensagemDoBanco(error));
        cultos = (data ?? []).filter((c) => c.estado === 'ativo');
        escalas = new Map(cultos.map((c) => [c.id, c.escala?.find((e) => e.ministerio_id === ministerio.id && e.estado === 'publicada')
            ?? (lidera ? c.escala?.find((e) => e.ministerio_id === ministerio.id) : null)]));
        conteudo.querySelector('.midia-resumo').textContent = cultos.length
            ? `${cultos.length} ${cultos.length === 1 ? 'culto' : 'cultos'} neste mês`
            : 'Nenhum culto ativo neste mês.';
        compartilharMes.href = linkDoWhatsApp(textoMes());
        compartilharMes.hidden = !cultos.some((c) => escalas.get(c.id)?.estado === 'publicada');
        desenhar();
    }

    function desenhar() {
        const lista = conteudo.querySelector('.midia-lista');
        if (!cultos.length) {
            lista.replaceChildren(h('div', { class: 'estado-vazio' },
                h('p', null, 'Nenhum culto neste mês.'),
                h('p', { class: 'campo-dica' }, 'Quando o calendário de cultos for atualizado, ele aparecerá aqui.')));
            return;
        }
        lista.replaceChildren(...cultos.map((culto, i) => cartaoCulto(culto, i)));
    }

    function cartaoCulto(culto, indice) {
        const escala = escalas.get(culto.id);
        const publicada = escala?.estado === 'publicada';
        const itens = escala?.escala_item ?? [];
        const selecionados = new Set(itens.map((i) => i.pessoa_id));
        const data = partesDaData(culto.data);
        const card = h('article', { class: 'midia-culto', style: { '--i': Math.min(indice, 8) } },
            h('div', { class: 'midia-culto-cabecalho' },
                h('div', { class: 'mini-data' }, h('span', null, data.semana), h('strong', null, data.dia), h('span', null, data.mes)),
                h('div', { class: 'midia-culto-titulos' },
                    h('h2', null, culto.nome, culto.rotulo && h('span', { class: 'rotulo-culto' }, culto.rotulo)),
                    h('p', { class: 'cartao-quando' }, `${rotuloDoDia(culto.data)}, ${formatarHorario(culto.horario)}`)),
                h('span', { class: `estado-pill ${publicada ? 'estado-publicada' : escala ? 'estado-rascunho' : 'estado-cancelado'}` }, publicada ? 'Publicada' : escala ? 'Rascunho' : 'Não montada')),
            h('div', { class: 'midia-pessoas' },
                itens.length ? h('ul', { class: 'midia-escalados' }, itens.map((item) => h('li', null,
                    h('span', { class: 'midia-ponto' }), nomePessoa(item.pessoa ?? membros.find((p) => p.id === item.pessoa_id) ?? {}))))
                    : h('p', { class: 'midia-vazio' }, publicada ? 'Ninguém escalado.' : lidera ? 'Ainda sem pessoas.' : 'A escala ainda não foi publicada.')),
        );
        if (lidera && modo === 'montar') {
            const editar = h('button', { type: 'button', class: 'botao-secundario botao-largo midia-editar' },
                icone('pessoas'), publicada ? 'Editar escala' : escala ? 'Continuar montagem' : 'Montar escala');
            editar.addEventListener('click', () => abrirEditor(culto, escala, selecionados));
            card.append(editar);
        } else if (publicada && itens.length) {
            card.append(botaoWhats({ rotulo: `Compartilhar escala de ${culto.nome} no WhatsApp`, texto: () => textoWhats(culto, itens), classe: 'midia-whats' }));
        }
        if (lidera && publicada && itens.length && modo === 'montar') {
            card.append(botaoWhats({ rotulo: `Compartilhar escala de ${culto.nome} no WhatsApp`, texto: () => textoWhats(culto, itens), classe: 'midia-whats' }));
        }
        return card;
    }

    async function abrirEditor(culto, escalaExistente, atuais) {
        if (ocupado) return;
        ocupado = true;
        let escala = escalaExistente;
        if (!escala) {
            const { data, error } = await supabase.from('escala')
                .insert({ culto_id: culto.id, ministerio_id: ministerio.id })
                .select('id, estado').single();
            if (error) { ocupado = false; return avisar(mensagemDoBanco(error)); }
            escala = { id: data.id, estado: data.estado, escala_item: [] };
        }

        const escolhidos = new Set(atuais);
        const aviso = h('p', { class: 'campo-dica', role: 'status' },
            'As alterações ficam restritas a este culto. A equipe recebe aviso quando uma escala publicada muda.');
        const opcoes = h('div', { class: 'midia-opcoes' }, membros.length
            ? membros.map((p) => {
                const linha = h('label', { class: 'midia-opcao' });
                const check = h('input', { type: 'checkbox', checked: escolhidos.has(p.id), value: p.id });
                check.addEventListener('change', () => check.checked ? escolhidos.add(p.id) : escolhidos.delete(p.id));
                linha.append(check, h('span', { class: 'midia-opcao-nome' }, nomePessoa(p)));
                return linha;
            })
            : [h('p', { class: 'ministerio-vazio' }, 'Não há integrantes ativos cadastrados.')]);
        const salvar = h('button', { type: 'button', class: 'botao-principal botao-largo' },
            escala.estado === 'publicada' ? 'Salvar alterações' : 'Salvar rascunho');
        const publicar = escala.estado === 'publicada' ? null
            : h('button', { type: 'button', class: 'botao-secundario botao-largo' }, 'Publicar escala');
        const conteudoFolha = h('div', { class: 'form midia-editor' },
            h('p', { class: 'folha-texto' }, `${culto.nome} · ${rotuloDoDia(culto.data)}, ${formatarHorario(culto.horario)}`),
            h('p', { class: 'campo-dica' }, 'Marque todas as pessoas que vão servir neste culto.'),
            opcoes, aviso, salvar, publicar);
        const folha = abrirFolha({ titulo: 'Escala de Mídia', conteudo: conteudoFolha });
        ocupado = false;
        salvar.addEventListener('click', () => executar(false));
        publicar?.addEventListener('click', () => executar(true));

        async function executar(publicarAgora) {
            await comCarregando(publicarAgora ? publicar : salvar, async () => {
                const { error } = await supabase.rpc('definir_pessoas_escala', {
                    p_escala: escala.id,
                    p_pessoas: [...escolhidos],
                    p_publicar: publicarAgora,
                });
                if (error) { aviso.textContent = mensagemDoBanco(error); return; }
                folha.fechar();
                avisar(publicarAgora ? 'Escala publicada.' : 'Escala salva.');
                await carregarCultos();
            });
        }
    }

    function textoMes() {
        const [ano, numeroMes] = mes.split('-').map(Number);
        const linhas = [`*Escala de Mídia · ${MESES[numeroMes - 1]} de ${ano}*`];
        for (const culto of cultos) {
            const escala = escalas.get(culto.id);
            if (escala?.estado !== 'publicada') continue;
            const pessoas = (escala.escala_item ?? []).map((item) =>
                nomePessoa(item.pessoa ?? membros.find((p) => p.id === item.pessoa_id) ?? {}));
            linhas.push('', `*${rotuloDoDia(culto.data, true)} · ${culto.nome} · ${formatarHorario(culto.horario)}*`);
            linhas.push(pessoas.length ? pessoas.map((n) => `• ${n}`).join('\n') : 'Sem pessoas escaladas.');
        }
        linhas.push('', '📲 Ver no IEJB Hub', `${location.origin}/#/midia/escala`);
        return linhas.join('\n');
    }

    function textoWhats(culto, itens) {
        const nomes = itens.map((i) => nomePessoa(i.pessoa ?? membros.find((p) => p.id === i.pessoa_id) ?? {}));
        return [
            `*Escala de Mídia · ${culto.nome}*`,
            `${rotuloDoDia(culto.data, true)} · ${formatarHorario(culto.horario)}`,
            '', '*Pessoas escaladas*', ...nomes.map((n) => `• ${n}`),
            '', '📲 Ver no IEJB Hub', `${location.origin}/#/midia/escala`,
        ].join('\n');
    }

    function falha(texto) {
        const lista = conteudo.querySelector('.midia-lista');
        lista.removeAttribute('aria-busy');
        lista.replaceChildren(h('div', { class: 'estado-vazio' }, h('p', null, texto),
            h('button', { type: 'button', class: 'botao-secundario', onclick: () => carregar() }, 'Tentar novamente')));
    }
}
