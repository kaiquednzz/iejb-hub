// A pergunta do dia (D161): uma pergunta bíblica por dia, no Início. Acertou,
// 1 ponto e festa; errou, mostra a certa e a passagem, e só amanhã de novo.
// Quem escolhe a pergunta, embaralha e confere é o banco (quiz_do_dia,
// responder_quiz): a certa nunca chega ao celular antes da resposta.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { comemorar } from '../util/comemorar.js';

const LETRAS = ['A', 'B', 'C', 'D'];

export function blocoQuiz(conta) {
    const caixa = h('section', { class: 'quiz', 'aria-label': 'Pergunta do dia', hidden: true });
    if (!conta.pessoa) return caixa;
    supabase.rpc('quiz_do_dia').then(({ data, error }) => {
        if (error || !data?.pergunta) return; // sem pergunta, o bloco não aparece
        caixa.hidden = false;
        desenhar(data, false);
    });

    // Respondida, a pergunta vira uma linha só e deixa o mural aparecer (D162)
    let aberto = false;
    // Encolher e abrir deslizam a altura, em vez de pular de tamanho
    function animar(mudar) {
        const antes = caixa.offsetHeight;
        mudar();
        if (!antes || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const depois = caixa.offsetHeight;
        caixa.style.overflow = 'hidden';
        caixa.animate([{ height: `${antes}px` }, { height: `${depois}px` }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
            .finished.finally(() => { caixa.style.overflow = ''; });
        [...caixa.children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
            { duration: 260, delay: 120 + i * 40, easing: 'ease-out', fill: 'backwards' }));
    }
    function resumo(q) {
        caixa.classList.add('encolhida');
        caixa.replaceChildren(h('button', {
            type: 'button', class: 'quiz-resumo', 'aria-expanded': 'false',
            onclick: () => animar(() => { aberto = true; desenhar(q, false); }),
        },
            h('span', { class: 'quiz-selo' }, icone('livro', 'icone icone-p'), 'Pergunta do dia'),
            h('span', { class: `quiz-resumo-texto${q.acertou ? ' acertou' : ''}` },
                h('strong', null, q.acertou ? 'Acertou' : 'Errou'), ` · ${q.acertos} ${q.acertos === 1 ? 'acerto' : 'acertos'}`),
            icone('seta', 'icone icone-p')));
    }

    function desenhar(q, agora) {
        if (q.respondida && !aberto && !agora) { resumo(q); return; }
        caixa.classList.remove('encolhida');
        const botoes = q.opcoes.map((opcao, i) => {
            const certa = q.respondida && opcao === q.correta;
            const errada = q.respondida && !q.acertou && opcao === q.resposta;
            const b = h('button', {
                type: 'button', class: `quiz-opcao${certa ? ' certa' : ''}${errada ? ' errada' : ''}${agora && (certa || errada) ? ' agora' : ''}`,
                disabled: q.respondida, 'aria-label': `${LETRAS[i]}: ${opcao}${certa ? ', resposta certa' : ''}${errada ? ', sua resposta' : ''}`,
            },
                h('span', { class: 'quiz-letra', 'aria-hidden': 'true' }, certa ? icone('certo', 'icone icone-p') : errada ? icone('fechar', 'icone icone-p') : LETRAS[i]),
                h('span', null, opcao),
                agora && certa && q.acertou ? h('span', { class: 'quiz-mais', 'aria-hidden': 'true' }, '+1') : null);
            b.addEventListener('click', () => responder(opcao, b));
            return b;
        });
        caixa.classList.toggle('respondida', q.respondida);
        caixa.replaceChildren(...[
            h(q.respondida ? 'button' : 'div', q.respondida
                ? { type: 'button', class: 'quiz-topo', 'aria-expanded': 'true', 'aria-label': 'Recolher a pergunta do dia', onclick: () => animar(() => { aberto = false; desenhar(q, false); }) }
                : { class: 'quiz-topo' },
                h('span', { class: 'quiz-selo' }, icone('livro', 'icone icone-p'), 'Pergunta do dia'),
                h('span', { class: 'quiz-premio' }, q.respondida ? `${q.acertos} ${q.acertos === 1 ? 'acerto' : 'acertos'}` : 'vale 1 ponto')),
            h('p', { class: 'quiz-pergunta' }, q.pergunta),
            h('div', { class: 'quiz-opcoes' }, botoes),
            q.respondida ? h('p', { class: `quiz-resultado${q.acertou ? ' acertou' : ''}` },
                h('strong', null, q.acertou ? 'Acertou! +1 ponto.' : 'Não foi dessa vez.'),
                ` ${q.referencia} · Amanhã tem outra.`) : null,
        ].filter(Boolean));

        async function responder(opcao, b) {
            botoes.forEach((x) => { x.disabled = true; });
            b.classList.add('escolhendo');
            const { data, error } = await supabase.rpc('responder_quiz', { p_resposta: opcao });
            if (error || !data) {
                avisar(mensagemDoBanco(error));
                botoes.forEach((x) => { x.disabled = false; });
                b.classList.remove('escolhendo');
                return;
            }
            desenhar(data, true);
            setTimeout(() => { if (caixa.isConnected && !aberto) animar(() => desenhar(data, false)); }, 4500);
            if (data.acertou) comemorar('Acertou!', `+1 ponto. ${data.referencia}`);
        }
    }
    return caixa;
}
