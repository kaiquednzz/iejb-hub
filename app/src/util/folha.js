// "Folha": o painel que sobe de baixo no iPhone (bottom sheet).
//
// Usa <dialog> com showModal(), que já resolve de graça o que dá mais
// trabalho num modal: prende o foco dentro dele (Tab não escapa), fecha com
// Esc, deixa o resto da página inerte para o leitor de tela e devolve o foco
// para o botão que abriu quando fecha.
import { h, icone } from './dom.js';
import { origemDoToque, nascerDoBotao, voltarAoBotao } from './movimento.js';

let contador = 0;

// Trava a rolagem da página atrás da folha.
// Não dá pra usar só overflow:hidden no <html>: no Safari do iPhone, com a
// página já rolada, o <dialog> fica deslocado (aparece no meio da tela,
// cortado). Prender o <body> no lugar (position:fixed + top negativo) zera a
// rolagem de verdade sem a página "pular", e na hora de fechar devolvemos a
// posição. Conta quantas folhas estão abertas (uma pode abrir outra).
let folhasAbertas = 0;
let rolagemGuardada = 0;
function travarRolagem() {
    if (folhasAbertas++ > 0) return;
    rolagemGuardada = window.scrollY;
    const corpo = document.body.style;
    corpo.position = 'fixed';
    corpo.top = `-${rolagemGuardada}px`;
    corpo.left = '0';
    corpo.right = '0';
    document.documentElement.classList.add('com-folha');
}
function destravarRolagem() {
    if (--folhasAbertas > 0) return;
    folhasAbertas = 0;
    const corpo = document.body.style;
    corpo.position = corpo.top = corpo.left = corpo.right = '';
    document.documentElement.classList.remove('com-folha');
    window.scrollTo({ top: rolagemGuardada, behavior: 'instant' });
}

export function abrirFolha({ titulo, conteudo, aoFechar }) {
    // Quem abriu (o botão tocado): a folha nasce dele e volta para ele (D187)
    const origem = origemDoToque();
    const idTitulo = `folha-titulo-${++contador}`;
    const fecharBotao = h('button', { type: 'button', class: 'folha-fechar', 'aria-label': 'Fechar' }, icone('fechar'));

    const dialogo = h('dialog', { class: 'folha', 'aria-labelledby': idTitulo },
        h('div', { class: 'folha-caixa' },
            h('div', { class: 'folha-alca', 'aria-hidden': 'true' }),
            h('header', { class: 'folha-topo' },
                h('h2', { id: idTitulo }, titulo),
                fecharBotao,
            ),
            h('div', { class: 'folha-conteudo' }, conteudo),
        ),
    );

    let fechando = false;
    // arrastada: fechou pelo gesto, a caixa já está no meio do caminho e só
    // termina de descer dali (sem a animação do CSS, que começaria do topo)
    function fechar({ arrastada = null } = {}) {
        if (fechando) return;
        fechando = true;
        let terminou = false;
        const terminar = () => {
            if (terminou) return; // animationend e o setTimeout de garantia podem chegar os dois
            terminou = true;
            dialogo.close();
            dialogo.remove();
            destravarRolagem();
            aoFechar?.();
        };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return terminar();
        // Nasceu de um botão que continua na tela: volta para dentro dele,
        // partindo de onde a caixa está (mesmo se ainda estava abrindo)
        const deVolta = doBotao && !arrastada ? voltarAoBotao(caixa, origem) : null;
        if (deVolta) {
            dialogo.classList.add('saindo-botao');
            deVolta.finished.then(terminar, terminar);
            setTimeout(terminar, 500);
            return;
        }
        // Fechou ainda subindo: cancela a subida (feita pelo JS), senão ela
        // ficaria por cima da animação de descida do CSS
        caixa.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation)) a.cancel(); });
        if (arrastada) {
            // Continua na velocidade do dedo: quanto mais rápido soltou, mais curta
            const falta = caixa.offsetHeight - arrastada.y;
            const duracao = Math.max(140, Math.min(320, falta / Math.max(arrastada.velocidade, 1)));
            dialogo.classList.add('saindo-arrastada');
            caixa.animate([{ transform: `translateY(${arrastada.y}px)` }, { transform: 'translateY(100%)' }],
                { duration: duracao, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' }).finished.then(terminar, terminar);
            setTimeout(terminar, duracao + 200);
            return;
        }
        dialogo.classList.remove('do-botao'); // a saída de baixo (ou do meio) é a do CSS
        dialogo.classList.add('saindo');
        dialogo.addEventListener('animationend', terminar, { once: true });
        setTimeout(terminar, 400); // garantia se a animação não disparar
    }

    fecharBotao.addEventListener('click', fechar);
    // Esc: em vez de sumir seco, sai com a animação
    dialogo.addEventListener('cancel', (evento) => { evento.preventDefault(); fechar(); });
    // Toque no fundo escurecido (fora da caixa) fecha
    dialogo.addEventListener('click', (evento) => { if (evento.target === dialogo) fechar(); });

    document.body.append(dialogo);
    travarRolagem();
    const caixa = dialogo.querySelector('.folha-caixa');
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Com um botão de origem, a folha cresce dele no celular e no computador;
    // sem (aberta por teclado ou depois de esperar a rede), sobe de baixo
    const doBotao = !reduzido && Boolean(origem);
    const comAnimacao = !reduzido && (doBotao || !matchMedia('(min-width: 720px)').matches); // no computador quem anima é o CSS (cartão no meio)
    if (doBotao) dialogo.classList.add('do-botao');
    if (comAnimacao) caixa.style.visibility = 'hidden';
    dialogo.showModal();
    if (comAnimacao) {
        // Espera 2 quadros: o iPhone termina de posicionar o <dialog> e só
        // então a folha sobe. Escondida nesse meio tempo (~30ms, imperceptível).
        requestAnimationFrame(() => requestAnimationFrame(() => {
            caixa.style.visibility = '';
            if (doBotao && nascerDoBotao(caixa, origem)) return;
            dialogo.classList.remove('do-botao');
            if (matchMedia('(min-width: 720px)').matches) return; // o CSS (cartão no meio) já anima
            caixa.animate(
                [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
                { duration: 550, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }, // --ease-ios
            );
        }));
    }
    if (!matchMedia('(min-width: 720px)').matches) ligarArraste(caixa, dialogo, fechar);
    // Não abrir o teclado do celular sozinho: foca o título, não o 1º campo.
    // preventScroll: a folha ainda está lá embaixo (subindo); sem isso o
    // Safari rola a tela atrás do foco e a folha "pula" no meio da animação.
    dialogo.querySelector('h2').setAttribute('tabindex', '-1');
    dialogo.querySelector('h2').focus({ preventScroll: true });

    return { fechar, elemento: dialogo, trocarConteudo: (novo) => dialogo.querySelector('.folha-conteudo').replaceChildren(novo) };
}

// Pergunta "tem certeza?" e devolve true/false.
export function confirmar({ titulo, texto, botao = 'Confirmar', perigo = false }) {
    return new Promise((resolver) => {
        let resposta = false;
        const sim = h('button', { type: 'button', class: perigo ? 'botao-perigo botao-largo' : 'botao-principal botao-largo' }, botao);
        const nao = h('button', { type: 'button', class: 'botao-secundario botao-largo' }, 'Cancelar');
        const folha = abrirFolha({
            titulo,
            conteudo: h('div', { class: 'form' }, h('p', { class: 'folha-texto' }, texto), sim, nao),
            aoFechar: () => resolver(resposta),
        });
        sim.addEventListener('click', () => { resposta = true; folha.fechar(); });
        nao.addEventListener('click', () => folha.fechar());
    });
}

// Mensagem curta que aparece e some sozinha ("Salvo", "Pedido aprovado").
// role=status: o leitor de tela lê sem roubar o foco.
// É um popover para ir à "camada de cima" do navegador: sem isso, com uma
// folha aberta (o <dialog> também mora lá), o aviso ficaria escondido atrás.
let caixaToast;
export function avisar(texto) {
    const comPopover = typeof HTMLElement.prototype.showPopover === 'function';
    if (!caixaToast) {
        caixaToast = h('div', { class: 'toast', role: 'status', popover: comPopover ? 'manual' : null });
        document.body.append(caixaToast);
    }
    caixaToast.textContent = texto;
    caixaToast.classList.remove('visivel');
    if (comPopover) {
        // Esconder e mostrar de novo põe o aviso acima da folha aberta mais recente
        if (caixaToast.matches(':popover-open')) caixaToast.hidePopover();
        caixaToast.showPopover();
    }
    void caixaToast.offsetWidth; // reinicia a animação se dois avisos vierem seguidos
    caixaToast.classList.add('visivel');
    clearTimeout(caixaToast.timer);
    caixaToast.timer = setTimeout(() => {
        caixaToast.classList.remove('visivel');
        if (comPopover) setTimeout(() => caixaToast.matches(':popover-open') && caixaToast.hidePopover(), 400);
    }, 2600);
}

// Fala algo só para o leitor de tela (sem aviso na tela).
let caixaAnuncio;
export function anunciar(texto) {
    if (!caixaAnuncio) {
        caixaAnuncio = h('div', { class: 'sr-only', role: 'status' });
        document.body.append(caixaAnuncio);
    }
    caixaAnuncio.textContent = '';
    setTimeout(() => { caixaAnuncio.textContent = texto; }, 60); // a região tem que existir antes do texto
}

// Arrastar para baixo fecha a folha (D122), como no iPhone: a alça desenhada
// em cima prometia esse gesto e ele não existia. Vale da alça, do título ou
// do conteúdo quando ele já está no topo da rolagem (senão o dedo só rola).
//   - a caixa segue o dedo; o fundo escuro clareia junto
//   - soltou depois de 1/3 da altura, ou num gesto rápido para baixo: fecha
//   - senão volta para o lugar com mola
// O X, o Esc e o toque fora continuam (gesto nunca é o único jeito).
// Com "reduzir movimento" o gesto continua, só a volta é direta.
const LIMIAR = 8;          // px antes de decidir se é arraste ou rolagem
const VELOCIDADE = 0.5;    // px/ms: "jogou" a folha para baixo
function ligarArraste(caixa, dialogo, fechar) {
    let inicio = null;     // { y, t, rolagem }
    let arrastando = false;
    let ultimo = null;     // { y, t } para medir a velocidade na soltura
    let velocidade = 0;
    const ignorar = 'input, textarea, select, [contenteditable], input[type="range"]';

    caixa.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1 || e.target.closest(ignorar)) { inicio = null; return; }
        const y = e.touches[0].clientY;
        inicio = { y, t: e.timeStamp, rolagem: caixa.scrollTop };
        ultimo = { y, t: e.timeStamp };
        arrastando = false;
        velocidade = 0;
    }, { passive: true });

    // Não passivo: quando vira arraste, o preventDefault impede a rolagem
    caixa.addEventListener('touchmove', (e) => {
        if (!inicio) return;
        const y = e.touches[0].clientY;
        const dy = y - inicio.y;
        if (!arrastando) {
            // Só vira arraste se for para baixo e a caixa estiver no topo
            if (dy < LIMIAR || inicio.rolagem > 0 || caixa.scrollTop > 0) {
                if (Math.abs(dy) >= LIMIAR) inicio = null; // é rolagem: deixa
                return;
            }
            arrastando = true;
            inicio.y = y; // começa do ponto em que virou arraste (sem pulo)
            caixa.getAnimations().forEach((a) => a.cancel()); // ainda subindo: o dedo manda
        }
        e.preventDefault();
        const passo = y - ultimo.y;
        const tempo = Math.max(e.timeStamp - ultimo.t, 1);
        velocidade = 0.8 * (passo / tempo) + 0.2 * velocidade; // suaviza o tremido do dedo
        ultimo = { y, t: e.timeStamp };
        const desloc = Math.max(0, y - inicio.y);
        caixa.style.transform = `translateY(${desloc}px)`;
        dialogo.style.setProperty('--puxada', Math.min(desloc / caixa.offsetHeight, 1).toFixed(3));
    }, { passive: false });

    const soltar = () => {
        if (!inicio || !arrastando) { inicio = null; return; }
        const desloc = Math.max(0, ultimo.y - inicio.y);
        inicio = null;
        arrastando = false;
        if (desloc > caixa.offsetHeight / 3 || velocidade > VELOCIDADE) {
            fechar({ arrastada: { y: desloc, velocidade: Math.max(velocidade, VELOCIDADE) } });
            return;
        }
        // Volta para o lugar
        caixa.style.transform = '';
        dialogo.style.removeProperty('--puxada');
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            caixa.animate([{ transform: `translateY(${desloc}px)` }, { transform: 'translateY(0)' }],
                { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
        }
    };
    caixa.addEventListener('touchend', soltar);
    caixa.addEventListener('touchcancel', soltar);
}
