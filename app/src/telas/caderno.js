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
import { eventoDoCulto } from '../util/eventos.js';
import { fichaDaMusica, maisCantadas, tomMaisUsado, numerosDe, reguaDoMes } from './caderno-contas.js';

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
    const [{ data, error }, eventos] = await Promise.all([
        supabase.from('culto').select(CONSULTA)
            .eq('estado', 'ativo').lte('data', agora.slice(0, 10))
            .order('data').order('horario')
            .order('posicao', { referencedTable: 'repertorio_item' })
            .limit(1000),
        eventosDoCaderno(),
    ]);
    if (error) return { erro: error };
    // Culto de hoje que ainda não começou ainda não está no caderno
    const cultos = data.filter((c) => `${c.data}T${c.horario}` <= agora);
    // Evento do site no mesmo dia e hora, na igreja: o carimbo do dia (D168, regra da D77)
    for (const c of cultos) c.evento = eventoDoCulto(c, eventos);
    return { cultos };
}

// Os eventos que já aconteceram na igreja (D168). É enfeite: se a função
// falhar (ou ainda não existir no banco), o caderno abre sem os carimbos.
async function eventosDoCaderno() {
    try {
        const { data, error } = await supabase.rpc('eventos_do_caderno');
        return error ? [] : (data ?? []);
    } catch {
        return [];
    }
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
// Na página dupla (D168) o verso é a página da esquerda de verdade: com a
// folha deitada à esquerda, a tira i fica entre (i+1) e i fatias da
// lombada, então mostra a fatia que começa em (TIRAS-1-i) fatias da borda.
function criarFolha(pagina, largura, altura, rolagem = 0, verso = null, rolagemVerso = 0) {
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
        let copiaVerso = null;
        let conteudoVerso = null;
        if (verso) {
            copiaVerso = verso.cloneNode(true);
            copiaVerso.removeAttribute('id');
            for (const c of copiaVerso.querySelectorAll('.batendo')) c.classList.remove('batendo');
            conteudoVerso = h('div', { class: 'tira-conteudo', style: { left: `${-(TIRAS - 1 - i) * fatia}px`, width: `${largura}px`, height: `${altura}px` } }, copiaVerso);
        }
        const tira = h('div', { class: `tira ${i === 0 ? 'tira-primeira' : 'tira-seguinte'}${i === TIRAS - 1 ? ' tira-ultima' : ''}` },
            h('div', { class: 'tira-face tira-frente' }, conteudo, luzFrente),
            h('div', { class: `tira-face tira-verso${verso ? ' com-pagina' : ''}` }, conteudoVerso, luzVerso));
        pai.append(tira);
        tiras.push({ tira, luzFrente, luzVerso, copia, copiaVerso });
        pai = tira;
    }
    return {
        el, sombra, borda,
        // depois de entrar na página: a cópia rola até onde a original estava
        ajustarRolagem() {
            for (const t of tiras) {
                const r = t.copia.querySelector('.papel-rolagem');
                if (r && rolagem) r.scrollTop = rolagem;
                const rv = t.copiaVerso?.querySelector('.papel-rolagem');
                if (rv && rolagemVerso) rv.scrollTop = rolagemVerso;
            }
        },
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

// Página dupla (D168): no computador ou no tablet deitado o caderno abre
// como um livro de verdade, duas páginas lado a lado. As páginas pares
// ficam à direita e as ímpares à esquerda (a 0, o sumário, tem a guarda do
// lado). Cada folha que vira leva uma página na frente e a seguinte no verso.
const TELA_DUPLA = '(min-width: 900px) and (min-height: 560px) and (orientation: landscape)';

export function telaCaderno() {
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Veio do caderno fechado com transição: a capa só abre depois de crescer
    const veioCrescendo = document.documentElement.dataset.troca === 'caderno' && 'startViewTransition' in document && !reduzir;
    const largura = matchMedia(TELA_DUPLA);
    let dupla = largura.matches;
    const passo = () => (dupla ? 2 : 1);

    const miolo = h('div', { class: `caderno-miolo${FRACO ? ' leve' : ''}`, role: 'region', 'aria-label': 'Páginas do caderno', 'aria-busy': 'true', style: { '--tiras': TIRAS } });
    // A página da esquerda (só na página dupla)
    const esquerda = h('div', { class: 'caderno-esquerda', role: 'region', 'aria-label': 'Página da esquerda' });
    const capa = h('div', { class: 'caderno-capa', 'aria-hidden': 'true' }, capaDesenhada(new Date().getFullYear()));
    // Fita marcadora: fica no último culto (tocar leva até ele)
    const fita = h('button', { type: 'button', class: 'caderno-fita', 'aria-label': 'Ir para o último culto', hidden: true });
    // Abas das divisórias, saindo da borda do caderno: uma por mês
    const abas = h('nav', { class: 'caderno-abas', 'aria-label': 'Meses' });
    const livro = h('div', { class: `caderno-livro${dupla ? ' dupla' : ''}` }, fita, esquerda, miolo, abas, capa);
    const contador = h('p', { class: 'caderno-contador', 'aria-live': 'polite' }, ' ');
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

    let paginas = [];       // { el, rotulo, culto?, branca? }
    let reais = 0;          // páginas sem a branca do fim (que só a página dupla ganha)
    let guarda = null;      // a guarda: à esquerda do sumário, na página dupla
    let atual = 0;          // a página na mesa (a base; na dupla, a da direita)
    let destino = 0;        // para onde está indo (toques seguidos somam)
    let viradas = 0;        // folhas no ar
    let camada = 0;
    let ano = null;
    let anos = [];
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
    anterior.addEventListener('click', () => irPara(destino - passo()));
    proxima.addEventListener('click', () => irPara(destino + passo()));
    const teclas = (e) => {
        if (!tela.isConnected) { removeEventListener('keydown', teclas); return; }
        if (e.target.closest?.('input, textarea, dialog')) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); irPara(destino + passo()); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(destino - passo()); }
        if (e.key === 'Escape') fechar.click();
    };
    addEventListener('keydown', teclas);
    // Girou o tablet ou mudou a janela: o caderno se refaz na mesma página
    const mudouLargura = () => {
        if (!tela.isConnected) { largura.removeEventListener('change', mudouLargura); return; }
        if (largura.matches === dupla) return;
        dupla = largura.matches;
        livro.classList.toggle('dupla', dupla);
        if (todos.length && !viradas) montar(ano, destino);
    };
    largura.addEventListener('change', mudouLargura);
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
        anos = [...new Set(cultos.map((c) => Number(c.data.slice(0, 4))))];
        let abrirEm = null;
        try { abrirEm = sessionStorage.getItem(CHAVE_ABRIR_EM); sessionStorage.removeItem(CHAVE_ABRIR_EM); } catch { /* segue */ }
        const doPedido = abrirEm && cultos.find((c) => c.id === abrirEm);
        montar(doPedido ? Number(doPedido.data.slice(0, 4)) : (anos.at(-1) ?? new Date().getFullYear()));
        buscar.disabled = !cultos.length;
        if (!doPedido) mostrarDica();
        // Veio da busca: a capa abre e as folhas correm até o culto
        if (doPedido) setTimeout(() => irPara(doPedido.pagina), reduzir ? 0 : (veioCrescendo ? 1300 : 1050));
    }

    // Monta as páginas do ano. `em`: abrir já nessa página (sem virar)
    function montar(anoEscolhido, em = 0) {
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
                c.pagina = paginas.push({ el: paginaDoCulto(c, notas.get(c.id), abrirFicha), rotulo: `${semana(c.data)}, ${DIA_MES.format(dataUTC(c.data))}`, culto: c }) - 1;
            }
        }
        // A última página do ano: o ano em músicas (D168)
        const paginaAno = doAno.length ? paginas.push({ el: paginaDoAno(doAno), rotulo: 'O ano em músicas' }) - 1 : null;
        paginas[0].el = paginaDoSumario(meses, doAno, paginaAno);
        for (const mes of meses) paginas[mes.pagina].el = paginaDoMes(mes);
        if (!doAno.length) paginas.push({ el: paginaEmBranco(), rotulo: 'Página em branco' });
        reais = paginas.length;
        // Na página dupla a última folha precisa de um verso
        if (dupla && paginas.length % 2 === 0) paginas.push({ el: folha('pag-fim'), rotulo: 'Fim do caderno', branca: true });
        paginas.forEach((p, i) => {
            p.el.setAttribute('aria-label', p.branca ? p.rotulo : `${p.rotulo}, página ${i + 1} de ${reais}`);
            const numero = p.el.querySelector('.papel-numero');
            if (numero && !p.branca) numero.textContent = i + 1;
        });
        guarda = paginaDaGuarda(ano);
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
        atual = destino = direitaDe(em);
        mostrarNaMesa(paginas[atual].el);
        mostrarEsquerda(atual - 1);
        atualizarControles(true);
    }

    // Na página dupla, a página i fica na abertura cuja direita é esta
    function direitaDe(i) {
        const j = Math.max(0, Math.min(paginas.length - 1, i));
        return dupla && j % 2 === 1 ? Math.min(paginas.length - 1, j + 1) : j;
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

    function baterCarimbos(el) {
        if (reduzir) return;
        for (const c of el.querySelectorAll('.carimbo')) {
            c.classList.remove('batendo');
            void c.offsetWidth;   // recomeça a animação
            c.classList.add('batendo');
        }
    }

    function mostrarNaMesa(el) {
        miolo.querySelector(':scope > .pag')?.remove();
        miolo.prepend(el);
        const r = el.querySelector('.papel-rolagem');
        if (r) r.scrollTop = 0;
        baterCarimbos(el);
    }

    // A página da esquerda (só na página dupla): -1 é a guarda
    function mostrarEsquerda(i) {
        if (!dupla) { esquerda.replaceChildren(); return; }
        const el = i < 0 ? guarda : paginas[i]?.el;
        if (!el || esquerda.firstChild === el) return;
        esquerda.replaceChildren(el);
        const r = el.querySelector('.papel-rolagem');
        if (r) r.scrollTop = 0;
        baterCarimbos(el);
    }

    function atualizarControles(anunciar) {
        anterior.disabled = destino <= 0;
        proxima.disabled = destino + passo() > paginas.length - 1;
        if (anunciar && paginas.length) {
            const esq = destino - 1;
            contador.textContent = dupla && esq >= 0
                ? (destino < reais ? `Páginas ${esq + 1} e ${destino + 1} de ${reais}` : `Página ${esq + 1} de ${reais}`)
                : `Página ${destino + 1} de ${reais}`;
        }
        // A aba do mês em que a página está fica puxada para fora
        let mes = null;
        for (const m of mesesAtuais) if (m.pagina <= destino) mes = m;
        for (const m of mesesAtuais) m.aba?.classList.toggle('aba-atual', m === mes);
    }

    // --- Virar ------------------------------------------------------------------

    // Vai até a página i virando folhas. Longe: as folhas do meio passam
    // rápido, umas atrás das outras (só algumas: não precisa mostrar todas).
    // Cada folha é a página da direita que vira (na dupla, com a seguinte no verso).
    function irPara(i) {
        if (!paginas.length) return;
        const para = direitaDe(i);
        if (para === destino) return;
        esconderDica();
        const de = destino;
        destino = para;
        atualizarControles(false);
        if (reduzir) { atual = para; mostrarNaMesa(paginas[para].el); mostrarEsquerda(para - 1); atualizarControles(true); return; }

        const p = passo();
        const frente = para > de;
        let folhas = frente ? intervalo(de, para - p, p) : intervalo(para, de - p, p).reverse();
        if (folhas.length > 5) folhas = [...folhas.slice(0, 2), ...folhas.slice(-3)];
        const rapido = folhas.length > 1;
        if (frente) { atual = para; mostrarNaMesa(paginas[para].el); }
        else mostrarEsquerda(para - 1);   // por baixo da folha que volta
        folhas.forEach((idx, k) => {
            const ultima = k === folhas.length - 1;
            setTimeout(() => {
                const v = novaVirada(idx, frente);
                animar(v, frente ? 0 : 180, frente ? 180 : 0, rapido ? 520 : 760, suave, () => {
                    v.remover();
                    viradas--;
                    // A folha deitou à esquerda: o verso dela vira a página da esquerda
                    if (frente) mostrarEsquerda(idx + 1);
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
        const verso = dupla ? paginas[idx + 1]?.el ?? null : null;
        const rolagemVerso = verso && esquerda.contains(verso) ? verso.querySelector('.papel-rolagem')?.scrollTop ?? 0 : 0;
        const v = criarFolha(paginas[idx].el, largura, altura, rolagem, verso, rolagemVerso);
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
        const passoDoQuadro = (agora) => {
            const t = Math.min(1, (agora - t0) / duracao);
            v.pose(de + (para - de) * curva(t));
            if (t < 1) requestAnimationFrame(passoDoQuadro);
            else fim();
        };
        requestAnimationFrame(passoDoQuadro);
    }

    // Arrastar com o dedo (ou o mouse): a folha segue o dedo. Soltou depois
    // da metade (ou num gesto rápido) ela termina de virar; senão volta.
    // Na página dupla, voltar é puxar a página da esquerda.
    function ligarArrasto() {
        let toque = null;
        let v = null;
        let andou = false;
        const naPagina = (e) => e.target.closest?.('.caderno-miolo, .caderno-esquerda');
        livro.addEventListener('pointerdown', (e) => {
            // Todo toque novo zera o "acabou de arrastar" (o navegador nem
            // sempre manda o clique depois de um arrasto)
            andou = false;
            if (e.button !== 0 || viradas || !paginas.length || !naPagina(e)) return;
            toque = { x: e.clientX, y: e.clientY, id: e.pointerId, hist: [{ x: e.clientX, t: e.timeStamp }] };
        });
        livro.addEventListener('pointermove', (e) => {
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
                const p = passo();
                const frente = dx < 0;
                if (reduzir || (frente ? atual + p > paginas.length - 1 : atual <= 0)) { toque = null; return; }
                toque.frente = frente;
                esconderDica();
                toque.largura = miolo.clientWidth;
                livro.setPointerCapture(e.pointerId);
                if (frente) {
                    v = novaVirada(atual, true);
                    destino = atual + p;
                    atual = destino;
                    mostrarNaMesa(paginas[atual].el);
                } else {
                    v = novaVirada(atual - p, false);
                    mostrarEsquerda(atual - p - 1);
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
            const folhaNoAr = v;
            v = null;
            const p = passo();
            const h0 = t.hist[0];
            const h1 = t.hist.at(-1);
            const vel = (h1.x - h0.x) / Math.max(1, h1.t - h0.t);   // px/ms, negativo = para a esquerda
            const A = t.A ?? (t.frente ? 0 : 180);
            const segue = t.frente ? (A > 70 || vel < -0.35) && vel < 0.25 : (A < 110 || vel > 0.35) && vel > -0.25;
            const alvo = t.frente ? (segue ? 180 : 0) : (segue ? 0 : 180);
            const falta = Math.abs(alvo - A) / 180;
            animar(folhaNoAr, A, alvo, 160 + 420 * falta, solta, () => {
                folhaNoAr.remover();
                viradas--;
                if (t.frente && !segue) { atual = destino = atual - p; mostrarNaMesa(paginas[atual].el); }
                if (t.frente && segue) mostrarEsquerda(atual - 1);
                if (!t.frente && segue) { atual = destino = atual - p; mostrarNaMesa(paginas[atual].el); }
                if (!t.frente && !segue) mostrarEsquerda(atual - 1);
                atualizarControles(true);
            });
        };
        livro.addEventListener('pointerup', soltar);
        livro.addEventListener('pointercancel', soltar);
        // Arrastar não pode virar toque num botão da página (fita e abas ficam de fora)
        livro.addEventListener('click', (e) => {
            if (!andou) return;
            andou = false;
            if (naPagina(e) || e.target === livro) { e.preventDefault(); e.stopPropagation(); }
        }, true);
    }

    // --- Ir até um culto (busca, ficha) ------------------------------------------

    function irParaCulto(culto) {
        const abrir = () => irPara(culto.pagina);
        if (Number(culto.data.slice(0, 4)) !== ano) montar(Number(culto.data.slice(0, 4)));
        setTimeout(abrir, 320);
    }

    // --- Ficha da música (D168) -------------------------------------------------
    // Antes do Ouvir: quantas vezes, os tons em que costuma ir, os meses e as
    // datas (tocar numa data abre o caderno nela). Uma ficha de arquivo.

    function abrirFicha(musica, doCulto = null) {
        const f = fichaDaMusica(todos, musica.id);
        const anoDaFicha = doCulto ? Number(doCulto.data.slice(0, 4)) : ano;
        const ouvir = h('button', { type: 'button', class: 'botao-principal botao-largo ficha-ouvir' }, icone('play'), 'Ouvir');
        const datas = h('div', { class: 'busca-datas ficha-datas' }, [...f.cultos].reverse().map((c) => {
            const atualDaFicha = c === doCulto;
            const b = h('button', { type: 'button', class: `busca-data${atualDaFicha ? ' ficha-data-atual' : ''}`, 'aria-current': atualDaFicha ? 'page' : null },
                diaCurto(c.data), c.evento ? ` · ${c.evento.titulo}` : null, h('span', { class: 'sr-only' }, `, ${c.nome}`));
            b.addEventListener('click', () => { ficha.fechar(); irParaCulto(c); });
            return b;
        }));
        const ultimaVez = f.ultima && diasEntre(f.ultima.data, hojeEmBrasilia());
        const cartao = h('article', { class: 'ficha-cartao' },
            h('p', { class: 'ficha-cabeca' },
                h('span', { class: 'ficha-titulo' }, musica.titulo),
                musica.artista ? h('span', { class: 'ficha-artista' }, musica.artista) : null),
            h('p', { class: 'papel-manuscrito ficha-vezes' },
                f.vezes === 1 ? 'Tocada 1 vez' : `Tocada ${f.vezes} vezes`,
                f.ultima ? h('span', { class: 'ficha-ultima' }, ultimaVez === 0 ? ' · hoje' : ` · a última há ${ultimaVez} ${ultimaVez === 1 ? 'dia' : 'dias'}`) : null),
            f.tons.length ? h('div', { class: 'ficha-linha' },
                h('p', { class: 'ficha-rotulo' }, f.tons.length === 1 ? 'Tom' : 'Tons em que costuma ir'),
                h('ul', { class: 'ficha-tons' }, f.tons.map((t, i) => h('li', { class: i === 0 ? 'ficha-tom-principal' : null, style: { '--i': i } },
                    h('span', { class: 'musica-tom-circulo' }, h('span', { class: 'sr-only' }, 'tom '), t.tom),
                    h('span', { class: 'ficha-tom-vezes' }, `${t.vezes}×`))))) : null,
            h('div', { class: 'ficha-linha' },
                h('p', { class: 'ficha-rotulo' }, `Meses de ${anoDaFicha}`),
                mesesDaFicha(f.porMes, anoDaFicha)),
            h('div', { class: 'ficha-linha' },
                h('p', { class: 'ficha-rotulo' }, f.vezes === 1 ? 'Data' : 'Datas'),
                datas));
        ouvir.addEventListener('click', () => folhaOuvir(musica));
        const ficha = abrirFolha({ titulo: 'Ficha da música', conteudo: h('div', { class: 'ficha-musica' }, cartao, ouvir) });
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
        const ir = (culto) => { folhaBusca.fechar(); irParaCulto(culto); };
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
            // Datas, nomes de culto e eventos ("22 nov", "novembro", "ceia", "cantata")
            const cultos = todos.filter((c) => normalizar(`${diaCurto(c.data)} ${DIA_MES.format(dataUTC(c.data))} ${c.nome} ${c.rotulo ?? ''} ${c.evento?.titulo ?? ''}`).includes(t));
            const blocos = [];
            for (const r of [...porMusica.values()].slice(0, 8)) {
                const nome = h('button', { type: 'button', class: 'busca-musica-nome busca-musica-ficha', 'aria-label': `Ficha de ${r.musica.titulo}` }, r.musica.titulo,
                    h('span', null, ` · ${r.cultos.length === 1 ? 'tocada 1 vez' : `tocada ${r.cultos.length} vezes`}`));
                nome.addEventListener('click', () => abrirFicha(r.musica));
                blocos.push(h('section', { class: 'busca-musica-bloco' },
                    nome,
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
                        const b = h('button', { type: 'button', class: 'busca-data' }, `${diaCurto(c.data)} · ${c.evento?.titulo ?? c.nome}`);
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

    function paginaDoSumario(meses, doAno, paginaAno) {
        const musicas = new Set(doAno.flatMap((c) => c.repertorio_item.map((i) => i.musica.id)));
        const ultimo = doAno.at(-1);
        const irUltimo = ultimo && h('button', { type: 'button', class: 'papel-link papel-manuscrito' }, 'ir para o último culto →');
        irUltimo?.addEventListener('click', () => irPara(ultimo.pagina));
        const irAno = paginaAno != null && h('button', { type: 'button', class: 'papel-link papel-manuscrito sumario-ano' }, 'o ano em músicas →');
        irAno?.addEventListener('click', () => irPara(paginaAno));
        const anosEl = anos.length > 1 && h('div', { class: 'papel-anos', role: 'group', 'aria-label': 'Ano do caderno' },
            anos.map((a) => {
                const b = h('button', { type: 'button', class: 'papel-ano', 'aria-pressed': String(a === ano) }, a);
                b.addEventListener('click', () => { if (a !== ano) montar(a); });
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
            h('div', { class: 'sumario-links' }, irUltimo, irAno));
    }

    function paginaDoMes(mes) {
        const { musicas } = numerosDe(mes.cultos);
        // As que voltaram no mês (duas vezes ou mais): até 3
        const destaque = maisCantadas(mes.cultos, { limite: 3, minimo: 2 });
        return folha(`pag-mes aba-cor-${mes.cor}`,
            h('span', { class: 'mes-durex', 'aria-hidden': 'true' }),
            h('p', { class: 'papel-rotulo' }, ano),
            h('h2', { class: 'mes-nome' }, mes.nome),
            h('p', { class: 'papel-texto' }, `${mes.cultos.length} ${mes.cultos.length === 1 ? 'culto' : 'cultos'} · ${musicas} ${musicas === 1 ? 'música' : 'músicas'}`),
            reguaDaDivisoria(mes),
            h('ol', { class: 'mes-indice' }, mes.cultos.map((c) => {
                const b = h('button', { type: 'button', class: 'indice-culto' },
                    h('span', { class: 'indice-dia' }, diaCurto(c.data)),
                    h('span', { class: 'indice-nome' }, c.evento?.titulo ?? c.nome),
                    h('span', { class: 'indice-pagina' }, `p. ${c.pagina + 1}`));
                b.addEventListener('click', () => irPara(c.pagina));
                return h('li', null, b);
            })),
            destaque.length ? h('h3', { class: 'papel-rotulo' }, 'Mais cantadas no mês') : null,
            destaque.length ? listaDeMaisCantadas(destaque, abrirFicha, 'mes-cantadas') : null);
    }

    // O ano em músicas (D168): os números, as mais cantadas com risquinhos
    // de contagem, o tom do ano e os dias de evento especial
    function paginaDoAno(doAno) {
        const n = numerosDe(doAno);
        const top = maisCantadas(doAno, { limite: 5 });
        const tom = tomMaisUsado(doAno);
        const especiais = doAno.filter((c) => c.evento);
        const corrente = ano === Number(hojeEmBrasilia().slice(0, 4));
        return folha('pag-ano',
            h('p', { class: 'papel-rotulo' }, ano),
            h('h2', { class: 'papel-titulo ano-titulo' }, 'O ano em músicas'),
            corrente ? h('p', { class: 'papel-manuscrito ano-ate-aqui' }, 'até aqui, o ano ainda não acabou') : null,
            h('dl', { class: 'ano-numeros' },
                numero(n.cultos, n.cultos === 1 ? 'culto' : 'cultos'),
                numero(n.musicas, n.musicas === 1 ? 'música' : 'músicas'),
                numero(n.vezes, n.vezes === 1 ? 'cantada' : 'cantadas')),
            top.length ? h('h3', { class: 'papel-rotulo' }, 'As mais cantadas') : null,
            top.length ? listaDeMaisCantadas(top, abrirFicha, 'ano-cantadas', true) : null,
            tom ? h('h3', { class: 'papel-rotulo' }, 'O tom do ano') : null,
            tom ? h('p', { class: 'ano-tom' },
                h('span', { class: 'musica-tom-circulo' }, h('span', { class: 'sr-only' }, 'tom '), tom.tom),
                h('span', { class: 'papel-texto' }, `${Math.round((tom.vezes / tom.total) * 100)}% das músicas`)) : null,
            especiais.length ? h('h3', { class: 'papel-rotulo' }, 'Dias especiais') : null,
            especiais.length ? h('ul', { class: 'ano-especiais' }, especiais.map((c) => {
                const b = h('button', { type: 'button', class: 'indice-culto' },
                    h('span', { class: 'indice-dia' }, diaCurto(c.data)),
                    h('span', { class: 'indice-nome' }, c.evento.titulo),
                    h('span', { class: 'indice-pagina' }, `p. ${c.pagina + 1}`));
                b.addEventListener('click', () => irPara(c.pagina));
                return h('li', null, b);
            })) : null);
    }

    function paginaEmBranco() {
        return folha('pag-branca', h('div', { class: 'papel-centro' },
            h('p', { class: 'papel-manuscrito' }, 'Página em branco'),
            h('p', { class: 'papel-texto' }, 'Os cultos entram no caderno depois que acontecem.')));
    }
}

const intervalo = (a, b, passo = 1) => {
    const lista = [];
    for (let i = a; i <= b; i += passo) lista.push(i);
    return lista;
};

// "AAAA-MM-DD" de hoje em Brasília
const hojeEmBrasilia = () => new Intl.DateTimeFormat('sv-SE', { timeZone: FUSO }).format(new Date());

const numero = (valor, rotulo) => h('div', { class: 'ano-numero' },
    h('dt', { class: 'sr-only' }, rotulo),
    h('dd', null, h('span', { class: 'papel-manuscrito ano-valor' }, valor), h('span', { class: 'ano-rotulo' }, rotulo)));

// A guarda: o papel colado na capa, à esquerda do sumário (página dupla)
function paginaDaGuarda(ano) {
    return folha('pag-guarda',
        h('div', { class: 'guarda-centro' },
            h('img', { class: 'guarda-marca', src: '/simbolo-fogo-iejb.png', alt: '', width: 77, height: 152, decoding: 'async' }),
            h('p', { class: 'papel-manuscrito guarda-ano' }, `Caderno de ${ano}`),
            h('p', { class: 'guarda-nome' }, 'Louvor IEJB')));
}

// Os doze meses na ficha: um pontinho por vez em que foi tocada
const LETRA_DO_MES = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
function mesesDaFicha(porMes, anoDaFicha) {
    return h('ol', { class: 'ficha-meses' }, LETRA_DO_MES.map((letra, i) => {
        const id = `${anoDaFicha}-${String(i + 1).padStart(2, '0')}`;
        const n = porMes.get(id) ?? 0;
        const nome = maiuscula(NOME_MES.format(dataUTC(`${id}-15`)));
        return h('li', { class: n ? 'ficha-mes com-vez' : 'ficha-mes', style: { '--i': i } },
            h('span', { class: 'ficha-mes-pontos', 'aria-hidden': 'true' },
                Array.from({ length: Math.min(n, 4) }, () => h('span', { class: 'ficha-ponto' })),
                n > 4 ? h('span', { class: 'ficha-mais' }, '+') : null),
            h('span', { class: 'ficha-mes-letra', 'aria-hidden': 'true' }, letra),
            h('span', { class: 'sr-only' }, n ? `${nome}: ${n} ${n === 1 ? 'vez' : 'vezes'}` : `${nome}: nenhuma`));
    }));
}

// A régua da divisória: os dias do mês, com um ponto de caneta nos dias de culto
function reguaDaDivisoria(mes) {
    const dias = reguaDoMes(mes.id, mes.cultos);
    return h('div', { class: 'mes-regua', 'aria-hidden': 'true', style: { '--dias': dias.length } },
        dias.map((d) => h('span', { class: `regua-dia${d.culto ? ' com-culto' : ''}${d.dia % 5 === 0 ? ' regua-cinco' : ''}`, style: { '--d': d.dia } },
            // Só os números da régua (1, 10, 20, 30): sábado e domingo colados se encostariam
            d.dia === 1 || d.dia % 10 === 0 ? h('span', { class: 'regua-numero' }, d.dia) : null)));
}

// Lista das mais cantadas: tocar abre a ficha. `riscos`: contagem à mão.
function listaDeMaisCantadas(lista, aoTocar, classe, comRiscos = false) {
    return h('ol', { class: `cantadas ${classe}` }, lista.map((r, i) => {
        const b = h('button', { type: 'button', class: 'cantada' },
            h('span', { class: 'cantada-posicao', 'aria-hidden': 'true' }, `${i + 1}.`),
            h('span', { class: 'cantada-titulo' }, r.musica.titulo),
            comRiscos ? riscos(r.vezes) : null,
            h('span', { class: 'papel-manuscrito cantada-vezes' }, `${r.vezes}×`));
        b.addEventListener('click', () => aoTocar(r.musica));
        return h('li', { style: { '--i': i } }, b);
    }));
}

// Risquinhos de contagem (||||/ a cada cinco), até 20; dali em diante só o número
function riscos(n) {
    const grupos = [];
    for (let resto = Math.min(n, 20); resto > 0; resto -= 5) {
        const k = Math.min(5, resto);
        grupos.push(h('span', { class: 'risco-grupo' },
            Array.from({ length: Math.min(k, 4) }, () => h('span', { class: 'risco' })),
            k === 5 ? h('span', { class: 'risco-corte' }) : null));
    }
    return h('span', { class: 'riscos', 'aria-hidden': 'true' }, grupos);
}

function paginaDoCulto(culto, notas = new Map(), aoTocarMusica = null) {
    const grupos = culto.escala.flatMap((e) => e.escala_grupo.map((g) => g.grupo?.nome)).filter(Boolean);
    const epoca = CARIMBO_DA_EPOCA[epocaDe(culto.data)?.id];
    const carimbos = [culto.rotulo, epoca].filter(Boolean);
    const quem = culto.escala.flatMap((e) => e.escala_item).filter((i) => !i.saiu_em && i.pessoa);
    return folha('pag-culto',
        h('header', { class: 'culto-cabeca' },
            h('p', { class: 'papel-manuscrito culto-semana' }, `${semana(culto.data)},`),
            h('h2', { class: 'papel-manuscrito culto-data' }, DIA_MES.format(dataUTC(culto.data))),
            h('p', { class: 'culto-sub' }, culto.nome, ' · ', formatarHorario(culto.horario), grupos.length ? ` · ${grupos.join(' + ')}` : ''),
            culto.evento || carimbos.length ? h('div', { class: 'carimbos' },
                // O evento do site (D168): o carimbo grande, redondo, com o nome do dia
                culto.evento ? h('span', { class: 'carimbo carimbo-evento' },
                    h('span', { class: 'carimbo-evento-categoria' }, culto.evento.categoria || 'Evento'),
                    h('span', { class: 'carimbo-evento-titulo' }, culto.evento.titulo)) : null,
                carimbos.map((c, i) => h('span', { class: `carimbo carimbo-${i}` }, c))) : null),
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
            // Tocar abre a ficha da música (D168); o Ouvir está nela
            b.addEventListener('click', () => (aoTocarMusica ? aoTocarMusica(item.musica, culto) : folhaOuvir(item.musica)));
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
