// Pedido de acesso (D23, redesenhado em D179): uma pergunta por tela. A conta
// nasce PENDENTE e não vê nada até um administrador aprovar e ligar a conta a
// uma pessoa. O quarto passo (onde serve) é a tela de apresentação, em
// aguardando.js, que já roda com a conta criada.
import { senhaVazou, AVISO_SENHA_VAZADA } from '../util/senha.js';
import { h, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { mensagemDeErro } from '../sessao.js';
import { campo, caixaDeAviso, blocoGoogle } from './moldura.js';
import { molduraPasso, tituloDoPasso } from './passo.js';

const SENHA_MINIMA = 8;
// Marca, nesta aba, que a pessoa já disse o nome: a apresentação não repete
export const NOME_JA_DITO = 'iejb-nome-informado';

export function telaPedirAcesso() {
    const raiz = h('div', { class: 'passos' });
    const dados = { nome: '', email: '' };

    const trocar = (passo, voltando = false) => {
        const tela = passo();
        tela.classList.add(voltando ? 'entra-volta' : 'entra');
        raiz.replaceChildren(tela);
        (tela.querySelector('input') ?? tela.querySelector('h1'))?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    function comoEntrar() {
        const aviso = caixaDeAviso();
        return molduraPasso([
            tituloDoPasso('Como você quer entrar?'),
            h('div', { class: 'form' },
                // Com Google o pedido nasce do mesmo jeito (conta pendente, com o nome do Google)
                blocoGoogle('Continuar com Google', aviso),
                h('button', { type: 'button', class: 'botao-principal botao-largo', onclick: () => trocar(nome) }, 'Usar meu e-mail'),
                aviso.elemento,
                h('p', { class: 'campo-dica pedir-aceite' }, 'Ao continuar você aceita os ',
                    h('a', { href: '#/termos' }, 'termos de uso'), ' e a ', h('a', { href: '#/privacidade' }, 'política de privacidade'), '.'),
            ),
        ], { voltar: '#/' });
    }

    // Um campo, um botão. conferir devolve a mensagem de erro, se houver.
    function pergunta({ titulo, entrada, conferir, rotuloBotao = 'Continuar', voltar, progresso, seguir }) {
        const aviso = caixaDeAviso();
        const botao = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, rotuloBotao);
        const caixa = campo(entrada);
        const input = caixa.querySelector('input');
        const form = h('form', {
            class: 'form passo-form', novalidate: true,
            onsubmit: async (evento) => {
                evento.preventDefault();
                aviso.limpar();
                const erro = conferir(input.value);
                if (erro) return aviso.mostrar(erro);
                await seguir(input.value, { aviso, botao });
            },
        }, caixa, aviso.elemento, h('div', { class: 'passo-fim' }, botao));
        return molduraPasso([tituloDoPasso(titulo), form], { voltar, progresso });
    }

    function nome() {
        return pergunta({
            titulo: 'Como quer ser chamado?',
            entrada: { rotulo: 'Seu nome', nome: 'nome', autocomplete: 'name', maxlength: 60, value: dados.nome },
            conferir: (v) => v.trim().length < 2 && 'Escreva seu nome.',
            voltar: () => trocar(comoEntrar, true),
            progresso: 1,
            seguir: (v) => { dados.nome = v.trim(); trocar(email); },
        });
    }

    function email() {
        return pergunta({
            titulo: 'Qual é o seu e-mail?',
            entrada: { rotulo: 'E-mail', nome: 'email', tipo: 'email', autocomplete: 'username', inputmode: 'email', value: dados.email },
            conferir: (v) => !/^\S+@\S+\.\S+$/.test(v.trim()) && 'Confira o e-mail.',
            voltar: () => trocar(nome, true),
            progresso: 2,
            seguir: (v) => { dados.email = v.trim(); trocar(senha); },
        });
    }

    function senha() {
        return pergunta({
            titulo: 'Crie uma senha',
            entrada: { rotulo: 'Senha', nome: 'senha', tipo: 'password', autocomplete: 'new-password',
                minlength: SENHA_MINIMA, dica: `Pelo menos ${SENHA_MINIMA} caracteres.` },
            conferir: (v) => v.length < SENHA_MINIMA && `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`,
            voltar: () => trocar(email, true),
            progresso: 3,
            seguir: (v, { aviso, botao }) => comCarregando(botao, async () => {
                if (await senhaVazou(v)) return aviso.mostrar(AVISO_SENHA_VAZADA);
                // Antes do signUp: o login já troca de tela sozinho
                sessionStorage.setItem(NOME_JA_DITO, '1');
                // O "nome" vai em options.data → raw_user_meta_data no banco,
                // e o gatilho criar_conta guarda em conta.nome_informado.
                const { data, error } = await supabase.auth.signUp({
                    email: dados.email, password: v, options: { data: { nome: dados.nome } },
                });
                if (error) return aviso.mostrar(mensagemDeErro(error));
                // Com "Confirm email" desligado o Supabase já devolve a sessão e
                // o main.js leva para o passo 4. Sem sessão, a confirmação por
                // e-mail ainda está ligada no painel.
                if (!data.session) aviso.mostrar('Pedido enviado. Avise o administrador para liberar seu acesso.', 'ok');
            }),
        });
    }

    trocar(comoEntrar);
    return h('div', { class: 'tela tela-pedir' }, raiz);
}
