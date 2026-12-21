// Mural da igreja (D68): avisos, fotos do culto e uma palavra, no Início de
// todo mundo. Publica quem cuida da comunicação (pastor, Comunicação, admin);
// o resto da igreja vê, dá Amém ou coração e manda no WhatsApp.
//
// Por que sem comentários? Comentário pede moderação, e ninguém na igreja tem
// tempo (ou quer o papel) de moderar. Amém e coração dizem "vi e me importo"
// sem abrir espaço para discussão no app.
//
// As fotos ficam num bucket PRIVADO: o app pede links assinados (valem uma
// hora) em lote, um pedido só para o mural inteiro. Cada foto sobe em dois
// tamanhos: a miniatura (480 px, ~30 KB) é o que o Início carrega; a grande
// (1600 px) só baixa quando a pessoa abre o visor.
import { h, icone, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { abrirFolha, confirmar, avisar, anunciar } from '../util/folha.js';
import { crescerFoto, encolherFoto, comConfirmacao } from '../util/movimento.js';
import { ligarPrevia } from '../util/previa.js';
import { mensagemDoBanco } from '../util/erros.js';
import { hojeEmBrasilia, somarDias } from '../util/datas.js';
import { reduzirImagem, carregar } from '../util/foto.js';
import { recortarFoto } from '../util/recorte.js';
import { avatar, caixaDeAviso } from './moldura.js';
import { seloDoMural, preencherSelosDoMural } from '../util/colecao.js';
import { interruptor } from './equipe/pecas.js';
import { botaoWhats } from '../util/compartilhar.js';
import { nomeCurto, temCargo, ePastor } from '../sessao.js';

const PAGINA = 10;      // publicações por vez; a próxima vem ao chegar perto do fim (D112)
const MAX_FOTOS = 10;
const UMA_HORA = 3600;

const TIPOS = {
    aviso: 'Aviso',
    fotos: 'Fotos do culto',
    palavra: 'Palavra',
};

export const publicaNoMural = (conta) =>
    !!conta?.e_administrador || temCargo(conta, 'comunicacao') || ePastor(conta);

// Post de membro: "Foto · Culto da Família", "Foto" ou "Palavra"
const chapeu = (p) => (!p.de_membro ? TIPOS[p.tipo]
    : p.tipo === 'palavra' ? 'Palavra'
    : p.culto?.nome ? `Foto · ${p.culto.nome}` : 'Foto');
// Linha embaixo do nome, como o "local" do Instagram: só o que informa (o culto
// da foto). O tipo do post ("Aviso", "Palavra") já se vê pelo próprio post.
const local = (p) => (p.de_membro && p.tipo !== 'palavra' ? p.culto?.nome ?? null : null);

const miniatura = (nome) => nome.replace(/\.(webp|jpg)$/, '-mini.$1');

// --- O bloco do Início -------------------------------------------------------
export function blocoMural(conta, { aoCarregar } = {}) {
    const meuId = conta.pessoa?.id;
    // Post de membro que é meu (D70, D72): editar o texto e apagar.
    // Declarada aqui em cima: depois do return, uma const não chega a existir.
    const eMinha = (p) => p.de_membro && p.criado_por === meuId;
    const publica = publicaNoMural(conta);
    const lugar = h('section', { class: 'mural-secao', 'aria-labelledby': 'titulo-mural', hidden: !publica });
    const lista = h('ul', { class: 'mural-lista', id: 'lista-mural' });
    let publicacoes = [];
    let links = new Map(); // nome do arquivo → link assinado
    // Rolagem contínua (D112): o cursor é o criado_em do post mais antigo já
    // carregado (fora os fixados, que vêm todos de uma vez no topo).
    let antigo = null;     // criado_em do último post da lista
    let recentes = 0;      // quantos posts não fixados já vieram
    let fim = false;       // o banco não tem mais nada antes do cursor
    let buscando = false;
    const sentinela = h('div', { class: 'mural-sentinela', 'aria-hidden': 'true' });
    const rodape = h('div', { class: 'mural-rodape', 'aria-live': 'polite' });
    const olheiro = 'IntersectionObserver' in window
        ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) maisAntigos(); }, { rootMargin: '0px 0px 800px 0px' })
        : null;
    let espaco = null; // { pode, volta_em, culto_recente }: o membro compartilha 1 por semana (D72)
    const selecao = `id, tipo, titulo, texto, referencia, fotos, fixado_ate, criado_em, criado_por, de_membro, guardar,
                     culto:culto_id ( nome ),
                     autor:criado_por ( nome, apelido, foto ), mural_reacao ( pessoa_id, tipo, pessoa:pessoa_id ( nome, apelido, foto ) )`;
    const eFixado = (p) => p.fixado_ate && p.fixado_ate >= hojeEmBrasilia();

    carregar();
    return lugar;

    // Primeira página (e recarga depois de publicar ou editar: traz de novo
    // tudo o que já estava na tela, para a pessoa não perder onde estava).
    async function carregar() {
        const hoje = hojeEmBrasilia();
        const [ultimos, fixados, espaco_] = await Promise.all([
            supabase.from('mural_publicacao')
                .select(selecao)
                .order('criado_em', { ascending: false })
                .limit(Math.max(PAGINA, recentes)),
            // Busca todos os avisos ainda fixados à parte: um post antigo não
            // pode sumir só por estar longe na rolagem.
            supabase.from('mural_publicacao')
                .select(selecao)
                .gte('fixado_ate', hoje)
                .order('criado_em', { ascending: false }),
            supabase.rpc('posso_compartilhar'),
        ]);
        espaco = espaco_.data?.[0] ?? null;
        if (ultimos.error || fixados.error) {
            console.error(ultimos.error ?? fixados.error);
            return; // sem rede: o mural só não aparece (a escala continua)
        }
        fim = ultimos.data.length < Math.max(PAGINA, recentes);
        recentes = ultimos.data.length;
        guardarCursor(ultimos.data);
        const unicas = new Map([...fixados.data, ...ultimos.data].map((p) => [p.id, p]));
        publicacoes = [...unicas.values()].sort((a, b) => Number(eFixado(b)) - Number(eFixado(a))
            || b.criado_em.localeCompare(a.criado_em));
        await assinarFotos(publicacoes.flatMap((p) => p.fotos.map(miniatura)));
        desenhar();
        aoCarregar?.();
        focarLink();
    }

    function guardarCursor(pagina) {
        if (pagina.length) antigo = pagina[pagina.length - 1].criado_em;
    }

    // A próxima página, quando a pessoa chega perto do fim da lista. `ate`
    // (opcional) busca até essa data de uma vez: é o link do WhatsApp para um
    // post antigo, que precisa estar na tela para rolar até ele.
    async function maisAntigos({ ate } = {}) {
        if (buscando || fim || !antigo) return;
        buscando = true;
        rodape.replaceChildren(h('div', { class: 'mural-carregando', 'aria-hidden': 'true' }, h('span'), h('span'), h('span')));
        let busca = supabase.from('mural_publicacao')
            .select(selecao)
            .lt('criado_em', antigo)
            .order('criado_em', { ascending: false });
        busca = ate ? busca.gte('criado_em', ate) : busca.limit(PAGINA);
        const { data, error } = await busca;
        buscando = false;
        if (error) {
            console.error(error);
            const tentar = h('button', { type: 'button', class: 'botao-texto mural-tentar' }, 'Tentar de novo');
            tentar.addEventListener('click', () => maisAntigos());
            rodape.replaceChildren(h('p', { class: 'mural-fim' }, 'Não foi possível carregar mais agora.'), tentar);
            return;
        }
        if (!ate && data.length < PAGINA) fim = true;
        guardarCursor(data);
        const ja = new Set(publicacoes.map((p) => p.id));
        const novas = data.filter((p) => !ja.has(p.id)); // um fixado já está no topo
        recentes += data.length;
        await assinarFotos(novas.flatMap((p) => p.fotos.map(miniatura)));
        publicacoes.push(...novas);
        lista.append(...novas.map((p, i) => h('li', { style: { '--i': Math.min(i, 5) } }, cartao(p))));
        preencherSelosDoMural(lista);
        atualizarRodape();
        if (novas.length && !ate) anunciar(`Mais ${novas.length} publicações no mural`);
    }

    // No fim de tudo, uma linha discreta; enquanto houver mais, a sentinela
    // (invisível) fica de olho no fim da lista.
    function atualizarRodape() {
        olheiro?.disconnect();
        if (fim) {
            rodape.replaceChildren(publicacoes.length > PAGINA ? h('p', { class: 'mural-fim' }, 'Isso é tudo do mural.') : '');
            return;
        }
        if (olheiro) {
            rodape.replaceChildren(sentinela);
            olheiro.observe(sentinela);
        } else {
            // Navegador sem IntersectionObserver: volta o botão
            const mais = h('button', { type: 'button', class: 'botao-texto mural-mais' }, 'Ver mais');
            mais.addEventListener('click', () => maisAntigos());
            rodape.replaceChildren(mais);
        }
    }

    async function assinarFotos(nomes) {
        const faltam = nomes.filter((n) => !links.has(n));
        if (!faltam.length) return;
        const { data } = await supabase.storage.from('mural').createSignedUrls(faltam, UMA_HORA);
        for (const l of data ?? []) if (l.signedUrl) links.set(l.path, l.signedUrl);
    }

    function desenhar() {
        const possoCompartilhar = !publica && !!meuId && !!espaco?.pode;
        if (!publicacoes.length && !publica && !possoCompartilhar) { lugar.hidden = true; return; }
        const cabeca = h('div', { class: 'rotulo-secao-linha' },
            h('h2', { id: 'titulo-mural', class: 'rotulo-secao' }, 'Mural'));
        const escrever = publica || possoCompartilhar ? barraDeEscrever(possoCompartilhar ? espaco.culto_recente : null) : null;
        const itens = publicacoes.map((p, i) => h('li', { style: { '--i': Math.min(i, 5) } }, cartao(p)));
        lista.replaceChildren(...itens);

        const partes = [cabeca];
        if (escrever) partes.push(escrever);
        if (!publicacoes.length && !escrever) {
            partes.push(h('p', { class: 'mural-vazio' }, publica ? 'Nada publicado ainda. O primeiro aviso aparece aqui para a igreja toda.' : 'Nada no mural ainda.'));
        } else if (publicacoes.length) {
            partes.push(lista, rodape);
        }
        lugar.replaceChildren(...partes);
        lugar.hidden = false;
        if (publicacoes.length) atualizarRodape();
        preencherSelosDoMural(lugar);
    }

    // --- Barra de escrever (D171) -------------------------------------------
    // Como no Facebook: a sua foto e um campo "de mentira" no topo do mural, que
    // abre o formulário de sempre. Quem publica (D70) vê sempre; o membro, só
    // enquanto pode compartilhar na semana (D72). Nas 48h depois de um culto o
    // texto convida para a foto daquele culto.
    function barraDeEscrever(cultoRecente) {
        const membro = !publica;
        const texto = !membro ? 'Escreva um aviso para a igreja'
            : cultoRecente ? `Foi no ${cultoRecente}?` : 'Compartilhe uma foto ou palavra';
        const eu = conta.pessoa ?? { nome: conta.nome_informado };
        const b = h('button', {
            type: 'button', class: 'mural-publicar',
            'aria-label': `${texto}${membro && cultoRecente ? '. Compartilhe uma foto ou uma palavra' : ''}`,
        },
            avatar(eu, 'pessoa-avatar mural-publicar-foto'), ' ',
            h('span', { class: 'mural-publicar-campo', 'aria-hidden': 'true' }, texto),
            h('span', { class: 'mural-publicar-icone', 'aria-hidden': 'true' }, icone('imagem')));
        b.addEventListener('click', () => folhaNovaPublicacao({ conta, membro, aoPublicar: carregar }));
        return b;
    }

    // --- Um cartão -----------------------------------------------------------
    function cartao(p) {
        const fixado = p.fixado_ate && p.fixado_ate >= hojeEmBrasilia();
        const corpo = [];
        if (p.tipo === 'palavra') {
            // Texto de post comum, sem aspas nem caixa (D154): a referência vem embaixo
            corpo.push(textoComLerMais(p.texto), p.referencia && h('cite', { class: 'mural-referencia' }, p.referencia));
            if (p.titulo) corpo.unshift(h('h3', { class: 'mural-titulo' }, p.titulo));
        } else if (p.tipo !== 'fotos') {
            if (p.titulo) corpo.push(h('h3', { class: 'mural-titulo' }, p.titulo));
            if (p.texto) corpo.push(textoComLerMais(p.texto));
        }

        // Como num feed (proposta de 30/11): quem publicou vem em cima, as
        // reações viram uma fileira de ícones e, nas fotos, a legenda fica
        // embaixo das reações, com o nome em negrito.
        const nomeDoAutor = p.autor ? nomeCurto(p.autor) : 'IEJB';
        const fotos = p.tipo === 'fotos';
        const amem = botaoReacao(p, 'amem');
        const legenda = fotos && (p.titulo || p.texto) ? h('div', { class: 'mural-legenda' },
            p.titulo && h('h3', { class: 'mural-titulo' }, p.titulo),
            p.texto && textoComLerMais(p.texto, p.titulo ? null : nomeDoAutor)) : null;

        const artigo = h('article', { class: `mural-cartao tipo-${p.tipo}${fixado ? ' fixado' : ''}`, id: `mural-${p.id}`, tabindex: -1 },
            h('header', { class: 'mural-topo' },
                // Foto e nome de quem postou abrem o perfil (D157)
                p.criado_por
                    ? h('a', { href: `#/pessoa/${p.criado_por}`, tabindex: -1, 'aria-hidden': 'true', class: 'mural-autor-link' }, avatar(p.autor, 'pessoa-avatar mural-autor-foto'))
                    : avatar(p.autor, 'pessoa-avatar mural-autor-foto'),
                h('span', { class: 'mural-autor-textos' },
                    h('span', { class: 'mural-autor-linha' },
                        p.criado_por
                            ? h('a', { class: 'mural-autor-nome', href: `#/pessoa/${p.criado_por}` }, nomeDoAutor)
                            : h('span', { class: 'mural-autor-nome' }, nomeDoAutor),
                        p.criado_por && seloDoMural(p.criado_por), // o selo mais alto de quem postou (D174)
                        h('span', { class: 'mural-ponto', 'aria-hidden': 'true' }, '·'),
                        h('time', { class: 'mural-quando', datetime: p.criado_em }, quandoFoi(p.criado_em))),
                    (fixado || local(p)) && h('span', { class: 'mural-sobre' },
                        fixado && h('span', { class: 'mural-fixado' }, icone('pino', 'icone'), 'Fixado'),
                        fixado && local(p) && h('span', { class: 'mural-ponto', 'aria-hidden': 'true' }, '·'),
                        local(p) && h('span', { class: 'mural-chapeu' }, local(p)))),
                (publica || eMinha(p)) && botaoOpcoes(p)),
            fotos && carrossel(p, amem),
            corpo,
            h('div', { class: 'mural-acoes' },
                amem,
                botaoReacao(p, 'coracao'),
                botaoWhats({ rotulo: 'Mandar no WhatsApp', texto: () => textoDaPublicacao(p), classe: 'mural-whats' })),
            quemReagiu(p),
            legenda);
        // Segurar o post abre a prévia com as ações dele (D187)
        ligarPrevia(artigo, () => {
            const copia = artigo.cloneNode(true);
            copia.querySelectorAll('.mural-acoes, .mural-quem, .mural-opcoes, .mural-ler').forEach((n) => n.remove());
            const opcoes = artigo.querySelector('.mural-opcoes');
            // As fotos passam de lado na prévia, a partir da que estava na tela
            const aoMostrar = (c) => {
                const trilho = c.querySelector('.mural-trilho');
                const daTela = artigo.querySelector('.mural-trilho');
                if (!trilho || !daTela) return;
                trilho.scrollLeft = daTela.scrollLeft;
                const contador = c.querySelector('.mural-contador');
                const pontos = c.querySelectorAll('.mural-pontos > span');
                trilho.addEventListener('scroll', () => {
                    const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
                    if (contador) contador.textContent = `${i + 1}/${pontos.length || 1}`;
                    pontos.forEach((ponto, j) => ponto.classList.toggle('ativo', j === i));
                }, { passive: true });
            };
            return { conteudo: copia, aoMostrar, acoes: [
                { rotulo: 'Amém', icone: 'maos', alvo: artigo.querySelector('.reacao-amem') },
                { rotulo: 'Amei', icone: 'coracao', alvo: artigo.querySelector('.reacao-coracao') },
                { rotulo: 'Mandar no WhatsApp', icone: 'whatsapp', alvo: artigo.querySelector('.mural-whats') },
                opcoes && { rotulo: 'Opções da publicação', icone: 'reticencias', alvo: opcoes },
            ] };
        });
        return artigo;
    }

    // Fotos como no Instagram (D110): uma por vez, na largura toda, passando
    // para o lado com o dedo (scroll-snap, a rolagem nativa do navegador, sem
    // biblioteca). Pontinhos e "1/4" dizem quantas são.
    //
    // A proporção vem da primeira foto (entre 4:5 em pé e 1,91:1 deitada).
    // Nenhuma foto é cortada: a que tem outro formato aparece inteira, com
    // faixa nas bordas (object-fit: contain).
    //
    // Nitidez sem pesar: entra a miniatura (480 px, já baixada com o mural) e,
    // quando a foto aparece de verdade na tela, a grande é pedida e trocada
    // por cima assim que chega. Quem só passa rolando não baixa as grandes.
    //
    // Toque duplo na foto = Amém, como o "curtir" das redes. Por isso o toque
    // simples espera um instante (260 ms) antes de abrir o visor: se vier um
    // segundo toque nesse tempo, é Amém. O botão Amém continua embaixo, para
    // quem não conhece o gesto.
    function carrossel(p, amem) {
        const total = p.fotos.length;
        let espera = null;
        let atual = 0;
        const trilho = h('div', { class: 'mural-trilho', tabindex: total > 1 ? 0 : null, 'aria-label': total > 1 ? `${total} fotos. Arraste para o lado para ver as outras.` : null });
        const contador = total > 1 ? h('span', { class: 'mural-contador', 'aria-hidden': 'true' }, `1/${total}`) : null;
        const pontos = total > 1 ? h('span', { class: 'mural-pontos', 'aria-hidden': 'true' }, p.fotos.map((_, i) => h('span', { class: i === 0 ? 'ativo' : null }))) : null;
        const caixa = h('div', { class: 'mural-fotos' }, trilho, contador);

        const amemNaFoto = () => {
            if (amem.getAttribute('aria-pressed') !== 'true') amem.click();
            caixa.querySelector('.mural-amem-pop')?.remove();
            const pop = h('span', { class: 'mural-amem-pop', 'aria-hidden': 'true' }, icone('maos', 'icone'));
            pop.addEventListener('animationend', () => pop.remove());
            caixa.append(pop);
        };

        trilho.append(...p.fotos.map((nome, i) => {
            const url = links.get(miniatura(nome));
            const b = h('button', { type: 'button', class: 'mural-foto', 'aria-label': `Abrir foto ${i + 1} de ${total}` },
                url && h('img', { src: url, alt: '', loading: i === 0 ? 'eager' : 'lazy', decoding: 'async' }));
            const img = b.querySelector('img');
            img?.addEventListener('load', () => {
                b.classList.add('carregou');
                if (i === 0 && img.naturalWidth && !caixa.style.aspectRatio) {
                    const r = Math.min(1.91, Math.max(0.8, img.naturalWidth / img.naturalHeight));
                    caixa.style.aspectRatio = String(r);
                }
            }, { once: true });
            b.addEventListener('click', () => {
                if (espera) { clearTimeout(espera); espera = null; amemNaFoto(); return; }
                espera = setTimeout(() => { espera = null; abrirVisor(p, i, b); }, 260);
            });
            return b;
        }));

        if (total > 1) {
            trilho.addEventListener('scroll', () => {
                const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
                if (i === atual || i < 0 || i >= total) return;
                atual = i;
                contador.textContent = `${i + 1}/${total}`;
                [...pontos.children].forEach((ponto, j) => ponto.classList.toggle('ativo', j === i));
            }, { passive: true });
        }
        nitidez(p, trilho);
        return [caixa, pontos];
    }

    // Troca a miniatura pela foto grande quando ela aparece na tela
    function nitidez(p, trilho) {
        if (!('IntersectionObserver' in window)) return;
        const olhar = new IntersectionObserver((vistas) => {
            for (const v of vistas) {
                if (!v.isIntersecting) continue;
                olhar.unobserve(v.target);
                const i = [...trilho.children].indexOf(v.target);
                trocarPelaGrande(p, i, v.target);
            }
        }, { threshold: 0.6 });
        [...trilho.children].forEach((foto) => olhar.observe(foto));
    }

    async function trocarPelaGrande(p, i, botao) {
        await assinarFotos(p.fotos); // um pedido para as fotos do post inteiro
        const grande = links.get(p.fotos[i]);
        const img = botao.querySelector('img');
        if (!grande || !img) return;
        const nova = new Image();
        nova.decoding = 'async';
        nova.src = grande;
        try { await nova.decode(); } catch { return; } // sem rede: fica a miniatura
        // A grande entra POR CIMA da miniatura, já decodificada. Trocar o src
        // da mesma imagem fazia o Safari pintar um quadro vazio (a piscada).
        nova.alt = '';
        nova.className = 'mural-foto-grande';
        botao.classList.add('carregou');
        botao.append(nova);
    }

    // --- Amém e coração ------------------------------------------------------
    function botaoReacao(p, tipo) {
        const minha = () => p.mural_reacao.some((r) => r.pessoa_id === meuId && r.tipo === tipo);
        const total = () => p.mural_reacao.filter((r) => r.tipo === tipo).length;
        const nome = tipo === 'amem' ? 'Amém' : 'Coração';
        const numero = h('span', { class: 'reacao-n' });
        const b = h('button', { type: 'button', class: `reacao reacao-${tipo}` },
            tipo === 'amem'
                ? [icone('maos', 'icone reacao-maos'), h('span', { class: 'reacao-amem-texto' }, 'Amém')]
                : icone('coracao', 'icone reacao-coracao'),
            numero);
        function pintar() {
            b.setAttribute('aria-pressed', String(minha()));
            b.setAttribute('aria-label', `${nome}${total() ? `, ${total()}` : ''}`);
            numero.textContent = total() || '';
        }
        pintar();
        b.addEventListener('click', async () => {
            if (!meuId || b.dataset.ocupado) return;
            b.dataset.ocupado = '1';
            const dar = !minha();
            // Otimista: muda na hora (o toque responde) e desfaz se o banco recusar
            if (dar) p.mural_reacao.push({ pessoa_id: meuId, tipo, pessoa: conta.pessoa });
            else p.mural_reacao = p.mural_reacao.filter((r) => !(r.pessoa_id === meuId && r.tipo === tipo));
            pintar();
            p.aoMudarReacao?.();
            if (dar) {
                b.classList.remove('reagiu');
                void b.offsetWidth; // reinicia o "pulo"
                b.classList.add('reagiu');
                navigator.vibrate?.(8);
            }
            const { error } = dar
                ? await supabase.from('mural_reacao').insert({ publicacao_id: p.id, tipo })
                : await supabase.from('mural_reacao').delete().match({ publicacao_id: p.id, pessoa_id: meuId, tipo });
            delete b.dataset.ocupado;
            if (error) {
                if (dar) p.mural_reacao = p.mural_reacao.filter((r) => !(r.pessoa_id === meuId && r.tipo === tipo));
                else p.mural_reacao.push({ pessoa_id: meuId, tipo, pessoa: conta.pessoa });
                pintar();
                p.aoMudarReacao?.();
                avisar('Algo deu errado. Confira a internet.');
            }
        });
        return b;
    }

    // --- Quem reagiu -----------------------------------------------------------
    // "Bia, João e mais 3": os rostos e os nomes de quem deu Amém ou coração.
    // Tocando, abre a lista completa, separada por reação. Eu primeiro ("Você").
    function quemReagiu(p) {
        const linha = h('button', { type: 'button', class: 'mural-quem', hidden: true });
        p.aoMudarReacao = () => {
            const pessoas = pessoasQueReagiram(p);
            linha.hidden = pessoas.length === 0;
            if (!pessoas.length) return;
            const nomes = pessoas.map((x) => (x.id === meuId ? 'Você' : nomeCurto(x)));
            const texto = nomes.length <= 2 ? juntarNomes(nomes) : `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`;
            linha.replaceChildren(
                h('span', { class: 'mural-quem-rostos', 'aria-hidden': 'true' }, pessoas.slice(0, 3).map((x) => avatar(x, 'pessoa-avatar mural-quem-rosto'))),
                h('span', { class: 'mural-quem-texto' }, texto));
            linha.setAttribute('aria-label', `Quem reagiu: ${texto}. Ver todos`);
        };
        p.aoMudarReacao();
        linha.addEventListener('click', () => folhaQuemReagiu(p));
        return linha;
    }

    // Cada pessoa uma vez (quem deu Amém e coração conta uma vez), eu primeiro
    function pessoasQueReagiram(p, tipo = null) {
        const vistos = new Map();
        for (const r of p.mural_reacao) {
            if (tipo && r.tipo !== tipo) continue;
            if (!vistos.has(r.pessoa_id)) vistos.set(r.pessoa_id, { id: r.pessoa_id, ...(r.pessoa ?? { nome: 'Alguém' }) });
        }
        return [...vistos.values()].sort((a, b) => (b.id === meuId) - (a.id === meuId));
    }

    function folhaQuemReagiu(p) {
        const grupo = (tipo, titulo) => {
            const pessoas = pessoasQueReagiram(p, tipo);
            if (!pessoas.length) return null;
            return h('section', { class: 'reagiram-grupo' },
                h('h3', { class: 'reagiram-titulo' },
                    tipo === 'amem' ? h('span', { class: 'reagiram-amem' }, 'Amém') : icone('coracao', 'icone reagiram-coracao'),
                    h('span', { class: 'reagiram-n' }, String(pessoas.length)), h('span', { class: 'sr-only' }, titulo)),
                // Cada pessoa abre o perfil dela (D157); a folha fecha antes
                h('ul', { class: 'reagiram-lista' }, pessoas.map((x) => h('li', null,
                    h('a', { class: 'reagiram-pessoa', href: `#/pessoa/${x.id}`, onclick: () => folha.fechar() },
                        avatar(x, 'pessoa-avatar'), h('span', null, x.id === meuId ? 'Você' : nomeCurto(x)))))));
        };
        const folha = abrirFolha({
            titulo: 'Quem reagiu',
            conteudo: h('div', { class: 'reagiram' }, [grupo('amem', 'deram Amém'), grupo('coracao', 'deram coração')].filter(Boolean)),
        });
    }

    // --- Opções de quem publica ---------------------------------------------
    function botaoOpcoes(p) {
        const b = h('button', { type: 'button', class: 'botao-icone mural-opcoes', 'aria-label': 'Opções da publicação' }, icone('reticencias'));
        b.addEventListener('click', () => folhaOpcoes(p));
        return b;
    }

    function folhaOpcoes(p) {
        const hoje = hojeEmBrasilia();
        const fixado = p.fixado_ate && p.fixado_ate >= hoje;
        const aviso = caixaDeAviso();
        const data = h('input', { type: 'date', id: 'mural-fixar-ate', min: hoje, value: p.fixado_ate && p.fixado_ate >= hoje ? p.fixado_ate : somarDias(hoje, 7) });
        const fixar = h('button', { type: 'button', class: 'botao-principal botao-largo' }, icone('pino', 'icone icone-p'), fixado ? 'Mudar a data' : 'Fixar no topo');
        // null (e não false) quando não tem: false?.addEventListener quebra
        const soltar = fixado ? h('button', { type: 'button', class: 'botao-secundario botao-largo' }, 'Soltar do topo') : null;
        const editar = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, p.de_membro && p.tipo === 'fotos' ? 'Editar a legenda' : 'Editar o texto');
        const apagar = h('button', { type: 'button', class: 'botao-perigo botao-largo' }, icone('lixeira', 'icone icone-p'), 'Apagar');
        const guardar = publica && p.de_membro ? h('button', { type: 'button', class: 'botao-secundario botao-largo' },
            p.guardar ? 'Deixar sumir em 90 dias' : 'Guardar') : null;

        const folha = abrirFolha({
            titulo: p.de_membro ? chapeu(p) : (p.titulo || TIPOS[p.tipo]),
            conteudo: h('div', { class: 'form' },
                editar,
                publica && [
                    h('hr', { class: 'mural-separador' }),
                    h('div', { class: 'campo' },
                        h('label', { for: 'mural-fixar-ate' }, 'Fica no topo até'),
                        data),
                    fixar, soltar],
                guardar && [guardar, h('p', { class: 'campo-dica' },
                    p.guardar ? 'Fica para sempre no mural.' : 'Posts de membros somem em 90 dias. Guardados ficam.')],
                aviso.elemento,
                h('hr', { class: 'mural-separador' }),
                apagar),
        });
        guardar?.addEventListener('click', () => comCarregando(guardar, async () => {
            if (await mudar({ guardar: !p.guardar })) { folha.fechar(); avisar(p.guardar ? 'Vai sumir em 90 dias.' : 'Guardado.'); }
        }));

        fixar.addEventListener('click', () => comCarregando(fixar, async () => {
            if (!data.value || data.value < hoje) return aviso.mostrar('Escolha um dia de hoje em diante.');
            if (await mudar({ fixado_ate: data.value })) { folha.fechar(); avisar('Fixado no topo.'); }
        }));
        soltar?.addEventListener('click', () => comCarregando(soltar, async () => {
            if (await mudar({ fixado_ate: null })) { folha.fechar(); avisar('Saiu do topo.'); }
        }));
        editar.addEventListener('click', () => { folha.fechar(); folhaEditar(p); });
        apagar.addEventListener('click', async () => {
            folha.fechar();
            const ok = await confirmar({
                titulo: 'Apagar do mural?',
                texto: 'Some para a igreja toda, com as fotos e as reações. Isso não pode ser desfeito.',
                botao: 'Apagar', perigo: true,
            });
            if (!ok) return;
            const { error } = await supabase.from('mural_publicacao').delete().eq('id', p.id);
            if (error) return avisar(mensagemDoBanco(error));
            if (p.fotos.length) supabase.storage.from('mural').remove([...p.fotos, ...p.fotos.map(miniatura)]);
            avisar('Apagado do mural.');
            carregar();
        });

        async function mudar(valores) {
            return gravar(p, valores, aviso);
        }
    }

    // Editar: só o texto (título, texto, referência). Tipo e fotos ficam
    // como foram publicados (D68).
    function folhaEditar(p) {
        const aviso = caixaDeAviso();
        const titulo = h('input', { id: 'editar-titulo', maxlength: 80, value: p.titulo ?? '', autocomplete: 'off' });
        const texto = h('textarea', { id: 'editar-texto', class: 'campo-texto', rows: 5, maxlength: 1000 }, p.texto ?? '');
        const referencia = h('input', { id: 'editar-referencia', maxlength: 60, value: p.referencia ?? '', autocomplete: 'off' });
        const salvar = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, 'Salvar');
        if (p.de_membro) texto.maxLength = p.tipo === 'fotos' ? 140 : 280;
        const form = h('form', { class: 'form', novalidate: true },
            !p.de_membro && h('div', { class: 'campo' }, h('label', { for: 'editar-titulo' }, p.tipo === 'aviso' ? 'Título' : 'Título (opcional)'), titulo),
            h('div', { class: 'campo' }, h('label', { for: 'editar-texto' }, p.de_membro && p.tipo === 'fotos' ? 'Legenda (opcional)' : p.tipo === 'palavra' ? 'A palavra' : 'Texto (opcional)'), texto),
            p.tipo === 'palavra' && h('div', { class: 'campo' }, h('label', { for: 'editar-referencia' }, 'Referência (opcional)'), referencia),
            aviso.elemento, salvar);
        const folha = abrirFolha({ titulo: 'Editar publicação', conteudo: form });
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            aviso.limpar();
            const valores = p.de_membro ? {
                texto: texto.value.trim() || null,
                ...(p.tipo === 'palavra' && { referencia: referencia.value.trim() || null }),
            } : {
                titulo: titulo.value.trim() || null,
                texto: texto.value.trim() || null,
                referencia: p.tipo === 'palavra' ? (referencia.value.trim() || null) : p.referencia,
            };
            if (p.tipo === 'aviso' && !valores.titulo) return aviso.mostrar('O aviso precisa de título.');
            if (p.tipo === 'palavra' && !valores.texto) return aviso.mostrar('Escreva a palavra.');
            comConfirmacao(salvar, () => gravar(p, valores, aviso), () => { folha.fechar(); avisar('Publicação atualizada.'); });
        });
    }

    async function gravar(p, valores, aviso) {
        const { error } = await supabase.from('mural_publicacao').update(valores).eq('id', p.id);
        if (error) { aviso.mostrar(mensagemDoBanco(error)); return false; }
        carregar();
        return true;
    }

    // --- Visor de fotos ------------------------------------------------------
    async function abrirVisor(p, inicio, origem) {
        await assinarFotos(p.fotos);
        abrirVisorDeFotos({ titulo: p.titulo || TIPOS.fotos, urls: p.fotos.map((n) => links.get(n) ?? links.get(miniatura(n))), inicio, origem });
    }

    // Link do WhatsApp (#/mural/<id>): rola até o cartão e acende ele. Se o
    // post é mais antigo do que o que já veio, carrega até ele primeiro.
    async function focarLink() {
        const m = /^#\/mural\/([\w-]+)$/.exec(location.hash);
        if (!m) return;
        history.replaceState(null, '', '#/inicio');
        if (!publicacoes.some((p) => p.id === m[1])) {
            const { data } = await supabase.from('mural_publicacao').select('criado_em').eq('id', m[1]).maybeSingle();
            if (data) await maisAntigos({ ate: data.criado_em });
        }
        if (!publicacoes.some((p) => p.id === m[1])) return avisar('Esse aviso não está mais no mural.');
        const alvo = document.getElementById(`mural-${m[1]}`);
        if (!alvo) return;
        setTimeout(() => {
            alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
            alvo.focus({ preventScroll: true });
            alvo.classList.add('destacado');
        }, 350);
    }
}

// Com `autor`, vira legenda de foto: "Bia Que culto abençoado!"
function textoComLerMais(texto, autor = null) {
    const p = h('p', { class: 'mural-texto' }, autor && h('b', { class: 'mural-legenda-autor' }, autor), autor && ' ', texto);
    if (texto.length < 260 && texto.split('\n').length < 5) return p;
    p.classList.add('cortado');
    const ler = h('button', { type: 'button', class: 'botao-texto mural-ler', 'aria-expanded': 'false' }, 'Ler tudo');
    ler.addEventListener('click', () => {
        const abrir = p.classList.toggle('cortado') === false;
        ler.setAttribute('aria-expanded', String(abrir));
        ler.textContent = abrir ? 'Mostrar menos' : 'Ler tudo';
    });
    return [p, ler];
}

// "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias", "12 de nov."
function quandoFoi(iso) {
    const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (min < 2) return 'agora';
    if (min < 60) return `há ${min} min`;
    if (min < 60 * 24) return `há ${Math.round(min / 60)} h`;
    const dias = Math.round(min / (60 * 24));
    if (dias === 1) return 'ontem';
    if (dias < 7) return `há ${dias} dias`;
    return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
}

// A mensagem do WhatsApp: o essencial e o link para ver no Hub (as fotos são
// privadas, então elas não vão: quem é da igreja vê pelo app).
//
//   *Cantata de Natal*
//   Dia 20, às 19h. Traga a família!
//
//   📲 Ver no IEJB Hub
//   https://app.iejb.com.br/#/mural/<id>
export function textoDaPublicacao(p) {
    const linhas = [];
    if (p.tipo === 'palavra') {
        if (p.titulo) linhas.push(`*${p.titulo}*`, '');
        linhas.push(`_${p.texto}_`);
        if (p.referencia) linhas.push(`*${p.referencia}*`);
    } else {
        if (p.titulo) linhas.push(`*${p.titulo}*`);
        if (p.texto) linhas.push(p.texto);
        if (p.tipo === 'fotos') linhas.push(`📷 ${p.fotos.length} ${p.fotos.length === 1 ? 'foto' : 'fotos'} no app`);
    }
    linhas.push('', '📲 Ver no IEJB Hub', `${location.origin}/#/mural/${p.id}`);
    return linhas.join('\n');
}

// --- Visor (tela cheia, deslizar entre as fotos) ----------------------------
export function abrirVisorDeFotos({ titulo, urls, inicio = 0, origem }) {
    const contador = h('p', { class: 'visor-contador', 'aria-live': 'polite' });
    const trilho = h('div', { class: 'visor-trilho' }, urls.map((url, i) =>
        h('figure', { class: 'visor-quadro' },
            h('img', { src: url, alt: `Foto ${i + 1} de ${urls.length}`, decoding: 'async', loading: Math.abs(i - inicio) <= 1 ? 'eager' : 'lazy' }))));
    const fechar = h('button', { type: 'button', class: 'visor-fechar', 'aria-label': 'Fechar' }, icone('fechar'));
    const anterior = h('button', { type: 'button', class: 'visor-seta visor-anterior', 'aria-label': 'Foto anterior' }, icone('seta'));
    const proxima = h('button', { type: 'button', class: 'visor-seta visor-proxima', 'aria-label': 'Próxima foto' }, icone('seta'));
    const dialogo = h('dialog', { class: 'visor', 'aria-label': titulo },
        h('header', { class: 'visor-topo' }, h('p', { class: 'visor-titulo' }, titulo), contador, fechar),
        trilho,
        urls.length > 1 && [anterior, proxima]);
    document.body.append(dialogo);

    let atual = inicio;
    const ir = (i, suave = true) => {
        atual = Math.max(0, Math.min(urls.length - 1, i));
        trilho.scrollTo({ left: atual * trilho.clientWidth, behavior: suave ? 'smooth' : 'instant' });
    };
    const pintar = () => {
        contador.textContent = `${atual + 1} de ${urls.length}`;
        anterior.disabled = atual === 0;
        proxima.disabled = atual === urls.length - 1;
    };
    trilho.addEventListener('scroll', () => {
        const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
        if (i !== atual) { atual = i; pintar(); }
    }, { passive: true });
    anterior.addEventListener('click', () => ir(atual - 1));
    proxima.addEventListener('click', () => ir(atual + 1));
    dialogo.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') ir(atual - 1);
        if (e.key === 'ArrowRight') ir(atual + 1);
    });

    function sair() {
        let feito = false;
        const terminar = () => { if (feito) return; feito = true; dialogo.close(); dialogo.remove(); origem?.focus({ preventScroll: true }); };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return terminar();
        // A foto encolhe de volta na miniatura de onde saiu (D187)
        const miniatura = origem?.parentElement?.children[atual];
        // O post mostra a foto em que você parou (e a volta cai nela)
        if (miniatura && origem.parentElement.scrollWidth > origem.parentElement.clientWidth) {
            origem.parentElement.scrollTo({ left: atual * origem.parentElement.clientWidth, behavior: 'instant' });
        }
        const volta = miniatura?.matches?.('.mural-foto')
            ? encolherFoto({ origem: miniatura, dialogo, atual: trilho.children[atual]?.querySelector('img') }) : null;
        if (volta) {
            volta.finished.then(terminar, terminar);
            setTimeout(terminar, 500);
            return;
        }
        dialogo.classList.add('saindo');
        dialogo.addEventListener('animationend', terminar, { once: true });
        setTimeout(terminar, 350);
    }
    fechar.addEventListener('click', sair);
    dialogo.addEventListener('cancel', (e) => { e.preventDefault(); sair(); });
    // Puxar a foto para baixo fecha (o gesto de "jogar fora" do iPhone)
    let y0 = null;
    trilho.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    trilho.addEventListener('touchend', (e) => {
        if (y0 != null && e.changedTouches[0].clientY - y0 > 110) sair();
        y0 = null;
    });

    dialogo.showModal();
    ir(inicio, false);
    pintar();
    // A miniatura tocada cresce até a foto em tela cheia (D187)
    crescerFoto({ origem, dialogo, alvo: trilho.children[inicio]?.querySelector('img') });
    fechar.focus();
}

// --- Nova publicação (D154) ---------------------------------------------------
// Uma folha só, como no Instagram: fotos em cima, texto embaixo, sem escolher
// o tipo antes. O tipo sai do que a pessoa pôs:
//   * com foto → 'fotos' (o texto vira legenda);
//   * sem foto, com título e sem referência (só a equipe) → 'aviso';
//   * sem foto, o resto → 'palavra' (texto, com a referência opcional).
// Membro (D72): 1 foto, legenda até 140 ou texto até 280, um post por semana.
// Equipe (pastor, Comunicação, admin): até 10 fotos, título, fixar e notificar.
function folhaNovaPublicacao({ conta, membro, aoPublicar }) {
    const maxFotos = membro ? 1 : MAX_FOTOS;
    const nomeDoBotao = membro ? 'Compartilhar' : 'Publicar';
    let fotos = []; // { arquivo, url (prévia local) }
    const aviso = caixaDeAviso();

    const escolher = h('input', { type: 'file', accept: 'image/*', multiple: !membro, class: 'sr-only', id: 'mural-escolher-fotos' });
    const grade = h('ul', { class: 'mural-escolhidas' });
    const botaoEscolher = h('label', { for: 'mural-escolher-fotos', class: 'botao-secundario botao-largo mural-escolher' });
    const contadorFotos = h('p', { class: 'campo-dica', 'aria-live': 'polite' });
    const campoFotos = h('div', { class: 'campo' }, grade, botaoEscolher, escolher, !membro && contadorFotos);

    const titulo = h('input', { id: 'mural-titulo', name: 'titulo', maxlength: 80, autocomplete: 'off', placeholder: 'Ex.: Cantata de Natal' });
    const texto = h('textarea', { id: 'mural-texto', name: 'texto', class: 'campo-texto', rows: 4, placeholder: 'Escreva algo' });
    const rotuloTexto = h('label', { for: 'mural-texto' });
    const contador = h('span', { class: 'campo-dica foto-membro-contador', 'aria-live': 'polite' });
    const referencia = h('input', { id: 'mural-referencia', name: 'referencia', maxlength: 60, autocomplete: 'off', placeholder: 'Ex.: Salmo 23:1' });
    const campoReferencia = h('div', { class: 'campo' }, h('label', { for: 'mural-referencia' }, 'Referência (opcional)'), referencia);

    const hoje = hojeEmBrasilia();
    const dataFixar = h('input', { type: 'date', id: 'mural-fixar', min: hoje, value: somarDias(hoje, 7) });
    const campoFixar = h('div', { class: 'campo', hidden: true }, h('label', { for: 'mural-fixar' }, 'Fica no topo até'), dataFixar);
    let fixar = false;
    let avisar_ = false;
    const extrasDaEquipe = membro ? null : [
        interruptor({ rotulo: 'Fixar no topo', descricao: 'Fica em primeiro até o dia escolhido', ligado: false,
            aoMudar: (v) => { fixar = v; campoFixar.hidden = !v; return true; } }),
        campoFixar,
        interruptor({ rotulo: 'Notificar a igreja', descricao: 'Chega no celular de todo mundo. Use só no que é importante.', ligado: false,
            aoMudar: (v) => { avisar_ = v; return true; } }),
    ];

    const enviar = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, nomeDoBotao);
    const form = h('form', { class: 'form mural-form', novalidate: true },
        campoFotos,
        !membro && h('div', { class: 'campo' }, h('label', { for: 'mural-titulo' }, 'Título (opcional)'), titulo),
        h('div', { class: 'campo' }, rotuloTexto, texto, membro && contador),
        campoReferencia, extrasDaEquipe, aviso.elemento, enviar,
        membro && h('p', { class: 'campo-dica foto-membro-regras' }, 'Um por semana. Some em 90 dias.'));

    const folha = abrirFolha({ titulo: 'Nova publicação', conteudo: form, aoFechar: () => fotos.forEach((f) => URL.revokeObjectURL(f.url)) });

    const limite = () => (!membro ? 1000 : fotos.length ? 140 : 280);
    const contar = () => { contador.textContent = `${texto.value.length}/${limite()}`; };
    texto.addEventListener('input', contar);

    // O que muda com ou sem foto: legenda ou texto, e a referência (só no texto)
    function ajustar() {
        const comFoto = fotos.length > 0;
        rotuloTexto.textContent = comFoto ? 'Legenda (opcional)' : 'Texto';
        campoReferencia.hidden = comFoto;
        texto.maxLength = limite();
        if (texto.value.length > limite()) texto.value = texto.value.slice(0, limite());
        contar();
    }

    function desenharFotos() {
        grade.replaceChildren(...fotos.map((f, i) => {
            const tirar = h('button', { type: 'button', class: 'mural-escolhida-tirar', 'aria-label': `Remover a foto ${i + 1}` }, icone('fechar', 'icone icone-p'));
            tirar.addEventListener('click', () => { URL.revokeObjectURL(f.url); fotos.splice(i, 1); desenharFotos(); });
            const ajustar = h('button', { type: 'button', class: 'mural-escolhida-enquadrar', 'aria-label': `Enquadrar a foto ${i + 1}` },
                icone('imagem', 'icone icone-p'), 'Enquadrar');
            ajustar.addEventListener('click', () => enquadrar(f));
            return h('li', { class: 'mural-escolhida' }, h('img', { src: f.url, alt: '' }), tirar, ajustar);
        }));
        botaoEscolher.hidden = fotos.length >= maxFotos;
        botaoEscolher.replaceChildren(icone('imagem', 'icone icone-p'), membro ? 'Pôr uma foto' : fotos.length ? 'Pôr mais fotos' : 'Pôr fotos');
        contadorFotos.textContent = fotos.length ? `${fotos.length} de ${maxFotos} fotos` : `Até ${maxFotos} fotos, se quiser.`;
        ajustar();
    }
    desenharFotos();

    // Enquadrar como no Instagram (D163): formato, posição e zoom. O que fica
    // fora é cortado antes de subir; a prévia passa a mostrar o recorte.
    async function enquadrar(f) {
        try {
            const imagem = await carregar(f.arquivo);
            const original = imagem.width / imagem.height;
            const recorte = await recortarFoto(f.arquivo, imagem, {
                formatos: [['Original', original], ['Quadrado', 1], ['4:5', 4 / 5], ['16:9', 16 / 9]],
            });
            imagem.close?.();
            if (!recorte) return;
            const previa = await reduzirImagem(f.arquivo, 600, recorte);
            URL.revokeObjectURL(f.url);
            Object.assign(f, { recorte, url: URL.createObjectURL(previa) });
            desenharFotos();
        } catch (erro) {
            avisar(erro.message || 'Não foi possível abrir a foto.');
        }
    }

    escolher.addEventListener('change', () => {
        const novas = [...escolher.files].filter((a) => a.type.startsWith('image/'));
        const cabem = maxFotos - fotos.length;
        if (novas.length > cabem && !membro) avisar(`Cabem só ${maxFotos} fotos. Fiquei com as ${cabem} primeiras.`);
        fotos.push(...novas.slice(0, cabem).map((arquivo) => ({ arquivo, url: URL.createObjectURL(arquivo) })));
        escolher.value = '';
        aviso.limpar();
        desenharFotos();
    });

    const tipoDoPost = () => (fotos.length ? 'fotos'
        : !membro && titulo.value.trim() && !referencia.value.trim() ? 'aviso' : 'palavra');

    function problema() {
        const tipo = tipoDoPost();
        if (tipo === 'palavra' && !texto.value.trim()) {
            return membro ? 'Ponha uma foto ou escreva algo.' : (titulo.value.trim() ? 'Escreva o texto.' : 'Ponha fotos ou escreva algo.');
        }
        if (fixar && (!dataFixar.value || dataFixar.value < hoje)) return 'Escolha até quando fica no topo.';
        return null;
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        aviso.limpar();
        const erro = problema();
        if (erro) return aviso.mostrar(erro);
        comCarregando(enviar, membro ? compartilhar : publicar);
    });

    // Sobe cada foto em dois tamanhos (grande e miniatura) e devolve os nomes
    // das grandes. `subidas` junta tudo, para apagar se a publicação falhar.
    async function subirFotos(pasta, lado, subidas) {
        const nomes = [];
        for (const [i, f] of fotos.entries()) {
            enviar.textContent = fotos.length > 1 ? `Enviando foto ${i + 1} de ${fotos.length}…` : 'Enviando…';
            const [grande, mini] = await Promise.all([reduzirImagem(f.arquivo, lado, f.recorte), reduzirImagem(f.arquivo, 480, f.recorte)]);
            const nome = `${pasta}${crypto.randomUUID()}.${grande.type === 'image/webp' ? 'webp' : 'jpg'}`;
            for (const [caminho, blob] of [[nome, grande], [miniatura(nome), mini]]) {
                const { error } = await supabase.storage.from('mural').upload(caminho, blob, { contentType: blob.type, upsert: false });
                if (error) throw error;
                subidas.push(caminho);
            }
            nomes.push(nome);
        }
        return nomes;
    }

    async function enviarCom(chamar, mensagem) {
        const subidas = [];
        try {
            const { error } = await chamar(subidas);
            if (error) throw error;
            folha.fechar();
            avisar(mensagem);
            anunciar(mensagem);
            aoPublicar();
        } catch (erro) {
            console.error(erro);
            if (subidas.length) supabase.storage.from('mural').remove(subidas);
            enviar.textContent = nomeDoBotao;
            aviso.mostrar(mensagemDoBanco(erro, erro?.message?.startsWith('A imagem') ? erro.message : 'Não foi possível publicar. Tente de novo.'));
        }
    }

    // Membro: a foto vai na pasta dele, em 1280 px (pesa menos que as da equipe)
    function compartilhar() {
        const tipo = tipoDoPost();
        return enviarCom(async (subidas) => {
            const [foto = null] = await subirFotos(`membros/${conta.pessoa.id}/`, 1280, subidas);
            return supabase.rpc('compartilhar_no_mural', {
                p_tipo: tipo,
                p_texto: texto.value.trim() || null,
                p_referencia: tipo === 'palavra' ? (referencia.value.trim() || null) : null,
                p_foto: foto,
            });
        }, 'Compartilhado no mural.');
    }

    function publicar() {
        const tipo = tipoDoPost();
        return enviarCom(async (subidas) => {
            const nomes = await subirFotos('', 1600, subidas);
            enviar.textContent = 'Publicando…';
            return supabase.rpc('publicar_no_mural', {
                p_tipo: tipo,
                p_titulo: titulo.value.trim() || null,
                p_texto: texto.value.trim() || null,
                p_referencia: tipo === 'palavra' ? (referencia.value.trim() || null) : null,
                p_fotos: nomes,
                p_fixado_ate: fixar ? dataFixar.value : null,
                p_avisar: avisar_,
            });
        }, avisar_ ? 'Publicado. A igreja vai receber a notificação.' : 'Publicado no mural.');
    }
}

const juntarNomes = (nomes) => (nomes.length < 2 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`);
