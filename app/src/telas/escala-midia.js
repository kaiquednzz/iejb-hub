// Escala de Mídia: mesma navegação semanal e os mesmos blocos da Escala do Louvor.
import { h, icone, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { cabecalhoApp, avatar } from './moldura.js';
import { hojeEmBrasilia, somarDias, formatarHorario, partesDaData, rotuloDoDia } from '../util/datas.js';
import { avisar, abrirFolha, confirmar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { botaoWhats, linkDoWhatsApp } from '../util/compartilhar.js';

const PAPEIS = [
    { chave: 'foto_video', nome: 'Foto e vídeo', detalhe: 'Registros do culto' },
    { chave: 'redes_sociais', nome: 'Redes sociais', detalhe: 'Stories e postagens' },
];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataMes = (data) => data.slice(0, 7);
const mesISO = (ano, mes) => String(ano) + '-' + String(mes + 1).padStart(2, '0') + '-01';
const nomePessoa = (p) => p?.apelido?.trim() || p?.nome?.trim()?.split(/\s+/)[0] || 'Pessoa';
const reduzirMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';

export function telaEscalaMidia(conta, modo = 'escala') {
    let ministerio = null;
    let membros = [];
    let cultos = [];
    let cultosDoMes = [];
    let escalas = new Map();
    let escalasDoMes = new Map();
    let mes = dataMes(hojeEmBrasilia());
    let lidera = false;
    let rodadaCultos = 0;

    const compartilharMes = h('a', {
        class: 'midia-compartilhar-mes',
        hidden: true,
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': 'Compartilhar escala de Mídia no WhatsApp',
    }, icone('whatsapp'), 'Compartilhar mês');

    const nav = criarNav();
    const tituloMes = h('h2', { class: 'mes-nome montar-mes-nome', 'aria-live': 'polite' });
    const anterior = h('button', { type: 'button', class: 'botao-icone mes-seta', 'aria-label': 'Mês anterior' }, icone('seta', 'icone seta-esquerda'));
    const proximo = h('button', { type: 'button', class: 'botao-icone mes-seta', 'aria-label': 'Próximo mês' }, icone('seta'));
    anterior.addEventListener('click', () => trocarMes(-1));
    proximo.addEventListener('click', () => trocarMes(1));
    const navegacaoMes = h('div', { class: 'mes-navegacao', hidden: modo !== 'montar' }, anterior, tituloMes, proximo);

    const resumo = h('p', { class: 'mes-resumo', 'aria-live': 'polite' });
    const lista = h('div', { class: 'lista-cultos', 'aria-busy': 'true' },
        h('div', { class: 'estado-vazio' },
            h('p', { class: 'estado-vazio-titulo' }, 'Carregando escala…'),
            h('p', { class: 'estado-vazio-texto' }, 'Buscando os cultos e os responsáveis de Mídia.')));
    const conteudo = h('main', { id: 'conteudo', class: 'app-conteudo', 'aria-busy': 'true' },
        nav,
        navegacaoMes,
        modo === 'montar' ? resumo : null,
        h('h2', { class: 'titulo-secao' }, modo === 'montar' ? 'Cultos do mês' : 'Próximos cultos'),
        lista);
    const tela = h('div', { class: 'tela tela-app tela-midia' },
        cabecalhoApp(conta, { modulo: 'Mídia' }),
        conteudo);

    carregar();
    return tela;

    function criarNav() {
        const linkEscala = h('a', {
            href: '#/midia/escala',
            'aria-current': modo === 'escala' ? 'page' : null,
        }, 'Escala');
        const linkMontar = h('a', {
            href: '#/midia/montar',
            'aria-current': modo === 'montar' ? 'page' : null,
            hidden: true,
        }, 'Montar');
        const acoes = h('div', { class: 'casa-acoes' }, compartilharMes);
        const cabecalho = h('div', { class: 'casa-topo' },
            h('div', { class: 'casa-linha' },
                h('div', null,
                    h('p', { class: 'casa-ministerio' }, 'Ministério de'),
                    h('h1', { class: 'casa-nome', tabindex: -1 }, 'Mídia',
                        h('span', { class: 'sr-only' }, ', ' + (modo === 'montar' ? 'Montar' : 'Escala')))),
                acoes),
            h('nav', { class: 'subnav', 'aria-label': 'Partes do ministério de Mídia' }, linkEscala, linkMontar));
        cabecalho.linkMontar = linkMontar;
        return cabecalho;
    }

    async function carregar() {
        conteudo.setAttribute('aria-busy', 'true');
        try {
            const { data: m, error } = await supabase.from('ministerio')
                .select('id, nome, ativo, membro_ministerio ( pessoa_id, e_lider, ativo, pessoa:pessoa_id ( id, nome, apelido, foto, ativa ) )')
                .eq('nome', 'Mídia').eq('ativo', true).maybeSingle();
            if (error) throw error;
            if (!m) throw new Error('O ministério de Mídia não está ativo ou não foi encontrado.');

            ministerio = m;
            const vinculos = Array.isArray(m.membro_ministerio) ? m.membro_ministerio : [];
            const ativos = vinculos.filter((v) => v?.ativo && v.pessoa?.ativa);
            membros = ativos.map((v) => v.pessoa)
                .sort((a, b) => nomePessoa(a).localeCompare(nomePessoa(b), 'pt-BR'));

            const meuVinculo = ativos.find((v) => v.pessoa_id === conta.pessoa?.id);
            lidera = Boolean(meuVinculo?.e_lider);

            // A autorização é conferida pelo vínculo atual do banco, não pela
            // cópia de permissões carregada quando a sessão foi aberta.
            if (!conta.e_administrador && !meuVinculo) {
                location.hash = '#/ministerios';
                return;
            }
            if (modo === 'montar' && !lidera) {
                location.hash = '#/midia/escala';
                return;
            }

            nav.linkMontar.hidden = !lidera;
            await carregarCultos();
        } catch (erro) {
            falha(erro, 'Não foi possível abrir o ministério de Mídia.');
        }
    }

    function intervaloAtual() {
        if (modo === 'montar') {
            const [ano, numeroMes] = mes.split('-').map(Number);
            const inicio = mesISO(ano, numeroMes - 1);
            const fim = new Date(Date.UTC(ano, numeroMes, 0, 12)).toISOString().slice(0, 10);
            return { inicio, fim };
        }
        const hoje = hojeEmBrasilia();
        return { inicio: hoje, fim: somarDias(hoje, 42) };
    }

    async function carregarCultos() {
        const minhaRodada = ++rodadaCultos;
        const { inicio, fim } = intervaloAtual();
        const [anoMes, numeroMes] = mes.split('-').map(Number);
        const inicioMes = mesISO(anoMes, numeroMes - 1);
        const fimMes = new Date(Date.UTC(anoMes, numeroMes, 0, 12)).toISOString().slice(0, 10);
        lista.setAttribute('aria-busy', 'true');
        conteudo.setAttribute('aria-busy', 'true');
        if (modo === 'montar') {
            tituloMes.textContent = MESES[numeroMes - 1].charAt(0).toUpperCase() + MESES[numeroMes - 1].slice(1) + ' de ' + anoMes;
        }
        try {
            const selecionar = () => supabase.from('culto')
                .select('id, nome, rotulo, data, horario, estado, escala ( id, ministerio_id, estado, escala_item ( id, pessoa_id, funcao_midia, pessoa:pessoa_id ( id, nome, apelido, foto ) ) )')
                .eq('tem_louvor', true);
            const consultaTela = selecionar().gte('data', inicio).lte('data', fim).order('data').order('horario');
            const consultaMes = modo === 'montar'
                ? null
                : selecionar().gte('data', inicioMes).lte('data', fimMes).order('data').order('horario');
            const [resTela, resMes] = await Promise.all([
                consultaTela,
                consultaMes ?? Promise.resolve(null),
            ]);
            if (minhaRodada !== rodadaCultos) return;
            if (resTela.error) throw resTela.error;
            if (resMes?.error) throw resMes.error;

            cultos = (resTela.data ?? []).filter((c) => c.estado === 'ativo');
            cultosDoMes = (resMes?.data ?? resTela.data ?? []).filter((c) => c.estado === 'ativo');
            escalas = new Map(cultos.map((c) => [
                c.id,
                c.escala?.find((e) => e.ministerio_id === ministerio.id) ?? null,
            ]));
            escalasDoMes = new Map(cultosDoMes.map((c) => [
                c.id,
                c.escala?.find((e) => e.ministerio_id === ministerio.id) ?? null,
            ]));
            const publicados = cultos.filter((c) => escalas.get(c.id)?.estado === 'publicada').length;
            const publicadosDoMes = cultosDoMes.filter((c) => escalasDoMes.get(c.id)?.estado === 'publicada').length;
            if (modo === 'montar') {
                resumo.textContent = cultos.length + (cultos.length === 1 ? ' culto' : ' cultos') +
                    ' · ' + publicados + (publicados === 1 ? ' escala publicada' : ' escalas publicadas');
            }
            compartilharMes.href = linkDoWhatsApp(textoMes());
            compartilharMes.hidden = publicadosDoMes === 0;
            lista.removeAttribute('aria-busy');
            conteudo.removeAttribute('aria-busy');
            desenhar();
        } catch (erro) {
            if (minhaRodada !== rodadaCultos) return;
            falha(erro, 'Não foi possível carregar os cultos.');
        }
    }

    function trocarMes(delta) {
        const [ano, numeroMes] = mes.split('-').map(Number);
        const data = new Date(Date.UTC(ano, numeroMes - 1 + delta, 1, 12));
        mes = data.getUTCFullYear() + '-' + String(data.getUTCMonth() + 1).padStart(2, '0');
        carregarCultos();
    }

    function desenhar() {
        if (!cultos.length) {
            lista.replaceChildren(h('div', { class: 'estado-vazio' },
                h('p', { class: 'estado-vazio-titulo' }, modo === 'montar' ? 'Nenhum culto neste mês.' : 'Nenhum culto nos próximos dias.'),
                h('p', { class: 'estado-vazio-texto' }, 'Quando o calendário de cultos for atualizado, ele aparecerá aqui.')));
            return;
        }
        const semanas = semanasDe(cultos);
        lista.replaceChildren(...semanas.map((semana, i) => semanaEmBlocos(semana, i, i === 0)));
    }

    function semanaEmBlocos(semana, indice, abrirPrimeiro) {
        const painelId = 'painel-midia-' + semana.domingo;
        const blocos = semana.cultos.map((culto) => blocoDoDia(culto, painelId));
        const detalhes = semana.cultos.map((culto, i) => {
            const cartao = cartaoCulto(culto, i);
            cartao.dataset.culto = culto.id;
            cartao.inert = true;
            return cartao;
        });
        const palco = h('div', { class: 'palco-semana' }, detalhes);
        const painel = h('div', { class: 'painel-semana', id: painelId },
            h('div', { class: 'painel-semana-dentro' }, palco));
        let escolhido = null;
        let ultimo = null;

        function escolher(id, manter = false) {
            const novo = escolhido === id && !manter ? null : id;
            const alturaAntes = escolhido ? palco.offsetHeight : 0;
            escolhido = novo;
            if (novo) ultimo = novo;
            for (const bloco of blocos) {
                const ativo = bloco.dataset.culto === escolhido;
                bloco.classList.toggle('sel', ativo);
                bloco.setAttribute('aria-expanded', String(ativo));
            }
            for (const detalhe of detalhes) {
                const ativo = detalhe.dataset.culto === escolhido;
                detalhe.classList.toggle('vis', ativo);
                detalhe.classList.toggle('no-fluxo', detalhe.dataset.culto === ultimo);
                detalhe.inert = !ativo;
            }
            painel.classList.toggle('aberto', Boolean(escolhido));
            if (alturaAntes && escolhido && !reduzirMovimento()) {
                const alturaDepois = palco.offsetHeight;
                if (alturaAntes !== alturaDepois) {
                    palco.animate([{ height: alturaAntes + 'px' }, { height: alturaDepois + 'px' }], {
                        duration: 480, easing: EASE_IOS,
                    });
                }
            }
        }

        blocos.forEach((bloco) => bloco.addEventListener('click', () => escolher(bloco.dataset.culto)));
        if (abrirPrimeiro) {
            const primeiro = semana.cultos.find((c) => c.estado !== 'cancelado') ?? semana.cultos[0];
            if (primeiro) escolher(primeiro.id);
        }

        return h('section', {
            class: 'semana-escala',
            style: { '--i': Math.min(indice, 6) },
            'aria-label': tituloDaSemana(semana),
        },
            h('header', { class: 'semana-escala-topo' },
                h('h2', { class: 'semana-escala-titulo' }, tituloDaSemana(semana)),
                h('span', { class: 'semana-escala-grupo' }, 'Mídia')),
            h('div', { class: 'dias-semana' }, blocos),
            painel);
    }

    function blocoDoDia(culto, painelId) {
        const escala = escalaVisivel(culto);
        const itens = escala?.escala_item ?? [];
        const meusItens = itens.filter((item) => item.pessoa_id === conta.pessoa?.id);
        const pessoas = PAPEIS.map((papel) => itens.find((item) => item.funcao_midia === papel.chave))
            .filter((item) => item?.pessoa);
        const status = escala?.estado === 'publicada' ? 'escala publicada'
            : escala?.estado === 'rascunho' ? 'rascunho' : 'sem responsáveis definidos';
        return h('button', {
            type: 'button',
            class: 'bloco-dia' + (meusItens.length ? ' comigo' : ''),
            'data-culto': culto.id,
            'aria-expanded': 'false',
            'aria-controls': painelId,
            'aria-label': [culto.nome, rotuloDoDia(culto.data), formatarHorario(culto.horario), status].join(', '),
        },
            h('span', { class: 'bloco-dia-semana' }, partesDaData(culto.data).semana),
            h('span', { class: 'bloco-dia-num' }, partesDaData(culto.data).dia),
            h('span', { class: 'bloco-dia-hora' }, formatarHorario(culto.horario)),
            pessoas.length ? h('span', { class: 'bloco-dia-rostos' }, pessoas.map((item) => avatar(item.pessoa))) : null,
            meusItens.length ? h('span', { class: 'bloco-dia-eu' }, 'Você') : null);
    }

    function cartaoCulto(culto, indice) {
        const escala = escalaVisivel(culto);
        const publicada = escala?.estado === 'publicada';
        const itens = escala?.escala_item ?? [];
        const porPapel = new Map(itens.map((item) => [item.funcao_midia, item]));
        const data = partesDaData(culto.data);
        const meuItem = itens.some((item) => item.pessoa_id === conta.pessoa?.id);
        const selo = publicada
            ? (meuItem ? h('span', { class: 'selo selo-voce' }, 'Você na escala') : null)
            : escala?.estado === 'rascunho' && lidera
                ? h('span', { class: 'selo selo-rascunho' }, 'Rascunho · só a liderança vê')
                : null;

        const listaPessoas = h('ul', { class: 'lista-pessoas midia-lista-pessoas', 'aria-label': 'Responsáveis de Mídia' },
            ...PAPEIS.map((papel) => {
                const item = porPapel.get(papel.chave);
                const pessoa = item?.pessoa ?? membros.find((p) => p.id === item?.pessoa_id);
                return h('li', { class: item?.pessoa_id === conta.pessoa?.id ? 'sou-eu' : null },
                    pessoa ? avatar(pessoa) : h('span', { class: 'pessoa-avatar', 'aria-hidden': 'true' }, '—'),
                    h('span', { class: 'pessoa-nome' }, pessoa ? nomePessoa(pessoa) : 'A definir'),
                    h('span', { class: 'pessoa-instrumento' }, papel.nome));
            }));

        const cartao = h('article', {
            class: 'cartao-culto' + (meuItem && publicada ? ' comigo' : ''),
            id: 'culto-midia-' + culto.id,
            style: { '--i': Math.min(indice, 8) },
            'aria-labelledby': 'titulo-midia-' + culto.id,
        },
            h('div', { class: 'cartao-topo' },
                h('div', { class: 'cartao-data', 'aria-hidden': 'true' },
                    h('span', { class: 'cartao-data-semana' }, data.semana),
                    h('span', { class: 'cartao-data-dia' }, data.dia),
                    h('span', { class: 'cartao-data-mes' }, data.mes)),
                h('div', { class: 'cartao-titulos' },
                    h('h3', { id: 'titulo-midia-' + culto.id }, culto.nome,
                        culto.rotulo && h('span', { class: 'rotulo-culto' }, culto.rotulo)),
                    h('p', { class: 'cartao-quando' }, icone('relogio', 'icone icone-p'),
                        rotuloDoDia(culto.data) + ', ' + formatarHorario(culto.horario)),
                    selo)),
            escala && (publicada || lidera) ? h('div', { class: 'cartao-escala' }, listaPessoas)
                : h('p', { class: 'cartao-vazio' }, 'Escala ainda não publicada.'));

        if (modo === 'montar' && lidera) {
            const editar = h('button', { type: 'button', class: 'botao-secundario botao-largo midia-editar' },
                icone('pessoas'), escala ? 'Editar responsáveis' : 'Montar escala');
            editar.addEventListener('click', () => abrirEditor(culto, escala));
            cartao.append(editar);
        }
        if (publicada) {
            cartao.append(botaoWhats({
                rotulo: 'Compartilhar escala de ' + culto.nome + ' no WhatsApp',
                texto: () => textoWhats(culto, porPapel),
                classe: 'midia-whats',
            }));
        }
        return cartao;
    }

    function escalaVisivel(culto, mapa = escalas) {
        const escala = mapa.get(culto.id);
        if (escala?.estado === 'rascunho' && !lidera) return null;
        return escala;
    }

    function abrirEditor(culto, escala) {
        const atuais = new Map((escala?.escala_item ?? []).map((item) => [item.funcao_midia, item.pessoa_id]));
        const aviso = h('p', { class: 'campo-dica', role: 'status' },
            'Cada função precisa de uma pessoa diferente. As alterações são salvas juntas.');
        const campos = PAPEIS.map((papel) => {
            const select = h('select', { class: 'midia-selecao', 'aria-label': papel.nome });
            select.append(h('option', { value: '' }, 'Selecione uma pessoa'));
            for (const pessoa of membros) select.append(h('option', { value: pessoa.id }, nomePessoa(pessoa)));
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
        const listaCampos = h('div', { class: 'midia-editor-campos' },
            ...campos.map(({ papel, select }) => h('label', { class: 'midia-campo' },
                h('span', null, h('strong', null, papel.nome), h('small', null, papel.detalhe)),
                select)));
        const salvar = h('button', { type: 'button', class: 'botao-principal botao-largo' },
            escala?.estado === 'publicada' ? 'Salvar alterações' : 'Salvar rascunho');
        const publicar = escala?.estado === 'publicada' ? null
            : h('button', { type: 'button', class: 'botao-secundario botao-largo' }, 'Publicar escala');
        const excluir = escala?.estado === 'rascunho'
            ? h('button', { type: 'button', class: 'botao-texto-perigo' }, 'Excluir escala')
            : null;
        const folha = abrirFolha({
            titulo: 'Responsáveis de Mídia',
            conteudo: h('div', { class: 'form midia-editor' },
                h('p', { class: 'folha-texto' }, culto.nome + ' · ' + rotuloDoDia(culto.data, true) + ', ' + formatarHorario(culto.horario)),
                h('p', { class: 'campo-dica' }, 'Defina quem cuida dos registros e quem faz a cobertura nas redes sociais.'),
                membros.length < 2 ? h('p', { class: 'aviso-form', role: 'alert' }, 'Cadastre pelo menos duas pessoas ativas no ministério para montar esta escala.') : null,
                listaCampos, aviso, salvar, publicar, excluir),
        });

        salvar.addEventListener('click', () => executar(false));
        publicar?.addEventListener('click', () => executar(true));
        excluir?.addEventListener('click', () => comCarregando(excluir, async () => {
            const ok = await confirmar({
                titulo: 'Excluir esta escala?',
                texto: 'Os responsáveis definidos neste rascunho serão removidos. O culto continua no calendário.',
                botao: 'Excluir escala',
                perigo: true,
            });
            if (!ok) return;
            const { error } = await supabase.from('escala').delete()
                .eq('id', escala.id)
                .eq('estado', 'rascunho');
            if (error) {
                aviso.textContent = mensagemDoBanco(error);
                return;
            }
            folha.fechar();
            avisar('Escala excluída.');
            await carregarCultos();
        }));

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
                try {
                    const { error } = await supabase.rpc('definir_funcoes_midia_culto', {
                        p_culto: culto.id,
                        p_foto_video: fotoVideo,
                        p_redes_sociais: redesSociais,
                        p_publicar: publicarAgora,
                    });
                    if (error) {
                        aviso.textContent = mensagemDoBanco(error);
                        return;
                    }
                    folha.fechar();
                    avisar(publicarAgora ? 'Escala publicada.' : 'Escala salva.');
                    await carregarCultos();
                } catch (erro) {
                    console.error('[Mídia] Falha ao salvar escala:', erro);
                    aviso.textContent = mensagemDoBanco(erro) || 'Não foi possível salvar. Tente novamente.';
                }
            });
        }
    }

    function textoMes() {
        const [ano, numeroMes] = mes.split('-').map(Number);
        const linhas = ['*Escala de Mídia · ' + MESES[numeroMes - 1] + ' de ' + ano + '*'];
        for (const culto of cultosDoMes) {
            const escala = escalaVisivel(culto, escalasDoMes);
            if (escala?.estado !== 'publicada') continue;
            const porPapel = new Map((escala.escala_item ?? []).map((item) => [item.funcao_midia, item]));
            linhas.push('', '*' + rotuloDoDia(culto.data, true) + ' · ' + culto.nome + ' · ' + formatarHorario(culto.horario) + '*');
            linhas.push(...linhasDoCulto(porPapel));
        }
        linhas.push('', '📲 Ver no IEJB Hub', location.origin + '/#/midia/escala');
        return linhas.join('\n');
    }

    function textoWhats(culto, porPapel) {
        return [
            '*Escala de Mídia · ' + culto.nome + '*',
            rotuloDoDia(culto.data, true) + ' · ' + formatarHorario(culto.horario),
            '',
            ...linhasDoCulto(porPapel),
            '',
            '📲 Ver no IEJB Hub',
            location.origin + '/#/midia/escala',
        ].join('\n');
    }

    function linhasDoCulto(porPapel) {
        return PAPEIS.map((papel) => {
            const item = porPapel.get(papel.chave);
            const pessoa = item?.pessoa ?? membros.find((p) => p.id === item?.pessoa_id);
            return '• ' + papel.nome + ': ' + (pessoa ? nomePessoa(pessoa) : 'A definir');
        });
    }

    function falha(erro, reserva) {
        console.error('[Mídia] Falha ao carregar:', erro);
        lista.removeAttribute('aria-busy');
        conteudo.removeAttribute('aria-busy');
        compartilharMes.hidden = true;
        const texto = erro?.message ? mensagemDoBanco(erro) : '';
        lista.replaceChildren(h('div', { class: 'estado-vazio' },
            h('p', { class: 'estado-vazio-titulo' }, reserva),
            h('p', { class: 'estado-vazio-texto' }, texto || 'Confira sua conexão e tente novamente.'),
            h('button', { type: 'button', class: 'botao-secundario' }, 'Tentar novamente')));
        lista.querySelector('button').addEventListener('click', () => comCarregando(lista.querySelector('button'), carregar));
    }
}

function semanasDe(cultos) {
    const semanas = [];
    for (const culto of cultos) {
        const dia = new Date(culto.data + 'T12:00:00Z').getUTCDay();
        const domingo = somarDias(culto.data, -dia);
        if (semanas.at(-1)?.domingo !== domingo) semanas.push({ domingo, cultos: [] });
        semanas.at(-1).cultos.push(culto);
    }
    return semanas;
}

const DIA_MES = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const diaMes = (data) => DIA_MES.format(new Date(data + 'T12:00:00Z')).replace('.', '').replace(' de ', ' ');

function tituloDaSemana(semana) {
    const hoje = hojeEmBrasilia();
    const fim = somarDias(semana.domingo, 6);
    if (hoje >= semana.domingo && hoje <= fim) return 'Esta semana';
    if (somarDias(hoje, 7) >= semana.domingo && somarDias(hoje, 7) <= fim) return 'Semana que vem';
    if (semana.domingo.slice(5, 7) === fim.slice(5, 7)) {
        return Number(semana.domingo.slice(8)) + ' a ' + diaMes(fim).replace(' ', ' de ');
    }
    return diaMes(semana.domingo) + ' a ' + diaMes(fim);
}
