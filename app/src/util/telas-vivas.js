// Telas vivas (D195): app nativo não destrói a aba quando você sai dela.
//
// As abas de baixo ficam guardadas prontas (o próprio DOM, com fotos já
// decodificadas). Voltar para uma aba só a recoloca na página: nada recarrega,
// nada pisca, nada empurra. O dado novo é buscado por trás, numa tela montada
// fora da página; se algo mudou, ela troca de lugar com a antiga de uma vez,
// já pronta, sem esqueleto e sem mexer na rolagem.
//
// Só as abas: telas de quem edita (Montar, Financeiro) seguem a regra delas.
import { pedidosAbertos } from '../supabase.js';

const SEMPRE_VIVAS = new Set(['#/inicio', '#/agenda', '#/ministerios', '#/voce']);
const vivas = new Map();              // rota → tela
export const rolagens = new Map();    // rota → scrollY, de todas as telas

export function guardarViva(tela) {
    const rota = tela?.dataset?.lateral;
    if (SEMPRE_VIVAS.has(rota) && !tela.querySelector('.estado.erro')) vivas.set(rota, tela);
}
export const telaViva = (rota) => vivas.get(rota) ?? null;
export function esquecerVivas() { vivas.clear(); }

// --- Atualizar por trás ---------------------------------------------------------
const QUIETA = 140;          // ms sem pedido aberto nem esqueleto: a tela nova assentou
const DESISTE = 12_500;      // um pouco mais que o tempo-limite do banco (D193)
let ultimoToque = 0;
addEventListener('pointerdown', () => { ultimoToque = Date.now(); }, { capture: true, passive: true });
addEventListener('pointerup', () => { ultimoToque = Date.now(); }, { capture: true, passive: true });

const pausa = (ms) => new Promise((r) => { setTimeout(r, ms); });
const carregando = (tela) => Boolean(tela.querySelector('[aria-busy="true"], .esqueleto'));
// O que a pessoa lê e vê: texto e fotos (link assinado muda a cada vez, o nome do arquivo não)
const retrato = (tela) => {
    const main = tela.querySelector('main');
    const fotos = [...(main?.querySelectorAll('img') ?? [])].map((i) => i.src.split('?')[0].split('/').pop());
    return `${main?.textContent}|${fotos}`;
};
const ocupada = (tela) => Date.now() - ultimoToque < 500 || document.querySelector('dialog[open]')
    || document.activeElement?.matches?.('input, textarea, select')
    || document.documentElement.hasAttribute('data-arrastando')
    || tela.querySelector('.aberto');

let rodada = 0;
// montar: () => tela nova; trocar: (nova) => põe no lugar. Devolve quando terminou.
export async function atualizarPorTras(rota, montar, trocar) {
    const minha = ++rodada;
    const velha = vivas.get(rota);
    const nova = montar();
    const fim = Date.now() + DESISTE;
    let quietaDesde = 0;
    while (Date.now() < fim) {
        await pausa(40);
        if (minha !== rodada) return;             // já foi para outra tela
        if (pedidosAbertos() || carregando(nova)) { quietaDesde = 0; continue; }
        quietaDesde ||= Date.now();
        if (Date.now() - quietaDesde >= QUIETA) break;
    }
    // Não assentou ou deu erro (sem internet): fica a que já estava
    if (!quietaDesde || nova.querySelector('.estado.erro')) return;
    if (retrato(nova) === retrato(velha)) return; // nada mudou: nada pisca
    while (ocupada(velha)) {                      // não troca a tela debaixo do dedo
        if (Date.now() > fim) return;
        await pausa(120);
        if (minha !== rodada) return;
    }
    if (minha === rodada && velha.isConnected) trocar(nova);
}
export function pararAtualizacao() { rodada += 1; }
