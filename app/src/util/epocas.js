// Datas especiais (D79): o app se veste para a época, sem ninguém cadastrar.
// Datas de igreja, não de comércio. A Páscoa muda todo ano (conta abaixo) e
// arrasta a Sexta-feira Santa e o Pentecostes. Uma época por vez: a lista
// está em ordem de prioridade (a primeira que valer, ganha).
//
// Para ver uma época fora da data: abra o app com ?epoca=natal (ou outra).
import { hojeEmBrasilia } from './datas.js';
import { supabase } from '../supabase.js';

const CHAVE_DESLIGADO = 'iejb-enfeites-desligados';

// Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano)
export function domingoDePascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;
    return iso(ano, mes, dia);
}

const iso = (ano, mes, dia) => `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
function somar(dataISO, dias) {
    const d = new Date(`${dataISO}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
}
// n-ésimo domingo de um mês (2º domingo de maio = Dia das Mães)
function enesimoDomingo(ano, mes, n) {
    const primeiro = new Date(Date.UTC(ano, mes - 1, 1, 12));
    const ate = (7 - primeiro.getUTCDay()) % 7;
    return iso(ano, mes, 1 + ate + (n - 1) * 7);
}

// Cada época vale por uma temporada (de/até, inclusive), não só no dia:
// o Natal começa no 1º domingo do Advento, a Páscoa tem a Semana Santa antes
// e a semana depois. O que cada uma mostra fica em enfeites/temas.js.
function epocasDoAno(ano) {
    const pascoa = domingoDePascoa(ano);
    const maes = enesimoDomingo(ano, 5, 2);
    const pais = enesimoDomingo(ano, 8, 2);
    const pastor = enesimoDomingo(ano, 6, 2);
    // 1º domingo do Advento: o 4º domingo antes do Natal (27/11 a 3/12)
    const natal = new Date(Date.UTC(ano, 11, 25, 12));
    const advento = somar(iso(ano, 12, 25), -(natal.getUTCDay() || 7) - 21);
    return [
        { id: 'semana-santa', de: somar(pascoa, -7), ate: somar(pascoa, -3) },
        { id: 'sexta-santa', de: somar(pascoa, -2), ate: somar(pascoa, -1) },
        { id: 'pascoa', de: pascoa, ate: somar(pascoa, 6) },
        { id: 'pentecostes', de: somar(pascoa, 48), ate: somar(pascoa, 49) },
        { id: 'natal', de: iso(ano, 12, 24), ate: iso(ano, 12, 30) },
        { id: 'ano-novo', de: iso(ano, 12, 31), ate: iso(ano, 12, 31) },
        { id: 'ano-novo', de: iso(ano, 1, 1), ate: iso(ano, 1, 2) },
        { id: 'maes', de: somar(maes, -6), ate: maes },
        { id: 'pais', de: somar(pais, -6), ate: pais },
        { id: 'namorados', de: iso(ano, 6, 10), ate: iso(ano, 6, 12) },
        { id: 'pastor', de: somar(pastor, -6), ate: pastor },
        // Dia das Crianças (12/10): a semana que termina nele (o Kids)
        { id: 'criancas', de: iso(ano, 10, 6), ate: iso(ano, 10, 12) },
        { id: 'reforma', de: iso(ano, 10, 31), ate: iso(ano, 10, 31) },
        { id: 'advento', de: advento, ate: iso(ano, 12, 23) },
        // O mês de aniversário da IEJB é julho: o mês inteiro
        { id: 'aniversario', de: iso(ano, 7, 1), ate: iso(ano, 7, 31) },
    ];
}

export function epocaDe(dataISO) {
    const ano = Number(dataISO.slice(0, 4));
    return epocasDoAno(ano).find((e) => dataISO >= e.de && dataISO <= e.ate) ?? null;
}

export function enfeitesLigados() {
    try { return localStorage.getItem(CHAVE_DESLIGADO) !== '1'; } catch { return true; }
}
export function ligarEnfeites(ligado) {
    try { localStorage.setItem(CHAVE_DESLIGADO, ligado ? '0' : '1'); } catch { /* vale nesta sessão */ }
}

// --- Escolha da igreja (D151) -----------------------------------------------
// O administrador pode usar uma época por um período ou pausar para todo
// mundo (tabela enfeite_da_igreja). A escolha fica guardada no aparelho: o
// app abre já com ela (e sem internet) e atualiza por trás a cada abertura.
const CHAVE_IGREJA = 'iejb-enfeite-igreja';

export function escolhaDaIgreja() {
    try { return JSON.parse(localStorage.getItem(CHAVE_IGREJA)) ?? null; } catch { return null; }
}
export function guardarEscolhaDaIgreja(escolha) {
    try { localStorage.setItem(CHAVE_IGREJA, JSON.stringify(escolha)); } catch { /* vale nesta sessão */ }
}
// Busca a escolha no banco. Devolve true se mudou (aí os enfeites se refazem).
export async function carregarEscolhaDaIgreja() {
    const { data, error } = await supabase.from('enfeite_da_igreja').select('modo, epoca, de, ate').maybeSingle();
    if (error || !data) return false; // sem a tabela (ou sem rede): fica o que estava (ou o automático)
    const antes = JSON.stringify(escolhaDaIgreja());
    guardarEscolhaDaIgreja(data);
    return antes !== JSON.stringify(data);
}

// A época que a escolha da igreja põe hoje: undefined = a escolha não vale
// hoje (automático, ou o período ainda não começou ou já acabou);
// null = pausado (nenhuma época)
export function epocaDaIgreja(escolha, hoje) {
    if (escolha?.modo === 'pausado') return null;
    if (escolha?.modo === 'epoca' && hoje >= escolha.de && hoje <= escolha.ate) {
        return { id: escolha.epoca, de: escolha.de, ate: escolha.ate, escolhida: true };
    }
    return undefined;
}

// A época de agora (ou a de teste, ?epoca=...), se os enfeites estão ligados.
// Ordem: o interruptor da pessoa, a prévia (?epoca=), a escolha da igreja, a data.
export function epocaAtual() {
    if (!enfeitesLigados()) return null;
    const teste = new URLSearchParams(location.search).get('epoca');
    if (teste) {
        const e = epocasDoAno(2026).find((x) => x.id === teste);
        return e ? { ...e, teste: true } : null;
    }
    const hoje = hojeEmBrasilia();
    const daIgreja = epocaDaIgreja(escolhaDaIgreja(), hoje);
    return daIgreja === undefined ? epocaDe(hoje) : daIgreja;
}

// A abertura do dia (D150) roda uma vez por dia por aparelho
export function primeiraVezHoje(id) {
    const chave = `iejb-epoca-vista-${id}`;
    const hoje = hojeEmBrasilia();
    try {
        if (localStorage.getItem(chave) === hoje) return false;
        localStorage.setItem(chave, hoje);
    } catch { /* sem storage: mostra */ }
    return true;
}
