// A pergunta do dia (D161): uma pergunta bíblica por dia. Acertou,
// 1 ponto e festa; errou, mostra a certa e a passagem, e só amanhã de novo.
// Quem escolhe a pergunta, embaralha e confere é o banco (quiz_do_dia,
// responder_quiz): a certa nunca chega ao celular antes da resposta.
//
// D171: mora na fileira de destaques do Início (destaques.js), como um story:
// anel vermelho até responder, cinza depois. Tocar abre a pergunta numa folha.
import { h, icone } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { avisar, abrirFolha } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { comemorar } from '../util/comemorar.js';

const LETRAS = ['A', 'B', 'C', 'D'];

// A pergunta de hoje, ou null (sem pergunta, sem pessoa ou se a consulta falhar)
export async function quizDoDia(conta) {
    if (!conta?.pessoa) return null;
    const { data, error } = await supabase.rpc('quiz_do_dia');
    return error || !data?.pergunta ? null : data;
}

// Abre a pergunta numa folha. aoResponder(q) avisa quem abriu (o anel fica cinza).
export function abrirQuiz(q, aoResponder) {
    const caixa = h('section', { class: 'quiz', 'aria-label': 'Pergunta do dia' });
    desenhar(q, false);
    abrirFolha({ titulo: 'Pergunta do dia', conteudo: caixa });

    function desenhar(atual, agora) {
        const botoes = atual.opcoes.map((opcao, i) => {
            const certa = atual.respondida && opcao === atual.correta;
            const errada = atual.respondida && !atual.acertou && opcao === atual.resposta;
            const b = h('button', {
                type: 'button', class: `quiz-opcao${certa ? ' certa' : ''}${errada ? ' errada' : ''}${agora && (certa || errada) ? ' agora' : ''}`,
                disabled: atual.respondida, 'aria-label': `${LETRAS[i]}: ${opcao}${certa ? ', resposta certa' : ''}${errada ? ', sua resposta' : ''}`,
            },
                h('span', { class: 'quiz-letra', 'aria-hidden': 'true' }, certa ? icone('certo', 'icone icone-p') : errada ? icone('fechar', 'icone icone-p') : LETRAS[i]),
                h('span', null, opcao),
                agora && certa && atual.acertou ? h('span', { class: 'quiz-mais', 'aria-hidden': 'true' }, '+1') : null);
            b.addEventListener('click', () => responder(opcao, b, botoes));
            return b;
        });
        caixa.classList.toggle('respondida', atual.respondida);
        caixa.replaceChildren(...[
            h('p', { class: 'quiz-premio' }, atual.respondida ? `${atual.acertos} ${atual.acertos === 1 ? 'acerto' : 'acertos'}` : 'Vale 1 ponto'),
            h('p', { class: 'quiz-pergunta' }, atual.pergunta),
            h('div', { class: 'quiz-opcoes' }, botoes),
            atual.respondida ? h('p', { class: `quiz-resultado${atual.acertou ? ' acertou' : ''}` },
                h('strong', null, atual.acertou ? 'Acertou! +1 ponto.' : 'Não foi dessa vez.'),
                ` ${atual.referencia} · Amanhã tem outra.`) : null,
        ].filter(Boolean));
    }

    async function responder(opcao, b, botoes) {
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
        aoResponder?.(data);
        if (data.acertou) comemorar('Acertou!', `+1 ponto. ${data.referencia}`);
    }
}
