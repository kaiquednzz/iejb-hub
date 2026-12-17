// A folha que vira no Caderno do Louvor (D169). Separada da tela porque é
// um objeto com física própria, não uma animação.
//
// Como é feita: a página é copiada em TIRAS verticais encadeadas (cada tira
// gira na borda direita da anterior), com a página na frente e, na página
// dupla, a página seguinte no verso.
//
// O que a faz parecer papel:
// - Dois ângulos, não um. H é o da parte presa na costura; T é o da ponta.
//   A diferença entre eles é a dobra, e ela se concentra nas tiras perto da
//   ponta (papel perto da costura quase não dobra).
// - Puxando, a ponta segue o dedo e a costura vem atrás (mola). Solta, a
//   costura cai como coisa pesada (aceleração e um pouco de ar) e a ponta
//   vem atrasada, flutuando; na mesa a folha quica de leve e para.
// - Sem torção: girar as tiras no eixo horizontal abre fresta entre elas
//   (retângulos não formam superfície torcida); testado e descartado.
// - Luz: cada tira escurece conforme fica de lado e ganha um brilho quando
//   passa pelo ângulo da luz; a sombra na página de baixo cobre o pedaço
//   que a folha esconde e anda com a ponta.

export const FRACO = (navigator.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency ?? 8) <= 2;
export const TIRAS = FRACO ? 6 : 12;
const RAD = Math.PI / 180;
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
// Quanto da dobra cabe na tira i (0 na costura, 1 na ponta), por número de tiras
const PESOS = new Map();
const pesoDaDobra = (n) => {
    if (!PESOS.has(n)) PESOS.set(n, Array.from({ length: n }, (_, i) => (i / (n - 1)) ** 1.7));
    return PESOS.get(n);
};

// --- A forma --------------------------------------------------------------------

function copiar(pagina) {
    const c = pagina.cloneNode(true);
    c.removeAttribute('id');
    // A cópia é só imagem da folha virando: os botões dela não levam Tab nem clique
    c.inert = true;
    for (const b of c.querySelectorAll('.batendo')) b.classList.remove('batendo');
    return c;
}

// Monta a folha. `pagina`: o elemento da página (copiado); `verso`: a página
// do verso (página dupla) ou nada (papel pautado). `n`: quantas tiras (as
// folhas que só passam voando, indo longe, usam menos: ninguém vê a curva).
export function criarFolha(pagina, largura, altura, verso = null, n = TIRAS) {
    const TIRAS = n;
    const PESO_DOBRA = pesoDaDobra(n);
    const el = h('div', 'folha-virando');
    el.style.setProperty('--tiras', n);
    const sombra = h('div', 'virada-sombra');
    const borda = h('div', 'virada-borda');
    // O chão: a página de baixo, onde a sombra cai (corta o que passa da página)
    const chao = h('div', 'virada-chao');
    chao.append(sombra, borda);
    const fatia = largura / TIRAS;
    const tiras = [];
    let pai = el;
    for (let i = 0; i < TIRAS; i++) {
        const copia = copiar(pagina);
        const conteudo = h('div', 'tira-conteudo');
        Object.assign(conteudo.style, { left: `${-i * fatia}px`, width: `${largura}px`, height: `${altura}px` });
        conteudo.append(copia);
        let copiaVerso = null;
        const faceVerso = h('div', `tira-face tira-verso${verso ? ' com-pagina' : ''}`);
        if (verso) {
            // Deitada à esquerda, a tira i fica entre (i+1) e i fatias da
            // lombada: mostra a fatia que começa em (TIRAS-1-i) fatias da borda
            copiaVerso = copiar(verso);
            const cv = h('div', 'tira-conteudo');
            Object.assign(cv.style, { left: `${-(TIRAS - 1 - i) * fatia}px`, width: `${largura}px`, height: `${altura}px` });
            cv.append(copiaVerso);
            faceVerso.append(cv);
        }
        // A luz em duas metades por tira: o tom de cada metade fica entre o da
        // tira e o da vizinha, e os degraus entre tiras somem (sem gradiente)
        const sombraFrente = [h('div', 'tira-luz luz-a'), h('div', 'tira-luz luz-b')];
        const brilhoFrente = h('div', 'tira-brilho');
        const sombraVerso = [h('div', 'tira-luz luz-b'), h('div', 'tira-luz luz-a')];   // no verso o lado inverte
        const brilhoVerso = h('div', 'tira-brilho');
        faceVerso.append(...sombraVerso, brilhoVerso);
        const faceFrente = h('div', 'tira-face tira-frente');
        faceFrente.append(conteudo, ...sombraFrente, brilhoFrente);
        const tira = h('div', `tira ${i === 0 ? 'tira-primeira' : 'tira-seguinte'}${i === TIRAS - 1 ? ' tira-ultima' : ''}`);
        tira.append(faceFrente, faceVerso);
        pai.append(tira);
        tiras.push({ tira, sombraFrente, brilhoFrente, sombraVerso, brilhoVerso, copia, copiaVerso });
        pai = tira;
    }

    let largo = largura;
    const angulos = new Array(TIRAS).fill(0);
    return {
        el, chao,
        largura: () => largo,
        // A cópia rola até onde a página estava (ela pode ter rolado depois de copiada)
        rolar(rolagem = 0, rolagemVerso = 0) {
            for (const t of tiras) {
                const r = t.copia.querySelector('.papel-rolagem');
                if (r) r.scrollTop = rolagem;
                const rv = t.copiaVerso?.querySelector('.papel-rolagem');
                if (rv) rv.scrollTop = rolagemVerso;
            }
        },
        // H: ângulo da costura; T: da ponta (0 = deitada à direita, 180 = virada).
        pose(H, T = H) {
            const dobra = limitar(T - H, -H, 180 - H);
            let anterior = 0;
            let x = 0;
            for (let i = 0; i < TIRAS; i++) angulos[i] = limitar(H + dobra * PESO_DOBRA[i], 0, 180);
            for (let i = 0; i < TIRAS; i++) {
                const t = tiras[i];
                const a = H + dobra * PESO_DOBRA[i];
                const giro = Math.round((anterior - a) * 100) / 100;
                if (t._giro !== giro) { t._giro = giro; t.tira.style.transform = `rotateY(${giro}deg)`; }
                anterior = a;
                const aa = angulos[i];
                // Ângulo nas emendas (meio caminho até a vizinha) e no meio de cada metade
                const esq = i === 0 ? aa : (aa + angulos[i - 1]) / 2;
                const dir = i === TIRAS - 1 ? aa : (aa + angulos[i + 1]) / 2;
                const a1 = (esq + aa) / 2;
                const a2 = (aa + dir) / 2;
                // A frente só aparece até 90° e o verso só depois: o lado de
                // costas não precisa de conta
                if (aa < 90) {
                    opacidade(t.sombraFrente[0], escuroFrente(a1));
                    opacidade(t.sombraFrente[1], escuroFrente(a2));
                    // Brilho quando a tira passa perto de 52°
                    opacidade(t.brilhoFrente, 0.16 * Math.max(0, Math.cos((aa - 52) * RAD * 2.6)) ** 6);
                } else {
                    opacidade(t.sombraVerso[0], escuroVerso(a1));
                    opacidade(t.sombraVerso[1], escuroVerso(a2));
                    opacidade(t.brilhoVerso, 0.12 * Math.max(0, Math.cos((aa - 128) * RAD * 2.6)) ** 6);
                }
                x += fatia * Math.cos(aa * RAD);
            }
            // Sombra na página de baixo: cobre da costura até a ponta e some com a folha deitada
            const s = Math.sin(limitar(H, 0, 180) * RAD);
            opacidade(sombra, 0.2 * s);
            sombra.style.transform = `translateX(${(Math.max(0, x) - largo).toFixed(1)}px)`;
            opacidade(borda, x > 6 ? Math.min(1, s * 1.7) : 0);
            borda.style.transform = `translateX(${Math.max(0, x).toFixed(1)}px)`;
            return x;
        },
        mostrar() { el.classList.remove('em-espera'); chao.classList.remove('em-espera'); },
        esperar() { el.classList.add('em-espera'); chao.classList.add('em-espera'); },
        remover() { el.remove(); chao.remove(); },
        redimensionar(l) { largo = l; },
    };
}

// Quanto a tira escurece: a frente vai ficando de lado para a luz; o verso
// começa escuro (de costas) e clareia ao deitar
const escuroFrente = (a) => (a < 90 ? 0.015 + 0.24 * (a / 90) ** 1.6 : 0.26);
const escuroVerso = (a) => (a > 90 ? 0.22 * ((180 - a) / 90) ** 1.25 : 0.26);

// Escreve a opacidade só se mudou o bastante pra se ver (economiza o
// navegador recalcular dezenas de camadas a cada quadro)
function opacidade(el, valor) {
    const v = Math.round(valor * 200) / 200;
    if (el._op === v) return;
    el._op = v;
    el.style.opacity = v;
}

function h(tag, classe) {
    const el = document.createElement(tag);
    el.className = classe;
    el.setAttribute('aria-hidden', 'true');
    return el;
}

// --- O movimento ----------------------------------------------------------------

// Molas e gravidade em graus por segundo. Passo fixo de 1/240 s: estável em
// qualquer taxa de quadros (60, 90, 120 Hz).
const PASSO = 1 / 240;
const ENROLA = 36;   // graus que a costura fica atrás da ponta, com a folha em pé

// Um movimento por folha. `de`: 0 (deitada à direita) ou 180 (virada).
// fim(alvo) é chamado quando a folha para (o alvo onde ela deitou).
export function movimento(folha, de, { rapido = false, aoPousar = null } = {}) {
    const st = { H: de, vH: 0, T: de, vT: 0 };
    let modo = 'parado';          // 'dedo' | 'puxar' | 'cair' | 'parado'
    let alvo = de;
    let dedoT = de;
    let quadro = 0;
    let ultimo = 0;
    let acumulado = 0;
    let fim = null;
    let pousou = false;
    const f = rapido ? 1.7 : 1;   // folhas do meio (indo longe) passam mais rápido
    const sentido = de === 0 ? 1 : -1;   // para que lado esta folha vira

    const mola = (x, v, para, k, zeta, dt) => {
        const a = -k * (x - para) - 2 * zeta * Math.sqrt(k) * v;
        return v + a * dt;
    };

    function passo(dt) {
        if (modo === 'dedo') {
            st.vT = mola(st.T, st.vT, dedoT, 1500, 0.95, dt);
            // Segurada pela ponta, a folha enrola: a costura fica um pouco atrás
            const enrola = sentido * ENROLA * Math.sin(limitar(st.T, 0, 180) * RAD);
            st.vH = mola(st.H, st.vH, st.T - enrola, 190, 0.9, dt);
        } else if (modo === 'puxar') {
            // O botão: a ponta sai na frente, a costura vem atrás
            st.vT = mola(st.T, st.vT, alvo, 55 * f * f, 0.95, dt);
            st.vH = mola(st.H, st.vH, st.T - sentido * ENROLA * 0.8 * Math.sin(limitar(st.T, 0, 180) * RAD), 38 * f * f, 0.95, dt);
            if (Math.abs(st.H - de) > 70) modo = 'cair';
        } else if (modo === 'cair') {
            // A costura cai: aceleração para o lado do alvo, com o ar freando
            const dir = Math.sign(alvo - st.H) || (alvo === 180 ? 1 : -1);
            st.vH += (dir * 1500 * f * f - 4.6 * f * st.vH) * dt;
            // A ponta vem atrasada e flutua um pouco
            st.vT = mola(st.T, st.vT, st.H, 230 * f * f, 0.55, dt);
        }
        st.H += st.vH * dt;
        st.T += st.vT * dt;
        // A mesa: a folha não atravessa; quica de leve
        if (st.H < 0) { st.H = 0; if (st.vH < 0) { st.vH = -st.vH * 0.16; tocou(0); } }
        if (st.H > 180) { st.H = 180; if (st.vH > 0) { st.vH = -st.vH * 0.16; tocou(180); } }
        if (st.T < 0) { st.T = 0; if (st.vT < 0) st.vT = -st.vT * 0.2; }
        if (st.T > 180) { st.T = 180; if (st.vT > 0) st.vT = -st.vT * 0.2; }
    }

    function tocou(onde) {
        if (pousou || modo !== 'cair' || onde !== alvo) return;
        pousou = true;
        aoPousar?.(onde);
    }

    function quadroDe(agora) {
        quadro = 0;
        const dt = Math.min(0.05, (agora - ultimo) / 1000);   // aba escondida: não pula
        ultimo = agora;
        acumulado += dt;
        while (acumulado >= PASSO) { passo(PASSO); acumulado -= PASSO; }
        folha.pose(st.H, st.T);
        const parou = modo === 'cair'
            && Math.abs(st.H - alvo) < 0.15 && Math.abs(st.T - alvo) < 0.3
            && Math.abs(st.vH) < 6 && Math.abs(st.vT) < 12;
        if (parou) {
            folha.pose(alvo, alvo);
            modo = 'parado';
            const cb = fim;
            fim = null;
            cb?.(alvo);
            return;
        }
        if (modo !== 'parado') quadro = requestAnimationFrame(quadroDe);
    }
    function rodar() {
        if (quadro) return;
        ultimo = performance.now();
        quadro = requestAnimationFrame(quadroDe);
    }

    folha.pose(de, de);
    return {
        estado: st,
        // Seguir o dedo: ponta em `T` graus
        dedo(T) {
            dedoT = limitar(T, 0, 180);
            if (modo !== 'dedo') { modo = 'dedo'; rodar(); }
        },
        // Soltou: vai para `para` (0 ou 180) com a velocidade que o dedo deu
        soltar(para, velocidade = 0) {
            return new Promise((resolve) => {
                alvo = para;
                // O empurrão do dedo vira velocidade da folha toda
                st.vH = st.vH * 0.4 + velocidade * 0.6;
                modo = 'cair';
                pousou = false;
                fim = resolve;
                rodar();
            });
        },
        // Virar sem dedo (botão, setas, fita)
        virar(para) {
            return new Promise((resolve) => {
                alvo = para;
                // O dedo invisível já sai puxando: a ponta levanta no primeiro quadro
                st.vT = sentido * 320 * f;
                modo = 'puxar';
                pousou = false;
                fim = resolve;
                rodar();
            });
        },
        parar() { cancelAnimationFrame(quadro); quadro = 0; modo = 'parado'; },
        emMovimento: () => modo !== 'parado',
    };
}
