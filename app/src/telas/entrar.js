import { h, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { mensagemDeErro } from '../sessao.js';
import { campo, caixaDeAviso, blocoGoogle } from './moldura.js';
import { molduraPasso, tituloDoPasso } from './passo.js';
import { marcaOficial } from '../util/marca.js';
import { prepararSom, tocarEntrada } from '../util/som.js';
import { erroDoGoogle } from '../util/google.js';

// Primeira tela de quem não está logado (D179): a logo e duas portas. Quem
// chega pela primeira vez não precisa procurar um link no rodapé.
export function telaBoasVindas() {
    const aviso = caixaDeAviso();
    const erroGoogle = erroDoGoogle();
    if (erroGoogle) aviso.mostrar(erroGoogle);
    const marca = marcaOficial();
    marca.setAttribute('data-destino-abertura', '');

    return h('div', { class: 'tela tela-ola' },
        h('main', { id: 'conteudo', class: 'ola-palco' },
            h('div', { class: 'ola-marca' }, marca),
            h('section', { class: 'ola-folha', 'aria-labelledby': 'titulo-tela' },
                h('h1', { id: 'titulo-tela', class: 'passo-titulo', tabindex: -1 }, 'Que bom ter você aqui'),
                aviso.elemento,
                h('a', { class: 'botao-principal botao-largo', href: '#/pedir-acesso' }, 'Sou novo aqui'),
                h('a', { class: 'botao-secundario botao-largo', href: '#/entrar' }, 'Já tenho conta'),
                h('nav', { class: 'ola-docs', 'aria-label': 'Documentos' },
                    h('a', { href: '#/privacidade' }, 'Privacidade'),
                    h('a', { href: '#/termos' }, 'Termos de uso')),
            ),
        ),
    );
}

export function telaEntrar() {
    const aviso = caixaDeAviso();
    const botao = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, 'Entrar');
    const ajuda = h('p', { class: 'ajuda-senha', hidden: true }, 'Peça uma senha nova ao administrador.');

    const form = h('form', {
        class: 'form', novalidate: true,
        onsubmit: async (evento) => {
            evento.preventDefault();
            prepararSom(); // tem que ser aqui, ainda dentro do toque
            aviso.limpar();
            const dados = new FormData(form);
            const email = String(dados.get('email')).trim();
            const senha = String(dados.get('senha'));
            if (!email || !senha) return aviso.mostrar('Preencha e-mail e senha.');

            await comCarregando(botao, async () => {
                const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
                // Deu certo: o main.js percebe o login e troca a tela sozinho
                if (error) aviso.mostrar(mensagemDeErro(error));
                else tocarEntrada();
            });
        },
    },
        campo({ rotulo: 'E-mail', nome: 'email', tipo: 'email', autocomplete: 'username', inputmode: 'email' }),
        campo({ rotulo: 'Senha', nome: 'senha', tipo: 'password', autocomplete: 'current-password' }),
        aviso.elemento,
        botao,
        h('button', {
            type: 'button', class: 'link-discreto',
            onclick: () => { ajuda.hidden = !ajuda.hidden; },
        }, 'Esqueci minha senha'),
        ajuda,
    );

    return molduraPasso([
        tituloDoPasso('Entrar'),
        h('div', null, blocoGoogle('Entrar com Google', aviso), form),
    ], { voltar: '#/' });
}
