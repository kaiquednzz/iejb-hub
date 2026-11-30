// Caderno do Louvor (D91): os cultos que já passaram, página por página,
// como um caderno de registros. É um memorial: data escrita à mão, carimbos
// do dia (Ceia, Advento...), as músicas com o tom na margem e quem serviu.
//
// Folhear (D92): a folha vira de verdade, girando na lombada e seguindo o
// dedo. Ela é cortada em TIRAS verticais encadeadas (cada uma gira um pouco
// mais que a anterior): é isso que faz o papel CURVAR em vez de girar duro.
// Cada tira mostra a sua fatia de uma cópia da página (a frente) e papel
// pautado no verso. Luz e sombra são camadas de cor sólida com opacidade
// calculada pelo ângulo de cada tira (sem gradiente, regra do projeto).
// Só transform e opacity mudam a cada quadro: roda na GPU.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { mensagemDoBanco } from '../util/erros.js';
import { formatarHorario, diasEntre } from '../util/datas.js';
import { epocaDe } from '../util/epocas.js';
import { abrirFolha } from '../util/folha.js';
import { folhaOuvir } from './repertorio.js';
import { nomeCurto } from '../sessao.js';
import { avatar } from '../util/foto.js';
import { ouvirInclinacao } from '../util/inclinacao.js';

const FUSO = 'America/Sao_Paulo';
const fmt = (op) => new Intl.DateTimeFormat('pt-BR', { ...op, timeZone: 'UTC' });
const dataUTC = (iso) => new Date(`${iso}T12:00:00Z`);
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const SEMANA = fmt({ weekday: 'long' });
const DIA_MES = fmt({ day: 'numeric', month: 'long' });
const DIA_CURTO = fmt({ day: 'numeric', month: 'short' });
const NOME_MES = fmt({ month: 'long' });
const semana = (iso) => maiuscula(SEMANA.format(dataUTC(iso)).replace('-feira', ''));
const diaCurto = (iso) => DIA_CURTO.format(dataUTC(iso)).replace('.', '').replace(' de ', ' ');
const normalizar = (t) => (t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Carimbo da época do dia (o mês do aniversário e o dos namorados não carimbam)
const CARIMBO_DA_EPOCA = {
    advento: 'Advento', natal: 'Natal', 'ano-novo': 'Ano Novo', 'semana-santa': 'Semana Santa',
    'sexta-santa': 'Sexta Santa', pascoa: 'Páscoa', pentecostes: 'Pentecostes', maes: 'Dia das Mães',
    pais: 'Dia dos Pais', pastor: 'Dia do Pastor', reforma: 'Reforma', criancas: 'Crianças',
};

// Abrir o caderno já num culto (resultado de busca nos Repertórios)
const CHAVE_ABRIR_EM = 'iejb-caderno-abrir-em';
export function abrirCadernoNoCulto(cultoId) {
    try { sessionStorage.setItem(CHAVE_ABRIR_EM, cultoId); } catch { /* sem sessionStorage: abre no começo */ }
    location.hash = '#/caderno';
}

// Uma busca só: o histórico inteiro é pequeno (~100 cultos por ano) e as
// notas de margem ("10ª vez", "não tocávamos desde...") precisam dele todo
const CONSULTA = `id, nome, rotulo, data, horario,
    escala ( escala_grupo ( grupo:grupo_id ( nome ) ),
        escala_item ( instrumento_exibido, saiu_em, pessoa:pessoa_id ( nome, apelido, foto ) ) ),
    repertorio_item!inner ( id, posicao, tom, musica:musica_id ( id, titulo, artista, link, links_streaming ) )`;

export async function buscarCultosDoCaderno() {
    const agora = new Intl.DateTimeFormat('sv-SE', { timeZone: FUSO, dateStyle: 'short', timeStyle: 'medium' })
        .format(new Date()).replace(' ', 'T');
    const { data, error } = await supabase.from('culto').select(CONSULTA)
        .eq('estado', 'ativo').lte('data', agora.slice(0, 10))
        .order('data').order('horario')
        .order('posicao', { referencedTable: 'repertorio_item' })
        .limit(1000);
    if (error) return { erro: error };
    // Culto de hoje que ainda não começou ainda não está no caderno
    return { cultos: data.filter((c) => `${c.data}T${c.horario}` <= agora) };
}

// O caderno fechado nos Repertórios (D130): um livro de verdade, em 3D e
// grande. Capa, lombada, a grossura das folhas e a contracapa são faces de
// uma caixa; só transform muda, então roda leve até em celular básico.
// Arrastar de lado gira o livro (lombada, contracapa); tocar abre. Quando
// ele aparece na tela, a capa levanta um pouco, chamando para abrir
// (duas vezes, depois para quieto). Inclinar o celular mexe o livro (D131).
export function cadernoFechado() {
    const ano = new Date().getFullYear();
    const livro = h('span', { class: 'fechado-livro', 'aria-hidden': 'true' },
        h('span', { class: 'livro-face livro-verso' },
            h('span', { class: 'capa-costura' }),
            h('span', { class: 'verso-texto' },
                h('span', { class: 'verso-ano' }, ano),
                'Cada culto que passou,', h('br'), 'página por página.'),
            h('img', { class: 'capa-marca', src: '/simbolo-fogo-iejb.png', alt: '', width: 77, height: 152, decoding: 'async' })),
        h('span', { class: 'livro-face livro-lombada' }, h('span', null, `Caderno do Louvor · ${ano}`)),
        h('span', { class: 'livro-face livro-folhas livro-folhas-dir' }),
        h('span', { class: 'livro-face livro-folhas livro-folhas-cima' }),
        h('span', { class: 'livro-face livro-folhas livro-folhas-baixo' }),
        h('span', { class: 'livro-face livro-miolo' }, h('span', { class: 'miolo-texto' }, `Caderno de ${ano}`)),
        h('span', { class: 'livro-face fechado-capa' }, capaDesenhada(ano)),
        h('span', { class: 'caderno-fita' }));
    // Por fora do livro, a inclinação do celular (D131); por dentro, o giro do dedo
    const inclina = h('span', { class: 'fechado-inclina' }, livro);
    const link = h('a', { class: 'caderno-fechado', href: '#/caderno', 'aria-label': 'Abrir o Caderno do Louvor', draggable: 'false' },
        h('span', { class: 'fechado-palco' }, inclina),
        h('span', { class: 'fechado-dica', 'aria-hidden': 'true' },
            h('span', { class: 'dica-dedo' }), 'Toque para abrir',
            h('span', { class: 'dica-girar' }, ' · arraste para girar')));
    const sensor = ouvirInclinacao(link, (x, y) => {
        inclina.style.setProperty('--incl-y', `${(x * 14).toFixed(2)}deg`);
        inclina.style.setProperty('--incl-x', `${(-y * 10).toFixed(2)}deg`);
    });
    sensor.retomar();
    girarComODedo(link, livro, sensor);
    convidar(link);
    return link;
}

// Arrastar de lado gira o livro; ao soltar ele para de frente ou de costas
// (o que estiver mais perto), com a mola. De costas, tocar vira de frente.
function girarComODedo(link, livro, sensor) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let toque = null;
    let angulo = 0;
    let girou = false;
    const pose = () => livro.style.setProperty('--giro', `${angulo}deg`);
    link.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        toque = { x: e.clientX, y: e.clientY, id: e.pointerId, base: angulo, ativo: false };
        girou = false;
    });
    link.addEventListener('pointermove', (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        const dx = e.clientX - toque.x;
        if (!toque.ativo) {
            if (Math.abs(e.clientY - toque.y) > 12) { toque = null; return; }   // é a tela rolando
            if (Math.abs(dx) < 8) return;
            toque.ativo = true;
            girou = true;
            link.setPointerCapture(e.pointerId);
            livro.classList.add('girando');
        }
        angulo = toque.base + dx * 0.7;
        pose();
    });
    const soltar = (e) => {
        if (!toque || e.pointerId !== toque.id) return;
        const t = toque;
        toque = null;
        if (!t.ativo) return;
        livro.classList.remove('girando');
        angulo = Math.round(angulo / 180) * 180;
        pose();
        // iPhone: quem brincou de girar ganha o pedido do sensor (precisa de um toque)
        sensor.pedir();
    };
    link.addEventListener('pointerup', soltar);
    link.addEventListener('pointercancel', soltar);
    // Link e imagem não podem virar "arrastar e soltar" do navegador
    link.addEventListener('dragstart', (e) => e.preventDefault());
    link.addEventListener('click', (e) => {
        if (girou) { e.preventDefault(); girou = false; return; }
        if (Math.abs(Math.round(angulo / 180)) % 2 === 1) { e.preventDefault(); angulo += 180; pose(); }
    });
}

function convidar(link) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    let vezes = 0;
    let espera = null;
    const chamar = () => {
        if (!link.isConnected) { obs.disconnect(); return; }
        link.classList.remove('convidando');
        void link.offsetWidth;   // recomeça a animação
        link.classList.add('convidando');
        if (++vezes >= 2) obs.disconnect();
        else espera = setTimeout(chamar, 6000);
    };
    const obs = new IntersectionObserver(([e]) => {
        clearTimeout(espera);
        if (e.isIntersecting && vezes < 2) espera = setTimeout(chamar, 900);
    }, { threshold: 0.5 });
    obs.observe(link);
}

function capaDesenhada(ano) {
    return [
        h('span', { class: 'capa-costura' }),
        h('span', { class: 'capa-etiqueta' },
            h('span', { class: 'capa-nome' }, 'Caderno', h('br'), 'do Louvor'),
            h('span', { class: 'capa-ano' }, ano)),
        // A chama da IEJB em baixo-relevo
        h('img', { class: 'capa-marca', src: '/simbolo-fogo-iejb.png', alt: '', width: 77, height: 152, decoding: 'async' }),
        h('span', { class: 'capa-elastico' }),
    ];
}

// --- Física da folha -----------------------------------------------------------

// Mais tiras = curva mais lisa (12 já não mostra degraus). Em celular de
// pouca memória (o Chrome do Android informa), 6 tiras: metade das camadas,
// e a curva ainda passa (D130).
const FRACO = (navigator.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency ?? 8) <= 2;
const TIRAS = FRACO ? 6 : 12;
const CURVA = 64;          // quanto o papel enrola no meio da virada (graus a mais na ponta)
const RAD = Math.PI / 180;
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);   // entra e sai devagar
const solta = (t) => 1 - (1 - t) ** 3;                                         // só sai devagar

// Monta a folha que vira: TIRAS encadeadas, cada uma com a fatia da página
// na frente e papel no verso. `pagina` é o elemento da página (copiado).
function criarFolha(pagina, largura, altura, rolagem = 0) {
    const el = h('div', { class: 'folha-virando', 'aria-hidden': 'true' });
    const sombra = h('div', { class: 'virada-sombra', 'aria-hidden': 'true' });
    const borda = h('div', { class: 'virada-borda', 'aria-hidden': 'true' });
    const fatia = largura / TIRAS;
    const tiras = [];
    let pai = el;
    for (let i = 0; i < TIRAS; i++) {
        const copia = pagina.cloneNode(true);
        copia.removeAttribute('id');
        for (const c of copia.querySelectorAll('.batendo')) c.classList.remove('batendo');
        const conteudo = h('div', { class: 'tira-conteudo', style: { left: `${-i * fatia}px`, width: `${largura}px`, height: `${altura}px` } }, copia);
        const luzFrente = h('div', { class: 'tira-luz' });
        const luzVerso = h('div', { class: 'tira-luz' });
        const tira = h('div', { class: `tira ${i === 0 ? 'tira-primeira' : 'tira-seguinte'}${i === TIRAS - 1 ? ' tira-ultima' : ''}` },
            h('div', { class: 'tira-face tira-frente' }, conteudo, luzFrente),
            h('div', { class: 'tira-face tira-verso' }, luzVerso));
        pai.append(tira);
        tiras.push({ tira, luzFrente, luzVerso, copia });
        pai = tira;
    }
    return {
        el, sombra, borda,
        // depois de entrar na página: a cópia rola até onde a original estava
        ajustarRolagem() { if (rolagem) for (const t of tiras) { const r = t.copia.querySelector('.papel-rolagem'); if (r) r.scrollTop = rolagem; } },
        // A = 0: folha deitada à direita (aberta na página); A = 180: virada
        pose(A) {
            const curva = CURVA * Math.sin(A * RAD);
            const inicio = A - curva / 2;
            const passo = curva / (TIRAS - 1);
            let x = 0;
            for (let i = 0; i < TIRAS; i++) {
                const t = tiras[i];
                t.tira.style.transform = `rotateY(${-(i === 0 ? inicio : passo)}deg)`;
                const a = Math.min(180, Math.max(0, inicio + passo * i));
                // Frente: escurece conforme vira de lado para a luz; verso: o contrário
                t.luzFrente.style.opacity = (a < 90 ? 0.03 + 0.34 * (a / 90) ** 1.8 : 0.4).toFixed(3);
                t.luzVerso.style.opacity = (a > 90 ? 0.3 * ((180 - a) / 90) ** 1.3 : 0.4).toFixed(3);
                x += fatia * Math.cos(a * RAD);
            }
            // Sombra que a folha joga na página de baixo, e a da ponta dela
            const s = Math.sin(A * RAD);
            sombra.style.opacity = (0.16 * s).toFixed(3);
            borda.style.opacity = x > 6 ? Math.min(1, s * 1.6).toFixed(3) : '0';
            borda.style.transform = `translateX(${Math.max(0, x).toFixed(1)}px)`;
        },
        remover() { el.remove(); sombra.remove(); borda.remove(); },
    };
}

export function telaCaderno() {
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Veio do caderno fechado com transição: a capa só abre depois de crescer
    const veioCrescendo = document.documentElement.dataset.troca === 'caderno' && 'startViewTransition' in document && !reduzir;

    const miolo = h('div', { class: `caderno-miolo${FRACO ? ' leve' : ''}`, role: 'region', 'aria-label': 'Páginas do caderno', 'aria-busy': 'true', style: { '--tiras': TIRAS } });
    const capa = h('div', { class: 'caderno-capa', 'aria-hidden': 'true' }, capaDesenhada(new Date().getFullYear()));
    // Fita marcadora: fica no último culto (tocar leva até ele)
    const fita = h('button', { type: 'button', class: 'caderno-fita', 'aria-label': 'Ir para o último culto', hidden: true });
    // Abas das divisórias, saindo da borda do caderno: uma por mês
    const abas = h('nav', { class: 'caderno-abas', 'aria-label': 'Meses' });
    const livro = h('div', { class: 'caderno-livro' }, fita, miolo, abas, capa);
    const contador = h('p', { class: 'caderno-contador', 'aria-live': 'polite' }, ' ');
    // Primeira vez: diz como folhear (some na primeira virada)
    const dica = h('p', { class: 'caderno-dica', hidden: true }, 'Arraste a ponta da folha ou use as setas');
    const anterior = h('button', { type: 'button', class: 'caderno-virar', 'aria-label': 'Página anterior', disabled: true }, icone('seta', 'icone'));
    const proxima = h('button', { type: 'button', class: 'caderno-virar caderno-virar-proxima', 'aria-label': 'Próxima página', disabled: true }, icone('seta', 'icone'));
    const fechar = h('button', { type: 'button', class: 'caderno-botao', 'aria-label': 'Fechar o caderno' }, icone('fechar', 'icone'));
    const buscar = h('button', { type: 'button', class: 'caderno-botao', 'aria-label': 'Procurar no caderno', disabled: true }, icone('lupa', 'icone'));
    const tituloAno = h('span', { class: 'caderno-titulo-ano' });

    const tela = h('div', { class: 'tela tela-caderno', 'data-sem-puxar': '' },
        h('header', { class: 'caderno-topo' },
            fechar,
            h('h1', { class: 'caderno-titulo', tabindex: -1 }, 'Caderno do Louvor', tituloAno),
            buscar),
        h('main', { id: 'conteudo', class: 'caderno-mesa' },
            livro,
            h('nav', { class: 'caderno-controles', 'aria-label': 'Folhear' }, anterior, contador, proxima, dica)));

    let paginas = [];       // { el, rotulo, culto? }
    let atual = 0;          // a página na mesa (a base)
    let destino = 0;        // para onde está indo (toques seguidos somam)
    let viradas = 0;        // folhas no ar
    let camada = 0;
    let ano = null;
    let todos = [];
    let mesesAtuais = [];

    // Capa: abre girando na lombada. Com "reduzir movimento", nem aparece.
    if (reduzir) capa.remove();
    else {
        capa.style.setProperty('--atraso', veioCrescendo ? '0.5s' : '0.25s');
        capa.classList.add('abrindo');
        capa.addEventListener('animationend', () => capa.classList.replace('abrindo', 'aberta'), { once: true });
    }

    fechar.addEventListener('click', () => {
        if (!capa.isConnected || reduzir) { location.hash = '#/repertorios'; return; }
        // Fecha a capa e só então volta (o caderno encolhe de volta ao lugar dele)
        capa.classList.remove('abrindo', 'aberta');
        capa.classList.add('fechando');
        capa.addEventListener('animationend', () => { location.hash = '#/repertorios'; }, { once: true });
    });
    buscar.addEventListener('click', abrirBusca);
    anterior.addEventListener('click', () => irPara(destino - 1));
    proxima.addEventListener('click', () => irPara(destino + 1));
    const teclas = (e) => {
        if (!tela.isConnected) { removeEventListener('keydown', teclas); return; }
        if (e.target.closest?.('input, textarea, dialog')) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); irPara(destino + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(destino - 1); }
        if (e.key === 'Escape') fechar.click();
    };
    addEventListener('keydown', teclas);
    ligarArrasto();

    carregar();
    return tela;

    async function carregar() {
        const { cultos, erro } = await buscarCultosDoCaderno();
        miolo.removeAttribute('aria-busy');
        if (erro) {
            console.error(erro);
            mostrarNaMesa(folha('pag-aviso', h('div', { class: 'papel-centro' },
                h('p', { class: 'papel-titulo' }, 'Não deu para abrir o caderno.'),
                h('p', { class: 'papel-texto' }, mensagemDoBanco(erro)))));
            return;
        }
        todos = cultos;
        const anos = [...new Set(cultos.map((c) => Number(c.data.slice(0, 4))))];
        let abrirEm = null;
        try { abrirEm = sessionStorage.getItem(CHAVE_ABRIR_EM); sessionStorage.removeItem(CHAVE_ABRIR_EM); } catch { /* segue */ }
        const doPedido = abrirEm && cultos.find((c) => c.id === abrirEm);
        montar(doPedido ? Number(doPedido.data.slice(0, 4)) : (anos.at(-1) ?? new Date().getFullYear()), anos);
        buscar.disabled = !cultos.length;
        if (!doPedido) mostrarDica();
        // Veio da busca: a capa abre e as folhas correm até o culto
        if (doPedido) setTimeout(() => irPara(doPedido.pagina), reduzir ? 0 : (veioCrescendo ? 1300 : 1050));
    }

    function montar(anoEscolhido, anos) {
        ano = anoEscolhido;
        tituloAno.textContent = ` ${ano}`;
        const notas = notasDeMargem(todos);
        const doAno = todos.filter((c) => Number(c.data.slice(0, 4)) === ano);

        // Meses na ordem do caderno: cada um abre com uma divisória
        const meses = [];
        for (const c of doAno) {
            const m = c.data.slice(0, 7);
            if (meses.at(-1)?.id !== m) meses.push({ id: m, nome: maiuscula(NOME_MES.format(dataUTC(c.data))), cultos: [] });
            meses.at(-1).cultos.push(c);
        }

        meses.forEach((m, i) => { m.cor = i % 4; });
        paginas = [{ el: null, rotulo: 'Sumário' }];
        for (const mes of meses) {
            mes.pagina = paginas.push({ el: null, rotulo: `Divisória de ${mes.nome}` }) - 1;
            for (const c of mes.cultos) {
                c.pagina = paginas.push({ el: paginaDoCulto(c, notas.get(c.id)), rotulo: `${semana(c.data)}, ${DIA_MES.format(dataUTC(c.data))}`, culto: c }) - 1;
            }
        }
        paginas[0].el = paginaDoSumario(meses, anos, doAno);
        for (const mes of meses) paginas[mes.pagina].el = paginaDoMes(mes);
        if (!doAno.length) paginas.push({ el: paginaEmBranco(), rotulo: 'Página em branco' });
        paginas.forEach((p, i) => {
            p.el.setAttribute('aria-label', `${p.rotulo}, página ${i + 1} de ${paginas.length}`);
            const numero = p.el.querySelector('.papel-numero');
            if (numero) numero.textContent = i + 1;
        });
        // Abas (no máximo 12, uma por mês) e a fita no último culto
        abas.replaceChildren(...meses.map((m, i) => {
            const b = h('button', { type: 'button', class: `caderno-aba aba-cor-${i % 4}`, 'aria-label': m.nome, style: { '--n': i, '--total': meses.length } },
                h('span', { 'aria-hidden': 'true' }, m.nome.slice(0, 3)));
            b.addEventListener('click', () => irPara(m.pagina));
            m.aba = b;
            return b;
        }));
        mesesAtuais = meses;
        const ultimo = doAno.at(-1);
        fita.hidden = !ultimo;
        fita.onclick = () => { if (ultimo) { balancarFita(); irPara(ultimo.pagina); } };
        atual = destino = 0;
        mostrarNaMesa(paginas[0].el);
        atualizarControles(true);
    }

    function mostrarDica() {
        const CHAVE = 'iejb-caderno-dica-vista';
        try { if (localStorage.getItem(CHAVE)) return; localStorage.setItem(CHAVE, '1'); } catch { return; }
        setTimeout(() => {
            if (!tela.isConnected || destino !== 0) return;
            dica.hidden = false;
            miolo.classList.add('mostrando-orelha');
            setTimeout(esconderDica, 6000);
        }, reduzir ? 0 : 1300);
    }
    function esconderDica() { dica.hidden = true; miolo.classList.remove('mostrando-orelha'); }

    function balancarFita() {
        if (reduzir) return;
        fita.classList.remove('balancando');
        void fita.offsetWidth;
        fita.classList.add('balancando');
    }

    function mostrarNaMesa(el) {
        miolo.querySelector(':scope > .pag')?.remove();
        miolo.prepend(el);
        const r = el.querySelector('.papel-rolagem');
        if (r) r.scrollTop = 0;
        if (!reduzir) for (const c of el.querySelectorAll('.carimbo')) {
            c.classList.remove('batendo');
            void c.offsetWidth;   // recomeça a animação
            c.classList.add('batendo');
        }
    }

    function atualizarControles(anunciar) {
        anterior.disabled = destino <= 0;
        proxima.disabled = destino >= paginas.length - 1;
        if (anunciar && paginas.length) contador.textContent = `Página ${destino + 1} de ${paginas.length}`;
        // A aba do mês em que a página está fica puxada para fora
        let mes = null;
        for (const m of mesesAtuais) if (m.pagina <= destino) mes = m;
        for (const m of mesesAtuais) m.aba?.classList.toggle('aba-atual', m === mes);
    }

    // --- Virar ------------------------------------------------------------------

    // Vai até a página i virando folhas. Longe: as folhas do meio passam
    // rápido, umas atrás das outras (só algumas: não precisa mostrar todas).
    function irPara(i) {
        if (!paginas.length) return;
        const para = Math.max(0, Math.min(paginas.length - 1, i));
        if (para === destino) return;
        esconderDica();
        const de = destino;
        destino = para;
        atualizarControles(false);
        if (reduzir) { atual = para; mostrarNaMesa(paginas[para].el); atualizarControles(true); return; }

        const frente = para > de;
        let folhas = frente ? intervalo(de, para - 1) : intervalo(para, de - 1).reverse();
        if (folhas.length > 5) folhas = [...folhas.slice(0, 2), ...folhas.slice(-3)];
        const rapido = folhas.length > 1;
        if (frente) { atual = para; mostrarNaMesa(paginas[para].el); }
        folhas.forEach((idx, k) => {
            const ultima = k === folhas.length - 1;
            setTimeout(() => {
                const v = novaVirada(idx, frente);
                animar(v, frente ? 0 : 180, frente ? 180 : 0, rapido ? 520 : 760, suave, () => {
                    v.remover();
                    viradas--;
                    if (!frente && ultima && destino === para) { atual = para; mostrarNaMesa(paginas[para].el); }
                    if (ultima) atualizarControles(true);
                });
            }, k * 95);
        });
    }

    function novaVirada(idx, frente) {
        const largura = miolo.clientWidth;
        const altura = miolo.clientHeight;
        const naMesa = idx === atual && paginas[idx].el.isConnected;
        const rolagem = naMesa ? paginas[idx].el.querySelector('.papel-rolagem')?.scrollTop ?? 0 : 0;
        const v = criarFolha(paginas[idx].el, largura, altura, rolagem);
        // Virando para a frente, a primeira folha fica por cima das seguintes;
        // voltando, cada folha que volta deita por cima da anterior
        const z = frente ? 1000 - (++camada % 500) * 2 : 1000 + (++camada % 500) * 2;
        v.el.style.zIndex = z;
        v.sombra.style.zIndex = z - 1;
        v.borda.style.zIndex = z - 1;
        miolo.append(v.sombra, v.borda, v.el);
        v.ajustarRolagem();
        v.pose(frente ? 0 : 180);
        viradas++;
        return v;
    }

    function animar(v, de, para, duracao, curva, fim) {
        const t0 = performance.now();
        const passo = (agora) => {
            const t = Math.min(1, (agora - t0) / duracao);
            v.pose(de + (para - de) * curva(t));
            if (t < 1) requestAnimationFrame(passo);
            else fim();
        };
        requestAnimationFrame(passo);
    }

    // Arrastar com o dedo (ou o mouse): a folha segue o dedo. Soltou depois
    // da metade (ou num gesto rápido) ela termina de virar; senão volta.
    function ligarArrasto() {
        let toque = null;
        let v = null;
        let andou = false;
        miolo.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || viradas || !paginas.length) return;
            toque = { x: e.clientX, y: e.clientY, id: e.pointerId, hist: [{ x: e.clientX, t: e.timeStamp }] };
            andou = false;
        });
        miolo.addEventListener('pointermove', (e) => {
            if (!toque || e.pointerId !== toque.id) return;
            const dx = e.clientX - toque.x;
            const dy = e.clientY - toque.y;
            toque.hist.push({ x: e.clientX, t: e.timeStamp });
            if (toque.hist.length > 6) toque.hist.shift();
            if (!v) {
                if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) {
                    if (Math.abs(dy) > 12) toque = null;   // é rolagem da página
                    return;
                }
                const frente = dx < 0;
                if (reduzir || (frente ? atual >= paginas.length - 1 : atual <= 0)) { toque = null; return; }
                toque.frente = frente;
                esconderDica();
                toque.largura = miolo.clientWidth;
                miolo.setPointerCapture(e.pointerId);
                if (frente) {
                    v = novaVirada(atual, true);
                    destino = atual + 1;
                    atual = destino;
                    mostrarNaMesa(paginas[atual].el);
                } else {
                    v = novaVirada(atual - 1, false);
                }
                andou = true;
            }
            // A ponta da folha acompanha o dedo: onde ela "cai" na mesa
            // (largura × cosseno do ângulo) anda um pouco mais que o dedo
            const W = toque.largura;
            const ponta = Math.max(-W, Math.min(W, (toque.frente ? W : -W) + dx * 1.2));
            toque.A = Math.acos(ponta / W) / RAD;
            v.pose(toque.A);
        });
        const soltar = (e) => {
            if (!toque || e.pointerId !== toque.id) return;
            const t = toque;
            toque = null;
            if (!v) return;
            const folha = v;
            v = null;
            const h0 = t.hist[0];
            const h1 = t.hist.at(-1);
            const vel = (h1.x - h0.x) / Math.max(1, h1.t - h0.t);   // px/ms, negativo = para a esquerda
            const A = t.A ?? (t.frente ? 0 : 180);
            const segue = t.frente ? (A > 70 || vel < -0.35) && vel < 0.25 : (A < 110 || vel > 0.35) && vel > -0.25;
            const alvo = t.frente ? (segue ? 180 : 0) : (segue ? 0 : 180);
            const falta = Math.abs(alvo - A) / 180;
            animar(folha, A, alvo, 160 + 420 * falta, solta, () => {
                folha.remover();
                viradas--;
                if (t.frente && !segue) { atual = destino = atual - 1; mostrarNaMesa(paginas[atual].el); }
                if (!t.frente && segue) { atual = destino = atual - 1; mostrarNaMesa(paginas[atual].el); }
                atualizarControles(true);
            });
        };
        miolo.addEventListener('pointerup', soltar);
        miolo.addEventListener('pointercancel', soltar);
        // Arrastar não pode virar toque num botão da página
        miolo.addEventListener('click', (e) => { if (andou) { e.preventDefault(); e.stopPropagation(); andou = false; } }, true);
    }

    // --- Procurar ---------------------------------------------------------------

    function abrirBusca() {
        const campo = h('input', { type: 'search', class: 'busca-musica', placeholder: 'Música, artista ou data (ex.: 22 nov)', 'aria-label': 'Procurar no caderno', autocomplete: 'off', enterkeyhint: 'search' });
        const resultados = h('div', { class: 'caderno-resultados', 'aria-live': 'polite' });
        const folhaBusca = abrirFolha({
            titulo: 'Procurar no caderno',
            conteudo: h('div', { class: 'caderno-busca' },
                h('div', { class: 'historico-busca' }, icone('lupa', 'icone icone-p'), campo),
                resultados),
        });
        const ir = (culto) => {
            folhaBusca.fechar();
            const abrir = () => irPara(culto.pagina);
            if (Number(culto.data.slice(0, 4)) !== ano) {
                montar(Number(culto.data.slice(0, 4)), [...new Set(todos.map((c) => Number(c.data.slice(0, 4))))]);
            }
            setTimeout(abrir, 320);
        };
        const desenhar = () => {
            const t = normalizar(campo.value.trim());
            if (!t) { resultados.replaceChildren(h('p', { class: 'caderno-busca-dica' }, 'Toque num resultado para o caderno abrir na página.')); return; }
            // Músicas: cada uma com as datas em que foi tocada
            const porMusica = new Map();
            for (const c of todos) for (const i of c.repertorio_item) {
                if (!normalizar(`${i.musica.titulo} ${i.musica.artista ?? ''}`).includes(t)) continue;
                const r = porMusica.get(i.musica.id) ?? { musica: i.musica, cultos: [] };
                if (!r.cultos.includes(c)) r.cultos.push(c);
                porMusica.set(i.musica.id, r);
            }
            // Datas e nomes de culto ("22 nov", "novembro", "ceia")
            const cultos = todos.filter((c) => normalizar(`${diaCurto(c.data)} ${DIA_MES.format(dataUTC(c.data))} ${c.nome} ${c.rotulo ?? ''}`).includes(t));
            const blocos = [];
            for (const r of [...porMusica.values()].slice(0, 8)) {
                blocos.push(h('section', { class: 'busca-musica-bloco' },
                    h('p', { class: 'busca-musica-nome' }, r.musica.titulo,
                        h('span', null, ` · ${r.cultos.length === 1 ? 'tocada 1 vez' : `tocada ${r.cultos.length} vezes`}`)),
                    h('div', { class: 'busca-datas' }, [...r.cultos].reverse().map((c) => {
                        const b = h('button', { type: 'button', class: 'busca-data' }, diaCurto(c.data), h('span', { class: 'sr-only' }, `, ${c.nome}`));
                        b.addEventListener('click', () => ir(c));
                        return b;
                    }))));
            }
            if (cultos.length) {
                blocos.push(h('section', { class: 'busca-musica-bloco' },
                    h('p', { class: 'busca-musica-nome' }, 'Cultos'),
                    h('div', { class: 'busca-datas' }, [...cultos].reverse().slice(0, 12).map((c) => {
                        const b = h('button', { type: 'button', class: 'busca-data' }, `${diaCurto(c.data)} · ${c.nome}`);
                        b.addEventListener('click', () => ir(c));
                        return b;
                    }))));
            }
            resultados.replaceChildren(...(blocos.length ? blocos : [h('p', { class: 'caderno-busca-dica' }, 'Nada encontrado no caderno.')]));
        };
        let espera = null;
        campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(desenhar, 120); });
        desenhar();
        setTimeout(() => campo.focus(), 350);
    }

    // --- Páginas ----------------------------------------------------------------

    function paginaDoSumario(meses, anos, doAno) {
        const musicas = new Set(doAno.flatMap((c) => c.repertorio_item.map((i) => i.musica.id)));
        const ultimo = doAno.at(-1);
        const irUltimo = ultimo && h('button', { type: 'button', class: 'papel-link papel-manuscrito' }, 'ir para o último culto →');
        irUltimo?.addEventListener('click', () => irPara(ultimo.pagina));
        const anosEl = anos.length > 1 && h('div', { class: 'papel-anos', role: 'group', 'aria-label': 'Ano do caderno' },
            anos.map((a) => {
                const b = h('button', { type: 'button', class: 'papel-ano', 'aria-pressed': String(a === ano) }, a);
                b.addEventListener('click', () => { if (a !== ano) montar(a, anos); });
                return b;
            }));
        return folha('pag-sumario',
            h('p', { class: 'papel-manuscrito papel-saudacao' }, `Caderno de ${ano}`),
            h('h2', { class: 'papel-titulo' }, 'Sumário'),
            h('p', { class: 'papel-texto' },
                doAno.length ? `${doAno.length} ${doAno.length === 1 ? 'culto' : 'cultos'} e ${musicas.size} ${musicas.size === 1 ? 'música' : 'músicas'} até aqui.` : 'Ainda não tem culto registrado neste ano.'),
            anosEl,
            h('ol', { class: 'sumario-lista' }, meses.map((m) => {
                const b = h('button', { type: 'button', class: 'sumario-mes' },
                    h('span', { class: 'sumario-nome' }, m.nome),
                    h('span', { class: 'sumario-pontos', 'aria-hidden': 'true' }),
                    h('span', { class: 'sumario-qtd' }, `${m.cultos.length} ${m.cultos.length === 1 ? 'culto' : 'cultos'}`));
                b.addEventListener('click', () => irPara(m.pagina));
                return h('li', null, b);
            })),
            irUltimo);
    }

    function paginaDoMes(mes) {
        const musicas = new Set(mes.cultos.flatMap((c) => c.repertorio_item.map((i) => i.musica.id)));
        return folha(`pag-mes aba-cor-${mes.cor}`,
            h('span', { class: 'mes-durex', 'aria-hidden': 'true' }),
            h('p', { class: 'papel-rotulo' }, ano),
            h('h2', { class: 'mes-nome' }, mes.nome),
            h('p', { class: 'papel-texto' }, `${mes.cultos.length} ${mes.cultos.length === 1 ? 'culto' : 'cultos'} · ${musicas.size} ${musicas.size === 1 ? 'música' : 'músicas'}`),
            h('ol', { class: 'mes-indice' }, mes.cultos.map((c) => {
                const b = h('button', { type: 'button', class: 'indice-culto' },
                    h('span', { class: 'indice-dia' }, diaCurto(c.data)),
                    h('span', { class: 'indice-nome' }, c.nome),
                    h('span', { class: 'indice-pagina' }, `p. ${c.pagina + 1}`));
                b.addEventListener('click', () => irPara(c.pagina));
                return h('li', null, b);
            })));
    }

    function paginaEmBranco() {
        return folha('pag-branca', h('div', { class: 'papel-centro' },
            h('p', { class: 'papel-manuscrito' }, 'Página em branco'),
            h('p', { class: 'papel-texto' }, 'Os cultos entram no caderno depois que acontecem.')));
    }
}

const intervalo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function paginaDoCulto(culto, notas = new Map()) {
    const grupos = culto.escala.flatMap((e) => e.escala_grupo.map((g) => g.grupo?.nome)).filter(Boolean);
    const epoca = CARIMBO_DA_EPOCA[epocaDe(culto.data)?.id];
    const carimbos = [culto.rotulo, epoca].filter(Boolean);
    const quem = culto.escala.flatMap((e) => e.escala_item).filter((i) => !i.saiu_em && i.pessoa);
    return folha('pag-culto',
        h('header', { class: 'culto-cabeca' },
            h('p', { class: 'papel-manuscrito culto-semana' }, `${semana(culto.data)},`),
            h('h2', { class: 'papel-manuscrito culto-data' }, DIA_MES.format(dataUTC(culto.data))),
            h('p', { class: 'culto-sub' }, culto.nome, ' · ', formatarHorario(culto.horario), grupos.length ? ` · ${grupos.join(' + ')}` : ''),
            carimbos.length ? h('div', { class: 'carimbos' }, carimbos.map((c, i) => h('span', { class: `carimbo carimbo-${i}` }, c))) : null),
        h('h3', { class: 'papel-rotulo' }, 'Músicas'),
        h('ol', { class: 'culto-musicas' }, culto.repertorio_item.map((item, i) => {
            const nota = notas.get(item.id);
            const b = h('button', { type: 'button', class: 'culto-musica' },
                h('span', { class: 'musica-n', 'aria-hidden': 'true' }, i + 1),
                h('span', { class: 'musica-textos' },
                    h('span', { class: 'musica-titulo' }, item.musica.titulo),
                    item.musica.artista ? h('span', { class: 'musica-artista' }, item.musica.artista) : null,
                    nota ? h('span', { class: 'papel-manuscrito musica-nota' }, nota) : null),
                item.tom ? h('span', { class: 'musica-tom-circulo' }, h('span', { class: 'sr-only' }, 'tom '), item.tom) : null);
            b.addEventListener('click', () => folhaOuvir(item.musica));
            return h('li', null, b);
        })),
        quem.length ? h('h3', { class: 'papel-rotulo' }, 'Quem serviu') : null,
        quem.length ? quemServiu(quem) : null);
}

// Quem serviu (D130): os rostos em fila, sobrepostos, e os nomes ao lado.
// Um toque abre a lista com a foto maior, o nome assinado e o que tocou.
function quemServiu(quem) {
    const MAX = 6;
    const nomes = quem.map((i) => nomeDeAssinatura(i.pessoa));
    const resumo = nomes.length <= 3 ? juntar(nomes) : `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`;
    const lista = h('ul', { class: 'culto-quem', hidden: true }, quem.map((i, k) => h('li', null,
        avatar(i.pessoa, 'pessoa-avatar quem-foto'),
        h('span', { class: 'quem-textos' },
            h('span', { class: 'papel-manuscrito quem-nome' }, nomes[k]),
            i.instrumento_exibido?.length ? h('span', { class: 'quem-funcao' }, i.instrumento_exibido.join(', ').toLowerCase()) : null))));
    const rostos = h('span', { class: 'quem-rostos', 'aria-hidden': 'true' },
        quem.slice(0, MAX).map((i) => avatar(i.pessoa, 'pessoa-avatar quem-rosto')),
        quem.length > MAX ? h('span', { class: 'pessoa-avatar quem-rosto quem-mais' }, `+${quem.length - MAX}`) : null);
    const botao = h('button', { type: 'button', class: 'quem-botao', 'aria-expanded': 'false' },
        rostos,
        h('span', { class: 'quem-resumo' }, resumo),
        icone('seta', 'icone icone-p quem-seta'));
    botao.addEventListener('click', () => {
        const abrir = lista.hidden;
        lista.hidden = !abrir;
        botao.setAttribute('aria-expanded', String(abrir));
        if (abrir) lista.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    return h('div', { class: 'culto-quem-bloco' }, botao, lista);
}
const juntar = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]);

// "Seu Antônio" assina inteiro (só "Seu" não diz quem é)
const TRATAMENTO = /^(seu|dona|irmão|irmã|pr\.?|pra\.?|pastor|pastora|dr\.?|tio|tia)$/i;
function nomeDeAssinatura(pessoa) {
    if (pessoa.apelido?.trim()) return pessoa.apelido.trim();
    const partes = pessoa.nome.trim().split(/\s+/);
    return TRATAMENTO.test(partes[0]) && partes[1] ? `${partes[0]} ${partes[1]}` : nomeCurto(pessoa);
}

// "10ª vez", "não tocávamos desde 12 out". Sem "primeira vez": o caderno só
// começa em nov/2026 e quase tudo pareceria estreia (seria mentira).
function notasDeMargem(cultos) {
    const visto = new Map();   // musica_id -> { vezes, ultima }
    const porCulto = new Map();
    for (const c of cultos) {
        const notas = new Map();
        for (const i of c.repertorio_item) {
            const antes = visto.get(i.musica.id);
            const vezes = (antes?.vezes ?? 0) + 1;
            const partes = [];
            // Só os marcos (5ª, 10ª, 15ª...): número em toda música vira ruído
            if (vezes >= 5 && vezes % 5 === 0) partes.push(`${vezes}ª vez`);
            if (antes && diasEntre(antes.ultima, c.data) >= 60) partes.push(`não tocávamos desde ${diaCurto(antes.ultima)}`);
            if (partes.length) notas.set(i.id, partes.join(' · '));
            visto.set(i.musica.id, { vezes, ultima: c.data });
        }
        porCulto.set(c.id, notas);
    }
    return porCulto;
}

// A folha: o papel (que gira ao sair) tem a pauta e rola por dentro quando
// o culto tem muita música; o número fica parado no canto de baixo.
function folha(classe, ...conteudo) {
    return h('section', { class: `pag ${classe}`, 'aria-roledescription': 'página' },
        h('div', { class: 'pag-papel' },
            h('div', { class: 'papel-rolagem' }, h('div', { class: 'papel-conteudo' }, conteudo)),
            h('span', { class: 'papel-numero', 'aria-hidden': 'true' })));
}
