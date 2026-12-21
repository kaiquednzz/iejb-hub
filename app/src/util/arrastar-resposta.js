// Responder arrastando (D187): na Escala, arrastar o topo do culto para a
// direita é "vou", para a esquerda é "não vou", como apagar um e-mail no
// iPhone. Atrás do topo aparece a cor da resposta e o ícone se desenha
// conforme o dedo avança; passou do ponto, o ícone dá um pulo e o celular
// vibra. Soltando ali, o topo volta com mola e a resposta fica 4 s esperando
// com "Desfazer" (só então vai para o banco: desfazer não manda aviso duplo
// aos líderes). Os botões continuam sendo o caminho do teclado e do leitor de
// tela; o gesto é atalho.
import { h, icone } from './dom.js';
import { mola, menosMovimento, vibrar } from './movimento.js';
import { avisoFixo } from './ilha.js';

const FOLGA = 10;           // px antes de decidir se é arrasto de lado ou rolagem
const PONTO = 0.34;         // fração da largura para valer
const VELOCIDADE = 0.65;    // px/ms: jogou para o lado, vale mesmo antes do ponto
const ESPERA = 4000;        // ms para desfazer
const VOLTAR = mola(0.62, 0.42);

// topo: o elemento que anda; cartao: onde mora a faixa de desfazer.
// saiu: a pessoa já avisou que não vai. responder(vai): a mesma função dos botões.
export function ligarRespostaArrastando({ topo, cartao, saiu, responder }) {
    if (!topo || !cartao) return;
    const pode = { vou: saiu, naoVou: !saiu };   // só a resposta que muda algo
    const fundo = h('div', { class: 'resposta-fundo', 'aria-hidden': 'true' },
        h('span', { class: 'resposta-lado resposta-vou' }, icone('certo'), h('b', null, 'Vou')),
        h('span', { class: 'resposta-lado resposta-nao' }, h('b', null, 'Não vou'), icone('fechar')));
    topo.classList.add('resposta-topo');
    topo.before(fundo);
    const envoltorio = h('div', { class: 'resposta' });
    fundo.replaceWith(envoltorio);
    envoltorio.append(fundo, topo);

    let gesto = null;
    let pendente = null;

    topo.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || pendente) return;
        // pega do meio (interrompe a volta com mola sem salto)
        const atual = new DOMMatrix(getComputedStyle(topo).transform).m41 || 0;
        topo.getAnimations().forEach((a) => a.cancel());
        topo.style.transform = atual ? `translateX(${atual}px)` : '';
        gesto = { id: e.pointerId, x0: e.clientX - atual, y0: e.clientY, lado: false, armado: false, amostras: [[e.timeStamp, e.clientX]], w: topo.offsetWidth };
    });

    topo.addEventListener('pointermove', (e) => {
        if (!gesto || e.pointerId !== gesto.id) return;
        const dx = e.clientX - gesto.x0;
        const dy = e.clientY - gesto.y0;
        if (!gesto.lado) {
            if (Math.abs(dy) > FOLGA && Math.abs(dy) > Math.abs(dx)) { gesto = null; return; }   // é rolagem
            if (Math.abs(dx) < FOLGA) return;
            gesto.lado = true;
            topo.setPointerCapture(e.pointerId);
            envoltorio.classList.add('arrastando');
        }
        gesto.amostras.push([e.timeStamp, e.clientX]);
        if (gesto.amostras.length > 5) gesto.amostras.shift();
        mover(dx);
    });

    const soltar = (e) => {
        if (!gesto || e.pointerId !== gesto.id) return;
        const g = gesto;
        gesto = null;
        if (!g.lado) return;
        envoltorio.classList.remove('arrastando');
        const x = new DOMMatrix(getComputedStyle(topo).transform).m41 || 0;
        const [ta, xa] = g.amostras[0];
        const [tb, xb] = g.amostras[g.amostras.length - 1];
        const v = tb > ta ? (xb - xa) / (tb - ta) : 0;
        const vai = x > 0;
        const valeu = e.type !== 'pointercancel' && (vai ? pode.vou : pode.naoVou)
            && (g.armado || (Math.abs(v) > VELOCIDADE && Math.sign(v) === Math.sign(x) && Math.abs(x) > g.w * 0.12));
        voltar(x);
        if (valeu) esperarParaResponder(vai);
    };
    topo.addEventListener('pointerup', soltar);
    topo.addEventListener('pointercancel', soltar);
    // Clique depois de arrastar não é clique
    topo.addEventListener('click', (e) => { if (envoltorio.dataset.arrastou) { e.preventDefault(); e.stopPropagation(); } }, true);

    function mover(dx) {
        const w = gesto.w;
        const vai = dx > 0;
        const permitido = vai ? pode.vou : pode.naoVou;
        // além do ponto (ou na direção que não muda nada), resiste
        const limite = permitido ? w * 0.62 : w * 0.08;
        const alem = Math.abs(dx) - limite;
        const x = alem > 0 ? Math.sign(dx) * (limite + (alem * w * 0.55) / (w + 0.55 * alem)) * (permitido ? 1 : 0.5) : dx;
        topo.style.transform = `translateX(${x.toFixed(1)}px)`;
        envoltorio.dataset.arrastou = '1';
        const p = Math.min(1, Math.abs(x) / (w * PONTO));
        envoltorio.dataset.lado = vai ? 'vou' : 'nao';
        envoltorio.classList.toggle('sem-efeito', !permitido);
        envoltorio.style.setProperty('--p', p.toFixed(3));
        // o traço do ícone se desenha junto com o dedo
        const caminho = fundo.querySelector(`.resposta-${vai ? 'vou' : 'nao'} path`);
        if (caminho) caminho.style.strokeDashoffset = String(1 - p);
        const armado = permitido && p >= 1;
        if (armado !== gesto.armado) {
            gesto.armado = armado;
            envoltorio.classList.toggle('armado', armado);
            if (armado) vibrar(12);
        }
    }

    function voltar(x) {
        topo.style.transform = '';
        envoltorio.classList.remove('armado');
        setTimeout(() => { delete envoltorio.dataset.arrastou; }, 0);
        if (menosMovimento() || !x) return;
        topo.animate([{ transform: `translateX(${x}px)` }, { transform: 'translateX(0px)' }], { duration: VOLTAR.duracao, easing: VOLTAR.easing });
    }

    // A resposta espera 4 s com "Desfazer"; depois vai para o banco
    function esperarParaResponder(vai) {
        const barra = h('span', { class: 'resposta-tempo', 'aria-hidden': 'true' });
        const desfazer = h('button', { type: 'button', class: 'botao-texto resposta-desfazer-botao' }, 'Desfazer');
        const faixa = h('div', { class: `resposta-desfazer ${vai ? 'vou' : 'nao'}`, role: 'status' },
            icone(vai ? 'certo' : 'fechar', 'icone icone-p'),
            h('span', null, vai ? 'Você vai. Avisando os líderes…' : 'Você não vai. Avisando os líderes…'),
            desfazer, barra);
        envoltorio.after(faixa);
        if (!menosMovimento()) {
            faixa.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
            barra.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ESPERA, easing: 'linear', fill: 'forwards' });
        }
        const enviar = () => {
            if (!pendente) return;
            limpar();
            // a ilha segura "Avisando…" até o banco responder (o avisar() da resposta fecha)
            avisoFixo('Avisando os líderes…');
            responder(vai);
        };
        const timer = setTimeout(enviar, ESPERA);
        // fechou o app no meio da espera: manda assim mesmo
        const aoSair = () => { if (document.visibilityState === 'hidden') enviar(); };
        document.addEventListener('visibilitychange', aoSair);
        pendente = { timer };
        function limpar() {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', aoSair);
            pendente = null;
            faixa.remove();
        }
        desfazer.addEventListener('click', () => { vibrar(8); limpar(); });
    }
}
