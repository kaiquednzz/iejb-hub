// Ponto de entrada. Decide qual tela mostrar a partir de 2 perguntas:
//   1. Tem alguém logado?           (sessão do Supabase Auth)
//   2. Em que estado está a conta?  (tabela conta: pendente, ativa...)
//
// Não há "roteador" de verdade: o app tem poucas telas e o estado da conta
// manda mais do que a URL. O hash só escolhe entre telas do mesmo "andar":
//   deslogado: boas-vindas, #/entrar ou #/pedir-acesso
//   conta pronta: #/inicio (porta de entrada, D40) e os módulos:
//     Louvor: #/escala, #/montar, #/repertorios, #/equipe (abas embaixo)
//     Eventos do site: #/eventos (admin e comunicação)
//     Financeiro: #/financeiro (tesouraria edita, pastor lê)
import './estilo/fontes.css';
import './estilo/tokens.css';
import './estilo/base.css';
import './estilo/componentes.css';
import './estilo/telas.css';
import './estilo/equipe.css';
import './estilo/montar.css';
import './estilo/midia.css';
import './estilo/eventos.css';
import './estilo/inicio.css';
import './estilo/financeiro.css';
import './estilo/computador.css';
import './estilo/toques.css';
import './estilo/sistema.css';
import './estilo/esqueletos.css';
import './estilo/caderno.css';
import './estilo/entrada.css';
import './estilo/altar.css';

import { supabase } from './supabase.js';
import { carregarConta } from './sessao.js';
import { fecharAbertura } from './util/abertura.js';
import { telaBoasVindas, telaEntrar } from './telas/entrar.js';
import { telaPedirAcesso } from './telas/pedir-acesso.js';
import { telaAguardando } from './telas/aguardando.js';
import { telaTrocarSenha } from './telas/trocar-senha.js';
import { telaEscala } from './telas/escala.js';
import { telaEscalaMidia } from './telas/midia/escala.js';
import { telaMontarMidia } from './telas/midia/montar.js';
import { telaEquipeMidia } from './telas/midia/equipe.js';
import { telaEquipe } from './telas/equipe/index.js';
import { telaMontar } from './telas/montar/index.js';
import { telaEventos } from './telas/eventos.js';
import { telaInicio } from './telas/inicio.js';
import { telaRepertorios } from './telas/repertorios.js';
import { telaCaderno } from './telas/caderno.js';
import { telaFinanceiro } from './telas/financeiro/index.js';
import { eLiderDeLouvor, veFinanceiro, cuidaDosEventos, veEscalaDoLouvor } from './sessao.js';
import { sincronizarPush } from './util/push.js';
import { limparRetornoDoGoogle } from './util/google.js';
import { telaErro } from './telas/erro.js';
import { telaTestemunha } from './telas/testemunha.js';
import { telaDocumento } from './telas/documentos.js';
import { sincronizarLateral, barraAbas } from './telas/moldura.js';
import { telaVoce } from './telas/voce.js';
import { telaOracao } from './telas/oracao.js';
import { telaConquistas, registrarAcesso } from './telas/conquistas.js';
import { telaPessoa, telaIgreja } from './telas/pessoa.js';
import { telaAgenda } from './telas/agenda.js';
import { corDoTopo } from './util/tema.js';
import { procurarRevelacao } from './util/revelacao.js';
import './estilo/colecao.css';
import './estilo/alvos.css';
import './estilo/historias.css';
import { ligarTituloCompacto, ligarPuxarParaAtualizar } from './util/rolagem.js';
import { telaMinisterios, telaMinisterio } from './telas/ministerios.js';
import { telaInstalar, telaAbrirNoApp } from './telas/instalar.js';
import { precisaInstalar, registrarServiceWorker } from './pwa.js';
import { apagarCopiasLocais } from './offline.js';
import { ligarToques } from './util/toques.js';
import { ligarMovimento, trocaDoCartao, cartaoNaTelaNova } from './util/movimento.js';
import { ligarDetalhes } from './util/detalhes.js';
import { vigiarConexao } from './util/conexao.js';
import { ligarMonitor } from './util/monitor.js';
import { ligarVoltarArrastando } from './util/voltar-arrastando.js';
import { esquecerTudo } from './util/memoria.js';

ligarToques();
ligarDetalhes();
ligarMovimento();

const raiz = document.getElementById('app');
let rodada = 0;          // descarta resultados de decisões antigas que chegarem atrasadas
let usuarioAtual;        // undefined = ainda não decidiu nenhuma vez
let contaPronta = null;  // conta ativa e sem senha temporária: pode navegar pelas abas

// Montar escala é só do líder de louvor e Eventos (do site) só do admin;
// para os outros cai na escala
const ROTAS_DA_CONTA = {
    '#/inicio': telaInicio,
    '#/midia/escala': telaEscalaMidia,
    '#/midia/montar': telaMontarMidia,
    '#/midia/equipe': telaEquipeMidia,
    '#/escala': (conta) => (veEscalaDoLouvor(conta) ? telaEscala(conta) : telaRepertorios(conta)),
    '#/repertorios': telaRepertorios,
    '#/caderno': telaCaderno,
    '#/equipe': telaEquipe,
    '#/montar': (conta) => (eLiderDeLouvor(conta) ? telaMontar(conta) : telaEscala(conta)),
    '#/eventos': (conta) => (cuidaDosEventos(conta) ? telaEventos(conta) : telaInicio(conta)),
    '#/financeiro': (conta) => (veFinanceiro(conta) ? telaFinanceiro(conta) : telaInicio(conta)),
    '#/pessoas': (conta) => (conta.e_administrador ? telaEquipe(conta, { area: 'pessoas' }) : telaInicio(conta)),
    '#/voce': telaVoce,
    '#/oracao': telaOracao,
    '#/conquistas': telaConquistas,
    '#/igreja': telaIgreja,
    '#/agenda': telaAgenda,
    '#/ministerios': telaMinisterios,
    '#/privacidade': (conta) => telaDocumento('privacidade', conta),
    '#/termos': (conta) => telaDocumento('termos', conta),
};
// Que item da barra lateral acende: a rota que de fato abriu (quem não pode
// montar escala cai na Escala, quem não vê o financeiro cai no Início...)
// Link de um culto (#/culto/<id>, o que vai na mensagem do repertório no
// WhatsApp): abre a Escala, que procura o culto e abre o repertório dele.
// Link de um aviso do mural (#/mural/<id>): abre o Início no aviso.
const LINK_DE_CULTO = /^#\/culto\/[\w-]+$/;
const LINK_DO_MURAL = /^#\/mural\/[\w-]+$/;
const linkCompartilhado = (hash) => LINK_DE_CULTO.test(hash) || LINK_DO_MURAL.test(hash);
// Página de um ministério (D71): #/ministerio/<id>
const PAGINA_DE_MINISTERIO = /^#\/ministerio\/([\w-]+)$/;
// Perfil de uma pessoa (D157): #/pessoa/<id>
const PERFIL = /^#\/pessoa\/([\w-]+)$/;
function rotaAberta(conta) {
    const h = location.hash;
    if (LINK_DE_CULTO.test(h)) return veEscalaDoLouvor(conta) ? '#/escala' : '#/repertorios';
    if (h === '#/escala' && !veEscalaDoLouvor(conta)) return '#/repertorios';
    // Mídia confere o vínculo atual no banco ao abrir a tela. Não bloquear
    // aqui com a cópia de permissões carregada no login: ela pode estar velha
    // se alguém acabou de ser promovido ou removido do ministério.
    if (LINK_DO_MURAL.test(h)) return '#/inicio';
    if (PAGINA_DE_MINISTERIO.test(h) || PERFIL.test(h)) return h;
    if (h === '#/montar' && !eLiderDeLouvor(conta)) return '#/escala';
    if ((h === '#/eventos' && !cuidaDosEventos(conta)) || (h === '#/financeiro' && !veFinanceiro(conta))
        || (h === '#/pessoas' && !conta.e_administrador)) return '#/inicio';
    return ROTAS_DA_CONTA[h] ? h : '#/inicio';
}
// Toda tela de quem já entrou leva a barra lateral (o CSS só a mostra no
// computador) e a barra de abas (só no celular e no tablet)
function telaDaConta(conta) {
    const rota = rotaAberta(conta);
    const pagina = PAGINA_DE_MINISTERIO.exec(rota);
    const perfil = PERFIL.exec(rota);
    const tela = pagina ? telaMinisterio(conta, pagina[1]) : perfil ? telaPessoa(conta, perfil[1]) : (ROTAS_DA_CONTA[rota] ?? telaInicio)(conta);
    // O caderno (D91) ocupa a tela toda, sem barras: é um objeto na mesa
    if (rota === '#/caderno') return tela;
    tela.dataset.lateral = rota; // a barra lateral é uma só, fora da tela (sincronizarLateral)
    tela.append(barraAbas(conta, rota));
    return tela;
}
// Sem login: boas-vindas, entrar, pedir acesso e os documentos
const ROTAS_SEM_CONTA = {
    '#/entrar': telaEntrar,
    '#/pedir-acesso': telaPedirAcesso,
    '#/privacidade': () => telaDocumento('privacidade'),
    '#/termos': () => telaDocumento('termos'),
};

// Testemunha da contagem (D61): abre pelo QR, para QUALQUER pessoa, logada
// ou não e sem instalar o app (quem ajuda a contar só aponta a câmera).
const TESTEMUNHA = /^#\/testemunha\/([0-9a-f]{64})$/;

async function decidirTela() {
    const minhaRodada = ++rodada;

    const testemunha = location.hash.match(TESTEMUNHA);
    if (testemunha) {
        contaPronta = null;
        mostrar(telaTestemunha(testemunha[1]));
        return;
    }

    // No celular o Hub só roda instalado (D-PWA). A instalação vem ANTES do
    // login: no iPhone o app da tela de início não enxerga a sessão do Safari,
    // então quem entrasse pelo Safari cairia deslogado ao abrir o ícone.
    if (precisaInstalar()) {
        // Veio pelo link de um culto (WhatsApp): explica como abrir pelo app
        mostrar(linkCompartilhado(location.hash) ? telaAbrirNoApp() : telaInstalar());
        return;
    }

    // getSession espera o supabase-js trocar o ?code= do Google pela sessão
    const { data: { session } } = await supabase.auth.getSession();
    limparRetornoDoGoogle();
    usuarioAtual = session?.user.id ?? null;

    let tela;
    contaPronta = null;
    if (!session) {
        tela = (ROTAS_SEM_CONTA[location.hash] ?? telaBoasVindas)();
    } else {
        // Logado: o #/pedir-acesso não faz mais sentido (e voltaria ao sair)
        // (o link de um culto ou do mural fica: a Escala e o Início usam)
        if (location.hash && !ROTAS_DA_CONTA[location.hash] && !linkCompartilhado(location.hash) && !PAGINA_DE_MINISTERIO.test(location.hash) && !PERFIL.test(location.hash)) history.replaceState(null, '', location.pathname);
        const { conta, erro } = await carregarConta(session.user.id);
        if (erro) tela = telaErro(erro, decidirTela);
        // pendente, recusada ou desativada: a tela explica cada caso
        else if (conta.estado !== 'ativa') tela = telaAguardando(conta, decidirTela);
        else if (conta.senha_temporaria) tela = telaTrocarSenha(conta);
        else {
            contaPronta = conta;
            tela = telaDaConta(conta);
            sincronizarPush(); // sem await: não atrasa a tela
            registrarAcesso(); // 1 ponto por dia (D156), também sem await
            setTimeout(() => procurarRevelacao(conta), 1500); // selo novo? revelação (D174)
        }
    }

    if (minhaRodada !== rodada) return; // outra decisão mais nova já começou
    mostrar(tela);
}

// Que tipo de troca é (D78), para a animação ter o sentido de app nativo:
//   aba     → abas de baixo, ou abas irmãs (Escala/Montar/...): troca no lugar
//   avanca  → entrou num nível mais fundo (Ministérios → Louvor): empurra da direita
//   volta   → o contrário: a tela de antes volta da esquerda
const ABAS = ['#/inicio', '#/agenda', '#/ministerios', '#/voce'];
const IRMAS = ['#/escala', '#/montar', '#/repertorios', '#/equipe', '#/midia/escala', '#/midia/montar', '#/midia/equipe'];
const nivel = (rota) => (ABAS.includes(rota) || rota === '' ? 0 : 1);
let rotaAnterior = location.hash;
function tipoDeTroca(de, para, { computador = true } = {}) {
    // Caderno (D91): a capinha cresce até virar o caderno, e volta
    if (de === '#/caderno' || para === '#/caderno') return 'caderno';
    // No computador a barra lateral fica parada e a tela só troca (sem empurrar, que cortava os cartões na borda da barra)
    if (computador && matchMedia('(min-width: 1024px)').matches) return 'computador';
    if (ABAS.includes(para) && ABAS.includes(de)) return 'aba';
    if (IRMAS.includes(para) && IRMAS.includes(de)) return 'aba';
    return nivel(para) > nivel(de) ? 'avanca' : nivel(para) < nivel(de) ? 'volta' : 'aba';
}

// Troca a tela com a View Transitions API quando existe (Chrome, Safari 18+).
// A tela velha sai rápido e desfocando; só então a nova entra (nada de duas
// telas sobrepostas, que é o que entrega "site"). Ver base.css.
// Numa troca de tela, o que já veio pronto aparece pronto, como num app
// nativo (D84): as entradas em cascata ("subir") dos blocos que nasceram com
// a tela pulam para o fim. O que chega depois do banco continua entrando.
function pularEntradas(tela) {
    for (const anim of tela.getAnimations({ subtree: true })) {
        if (anim.animationName === 'subir' && anim.effect?.getTiming().iterations !== Infinity) anim.finish();
    }
}

// Cada tela lembra até onde você rolou (etapa 1 do UX premium), como as
// abas do iPhone: trocar de aba ou voltar te devolve no mesmo ponto. Entrar
// num nível mais fundo (avança) começa do topo, como no app nativo.
const rolagens = new Map(); // rota → scrollY

// Tela que ainda não tinha o conteúdo (veio do banco agora): volta para a
// posição assim que ela crescer o bastante. Desiste em 1,5 s ou se a pessoa
// mexer na tela antes, para nunca puxar a rolagem de quem já está lendo.
function esperarAltura(alvo) {
    const fim = Date.now() + 1500;
    const parar = () => { observador.disconnect(); removeEventListener('touchstart', parar); removeEventListener('wheel', parar); };
    const observador = new ResizeObserver(() => {
        if (Date.now() > fim) return parar();
        window.scrollTo({ top: alvo, behavior: 'instant' });
        if (window.scrollY >= alvo - 1) parar();
    });
    observador.observe(raiz);
    addEventListener('touchstart', parar, { passive: true, once: true });
    addEventListener('wheel', parar, { passive: true, once: true });
    setTimeout(parar, 1500);
}

function mostrar(tela) {
    const jaTinhaTela = Boolean(raiz.firstElementChild?.matches('.tela'));
    if (jaTinhaTela) rolagens.set(rotaAnterior, window.scrollY);
    let rolagem = 0;
    const trocar = () => {
        corDoTopo(null); // cada tela começa com a cor padrão do topo
        raiz.replaceChildren(tela);
        sincronizarLateral(contaPronta, tela.dataset.lateral);
        if (jaTinhaTela) pularEntradas(tela);
        cartaoNaTelaNova(tela, troca); // D187: o cartão tocado cresce até a tela (e volta)
        ligarTituloCompacto(tela);
        // Leitor de tela: anuncia a tela nova lendo o título dela
        tela.querySelector('h1')?.focus({ preventScroll: true });
        // 'instant': o html tem scroll-behavior smooth, e aqui não pode deslizar
        window.scrollTo({ top: rolagem, behavior: 'instant' });
        if (window.scrollY < rolagem - 1) esperarAltura(rolagem);
    };
    // Depois do gesto de voltar (D88) a tela já saiu deslizando: sem transição
    const depoisDoGesto = Boolean(document.documentElement.dataset.semTransicao);
    delete document.documentElement.dataset.semTransicao;
    const semMovimento = depoisDoGesto || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const para = location.hash;
    const troca = (!semMovimento && trocaDoCartao(rotaAnterior, para)) || tipoDeTroca(rotaAnterior, para);
    document.documentElement.dataset.troca = troca;
    // O sentido (voltar a uma aba/tela devolve a rolagem) vale também no computador, onde a animação é outra
    const sentido = tipoDeTroca(rotaAnterior, para, { computador: false });
    if (sentido === 'aba' || sentido === 'volta') rolagem = rolagens.get(para) ?? 0;
    rotaAnterior = para;
    const animar = () => {
        if (document.startViewTransition && !semMovimento && raiz.firstElementChild?.matches('.tela')) {
            document.startViewTransition(trocar);
        } else {
            trocar();
        }
        fecharAbertura(); // a primeira tela entrou: a logo pode sair (D51)
    };
    // O toque responde na hora (D180): a tela nova entra já, com o esqueleto, e
    // os dados chegam por cima. Antes a troca esperava a rede até 350 ms e o
    // toque parecia ignorado.
    animar();
}


// Reage a login, logout e troca de senha.
// Atenção: não chamar o Supabase DENTRO deste callback (com await) — o
// supabase-js segura um "cadeado" da sessão enquanto ele roda e a chamada
// ficaria esperando para sempre. Por isso o setTimeout joga para depois.
supabase.auth.onAuthStateChange((evento, sessao) => {
    if (evento === 'SIGNED_OUT') { apagarCopiasLocais(); esquecerTudo(); rolagens.clear(); }
    if (usuarioAtual === undefined) return; // a primeira decisão ainda está rodando
    const mudouQuem = (sessao?.user.id ?? null) !== usuarioAtual;
    if (evento === 'USER_UPDATED' || evento === 'SIGNED_OUT' || mudouQuem) {
        setTimeout(decidirTela, 0);
    }
});

// Tocar na aba em que você já está sobe a tela até o topo (iPhone, Instagram).
// O link aponta para o mesmo #, então o hashchange nem dispararia.
document.addEventListener('click', (evento) => {
    const aba = evento.target.closest?.('a[aria-current="page"]');
    if (!aba || aba.getAttribute('href') !== location.hash) return;
    evento.preventDefault();
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});

window.addEventListener('hashchange', () => {
    // Trocar de aba não precisa buscar a conta de novo. Âncoras dentro da
    // tela (#culto-...) não são rotas: deixa o navegador só rolar até elas.
    const eRota = location.hash === '' || location.hash.startsWith('#/');
    if (TESTEMUNHA.test(location.hash)) return decidirTela();
    if (contaPronta) { if (eRota) mostrar(telaDaConta(contaPronta)); }
    else if (!usuarioAtual) decidirTela();
});

registrarServiceWorker();
// Puxar para atualizar (só no app instalado: no Safari a página já faz isso)
ligarPuxarParaAtualizar(() => { if (contaPronta) mostrar(telaDaConta(contaPronta)); });
decidirTela();

vigiarConexao();
ligarVoltarArrastando();
ligarMonitor();

// I6: posição do ponteiro para a luz do altar (altar.css); só com mouse e sem "reduzir movimento"
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let quadro = 0;
    addEventListener('pointermove', (e) => {
        if (quadro) return;
        quadro = requestAnimationFrame(() => {
            quadro = 0;
            document.documentElement.style.setProperty('--luz-x', `${e.clientX}px`);
            document.documentElement.style.setProperty('--luz-y', `${e.clientY}px`);
        });
    }, { passive: true });
}

// I1: o avatar do mural que foi tocado leva o nome da transição; a foto do perfil (altar.css) tem o mesmo
document.addEventListener('click', (e) => {
    const foto = e.target.closest?.('a[href^="#/pessoa/"]')?.querySelector('.pessoa-avatar');
    if (!foto) return;
    document.querySelector('.pessoa-avatar[style*="avatar-perfil"]')?.style.removeProperty('view-transition-name');
    foto.style.viewTransitionName = 'avatar-perfil';
}, true);
