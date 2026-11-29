// O que cada época põe no app (D93). Três lugares fixos:
//   barra:   a guirlanda pendurada na barra de abas (e no topo da lateral no
//            computador): forma das peças e as cores.
//   cena:    um desenho pequeno no meio da barra de cima do Início (não ocupa
//            espaço: o Kaique não quer bloco novo no Início), com toques.
//   mascote: um personagem pequeno em outra tela (onde: a rota), que acena.
// Sem frase nenhuma: quem quiser ler, lê o desenho.
import { presepio, miniJesus } from './natal.js';

const LUZES = ['#E9513F', '#F2C14E', '#4FA36B', '#F7F2E6', '#5B8FE0'];

export const TEMAS = {
    // O Natal começa no 1º domingo do Advento (presépio montado) e vai até o dia 30
    natal: {
        barra: { forma: 'lampada', cores: LUZES },
        cena: { desenho: () => presepio({ compacto: true }), viewBox: '70 0 220 160', rotulo: 'Presépio: Maria, José e o menino Jesus na manjedoura, sob a estrela de Belém' },
        mascote: { onde: '#/agenda', desenho: () => miniJesus(), rotulo: 'Menino Jesus acenando' },
    },
    'ano-novo': { barra: { forma: 'estrela', cores: ['#F2C14E', '#F8DE8A', '#F7F2E6'] }, cena: { epoca: 'ano-novo', campo: '#1E2A47' } },
    'semana-santa': { barra: { forma: 'folha', cores: ['#3E8E5E', '#7BBF8E'] }, cena: { epoca: 'semana-santa', campo: '#EEF3E6' } },
    // Sexta-feira Santa: sóbria (sem guirlanda, sem personagem, sem festa)
    'sexta-santa': { cena: { epoca: 'sexta-santa', campo: '#3A3432', sobria: true } },
    pascoa: {
        barra: { forma: 'flor', cores: ['#F7F2E6', '#F2C14E', '#F2A7A1'] },
        cena: { epoca: 'pascoa', campo: '#F6E3C2' },
        // Ressuscitado: veste branca e faixa dourada
        mascote: { onde: '#/agenda', desenho: () => miniJesus({ faixa: '#F2C14E', faixaSombra: '#D4A033' }), rotulo: 'Jesus ressuscitado acenando' },
    },
    pentecostes: { barra: { forma: 'chama', cores: ['#E9513F', '#F2C14E'] }, cena: { epoca: 'pentecostes', campo: '#7A1E1A' } },
    maes: { barra: { forma: 'flor', cores: ['#F2A7A1', '#E9513F', '#F7F2E6'] }, cena: { epoca: 'maes', campo: '#FBE6E2' } },
    pais: { barra: { forma: 'bandeira', cores: ['#4F7CB8', '#C8322B', '#F7F2E6'] }, cena: { epoca: 'pais', campo: '#E5ECF6' } },
    namorados: { barra: { forma: 'coracao', cores: ['#E9513F', '#F2A7A1'] }, cena: { epoca: 'namorados', campo: '#FBE6E2' } },
    pastor: { barra: { forma: 'folha', cores: ['#3E8E5E', '#7BBF8E'] }, cena: { epoca: 'pastor', campo: '#EAF2E3' } },
    reforma: { barra: { forma: 'bandeira', cores: ['#F2C14E', '#4F7CB8', '#C8322B'] }, cena: { epoca: 'reforma', campo: '#E5ECF6' } },
    aniversario: { barra: { forma: 'bandeira', cores: ['#C8322B', '#F2C14E', '#4F7CB8', '#3E8E5E', '#F2A7A1'] }, cena: { epoca: 'aniversario', campo: '#FBEFD9' } },
};

// O Advento usa o Natal (o presépio já fica montado)
export const temaDa = (epoca) => (epoca ? TEMAS[epoca.id === 'advento' ? 'natal' : epoca.id] ?? null : null);
