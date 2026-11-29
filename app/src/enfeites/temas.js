// O que cada época põe no app (D93). Três lugares fixos:
//   barra:   a guirlanda pendurada na barra de abas (e no topo da lateral no
//            computador): forma das peças e as cores.
//   cena:    um desenho pequeno no meio da barra de cima do Início (não ocupa
//            espaço: o Kaique não quer bloco novo no Início), com toques.
//            Os desenhos ficam em natal.js (presépio) e cenas.js (as outras).
//   mascote: um personagem pequeno em outra tela (onde: a rota), que acena.
// Sem frase nenhuma: quem quiser ler, lê o desenho.
import { presepio, miniJesus } from './natal.js';
import * as cena from './cenas.js';

const LUZES = ['#E9513F', '#F2C14E', '#4FA36B', '#F7F2E6', '#5B8FE0'];

const quadro = (desenho, rotulo, extra = {}) => ({ desenho, viewBox: '0 0 220 160', rotulo, ...extra });

export const TEMAS = {
    // O Natal começa no 1º domingo do Advento (presépio montado) e vai até o dia 30
    natal: {
        barra: { forma: 'lampada', cores: LUZES },
        cena: { desenho: () => presepio({ compacto: true }), viewBox: '70 0 220 160', rotulo: 'Presépio: Maria, José e o menino Jesus na manjedoura, sob a estrela de Belém' },
        mascote: { onde: '#/agenda', desenho: () => miniJesus(), rotulo: 'Menino Jesus acenando' },
    },
    'ano-novo': {
        barra: { forma: 'estrela', cores: ['#F2C14E', '#F8DE8A', '#F7F2E6'] },
        cena: quadro(cena.anoNovo, 'Fogos de Ano Novo sobre a igreja'),
    },
    // Domingo de Ramos e a semana até a quinta
    'semana-santa': {
        barra: { forma: 'folha', cores: ['#3E8E5E', '#7BBF8E'] },
        cena: quadro(cena.semanaSanta, 'Jesus entrando em Jerusalém num jumentinho, com ramos no chão'),
    },
    // Sexta-feira Santa: sóbria (sem guirlanda, sem personagem, sem toque)
    'sexta-santa': { cena: quadro(cena.sextaSanta, 'As três cruzes no monte', { sobria: true }) },
    pascoa: {
        barra: { forma: 'flor', cores: ['#F7F2E6', '#F2C14E', '#F2A7A1'] },
        cena: quadro(cena.pascoa, 'O túmulo vazio, com a pedra rolada, ao nascer do sol'),
        // Ressuscitado: veste branca e faixa dourada
        mascote: { onde: '#/agenda', desenho: () => miniJesus({ faixa: '#F2C14E', faixaSombra: '#D4A033' }), rotulo: 'Jesus ressuscitado acenando' },
    },
    pentecostes: {
        barra: { forma: 'chama', cores: ['#E9513F', '#F2C14E'] },
        cena: quadro(cena.pentecostes, 'A pomba do Espírito Santo e as línguas de fogo sobre a Bíblia'),
        mascote: { onde: '#/agenda', desenho: cena.pombinha, rotulo: 'Pombinha batendo as asas' },
    },
    maes: { barra: { forma: 'flor', cores: ['#F2A7A1', '#E9513F', '#F7F2E6'] }, cena: quadro(cena.maes, 'Um buquê de flores para as mães') },
    pais: { barra: { forma: 'bandeira', cores: ['#4F7CB8', '#3E6699', '#F7F2E6'] }, cena: quadro(cena.pais, 'A Bíblia aberta na mesa, os óculos e o café') },
    namorados: { barra: { forma: 'coracao', cores: ['#E9513F', '#F2A7A1'] }, cena: quadro(cena.namorados, 'Dois passarinhos no galho') },
    pastor: {
        barra: { forma: 'folha', cores: ['#3E8E5E', '#7BBF8E'] },
        cena: quadro(cena.pastor, 'O cajado do pastor e as ovelhas no pasto'),
        mascote: { onde: '#/agenda', desenho: cena.ovelhinha, rotulo: 'Ovelhinha mexendo a orelha' },
    },
    reforma: { barra: { forma: 'bandeira', cores: ['#F2C14E', '#4F7CB8', '#C8322B'] }, cena: quadro(cena.reforma, 'A porta com as 95 teses e o martelo') },
    criancas: { barra: { forma: 'bandeira', cores: ['#E9513F', '#F2C14E', '#4F7CB8', '#5E8A4E'] }, cena: quadro(cena.criancas, 'Pipa, balões e um barquinho de papel') },
    aniversario: { barra: { forma: 'bandeira', cores: ['#C8322B', '#F2C14E', '#4F7CB8', '#3E8E5E', '#F2A7A1'] }, cena: quadro(cena.aniversario, 'O bolo de aniversário da IEJB') },
};

// O Advento usa o Natal (o presépio já fica montado)
export const temaDa = (epoca) => (epoca ? TEMAS[epoca.id === 'advento' ? 'natal' : epoca.id] ?? null : null);
