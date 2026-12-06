// A coleção de selos e carteirinhas (D174), direção de arte "Fogo do Altar".
// Seis selos com quatro fases (o material e a luz mudam, o desenho não),
// edições limitadas (Fundador e o selo de cada ano), três secretos e oito
// carteirinhas. Quem calcula é o banco (colecao_da_pessoa); aqui ficam os
// nomes, os desenhos e as peças que aparecem em Conquistas, no Você, no
// perfil, no mural e na revelação.
import { h } from './dom.js';
import { supabase } from '../supabase.js';

const NS = 'http://www.w3.org/2000/svg';

// A escolha antiga (cor e enfeite, D158) não existe mais
try { localStorage.removeItem('iejb-visual'); } catch { /* sem armazenamento */ }

// Desenha um SVG a partir de uma string de formas (só conteúdo nosso, fixo)
function svg(viewBox, formas, attrs = {}) {
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', viewBox);
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('focusable', 'false');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.innerHTML = formas;
    return el;
}

export const FASES = ['Faísca', 'Brasa', 'Chama', 'Fogo'];
export const RARIDADES = ['Comum', 'Incomum', 'Rara', 'Lendária'];

// [id, nome, o que conta (singular, plural), desenho em 64×64, passagem]
export const SELOS = [
    ['servir', 'Servir', ['culto servido', 'cultos servidos'],
        '<path d="M32 11c-5 7-8 12-8 17a8 8 0 0 0 16 0c0-3-1.4-6-3.4-8.4c-.6 3-2 5-4.4 6c1-5 .4-9.6-.2-14.6z"/><path d="M12 39c4 0 6.5 2 8.5 5l2.5 3.5h18l2.5-3.5c2-3 4.5-5 8.5-5"/><path d="M12 39v5c0 6 8.5 10 20 10s20-4 20-10v-5"/>',
        'Servi uns aos outros, cada um conforme o dom que recebeu (1Pe 4:10)'],
    ['constancia', 'Constância', ['semana seguida', 'semanas seguidas'],
        '<path d="M30 12c-3.5 5-5.5 8.5-5.5 11.5a5.5 5.5 0 0 0 11 0c0-3-2-6.5-5.5-11.5z"/><path d="M30 31v6"/><path d="M14 38h32c0 7-7 12-16 12s-16-5-16-12z"/><path d="M46 40c4 0 7-2 9-6"/><path d="M14 41c-4-.5-5.5-4-3.5-6s5-1 6 1.5"/><path d="M24 55h12"/>',
        'O fogo arderá continuamente sobre o altar; não se apagará (Lv 6:13)'],
    ['palavra', 'Palavra', ['acerto na Pergunta do dia', 'acertos na Pergunta do dia'],
        '<path d="M32 6c-3 4-4.5 7-4.5 9.5a4.5 4.5 0 0 0 9 0c0-2.5-1.5-5.5-4.5-9.5z"/><path d="M32 26v27"/><path d="M32 26c-5-3-12-4-20-3v27c8-1 15 0 20 3"/><path d="M32 26c5-3 12-4 20-3v27c-8-1-15 0-20 3"/><path d="M17 31c4-.4 7 0 10 1.2"/><path d="M47 31c-4-.4-7 0-10 1.2"/>',
        'Lâmpada para os meus pés é a tua palavra (Sl 119:105)'],
    ['mural', 'Mural', ['semana publicando', 'semanas publicando'],
        '<rect x="12" y="17" width="28" height="22" rx="3" transform="rotate(-9 26 28)"/><rect x="22" y="24" width="30" height="25" rx="3"/><path d="M25 45l7-8 5 5 4-4 7 7"/><circle cx="44" cy="31" r="2.5"/>',
        'Contarei as tuas maravilhas (Sl 9:1)'],
    ['ministerio', 'Ministério', ['mês em ministério', 'meses em ministério'],
        '<path d="M20 22c-3 4-4.5 7-4.5 10a4.5 4.5 0 0 0 9 0c0-3-1.5-6-4.5-10z"/><path d="M32 12c-4 6-6 10-6 14a6 6 0 0 0 12 0c0-4-2-8-6-14z"/><path d="M44 22c-3 4-4.5 7-4.5 10a4.5 4.5 0 0 0 9 0c0-3-1.5-6-4.5-10z"/><path d="M20 37v5c0 2 1 4 3 5"/><path d="M44 37v5c0 2-1 4-3 5"/><path d="M32 32v13"/><path d="M14 50h36"/>',
        'Há diversidade de ministérios, mas o Senhor é o mesmo (1Co 12:5)'],
    ['casa', 'Casa', ['mês de Hub', 'meses de Hub'],
        '<path d="M10 31L32 13l22 18"/><path d="M16 26v26h32V26"/><path d="M32 33c-3 4-4.5 6.5-4.5 9a4.5 4.5 0 0 0 9 0c0-2.5-1.5-5-4.5-9z"/><path d="M26 52h12"/>',
        'Eu e a minha casa serviremos ao Senhor (Js 24:15)'],
    ['fundador', 'Fundador', null,
        '<path d="M32 9c-4 6-6 10-6 13a6 6 0 0 0 12 0c0-3-2-7-6-13z" class="insignia-calor"/><path d="M12 40l20-9 20 9-20 9z"/><path d="M12 40v8l20 9 20-9v-8"/><path d="M32 49v8"/>',
        'Ninguém pode pôr outro fundamento além do que já está posto (1Co 3:11)'],
    ['tres-ministerios', 'Muitos membros', null,
        '<circle cx="23" cy="27" r="10"/><circle cx="41" cy="27" r="10"/><circle cx="32" cy="42" r="10"/>',
        'Serviu em três ministérios diferentes. O corpo não é um só membro, mas muitos (1Co 12:14)'],
    ['trinta-dias', 'Firme na Palavra', null,
        '<rect x="13" y="16" width="38" height="35" rx="4"/><path d="M13 26h38"/><path d="M22 11v9"/><path d="M42 11v9"/><path d="M32 31c-3 4-4.5 6.5-4.5 9a4.5 4.5 0 0 0 9 0c0-2.5-1.5-5-4.5-9z"/>',
        'Acertou a Pergunta do dia 30 dias seguidos. Medita nela de dia e de noite (Js 1:8)'],
    ['primeiro-culto', 'Primícias', null,
        '<path d="M9 45h46"/><path d="M18 45a14 14 0 0 1 28 0"/><path d="M32 16v8"/><path d="M16 23l5 5"/><path d="M48 23l-5 5"/><path d="M24 53h16"/>',
        'Serviu no primeiro culto do ano. Honra ao Senhor com as primícias (Pv 3:9)'],
].map(([id, nome, conta, desenho, passagem]) => ({ id, nome, conta, desenho, passagem }));
export const seloPorId = (id) => SELOS.find((s) => s.id === id);

// [id, nome, como se ganha, claro (texto escuro)]
export const CARDS = [
    ['iejb', 'IEJB', 'Todo mundo tem', false],
    ['altar', 'Altar', 'Servir em Fogo', false],
    ['lamparina', 'Lamparina', 'Constância em Fogo', false],
    ['pergaminho', 'Pergaminho', 'Palavra em Fogo', true],
    ['testemunho', 'Testemunho', 'Mural em Fogo', false],
    ['corpo', 'Corpo', 'Ministério em Fogo', false],
    ['casa', 'Casa', 'Casa em Fogo', false],
    ['fundador', 'Fundador', 'Selo Fundador', true],
].map(([id, nome, como, claro]) => ({ id, nome, como, claro }));
export const cardPorId = (id) => CARDS.find((c) => c.id === id) ?? CARDS[0];

// "64 cultos servidos", "1 ano de Hub" (Casa conta em meses, mostra em anos)
export function quantidade(selo, n) {
    if (selo.id === 'casa' && n >= 12 && n % 12 === 0) return `${n / 12} ${n === 12 ? 'ano' : 'anos'} de Hub`;
    return `${n} ${n === 1 ? selo.conta[0] : selo.conta[1]}`;
}

export function nomeDoSelo(id, fase) {
    if (id?.startsWith('ano-')) return `Selo de ${id.slice(4)}`;
    const s = seloPorId(id);
    if (!s) return 'Selo';
    return s.conta && fase ? `${s.nome} · ${FASES[fase - 1]}` : s.nome;
}

// A coroa do Fogo: 12 línguas de chama em volta da medalha
const COROA = Array.from({ length: 12 }, (_, i) =>
    `<path d="M50 1c-1.6 2.2-2.4 3.8-2.4 5.2a2.4 2.4 0 0 0 4.8 0c0-1.4-.8-3-2.4-5.2z" transform="rotate(${i * 30} 50 50)"/>`).join('');

// Uma medalha. fase 0 = ainda não tem (só o traço, apagado).
// tipo: 'fases' | 'unico' | 'secreto' | 'ano' | 'oculto' (secreto que a pessoa não tem)
export function emblema(id, fase, { tamanho = 56, tipo, rotulo } = {}) {
    const s = seloPorId(id);
    const t = tipo ?? (!id ? 'oculto' : id.startsWith('ano-') ? 'ano' : s?.conta ? 'fases' : id === 'fundador' ? 'unico' : 'secreto');
    const el = h('span', {
        class: 'insignia', 'data-tipo': t, 'data-fase': String(fase ?? 0),
        style: { '--t': `${tamanho}px` },
        role: rotulo ? 'img' : null, 'aria-label': rotulo ?? null, 'aria-hidden': rotulo ? null : 'true',
    });
    if (t === 'fases' && fase === 4) el.append(svg('0 0 100 100', COROA, { class: 'insignia-coroa' }));
    const medalha = h('span', { class: 'insignia-medalha' });
    if (t === 'oculto') medalha.append(h('span', { class: 'insignia-interrogacao' }, '???'));
    else if (t === 'ano') {
        medalha.append(svg('0 0 64 64', `<path d="M32 10c-3 4-4.5 6.5-4.5 9a4.5 4.5 0 0 0 9 0c0-2.5-1.5-5-4.5-9z"/><text x="32" y="44" text-anchor="middle">${id.slice(4)}</text><path d="M20 51h24"/>`, { class: 'insignia-desenho' }));
    } else {
        medalha.append(svg('0 0 64 64', s?.desenho ?? '', { class: 'insignia-desenho' }));
    }
    el.append(medalha);
    return el;
}

// --- Carteirinhas -----------------------------------------------------------
// A ilustração fica numa camada atrás do texto. Traço do mesmo desenho dos selos.
const ARTES = {
    iejb: '<path d="M300 18c-28 40-45 70-45 98a45 45 0 0 0 90 0c0-18-8-36-19-50c-3 17-11 28-25 34c6-28 2-54-1-82z" fill="currentColor" opacity=".09"/>',
    altar: `<g opacity=".95"><rect x="150" y="196" width="70" height="36" rx="6"/><rect x="226" y="196" width="80" height="36" rx="6"/><rect x="312" y="196" width="70" height="36" rx="6"/><rect x="188" y="166" width="86" height="32" rx="6"/><rect x="280" y="166" width="70" height="32" rx="6"/></g>
        <g class="arte-brasas"><circle cx="230" cy="150" r="2.2"/><circle cx="262" cy="128" r="1.6"/><circle cx="300" cy="142" r="2"/><circle cx="318" cy="112" r="1.4"/><circle cx="246" cy="104" r="1.2"/></g>`,
    lamparina: `<path d="M318 60c-7 10-11 17-11 23a11 11 0 0 0 22 0c0-6-4-13-11-23z" class="arte-chama"/><path d="M318 96v12"/><path d="M276 112h84c0 18-19 30-42 30s-42-12-42-30z"/><path d="M360 117c10 0 18-5 22-14"/><path d="M276 120c-10-1-13-10-8-15s12-2 14 4"/><path d="M296 156h44"/>`,
    pergaminho: `<path d="M150 34h230"/><path d="M150 206h230"/><rect x="138" y="22" width="12" height="196" rx="6"/><rect x="380" y="22" width="12" height="196" rx="6"/><g opacity=".5"><path d="M230 64h120"/><path d="M230 82h100"/><path d="M230 100h116"/><path d="M230 118h90"/></g>`,
    testemunho: `<g class="arte-fotos"><rect x="222" y="26" width="74" height="84" rx="3" transform="rotate(-8 259 68)"/><rect x="300" y="40" width="74" height="84" rx="3" transform="rotate(6 337 82)"/><rect x="262" y="120" width="74" height="84" rx="3" transform="rotate(-3 299 162)"/></g><g class="arte-pinos"><circle cx="258" cy="30" r="4"/><circle cx="338" cy="44" r="4"/><circle cx="298" cy="124" r="4"/></g>`,
    corpo: `<path d="M270 70c-8 11-12 19-12 26a12 12 0 0 0 24 0c0-7-4-15-12-26z"/><path d="M310 44c-11 15-16 25-16 34a16 16 0 0 0 32 0c0-9-5-19-16-34z"/><path d="M350 70c-8 11-12 19-12 26a12 12 0 0 0 24 0c0-7-4-15-12-26z"/><path d="M270 110v12c0 6 3 10 8 13"/><path d="M350 110v12c0 6-3 10-8 13"/><path d="M310 94v38"/><path d="M252 146h116"/>`,
    casa: `<path d="M230 150l72-60 72 60"/><path d="M248 136v80h108v-80"/><path d="M302 60v30"/><path d="M290 72h24"/><path d="M286 216v-34a16 16 0 0 1 32 0v34"/><circle cx="340" cy="50" r="18" class="arte-sol"/>`,
    fundador: `<g class="arte-guilhoche">${Array.from({ length: 9 }, (_, i) => `<circle cx="330" cy="120" r="${30 + i * 13}"/>`).join('')}</g><path d="M330 82c-6 9-9 15-9 20a9 9 0 0 0 18 0c0-5-3-11-9-20z"/><path d="M296 140l34-15 34 15-34 15z"/><path d="M296 140v12l34 15 34-15v-12"/>`,
};

export function arteCarteirinha(card) {
    return h('span', { class: 'carteirinha-arte', 'aria-hidden': 'true' },
        // um pouco para baixo: o canto de cima é dos selos em destaque
        svg('0 0 400 252', card === 'iejb' || !ARTES[card] ? ARTES.iejb : `<g transform="translate(24 30) scale(.9)">${ARTES[card]}</g>`,
            { preserveAspectRatio: 'xMaxYMid slice' }));
}

// Faixa com até três selos escolhidos, no canto da carteirinha
export function faixaDeSelos(destaque, colecao) {
    const itens = (destaque ?? []).map((id) => {
        const fase = faseNaColecao(colecao, id);
        return fase ? emblema(id, fase, { tamanho: 30 }) : null;
    }).filter(Boolean);
    return itens.length ? h('span', { class: 'carteirinha-selos', role: 'img',
        'aria-label': `Selos em destaque: ${destaque.map((id) => nomeDoSelo(id, faseNaColecao(colecao, id))).join(', ')}` }, itens) : null;
}

// Veste o cartão (.carteirinha) com a carteirinha escolhida
export function vestirCarteirinha(cartao, card) {
    const c = cardPorId(card);
    cartao.dataset.card = c.id;
    cartao.classList.toggle('carteirinha-clara', c.claro);
    cartao.querySelector('.carteirinha-arte')?.remove();
    cartao.prepend(arteCarteirinha(c.id));
}

// --- Dados ------------------------------------------------------------------
export function faseNaColecao(colecao, id) {
    if (!colecao) return 0;
    if (id.startsWith('ano-')) return colecao.anos?.some((a) => a.id === id) ? 1 : 0;
    const s = colecao.selos?.find((x) => x.id === id);
    if (s) return s.fase;
    return colecao.secretos?.some((x) => x.id === id && x.tem) ? 1 : 0;
}

// Tudo o que a pessoa tem, como mapa id → fase (para a revelação)
export function oQueTem(colecao) {
    const m = {};
    for (const s of colecao?.selos ?? []) if (s.fase) m[s.id] = s.fase;
    for (const s of colecao?.secretos ?? []) if (s.tem) m[s.id] = 1;
    for (const a of colecao?.anos ?? []) m[a.id] = 1;
    return m;
}

// null quando o banco ainda não tem a coleção (a migração entra depois do app)
export async function carregarColecao(pessoaId = null) {
    const { data, error } = await supabase.rpc('colecao_da_pessoa', pessoaId ? { p_pessoa: pessoaId } : {});
    if (error) { if (error.code !== 'PGRST202') console.error(error); return null; }
    return data;
}

// --- O selo ao lado do nome, no mural ---------------------------------------
const maisAlto = new Map(); // pessoa_id → { selo, fase } | null
export function seloDoMural(pessoaId) {
    return pessoaId ? h('span', { class: 'mural-selo', 'data-pessoa': pessoaId }) : null;
}
export async function preencherSelosDoMural(raiz) {
    const vazios = [...raiz.querySelectorAll('.mural-selo:empty')];
    const faltam = [...new Set(vazios.map((e) => e.dataset.pessoa).filter((id) => !maisAlto.has(id)))];
    if (faltam.length) {
        const { data, error } = await supabase.rpc('selo_mais_alto', { p_pessoas: faltam.slice(0, 200) });
        if (error) return; // sem a migração: o mural fica como era
        for (const id of faltam) maisAlto.set(id, null);
        for (const x of data ?? []) maisAlto.set(x.pessoa_id, x);
    }
    for (const e of vazios) {
        const x = maisAlto.get(e.dataset.pessoa);
        if (x) e.append(emblema(x.selo, x.fase, { tamanho: 18, rotulo: nomeDoSelo(x.selo, x.fase) }));
    }
}
