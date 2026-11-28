// "O que há de novo" (D88). Quando sai uma versão com novidade que a pessoa
// vai notar, a próxima abertura do Início mostra uma folha curta com até 3
// itens. Uma vez por versão e por aparelho. Conta nova não vê (o tour já
// apresenta tudo): só marca como vista.
//
// Para anunciar: ponha a versão nova no TOPO da lista (data AAAA-MM-DD).
import { h, icone } from './dom.js';
import { abrirFolha } from './folha.js';

const NOVIDADES = [
    {
        // Mesmo dia da anterior: o "b" vem depois na comparação de texto
        versao: '2026-11-28b',
        itens: [
            ['livro', 'Caderno do Louvor', 'Em Louvor → Repertórios, abra o caderno: cada culto que passou, página por página.'],
        ],
    },
    {
        versao: '2026-11-28',
        itens: [
            ['pessoa', 'Seu perfil', 'Agora você troca sua foto e seu nome em Você → Seu perfil.'],
            ['olho', 'Texto maior', 'Em Você → Aparência, escolha Grande ou Muito grande.'],
            ['calendario', 'Escala em calendário', 'Os líderes montam o mês inteiro em uma tela, um grupo por semana.'],
        ],
    },
];

const CHAVE = 'iejb-novidades-vistas';

export function mostrarNovidadesSeHouver({ contaNova = false } = {}) {
    const ultima = NOVIDADES[0];
    if (!ultima) return;
    let vista;
    try { vista = localStorage.getItem(CHAVE); localStorage.setItem(CHAVE, ultima.versao); } catch { return; }
    if (contaNova || (vista && vista >= ultima.versao)) return;
    setTimeout(() => {
        const entendi = h('button', { type: 'button', class: 'botao-principal botao-largo' }, 'Continuar');
        const folha = abrirFolha({
            titulo: 'O que há de novo',
            conteudo: h('div', { class: 'novidades' },
                h('ul', { class: 'novidades-lista' }, ultima.itens.map(([nomeIcone, titulo, texto], i) =>
                    h('li', { class: 'novidade', style: { '--i': i } },
                        h('span', { class: 'novidade-icone', 'aria-hidden': 'true' }, icone(nomeIcone)),
                        h('span', null, h('strong', null, titulo), h('span', { class: 'novidade-texto' }, texto))))),
                entendi),
        });
        entendi.addEventListener('click', () => folha.fechar());
    }, 900);
}
