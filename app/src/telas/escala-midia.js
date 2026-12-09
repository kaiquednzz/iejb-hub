// Escala do ministério de Mídia: duas funções fixas por culto.
import { h, icone, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp } from './moldura.js';
import { nomeCurto } from '../sessao.js';
import { hojeEmBrasilia, somarDias, formatarHorario, partesDaData, rotuloDoDia } from '../util/datas.js';
import { avisar, abrirFolha } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { botaoWhats, linkDoWhatsApp } from '../util/compartilhar.js';

const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const PAPEIS = [
    { chave: 'foto_video', nome: 'Foto e vídeo', detalhe: 'Registros do culto' },
    { chave: 'redes_sociais', nome: 'Redes sociais', detalhe: 'Stories e postagens' },
];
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
    let rodadaCultos = 0;

    const compartilharMes = h('a', { class: 'midia-compartilhar-mes', hidden: true, target: '_blank', rel: 'noopener noreferrer' },
        icone('whatsapp'), 'Compartilhar mês');
    const conteudo = h('main', { id: 'conteudo', class: 'app-conteudo midia-conteudo', 'aria-busy': 'true' },
        h('header', { class: 'midia-topo' },
            h('div', null, h('p', { class: 'casa-ministerio' }, 'Ministério de'),
                h('h1', { class: 'casa-nome' }, 'Mídia'),
                h('p', { class: 'subtitulo-tela' }, 'Duas pessoas, duas responsabilidades em cada culto.')),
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
        const b = h('button', { type: 'button', class: 'botao-icone', 'aria-label': delta < 0 ? 'Mês anterior' : 'Próximo mês' }, icone('seta'));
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
        membros = vinculos.map((v) => v.pessoa).sort((a, b) => nomePessoa(a).localeCompare(nomePessoa(b), 'pt-BR'));
        lidera = vinculos.some((v) => v.pessoa_id === conta.pessoa?.id && v.e_lider);
        const linkMontar = conteudo.querySelector('.midia-subnav a[href="#/midia/montar"]');
        if (linkMontar) linkMontar.hidden = !lidera;
        if (modo === 'montar' && !lidera) { location.hash = '#/midia/escala'; return; }
        await carregarCultos();
    }

    async function carregarCultos() {
        const minhaRodada = ++rodadaCultos;
        const [ano, numeroMes] = mes.split('-').map(Number);
        const inicio = mesISO(ano, numeroMes - 1);
        const fim = somarDias(mesISO(ano, numeroMes), -1);
        const lista = conteudo.querySelector('.midia-lista');
        lista.setAttribute('aria-busy', 'true');
        conteudo.querySelector('.midia-mes-titulo').textContent = `${MESES[numeroMes - 1]} de ${ano}`;
        const { data, error } = await supabase.from('culto')
            .select('id, nome, rotulo, data, horario, estado, escala ( id, ministerio_id, estado, escala_item ( id, pessoa_id, funcao_midia, pessoa:pessoa_id ( id, nome, apelido, foto ) ) )')
            .gte('data', inicio).lte('data', fim).order('data').order('horario');
        if (minhaRodada !== rodadaCultos) return;
        lista.removeAttribute('aria-busy');
        if (error) return falha(mensagemDoBanco(error));
        cultos = (data ?? []).filter((c) => c.estado === 'ativo');
        escalas = new Map(cultos.map((c) => [c.id,
            c.escala?.find((e) => e.ministerio_id === ministerio.id) ?? null]));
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
        const porPapel = new Map(itens.map((item) => [item.funcao_midia, item]));
        const data = partesDaData(culto.data);
        const card = h('article', { class: 'midia-culto', style: { '--i': Math.min(indice, 8) } },
            h('div', { class: 'midia-culto-cabecalho' },
                h('div', { class: 'mini-data' }, h('span', null, data.semana), h('strong', null, data.dia), h('span', null, data.mes)),
                h('div', { class: 'midia-culto-titulos' },
                    h('h2', null, culto.nome, culto.rotulo && h('span', { class: 'rotulo-culto' }, culto.rotulo)),
                    h('p', { class: 'cartao-quando' }, `${rotuloDoDia(culto.data)}, ${formatarHorario(culto.horario)}`)),
                h('span', { class: `estado-pill ${publicada ? 'estado-publicada' : 'estado-rascunho'}` },
                    publicada ? 'Publicada' : escala ? 'Em montagem' : 'Aguardando')),
            h('ul', { class: 'midia-papeis', 'aria-label': 'Responsáveis deste culto' },
                ...PAPEIS.map((papel) => {
                    const item = porPapel.get(papel.chave);
                    const pessoa = item?.pessoa ?? membros.find((p) => p.id === item?.pessoa_id);
                    return h('li', { class: 'midia-papel' },
                        h('span', { class: 'midia-papel-icone' }, icone(papel.chave === 'foto_video' ? 'imagem' : 'megafone')),
                        h('span', { class: 'midia-papel-info' },
                            h('strong', null, papel.nome),
                            h('small', null, papel.detalhe)),
                        h('span', { class: 'midia-papel-pessoa' }, pessoa ? nomePessoa(pessoa) : 'A definir'));
                })),
        );
        if (lidera && modo === 'montar') {
            const editar = h('button', { type: 'button', class: 'botao-secundario botao-largo midia-editar' },
                icone('pessoas'), escala ? 'Editar responsáveis' : 'Montar escala');
            editar.addEventListener('click', () => abrirEditor(culto, escala));
            card.append(editar);
        }
        if (publicada && itens.length) {
            card.append(botaoWhats({
                rotulo: `Compartilhar escala de ${culto.nome} no WhatsApp`,
                texto: () => textoWhats(culto, porPapel),
                classe: 'midia-whats',
            }));
        }
        return card;
    }

    function abrirEditor(culto, escala) {
        if (ocupado) return;
        ocupado = true;
        const atuais = new Map((escala?.escala_item ?? []).map((item) => [item.funcao_midia, item.pessoa_id]));
        const aviso = h('p', { class: 'campo-dica', role: 'status' },
            'Cada função precisa de uma pessoa diferente. As alterações são salvas juntas.');
        const campos = PAPEIS.map((papel) => {
            const select = h('select', { class: 'midia-selecao', 'aria-label': papel.nome });
            select.append(h('option', { value: '' }, 'Selecione uma pessoa'));
            for (const pessoa of membros) {
                select.append(h('option', { value: pessoa.id }, nomePessoa(pessoa)));
            }
            select.value = atuais.get(papel.chave) ?? '';
            select.addEventListener('change', () => {
                const outro = campos.find((campo) => campo.papel.chave !== papel.chave)?.select;
                if (select.value && select.value === outro?.value) {
                    outro.value = '';
                    aviso.textContent = 'A mesma pessoa não pode ocupar as duas funções. Escolha outra pessoa.';
                } else {
                    aviso.textContent = 'As duas funções precisam ter pessoas diferentes.';
                }
            });
            return { papel, select };
        });
        const listaCampos = h('div', { class: 'midia-editor-campos' }, ...campos.map(({ papel, select }) =>
            h('label', { class: 'midia-campo' },
                h('span', null, h('strong', null, papel.nome), h('small', null, papel.detalhe)),
                select)));
        const salvar = h('button', { type: 'button', class: 'botao-principal botao-largo' }, escala?.estado === 'publicada' ? 'Salvar alterações' : 'Salvar rascunho');
        const publicar = escala?.estado === 'publicada' ? null
            : h('button', { type: 'button', class: 'botao-secundario botao-largo' }, 'Publicar escala');
        const conteudoFolha = h('div', { class: 'form midia-editor' },
            h('p', { class: 'folha-texto' }, `${culto.nome} · ${rotuloDoDia(culto.data, true)}, ${formatarHorario(culto.horario)}`),
            h('p', { class: 'campo-dica' }, 'Defina quem cuida dos registros e quem faz a cobertura nas redes sociais.'),
            listaCampos, aviso, salvar, publicar);
        const folha = abrirFolha({ titulo: 'Responsáveis de Mídia', conteudo: conteudoFolha });
        ocupado = false;

        salvar.addEventListener('click', () => executar(false));
        publicar?.addEventListener('click', () => executar(true));

        async function executar(publicarAgora) {
            const fotoVideo = campos.find((c) => c.papel.chave === 'foto_video').select.value;
            const redesSociais = campos.find((c) => c.papel.chave === 'redes_sociais').select.value;
            if (!fotoVideo || !redesSociais) {
                aviso.textContent = 'Preencha as duas funções antes de salvar.';
                return;
            }
            if (fotoVideo === redesSociais) {
                aviso.textContent = 'Escolha duas pessoas diferentes para as duas funções.';
                return;
            }
            await comCarregando(publicarAgora ? publicar : salvar, async () => {
                const { error } = await supabase.rpc('definir_funcoes_midia_culto', {
                    p_culto: culto.id,
                    p_foto_video: fotoVideo,
                    p_redes_sociais: redesSociais,
                    p_publicar: publicarAgora,
                });
                if (error) { aviso.textContent = mensagemDoBanco(error); return; }
                folha.fechar();
                avisar(publicarAgora ? 'Escala publicada.' : 'Escala salva.');
                await carregarCultos();
            });
        }
    }

    function linhasDoCulto(culto, porPapel) {
        return PAPEIS.map((papel) => {
            const item = porPapel.get(papel.chave);
            const pessoa = item?.pessoa ?? membros.find((p) => p.id === item?.pessoa_id);
            return `• ${papel.nome}: ${pessoa ? nomePessoa(pessoa) : 'A definir'}`;
        });
    }

    function textoMes() {
        const [ano, numeroMes] = mes.split('-').map(Number);
        const linhas = [`*Escala de Mídia · ${MESES[numeroMes - 1]} de ${ano}*`];
        for (const culto of cultos) {
            const escala = escalas.get(culto.id);
            if (escala?.estado !== 'publicada') continue;
            const porPapel = new Map((escala.escala_item ?? []).map((item) => [item.funcao_midia, item]));
            linhas.push('', `*${rotuloDoDia(culto.data, true)} · ${culto.nome} · ${formatarHorario(culto.horario)}*`);
            linhas.push(...linhasDoCulto(culto, porPapel));
        }
        linhas.push('', '📲 Ver no IEJB Hub', `${location.origin}/#/midia/escala`);
        return linhas.join('\n');
    }

    function textoWhats(culto, porPapel) {
        return [
            `*Escala de Mídia · ${culto.nome}*`,
            `${rotuloDoDia(culto.data, true)} · ${formatarHorario(culto.horario)}`,
            '', ...linhasDoCulto(culto, porPapel),
            '', '📲 Ver no IEJB Hub', `${location.origin}/#/midia/escala`,
        ].join('\n');
    }

    function falha(texto) {
        compartilharMes.hidden = true;
        const lista = conteudo.querySelector('.midia-lista');
        lista.removeAttribute('aria-busy');
        lista.replaceChildren(h('div', { class: 'estado-vazio' }, h('p', null, texto),
            h('button', { type: 'button', class: 'botao-secundario', onclick: () => carregar() }, 'Tentar novamente')));
    }
}
