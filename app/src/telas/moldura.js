// Peças de layout repetidas entre as telas.
import { acenderNoAvatar } from '../util/chama.js';
import { ligarBarraLiquida, MOLA_DA_BARRA } from '../util/barra-liquida.js';
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { eLiderDeLouvor, veFinanceiro, cuidaDosEventos, temCargo, ePastor, veEscalaDoLouvor, serveNoMinisterio, eLiderNoMinisterio } from '../sessao.js';
import { MIDIA } from '../util/escala.js';
import { nomeDoTitulo } from '../util/titulos.js';
import { avatar } from '../util/foto.js';
import { removerAparelho } from '../util/push.js';
import { googleAtivo, entrarComGoogle } from '../util/google.js';

// Telas de quem ainda não entrou (ou está esperando aprovação):
// fundo vinho com brilho e um cartão de vidro no meio.
export function molduraEntrada({ titulo, subtitulo, conteudo, rodape }) {
    return h('div', { class: 'tela tela-entrada' },
        h('main', { id: 'conteudo', class: 'entrada-palco' },
            h('div', { class: 'entrada-marca' },
                h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 28, height: 55 }),
                h('p', { class: 'entrada-marca-nome' }, 'IEJB ', h('span', null, 'Hub')),
            ),
            h('section', { class: 'entrada-cartao', 'aria-labelledby': 'titulo-tela' },
                h('h1', { id: 'titulo-tela', tabindex: -1 }, titulo),
                subtitulo && h('p', { class: 'entrada-subtitulo' }, subtitulo),
                conteudo,
            ),
            rodape && h('p', { class: 'entrada-rodape' }, rodape),
            h('nav', { class: 'entrada-docs', 'aria-label': 'Documentos' },
                h('a', { href: '#/privacidade' }, 'Privacidade'), h('span', { 'aria-hidden': 'true' }, '·'),
                h('a', { href: '#/termos' }, 'Termos de uso')),
        ),
    );
}

// O papel mais importante, para mostrar embaixo do nome
export function papelPrincipal(conta) {
    const titulo = conta.pessoa?.titulo;
    if (titulo && titulo !== 'membro') return nomeDoTitulo(titulo);
    if (conta.e_administrador) return 'Administrador';
    if (eLiderDeLouvor(conta)) return 'Líder de louvor';
    if (temCargo(conta, 'tesouraria')) return 'Tesouraria';
    if (temCargo(conta, 'comunicacao')) return 'Comunicação';
    return 'Membro';
}

// O único jeito de sair do app: todo botão "Sair" chama esta função (D165).
// 1. Desliga o push deste aparelho enquanto ainda há login (o banco só deixa
//    apagar o aparelho quem é dono dele). Com sinal ruim, espera no máximo 4 s.
// 2. Sai só DESTE aparelho (scope 'local'): a sessão é apagada mesmo sem
//    internet e o computador ou o outro celular da pessoa continuam logados.
export async function sair() {
    await Promise.race([removerAparelho(), new Promise((pronto) => setTimeout(pronto, 4000))]);
    await supabase.auth.signOut({ scope: 'local' });
}

// Pedidos de acesso esperando o admin. A barra de abas e a barra lateral
// mostram o mesmo número: guarda a resposta por 30 s para não perguntar duas vezes.
let pedidosGuardados = null;
function contarPedidos() {
    if (!pedidosGuardados) {
        pedidosGuardados = supabase.from('conta').select('id', { count: 'exact', head: true }).eq('estado', 'pendente')
            .then(({ count }) => count ?? 0, () => 0);
        setTimeout(() => { pedidosGuardados = null; }, 30_000);
    }
    return pedidosGuardados;
}
export function contadorDePedidos(lugar, classe) {
    contarPedidos().then((n) => {
        if (n) lugar.append(h('span', { class: classe }, String(n), h('span', { class: 'sr-only' }, n === 1 ? ' pedido de acesso' : ' pedidos de acesso')));
    });
}

// Barra lateral do computador (telas de 1024 px ou mais). No celular ela fica
// escondida pelo CSS e quem navega são a cápsula de cima + as abas de baixo;
// no computador é o contrário. Mostra todos os módulos de uma vez, porque
// numa tela larga sobra espaço e trocar de área fica a um clique.
// A pílula do item atual tem view-transition-name: ao trocar de tela, o
// navegador a desliza do item velho até o novo.
let lateralJaApareceu = false;
let lateralViva = null; // a barra é uma só, fora das telas: nunca é recriada na troca, então nada pisca nem corta

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const suave = 'cubic-bezier(0.32, 0.72, 0, 1)'; // a curva do iOS: chega devagar, sem balançar

// Acende o item da rota e leva a pílula de vidro até ele. A pílula é uma só e
// anda de onde ela estiver agora (mesmo no meio de um voo), esticando no
// sentido do movimento e afinando na largura, como a da barra de abas do celular.
function marcarLateral(lateral, rota, animar, remedir = false) {
    const pilula = lateral.querySelector('.lateral-pilula');
    const alvo = [...lateral.querySelectorAll('a.lateral-item')].find((a) => a.getAttribute('href') === rota) ?? null;
    for (const a of lateral.querySelectorAll('a.lateral-item')) {
        if (a === alvo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    lateral.querySelector('.lateral-conta')?.[rota === '#/voce' ? 'setAttribute' : 'removeAttribute']('aria-current', 'page');
    if (!alvo) { pilula.classList.remove('visivel'); lateral.dataset.rota = ''; return; }
    if (!lateral.offsetWidth) { pilula.classList.remove('visivel'); lateral.dataset.rota = rota; return; } // escondida (celular): mede quando aparecer
    if (!remedir && lateral.dataset.rota === rota && pilula.classList.contains('visivel')) return;
    const caixa = lateral.getBoundingClientRect();
    const r = alvo.getBoundingClientRect();
    const antes = pilula.classList.contains('visivel') && !remedir ? pilula.getBoundingClientRect() : null;
    Object.assign(pilula.style, {
        top: `${r.top - caixa.top + lateral.scrollTop}px`, left: `${r.left - caixa.left}px`,
        width: `${r.width}px`, height: `${r.height}px`,
    });
    pilula.classList.add('visivel');
    lateral.dataset.rota = rota;
    pilula.getAnimations().forEach((x) => x.cancel());
    const dy = antes ? antes.top - r.top : 0;
    if (!animar || !antes || Math.abs(dy) < 2 || semMovimento()) return;
    const esticar = Math.min(Math.abs(dy) / 700, 0.1);
    pilula.animate([
        { transform: `translateY(${dy}px) scale(1, 1)` },
        { transform: `translateY(${dy * 0.4}px) scale(${1 - esticar * 0.1}, ${1 + esticar})`, offset: 0.4 },
        { transform: 'translateY(0) scale(1, 1)' },
    ], { duration: 700, easing: suave });
}

// Toque: a pílula sai na hora, antes de a tela trocar (D180)
function aoTocarNaLateral(e) {
    const item = e.target.closest?.('a.lateral-item');
    if (!item || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    marcarLateral(e.currentTarget, item.getAttribute('href'), true);
}

// Chamado a cada troca de tela: mostra a barra (uma vez), acende o item da rota
// e a esconde onde não cabe (sem conta, Caderno).
export function sincronizarLateral(conta, rota) {
    if (!conta) { lateralViva?.remove(); lateralViva = null; return; } // saiu: nada de quem saiu fica no DOM
    if (rota === undefined) { if (lateralViva) lateralViva.hidden = true; return; }
    if (!lateralViva || lateralViva.dataset.conta !== String(conta.id ?? '') || lateralViva.contaObj !== conta) {
        lateralViva?.remove();
        lateralViva = barraLateral(conta);
        lateralViva.contaObj = conta;
        lateralViva.dataset.conta = String(conta.id ?? '');
        // Antes do conteúdo: a ordem do Tab e do leitor de tela segue a ordem visual (barra à esquerda)
        const app = document.getElementById('app');
        if (app) app.before(lateralViva); else document.body.prepend(lateralViva);
        // Mudou o tamanho (tela girada, texto maior, fonte carregada): a pílula é medida de novo
        const barra = lateralViva;
        new ResizeObserver(() => { if (barra.isConnected && barra.offsetWidth && barra.dataset.rota) marcarLateral(barra, barra.dataset.rota, false, true); }).observe(barra);
    }
    atualizarContaDaLateral(lateralViva, conta);
    const eraEscondida = lateralViva.hidden;
    lateralViva.hidden = false;
    // Recém-aparecida ou escondida: posiciona sem voo
    marcarLateral(lateralViva, rota, !eraEscondida && Boolean(lateralViva.offsetWidth));
}

// O perfil edita `conta.pessoa` no lugar e o contador de pedidos muda: a barra, que agora é uma só, atualiza esses dois a cada tela
function atualizarContaDaLateral(lateral, conta) {
    const pessoa = conta.pessoa ?? { nome: conta.nome_informado };
    const link = lateral.querySelector('.lateral-conta');
    link?.querySelector('.lateral-avatar')?.replaceWith(avatar(pessoa, 'pessoa-avatar lateral-avatar'));
    const nome = link?.querySelector('.lateral-quem-nome');
    if (nome) nome.textContent = pessoa.apelido || pessoa.nome || 'Você';
    const pedidos = lateral.querySelector('a.lateral-item[href="#/pessoas"]');
    if (pedidos) { pedidos.querySelector('.lateral-contador')?.remove(); contadorDePedidos(pedidos, 'lateral-contador'); }
}

// Os ministérios com escala na barra lateral (4.2): o Louvor e a Mídia seguem
// o mesmo padrão (Escala, Montar, Equipe), cada um conforme o que a pessoa
// pode. O próximo ministério com escala entra aqui sem copiar código.
// A lateral é só atalho: cada tela confere o vínculo no banco ao abrir (D177),
// então uma cópia da sessão velha no máximo mostra um atalho a mais por instantes.
export function gruposDeMinisterio(conta) {
    const grupos = [{
        nome: 'Louvor',
        itens: [
            veEscalaDoLouvor(conta) && { rota: '#/escala', nome: 'Escala', icone: 'calendario' },
            eLiderDeLouvor(conta) && { rota: '#/montar', nome: 'Montar escala', icone: 'montar' },
            { rota: '#/repertorios', nome: 'Repertórios', icone: 'musica' },
            { rota: '#/equipe', nome: 'Equipe', icone: 'pessoas' },
        ],
    }];
    // Mídia: quem serve nela e o admin (o banco também deixa o admin ver a escala)
    if (serveNoMinisterio(conta, MIDIA) || conta.e_administrador) {
        grupos.push({
            nome: MIDIA,
            itens: [
                { rota: '#/midia/escala', nome: 'Escala', icone: 'calendario' },
                (eLiderNoMinisterio(conta, MIDIA) || conta.e_administrador) && { rota: '#/midia/montar', nome: 'Montar escala', icone: 'montar' },
                { rota: '#/midia/equipe', nome: 'Equipe', icone: 'pessoas' },
            ],
        });
    }
    return grupos.map((g) => ({ ...g, itens: g.itens.filter(Boolean) }));
}

function barraLateral(conta) {
    const classe = lateralJaApareceu ? 'lateral' : 'lateral chegando';
    lateralJaApareceu = true;
    const item = (rota, nome, nomeIcone) => {
        return h('a', { class: 'lateral-item', href: rota },
            icone(nomeIcone), h('span', { class: 'lateral-nome' }, nome));
    };
    const pessoas = conta.e_administrador ? item('#/pessoas', 'Cadastro e acessos', 'chave') : null;
    if (pessoas) contadorDePedidos(pessoas, 'lateral-contador');
    const areas = [
        pessoas,
        cuidaDosEventos(conta) ? item('#/eventos', 'Eventos do site', 'megafone') : null,
        veFinanceiro(conta) ? item('#/financeiro', 'Financeiro', 'moeda') : null,
    ].filter(Boolean);
    // Rótulo do grupo em frase (D171), com o nome do grupo para o leitor de tela
    const grupo = (nome, itens) => [
        h('p', { class: 'lateral-grupo', 'aria-hidden': 'true' }, nome),
        h('ul', { 'aria-label': nome }, itens.map((a) => h('li', null, a))),
    ];
    const pessoa = conta.pessoa ?? { nome: conta.nome_informado };

    const lateral = h('aside', { class: classe },
        h('span', { class: 'lateral-pilula', 'aria-hidden': 'true' }),
        h('a', { class: 'lateral-marca', href: '#/inicio', 'aria-label': 'IEJB Hub, ir para o Início' },
            h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 14, height: 28 }),
            h('span', { class: 'cabecalho-nome' }, 'IEJB ', h('span', null, 'Hub'))),
        h('nav', { class: 'lateral-nav', 'aria-label': 'Menu principal' },
            item('#/inicio', 'Início', 'casa'),
            item('#/agenda', 'Agenda', 'calendario'),
            item('#/ministerios', 'Ministérios', 'igreja'),
            // No computador o cabeçalho some: a oração mora aqui (D69)
            item('#/oracao', 'Oração', 'maos'),
            gruposDeMinisterio(conta).flatMap((g) => grupo(g.nome, g.itens.map((i) => item(i.rota, i.nome, i.icone)))),
            areas.length ? grupo('Áreas', areas) : null),
        // A conta leva à tela Você (onde mora o Sair, no fim)
        h('a', { class: 'lateral-conta', href: '#/voce' },
            avatar(pessoa, 'pessoa-avatar lateral-avatar'),
            h('span', { class: 'lateral-quem' },
                h('span', { class: 'lateral-quem-nome' }, pessoa.apelido || pessoa.nome || 'Você'),
                h('span', { class: 'lateral-quem-papel' }, papelPrincipal(conta))),
            icone('seta', 'icone icone-p lateral-conta-seta')),
        h('nav', { class: 'lateral-links', 'aria-label': 'Documentos' },
            h('a', { href: '#/privacidade' }, 'Privacidade'), h('span', { 'aria-hidden': 'true' }, '·'),
            h('a', { href: '#/termos' }, 'Termos de uso')),
    );
    lateral.addEventListener('click', aoTocarNaLateral);
    return lateral;
}

// Cabeçalho das telas de dentro do app (redesign, etapa 2).
// Simples e baixo: à esquerda a marca (ou "‹ Voltar" dentro de uma área que
// não é aba, como Financeiro e Eventos); à direita o avatar, que leva à tela
// Você. O Sair e o selo "Admin" saíram daqui: o Sair mora no fim da tela Você
// e o admin se diferencia pelo que vê (avisos no Início, número no avatar).
const AREAS_DA_VOCE = new Set(['Privacidade', 'Termos', 'Conquistas']);
export function cabecalhoApp(conta, opcoes = {}) {
    // Áreas que não são aba (Louvor, Financeiro, Eventos, Pessoas) moram em
    // Ministérios e voltam para lá; Privacidade e Termos voltam para o Você.
    const area = opcoes.modulo ?? null;
    // Oração é da igreja toda (não de um ministério): volta para o Início.
    // opcoes.voltar: o perfil (D157) abre de vários lugares; volta para onde estava
    const [destino, rotulo] = opcoes.voltar ? ['#/inicio', 'Voltar']
        : AREAS_DA_VOCE.has(area) ? ['#/voce', 'Você']
        : area === 'Oração' ? ['#/inicio', 'Início'] : ['#/ministerios', 'Ministérios'];
    const voltar = area && h('a', { class: 'botao-voltar', href: destino, 'aria-label': opcoes.voltar ? 'Voltar' : `Voltar para ${rotulo}` }, icone('seta', 'icone icone-p seta-esquerda'), h('span', null, rotulo));
    if (voltar && opcoes.voltar) voltar.addEventListener('click', (e) => { if (history.length > 1) { e.preventDefault(); history.back(); } });
    const esquerda = area
        ? h('div', { class: 'cabecalho-marca cabecalho-modulo' }, voltar)
        : h('a', { class: 'cabecalho-marca', href: '#/inicio', 'aria-label': 'IEJB Hub, ir para o Início' },
            h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 14, height: 28 }),
            h('span', { class: 'cabecalho-nome' }, 'IEJB ', h('span', null, 'Hub')));
    // Título compacto: aparece no meio quando o título grande da tela sai de
    // vista ao rolar (main.js liga isso). Nas áreas começa com o nome da área.
    const compacto = h('span', { class: 'cabecalho-compacto', 'aria-hidden': 'true' }, area ?? '');
    const pessoa = conta.pessoa ?? { nome: conta.nome_informado };
    const eu = h('a', { class: 'cabecalho-conta', href: '#/voce', 'aria-label': 'Você: sua conta' },
        avatar(pessoa, 'pessoa-avatar cabecalho-avatar'));
    acenderNoAvatar(eu); // a chama acende na semana em que a pessoa toca
    // Pedir oração (D69): discreto, ao lado do avatar, em toda tela. O pastor
    // com pedido esperando vê um pontinho.
    const oracao = area !== 'Oração' && h('a', { class: 'cabecalho-oracao', href: '#/oracao', 'aria-label': 'Pedidos de oração', title: 'Pedidos de oração' },
        icone('maos'));
    if (oracao && ePastor(conta)) marcarPedidosDeOracao(oracao);
    return h('header', { class: `cabecalho${area ? ' com-area' : ''}` }, esquerda, compacto,
        h('div', { class: 'cabecalho-direita' }, oracao, eu));
}

// Barra de abas (redesign v2): as abas são da PESSOA, não de um ministério.
// Início (hoje), Agenda (tudo que é meu), Ministérios (a casa de cada
// ministério e as áreas da igreja) e Você. Assim o Hub cresce (Kids,
// Pregações) sem a barra mudar. Iguais para todo mundo. main.js coloca a
// barra; as telas não precisam chamar.
const ABA_DA_ROTA = {
    '#/escala': '#/ministerios', '#/montar': '#/ministerios', '#/repertorios': '#/ministerios', '#/equipe': '#/ministerios',
    '#/eventos': '#/ministerios', '#/financeiro': '#/ministerios', '#/pessoas': '#/ministerios',
    '#/privacidade': '#/voce', '#/termos': '#/voce', '#/oracao': '#/inicio',
};
export function barraAbas(conta, rota) {
    const atual = ABA_DA_ROTA[rota] ?? (rota.startsWith('#/ministerio/') || rota.startsWith('#/midia/') ? '#/ministerios' : rota);
    const aba = (destino, nome, nomeIcone) => {
        const ativa = atual === destino;
        return h('a', { class: 'aba', href: destino, draggable: 'false', 'aria-current': ativa ? 'page' : null }, icone(nomeIcone), h('span', { class: 'aba-nome' }, nome));
    };
    const destinos = ['#/inicio', '#/agenda', '#/ministerios', '#/voce'];
    const ministerios = aba('#/ministerios', 'Ministérios', 'igreja');
    if (conta.e_administrador) contadorDePedidos(ministerios, 'aba-contador');
    const nav = h('nav', {
        class: 'barra-abas', 'aria-label': 'Menu principal',
        'data-sem-aba': destinos.includes(atual) ? null : '',   // tela fora das abas: sem pílula
        style: { '--n': destinos.length, '--i': Math.max(0, destinos.indexOf(atual)), '--mola-barra': MOLA_DA_BARRA.easing, '--mola-barra-dur': `${MOLA_DA_BARRA.duracao}ms` },
    },
        // Camadas: fundo de vidro (embaixo), a pílula da aba atual (no meio,
        // posicionada pelo índice --i) e os ícones por cima (D172)
        h('span', { class: 'barra-fundo', 'aria-hidden': 'true' }),
        h('span', { class: 'aba-gota', 'aria-hidden': 'true' }),
        aba('#/inicio', 'Início', 'casa'),
        aba('#/agenda', 'Agenda', 'calendario'),
        ministerios,
        aba('#/voce', 'Você', 'pessoa'),
    );
    // Toque, arrasto e voo da pílula como no Instagram (os links seguem sendo o caminho do teclado)
    ligarBarraLiquida(nav);
    return nav;
}

// Navegação da casa do Louvor: Escala, Montar (só o líder, RN-02),
// Repertórios e Equipe. Abas de texto com traço embaixo, no estilo editorial
// (diferente da barra de baixo, que é do app inteiro).
const NOME_DA_ABA = { '#/escala': 'Escala', '#/montar': 'Montar escala', '#/repertorios': 'Repertórios', '#/equipe': 'Equipe' };
export function navLouvor(conta, atual, ...acoes) {
    const lado = (rota, nome) => h('a', { href: rota, 'aria-current': atual === rota ? 'page' : null }, nome);
    // Só o nome, como título grande do iOS: o "Ministério de" em cima era óbvio
    // e empurrava a escala para baixo (4.3). Fora da Escala o título é menor.
    return h('div', { class: `casa-topo${atual === '#/escala' ? '' : ' casa-topo-parte'}` },
        h('div', { class: 'casa-linha' },
            h('div', null,
                // O h1 da tela é o nome do ministério; o leitor de tela ouve
                // também em qual parte está ("Louvor, Repertórios")
                h('h1', { class: 'casa-nome', tabindex: -1 }, 'Louvor', h('span', { class: 'sr-only' }, `, ${NOME_DA_ABA[atual]}`))),
            acoes.length ? h('div', { class: 'casa-acoes' }, acoes) : null),
        h('nav', { class: 'subnav', 'aria-label': 'Partes do Louvor' },
            veEscalaDoLouvor(conta) ? lado('#/escala', 'Escala') : null,
            eLiderDeLouvor(conta) ? lado('#/montar', 'Montar') : null,
            lado('#/repertorios', 'Repertórios'),
            lado('#/equipe', 'Equipe')));
}

// Cabeçalho da Mídia (D177, D178): o mesmo do Louvor, Escala · Montar · Equipe.
// Quem vê o quê vem do vínculo lido do banco ao abrir a tela, não da cópia da
// sessão (pode estar velha): até lá, só aparece a aba aberta e a Equipe.
const NOME_DA_ABA_MIDIA = { '#/midia/escala': 'Escala', '#/midia/montar': 'Montar escala', '#/midia/equipe': 'Equipe' };
export function navMidia(atual, ...acoes) {
    const lado = (rota, nome) => h('a', { href: rota, 'aria-current': atual === rota ? 'page' : null }, nome);
    const escala = lado('#/midia/escala', 'Escala');
    const montar = lado('#/midia/montar', 'Montar');
    escala.hidden = atual !== '#/midia/escala';
    montar.hidden = atual !== '#/midia/montar';
    const topo = h('div', { class: `casa-topo${atual === '#/midia/escala' ? '' : ' casa-topo-parte'}` },
        h('div', { class: 'casa-linha' },
            h('div', null,
                h('h1', { class: 'casa-nome', tabindex: -1 }, 'Mídia', h('span', { class: 'sr-only' }, `, ${NOME_DA_ABA_MIDIA[atual]}`))),
            acoes.length ? h('div', { class: 'casa-acoes' }, acoes) : null),
        h('nav', { class: 'subnav', 'aria-label': 'Partes da Mídia' }, escala, montar, lado('#/midia/equipe', 'Equipe')));
    // Depois de ler o banco: Escala para quem serve (e o admin), Montar para a liderança
    topo.mostrarAbas = ({ escala: veEscala, montar: veMontar }) => { escala.hidden = !veEscala; montar.hidden = !veMontar; };
    return topo;
}

export { iniciais, avatar } from '../util/foto.js';

// "Entrar com Google" + divisória "ou". Some se o Google não estiver ligado.
export function blocoGoogle(texto, aviso) {
    const botao = h('button', { type: 'button', class: 'botao-google botao-largo' },
        // Logo oficial do Google (arquivo do pacote de marca do "Sign in with
        // Google", em public/). Se o arquivo faltar, o botão fica só com o texto.
        h('img', { class: 'google-g', src: '/google-g.svg', alt: '', width: 20, height: 20,
            onerror: (e) => e.target.remove() }), texto);
    const bloco = h('div', { class: 'bloco-google', hidden: true }, botao, h('p', { class: 'divisoria' }, h('span', null, 'ou com e-mail')));
    botao.addEventListener('click', async () => {
        botao.disabled = true;
        botao.classList.add('carregando');
        try {
            await entrarComGoogle(); // sai do app; volta logado
        } catch (erro) {
            console.error(erro);
            aviso?.mostrar('Não foi possível abrir o Google. Tente de novo.');
            botao.disabled = false;
            botao.classList.remove('carregando');
        }
    });
    googleAtivo().then((ativo) => { bloco.hidden = !ativo; });
    return bloco;
}

// Campo de formulário com rótulo de verdade (acessível e com área de toque boa)
export function campo({ rotulo, nome, tipo = 'text', autocomplete, dica, ...resto }) {
    const id = `campo-${nome}`;
    const idDica = dica ? `${id}-dica` : null;
    return h('div', { class: 'campo' },
        h('label', { for: id }, rotulo),
        h('input', {
            id, name: nome, type: tipo, autocomplete, required: true,
            'aria-describedby': idDica, ...resto, // resto pode trocar o required
        }),
        dica && h('p', { class: 'campo-dica', id: idDica }, dica),
    );
}

// Caixa de mensagem que já existe (vazia) antes de receber texto: é o que faz
// o leitor de tela anunciar o erro quando ele aparece.
export function caixaDeAviso() {
    const caixa = h('p', { class: 'aviso-form', role: 'alert' });
    return {
        elemento: caixa,
        mostrar(texto, tipo = 'erro') {
            caixa.dataset.tipo = tipo;
            caixa.textContent = texto;
        },
        limpar() { caixa.textContent = ''; },
    };
}

// Pontinho no botão de oração quando há pedido esperando o pastor. Uma
// consulta por abertura de tela é barata (a função só olha os dele).
async function marcarPedidosDeOracao(botao) {
    const { data } = await supabase.rpc('pedidos_de_oracao_para_mim');
    const n = (data ?? []).filter((p) => !p.orado_em).length;
    if (!n || !botao.isConnected) return;
    botao.classList.add('tem-pedido');
    botao.setAttribute('aria-label', `Pedidos de oração: ${n} esperando`);
}
