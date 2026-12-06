// O momento de ganhar (D174): ganhar um selo, subir de fase ou achar um
// secreto abre uma revelação em tela cheia, a única hora em que o app é
// teatral. O aparelho lembra o que já mostrou; na primeira vez depois da
// mudança, uma revelação só ("Sua coleção chegou") em vez de uma por selo.
import { h } from './dom.js';
import { emblema, nomeDoSelo, seloPorId, RARIDADES, quantidade, carregarColecao, oQueTem } from './colecao.js';

const CHAVE = 'iejb-colecao-vista';
const MAXIMO = 3;   // o resto fica para Conquistas
let aberta = false;

function lerVisto() {
    try { const v = localStorage.getItem(CHAVE); return v ? JSON.parse(v) : null; } catch { return null; }
}
function guardar(tem) { try { localStorage.setItem(CHAVE, JSON.stringify(tem)); } catch { /* sem armazenamento */ } }

// Chamado depois que a conta abre, sem pressa (não disputa com a tela)
export async function procurarRevelacao(conta) {
    if (!conta?.pessoa || aberta) return;
    const colecao = await carregarColecao();
    if (!colecao) return;
    mostrarNovidades(colecao);
}

export function mostrarNovidades(colecao) {
    const tem = oQueTem(colecao);
    const visto = lerVisto();
    guardar(tem);
    if (visto === null) {
        const total = Object.keys(tem).length;
        if (total) revelar([{ chegou: true, total, tem }], colecao);
        return;
    }
    const novos = Object.entries(tem)
        .filter(([id, fase]) => fase > (visto[id] ?? 0))
        .map(([id, fase]) => ({ id, fase, antes: visto[id] ?? 0 }))
        // o mais raro primeiro
        .sort((a, b) => peso(b) - peso(a));
    if (novos.length) revelar(novos.slice(0, MAXIMO), colecao);
}

function peso(x) {
    if (x.id === 'fundador') return 9;
    if (x.id.startsWith('ano-')) return 1;
    return seloPorId(x.id)?.conta ? x.fase * 2 : 7;
}

function revelar(fila, colecao) {
    if (aberta || !fila.length) return;
    aberta = true;
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const voltarFoco = document.activeElement;
    const palco = h('div', { class: 'revelacao-palco' });
    const camada = h('div', { class: 'revelacao', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'revelacao-titulo' }, palco);
    let i = 0;
    const fechar = () => {
        camada.classList.add('saindo');
        setTimeout(() => { camada.remove(); aberta = false; voltarFoco?.focus?.(); }, reduzido ? 0 : 220);
        document.removeEventListener('keydown', tecla);
    };
    const proximo = () => { i += 1; if (i < fila.length) cena(fila[i]); else fechar(); };
    const tecla = (e) => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla);
    camada.addEventListener('click', (e) => { if (e.target === camada) proximo(); });

    function cena(item) {
        const ultimo = i === fila.length - 1;
        const botoes = h('div', { class: 'revelacao-botoes' },
            h('a', { class: 'revelacao-ver', href: '#/conquistas', onclick: () => fechar() }, 'Ver na coleção'),
            h('button', { type: 'button', class: 'revelacao-seguir', onclick: proximo }, ultimo ? 'Continuar' : 'Próximo'));
        if (item.chegou) {
            const ids = Object.entries(item.tem).sort((a, b) => b[1] - a[1]).slice(0, 5);
            palco.replaceChildren(
                h('p', { class: 'revelacao-chapeu' }, 'Novidade'),
                h('div', { class: 'revelacao-varios' }, ids.map(([id, fase], k) => {
                    const e = emblema(id, fase, { tamanho: k === 0 ? 120 : 64 });
                    e.style.setProperty('--k', String(k));
                    return e;
                })),
                h('h2', { id: 'revelacao-titulo', class: 'revelacao-nome' }, 'Sua coleção chegou'),
                h('p', { class: 'revelacao-texto' }, `Você já tem ${item.total} ${item.total === 1 ? 'selo' : 'selos'}, contados pelo que já fez no app.`),
                botoes);
        } else {
            const selo = seloPorId(item.id);
            const antes = item.antes ? emblema(item.id, item.antes, { tamanho: 176 }) : null;
            const depois = emblema(item.id, item.fase, { tamanho: 176 });
            const medalha = h('div', { class: 'revelacao-medalha' },
                h('span', { class: 'revelacao-raios', 'aria-hidden': 'true' }),
                antes && h('span', { class: 'revelacao-antes' }, antes),
                h('span', { class: 'revelacao-depois' }, depois),
                h('span', { class: 'revelacao-faisca', 'aria-hidden': 'true' }));
            const chapeu = item.id.startsWith('ano-') ? 'Edição limitada'
                : item.id === 'fundador' ? 'Edição limitada'
                : !selo?.conta ? 'Selo secreto'
                : item.antes ? 'Subiu de fase' : 'Novo selo';
            const texto = item.id.startsWith('ano-') ? 'Você serviu neste ano. Este selo nunca mais volta.'
                : !selo?.conta ? selo?.passagem
                : textoDaFase(selo, item.fase, colecao);
            // replaceChildren escreve "null" na tela: só entra o que existe
            palco.replaceChildren(...[
                h('p', { class: 'revelacao-chapeu' }, chapeu),
                medalha,
                h('h2', { id: 'revelacao-titulo', class: 'revelacao-nome' }, nomeDoSelo(item.id, item.fase)),
                selo?.conta ? h('p', { class: 'revelacao-raridade', 'data-fase': String(item.fase) }, RARIDADES[item.fase - 1]) : null,
                texto ? h('p', { class: 'revelacao-texto' }, texto) : null,
                botoes].filter(Boolean));
            if (navigator.vibrate && !reduzido) setTimeout(() => navigator.vibrate(18), 900);
        }
        palco.classList.remove('entrando');
        void palco.offsetWidth; // recomeça a animação na cena seguinte
        palco.classList.add('entrando');
        palco.querySelector('.revelacao-seguir')?.focus({ preventScroll: true });
    }

    document.body.append(camada);
    cena(fila[0]);
}

function textoDaFase(selo, fase, colecao) {
    const s = colecao.selos.find((x) => x.id === selo.id);
    const feito = s?.valor != null ? quantidade(selo, s.valor) : null;
    if (fase === 4) return `${feito ? `${feito}. ` : ''}Lendário: liberou uma carteirinha nova.`;
    const falta = s ? s.pisos[fase] - (s.valor ?? 0) : null;
    return [feito, falta > 0 ? `Faltam ${quantidade(selo, falta).replace(/ de Hub$/, '')} para a próxima fase.` : null].filter(Boolean).join('. ');
}
