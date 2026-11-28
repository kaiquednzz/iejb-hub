// Caderno do Louvor (D91): os cultos que já passaram, página por página,
// como um caderno de registros. É um memorial: data escrita à mão, carimbos
// do dia (Ceia, Advento...), as músicas com o tom na margem e quem serviu.
//
// Como folheia (ver caderno.css):
//   * rolagem horizontal nativa com snap: o dedo manda, com inércia;
//   * a virada é ligada à rolagem (animation-timeline): a folha de cima sai
//     levantando e a de baixo fica parada, como num caderno de verdade;
//   * pular para longe (sumário, divisórias) rola até lá: as folhas do meio
//     passam rápido, sem teletransporte.
// Abre a partir da capinha dos Repertórios: a capa cresce até a tela (View
// Transition com o nome "caderno") e depois gira na lombada.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { mensagemDoBanco } from '../util/erros.js';
import { formatarHorario, diasEntre } from '../util/datas.js';
import { epocaDe } from '../util/epocas.js';
import { folhaOuvir } from './repertorio.js';
import { nomeCurto } from '../sessao.js';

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

// Carimbo da época do dia (o mês do aniversário e o dos namorados não carimbam)
const CARIMBO_DA_EPOCA = {
    advento: 'Advento', natal: 'Natal', 'ano-novo': 'Ano Novo', 'semana-santa': 'Semana Santa',
    'sexta-santa': 'Sexta Santa', pascoa: 'Páscoa', pentecostes: 'Pentecostes', maes: 'Dia das Mães',
    pais: 'Dia dos Pais', pastor: 'Dia do Pastor', reforma: 'Reforma',
};

// Uma busca só: o histórico inteiro é pequeno (~100 cultos por ano) e as
// notas de margem ("3ª vez", "não tocávamos desde...") precisam dele todo
const CONSULTA = `id, nome, rotulo, data, horario,
    escala ( escala_grupo ( grupo:grupo_id ( nome ) ),
        escala_item ( instrumento_exibido, saiu_em, pessoa:pessoa_id ( nome, apelido ) ) ),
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

// Capinha que fica nos Repertórios e abre o caderno
export function capinhaDoCaderno() {
    const ano = new Date().getFullYear();
    const resumo = h('span', { class: 'capinha-resumo' }, 'Os cultos e as músicas, página por página');
    const link = h('a', { class: 'capinha', href: '#/caderno' },
        h('span', { class: 'capinha-livro', 'aria-hidden': 'true' },
            h('span', { class: 'capinha-capa' }, capaDesenhada(ano))),
        h('span', { class: 'capinha-textos' },
            h('span', { class: 'capinha-titulo' }, 'Caderno do Louvor'),
            resumo,
            h('span', { class: 'capinha-abrir' }, icone('livro', 'icone icone-p'), 'Abrir caderno')));
    return link;
}

// O desenho da capa: o mesmo na capinha e no caderno aberto, para a capa
// "crescer" de uma para a outra sem trocar de cara
function capaDesenhada(ano) {
    return [
        h('span', { class: 'capa-etiqueta' },
            h('span', { class: 'capa-igreja' }, 'IEJB'),
            h('span', { class: 'capa-nome' }, 'Caderno', h('br'), 'do Louvor'),
            h('span', { class: 'capa-ano' }, ano)),
        h('span', { class: 'capa-elastico' }),
    ];
}

export function telaCaderno() {
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Veio da capinha com transição: a capa só gira depois de crescer
    const veioCrescendo = document.documentElement.dataset.troca === 'caderno' && 'startViewTransition' in document && !reduzir;

    const folhas = h('div', { class: 'caderno-folhas', tabindex: '0', role: 'region', 'aria-label': 'Páginas do caderno', 'aria-busy': 'true' });
    const capa = h('div', { class: 'caderno-capa', 'aria-hidden': 'true' }, capaDesenhada(new Date().getFullYear()));
    const livro = h('div', { class: 'caderno-livro' }, h('div', { class: 'caderno-miolo' }, folhas), capa);
    const contador = h('p', { class: 'caderno-contador', 'aria-live': 'polite' }, ' ');
    const anterior = h('button', { type: 'button', class: 'caderno-virar', 'aria-label': 'Página anterior', disabled: true }, icone('seta', 'icone'));
    const proxima = h('button', { type: 'button', class: 'caderno-virar caderno-virar-proxima', 'aria-label': 'Próxima página', disabled: true }, icone('seta', 'icone'));
    const fechar = h('button', { type: 'button', class: 'caderno-fechar', 'aria-label': 'Fechar o caderno' }, icone('fechar', 'icone'));
    const tituloAno = h('span', { class: 'caderno-titulo-ano' });

    const tela = h('div', { class: 'tela tela-caderno', 'data-sem-puxar': '' },
        h('header', { class: 'caderno-topo' },
            fechar,
            h('h1', { class: 'caderno-titulo', tabindex: -1 }, 'Caderno do Louvor', tituloAno),
            h('span', { class: 'caderno-topo-vazio', 'aria-hidden': 'true' })),
        h('main', { id: 'conteudo', class: 'caderno-mesa' },
            livro,
            h('nav', { class: 'caderno-controles', 'aria-label': 'Folhear' }, anterior, contador, proxima)));

    let paginas = [];   // { el, rotulo }
    let atual = 0;
    let alvo = null;   // para onde está indo (vários toques seguidos somam)
    let ano = null;
    let todos = [];

    // Capa: abre girando na lombada. Com "reduzir movimento", nem aparece.
    if (reduzir) capa.remove();
    else {
        capa.style.setProperty('--atraso', veioCrescendo ? '0.5s' : '0.25s');
        capa.classList.add('abrindo');
        capa.addEventListener('animationend', () => capa.classList.replace('abrindo', 'aberta'), { once: true });
    }

    fechar.addEventListener('click', () => {
        if (!capa.isConnected || reduzir) { location.hash = '#/repertorios'; return; }
        // Fecha a capa e só então volta (a capa encolhe de volta para a capinha)
        capa.classList.remove('abrindo', 'aberta');
        capa.classList.add('fechando');
        folhas.scrollTo({ left: 0, behavior: 'instant' });
        capa.addEventListener('animationend', () => { location.hash = '#/repertorios'; }, { once: true });
    });
    anterior.addEventListener('click', () => irPara((alvo ?? atual) - 1));
    proxima.addEventListener('click', () => irPara((alvo ?? atual) + 1));
    const teclas = (e) => {
        if (!tela.isConnected) { removeEventListener('keydown', teclas); return; }
        if (e.target.closest?.('input, textarea')) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); irPara((alvo ?? atual) + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); irPara((alvo ?? atual) - 1); }
        if (e.key === 'Escape') fechar.click();
    };
    addEventListener('keydown', teclas);

    // Página atual: a mais perto do começo da área visível
    let quadro = 0;
    folhas.addEventListener('scroll', () => {
        cancelAnimationFrame(quadro);
        quadro = requestAnimationFrame(() => marcarAtual(false));
    }, { passive: true });
    folhas.addEventListener('scrollend', () => { alvo = null; marcarAtual(true); });

    carregar();
    return tela;

    async function carregar() {
        const { cultos, erro } = await buscarCultosDoCaderno();
        folhas.removeAttribute('aria-busy');
        if (erro) {
            console.error(erro);
            folhas.replaceChildren(folha('pag-aviso', h('div', { class: 'papel-centro' },
                h('p', { class: 'papel-titulo' }, 'Não deu para abrir o caderno.'),
                h('p', { class: 'papel-texto' }, mensagemDoBanco(erro)))));
            return;
        }
        todos = cultos;
        const anos = [...new Set(cultos.map((c) => Number(c.data.slice(0, 4))))];
        montar(anos.at(-1) ?? new Date().getFullYear(), anos);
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

        paginas = [];
        const adicionar = (el, rotulo) => { paginas.push({ el, rotulo }); return paginas.length - 1; };
        // Sumário primeiro (as páginas dos meses ainda não têm número: depois)
        const sumario = { el: null };
        adicionar(null, 'Sumário');
        for (const mes of meses) {
            mes.pagina = adicionar(null, `Divisória de ${mes.nome}`);
            for (const c of mes.cultos) {
                c.pagina = adicionar(paginaDoCulto(c, notas.get(c.id)), `${semana(c.data)}, ${DIA_MES.format(dataUTC(c.data))}`);
            }
        }
        sumario.el = paginaDoSumario(meses, anos, doAno);
        paginas[0].el = sumario.el;
        for (const mes of meses) paginas[mes.pagina].el = paginaDoMes(mes);
        if (!doAno.length) paginas.push({ el: paginaEmBranco(), rotulo: 'Página em branco' });

        // Cada folha fica por cima da seguinte (a de cima sai, a de baixo espera)
        paginas.forEach((p, i) => {
            p.el.style.setProperty('--camada', String(paginas.length - i));
            p.el.setAttribute('aria-label', `${p.rotulo}, página ${i + 1} de ${paginas.length}`);
            const numero = p.el.querySelector('.papel-numero');
            if (numero) numero.textContent = i + 1;
        });
        folhas.replaceChildren(...paginas.map((p) => p.el));
        folhas.scrollTo({ left: 0, behavior: 'instant' });
        atual = 0;
        marcarAtual(true);
    }

    function irPara(i) {
        if (!paginas.length) return;
        const destino = Math.max(0, Math.min(paginas.length - 1, i));
        alvo = destino;
        const largura = folhas.clientWidth;
        // Longe demais: chega perto num salto e passa as últimas folhas rolando
        if (Math.abs(destino - atual) > 6) {
            folhas.scrollTo({ left: (destino + (destino > atual ? -4 : 4)) * largura, behavior: 'instant' });
        }
        folhas.scrollTo({ left: destino * largura, behavior: reduzir ? 'instant' : 'smooth' });
        if (reduzir) marcarAtual(true);
    }

    function marcarAtual(anunciar) {
        const largura = folhas.clientWidth || 1;
        atual = Math.max(0, Math.min(paginas.length - 1, Math.round(folhas.scrollLeft / largura)));
        anterior.disabled = atual === 0;
        proxima.disabled = atual >= paginas.length - 1;
        if (!paginas.length) return;
        const texto = `Página ${atual + 1} de ${paginas.length}`;
        // A região viva só fala quando a folha parou (não a cada pixel)
        if (anunciar && contador.textContent !== texto) contador.textContent = texto;
        paginas.forEach((p, i) => p.el.toggleAttribute('inert', Math.abs(i - atual) > 0 && anunciar));
    }

    // --- Páginas -------------------------------------------------------------

    function paginaDoSumario(meses, anos, doAno) {
        const musicas = new Set(doAno.flatMap((c) => c.repertorio_item.map((i) => i.musica.id)));
        const ultimo = doAno.at(-1);
        const irUltimo = ultimo && h('button', { type: 'button', class: 'papel-botao' }, 'Ir para o último culto', icone('seta', 'icone icone-p'));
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
        return folha('pag-mes',
            h('div', { class: 'mes-aba', 'aria-hidden': 'true' }, mes.nome.slice(0, 3).toUpperCase()),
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
        quem.length ? h('ul', { class: 'culto-quem' }, quem.map((i) => h('li', null,
            h('span', { class: 'papel-manuscrito quem-nome' }, nomeDeAssinatura(i.pessoa)),
            i.instrumento_exibido?.length ? h('span', { class: 'quem-funcao' }, i.instrumento_exibido.join(', ').toLowerCase()) : null))) : null);
}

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
