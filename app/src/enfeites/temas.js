// O que cada época põe no app (D150, revê a D93/D94):
//   ceu:        o desenho atrás do topo do Início (ceus.js). As cores são
//               tokens da época em enfeites.css (claro e escuro).
//   particula:  o que cai ou sobe devagar dentro do céu (neve, pétala, brasa,
//               coração, confete, brilho). null = nada mexe solto.
//   abertura:   o momento de ~4 s na primeira abertura do dia, na época
//               toda: uma partícula pela tela inteira, ou 'sol' (o sol nasce).
//               null = não tem (datas calmas ou sóbrias).
//   neve:       neve parada na borda de cima da barra de abas (só no Natal).
//   mascote:    um personagem pequeno em outra tela (onde: a rota), que acena.
// A barra de abas não leva mais enfeite pendurado: ela é só navegação.
import { miniJesus, pombinha, ovelhinha } from './personagens.js';
import * as ceu from './ceus.js';

const menino = { onde: '#/agenda', desenho: () => miniJesus(), rotulo: 'Menino Jesus acenando' };

export const TEMAS = {
    // Do 1º domingo do Advento ao dia 23: os magos vêm vindo
    advento: { ceu: ceu.advento, particula: 'neve', abertura: 'neve', neve: true, mascote: menino },
    natal: { ceu: ceu.natal, particula: 'neve', abertura: 'neve', neve: true, mascote: menino },
    'ano-novo': { ceu: ceu.anoNovo, particula: 'brilho', abertura: 'confete' },
    'semana-santa': { ceu: ceu.semanaSanta, particula: 'folha', abertura: 'folha' },
    // Sexta-feira Santa: sóbria (nada mexe, sem abertura, sem personagem)
    'sexta-santa': { ceu: ceu.sextaSanta, particula: null, abertura: null },
    pascoa: {
        ceu: ceu.pascoa, particula: null, abertura: 'sol',
        // Ressuscitado: veste branca e faixa dourada
        mascote: { onde: '#/agenda', desenho: () => miniJesus({ faixa: '#F2C14E', faixaSombra: '#D4A033' }), rotulo: 'Jesus ressuscitado acenando' },
    },
    pentecostes: {
        ceu: ceu.pentecostes, particula: 'brasa', abertura: 'brasa',
        mascote: { onde: '#/agenda', desenho: pombinha, rotulo: 'Pombinha batendo as asas' },
    },
    maes: { ceu: ceu.maes, particula: 'petala', abertura: 'petala' },
    pais: { ceu: ceu.pais, particula: 'folha', abertura: 'folha' },
    namorados: { ceu: ceu.namorados, particula: 'coracao', abertura: 'coracao' },
    pastor: {
        ceu: ceu.pastor, particula: null, abertura: null,
        mascote: { onde: '#/agenda', desenho: ovelhinha, rotulo: 'Ovelhinha mexendo a orelha' },
    },
    criancas: { ceu: ceu.criancas, particula: 'confete', abertura: 'confete' },
    reforma: { ceu: ceu.reforma, particula: null, abertura: null },
    aniversario: { ceu: ceu.aniversario, particula: 'confete', abertura: 'confete' },
};

export const temaDa = (epoca) => (epoca ? TEMAS[epoca.id] ?? null : null);

// Nomes para a escolha do admin (D151), na ordem do ano
export const NOMES_DAS_EPOCAS = [
    ['advento', 'Advento'], ['natal', 'Natal'], ['ano-novo', 'Ano Novo'], ['semana-santa', 'Semana Santa'],
    ['sexta-santa', 'Sexta-feira Santa'], ['pascoa', 'Páscoa'], ['pentecostes', 'Pentecostes'], ['maes', 'Dia das Mães'],
    ['namorados', 'Namorados'], ['pastor', 'Dia do Pastor'], ['aniversario', 'Aniversário da IEJB'], ['pais', 'Dia dos Pais'],
    ['criancas', 'Dia das Crianças'], ['reforma', 'Reforma'],
];
export const nomeDaEpoca = (id) => NOMES_DAS_EPOCAS.find(([e]) => e === id)?.[1] ?? id;
