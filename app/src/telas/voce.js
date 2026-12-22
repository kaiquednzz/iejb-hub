// Você (redesign, etapa 2): a conta da pessoa. Não traz função nova: junta
// o que antes ficava espalhado entre o cabeçalho (Sair, selo "Admin"), a
// barra lateral e o rodapé do Início. As "suas áreas" seguem exatamente as
// mesmas regras de quem vê o quê (sessao.js); o banco continua conferindo.
import { h, icone, comCarregando } from '../util/dom.js';
import { cabecalhoApp, avatar, papelPrincipal, sair, caixaDeAviso } from './moldura.js';
import { ouvirInclinacao, precisaPedirMovimento } from '../util/inclinacao.js';
import { textoAniversario, folhaAniversario } from './aniversarios.js';
import { abrirTour } from './tour.js';
import { nomeDoTitulo } from '../util/titulos.js';
import { definirPreferenciaTema, preferenciaTema, preferenciaTexto, definirTexto } from '../util/tema.js';
import { blocoFoto, interruptor } from './equipe/pecas.js';
import { abrirFolha, avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { reservarAltura } from '../util/movimento.js';
import { supabase } from '../supabase.js';
import { carregarColecao, vestirCarteirinha, faixaDeSelos } from '../util/colecao.js';
import { comConfirmacao } from '../util/movimento.js';

// Linha de lista: ícone, nome, texto de apoio e seta. Toda a linha é o link.
export function linhaLista({ href, nome, texto, nomeIcone }) {
    return h('li', null, h('a', { class: 'item-lista', href },
        nomeIcone && h('span', { class: 'item-icone', 'aria-hidden': 'true' }, icone(nomeIcone)),
        h('span', { class: 'item-textos' },
            h('span', { class: 'item-nome' }, nome),
            texto && h('span', { class: 'item-apoio' }, texto)),
        icone('seta', 'icone icone-p item-seta')));
}

// Linha que abre algo na própria tela (folha, tour), em vez de navegar
export function linhaBotao({ nome, texto, nomeIcone, aoTocar }) {
    const b = h('button', { type: 'button', class: 'item-lista' },
        nomeIcone && h('span', { class: 'item-icone', 'aria-hidden': 'true' }, icone(nomeIcone)),
        h('span', { class: 'item-textos' },
            h('span', { class: 'item-nome' }, nome),
            texto != null && h('span', { class: 'item-apoio' }, texto)),
        icone('seta', 'icone icone-p item-seta'));
    b.addEventListener('click', () => aoTocar(b));
    return h('li', null, b);
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Tamanho do texto (D87): três tamanhos, mostrados com o próprio "Aa"
function seletorTexto() {
    const opcoes = [['normal', 'Normal', 14], ['grande', 'Grande', 19], ['maior', 'Muito grande', 25]];
    let atual = preferenciaTexto();
    const grupo = h('div', { class: 'aparencia-opcoes texto-opcoes', role: 'group', 'aria-label': 'Tamanho do texto' });
    const desenhar = () => grupo.replaceChildren(...opcoes.map(([valor, nome, px]) => {
        const b = h('button', { type: 'button', class: 'aparencia-opcao texto-opcao', 'aria-pressed': String(atual === valor) },
            h('span', { class: 'texto-aa', style: { fontSize: `${px}px` }, 'aria-hidden': 'true' }, 'Aa'), nome);
        b.addEventListener('click', () => { atual = valor; definirTexto(valor); desenhar(); });
        return b;
    }));
    desenhar();
    return h('div', { class: 'grupo-lista aparencia-cartao aparencia-texto' },
        h('div', { class: 'aparencia-controles' },
            h('p', { class: 'aparencia-rotulo' }, 'Tamanho do texto'), grupo));
}

function secaoAparencia() {
    const opcoes = [
        ['sistema', 'Seguir sistema'],
        ['claro', 'Claro'],
        ['escuro', 'Escuro'],
    ];
    const atual = preferenciaTema();
    const descricao = h('p', { class: 'sr-only', 'aria-live': 'polite' },
        atual === 'sistema' ? 'Acompanhando a aparência do aparelho.' : `Tema ${atual} ativado.`);
    const botoes = opcoes.map(([modo, nome]) => {
        const botao = h('button', {
            type: 'button', class: 'aparencia-opcao', 'aria-pressed': String(atual === modo),
        }, nome);
        botao.addEventListener('click', () => {
            definirPreferenciaTema(modo);
            botoes.forEach(([opcao], i) => {
                const escolhido = opcao === modo;
                const el = grupo.querySelectorAll('button')[i];
                el.setAttribute('aria-pressed', String(escolhido));
            });
            descricao.textContent = modo === 'sistema'
                ? 'Acompanhando a aparência do aparelho.' : `Tema ${modo} ativado.`;
        });
        return [modo, nome, botao];
    });
    const grupo = h('div', { class: 'aparencia-opcoes', role: 'group', 'aria-label': 'Escolha a aparência' },
        ...botoes.map(([, , botao]) => botao));
    return h('section', { class: 'secao-aparencia', 'aria-labelledby': 'titulo-aparencia' },
        h('h2', { id: 'titulo-aparencia', class: 'rotulo-secao' }, 'Aparência'),
        h('div', { class: 'grupo-lista aparencia-cartao' },
            h('div', { class: 'aparencia-controles' }, grupo, descricao)),
        seletorTexto());
}

// Seu perfil (D83): a pessoa troca a própria foto, corrige o nome e diz como
// gosta de ser chamada. Título, ministérios e permissões continuam com o admin.
export function folhaPerfil(conta) {
    const pessoa = conta.pessoa;
    let mudou = false;
    const nome = h('input', { id: 'perfil-nome', value: pessoa.nome ?? '', maxlength: 60, autocomplete: 'name', required: true });
    const apelido = h('input', { id: 'perfil-apelido', value: pessoa.apelido ?? '', maxlength: 20, autocomplete: 'nickname',
        placeholder: (pessoa.nome ?? '').split(' ')[0] });
    const aviso = caixaDeAviso();
    const salvar = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, 'Salvar');
    const form = h('form', { class: 'form', novalidate: true },
        blocoFoto(pessoa, (caminho) => { pessoa.foto = caminho; mudou = true; }),
        h('div', { class: 'campo' }, h('label', { for: 'perfil-nome' }, 'Nome completo'), nome),
        h('div', { class: 'campo' }, h('label', { for: 'perfil-apelido' }, 'Como prefere ser chamado (opcional)'), apelido,
            h('p', { class: 'campo-dica' }, 'É o nome que aparece na escala, no mural e na saudação.')),
        aviso.elemento, salvar);
    // Ao fechar, a tela se redesenha com a foto/nome novos (carteirinha e topo)
    const folha = abrirFolha({ titulo: 'Seu perfil', conteudo: form,
        aoFechar: () => {
            if (!mudou) return;
            dispatchEvent(new Event('iejb-perfil-mudou')); // Primeiros passos se atualiza
            if (location.hash === '#/voce') dispatchEvent(new HashChangeEvent('hashchange'));
        } });
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        aviso.limpar();
        if (nome.value.trim().length < 3) return aviso.mostrar('Escreva seu nome completo.');
        // O botão vira ✓ quando salva; só então a folha fecha (D187)
        comConfirmacao(salvar, async () => {
            const { error } = await supabase.rpc('atualizar_meu_nome', { p_nome: nome.value, p_apelido: apelido.value || null });
            if (error) { aviso.mostrar(mensagemDoBanco(error)); return false; }
            pessoa.nome = nome.value.trim().replace(/\s+/g, ' ');
            pessoa.apelido = apelido.value.trim().replace(/\s+/g, ' ') || null;
            mudou = true;
            return true;
        }, () => { folha.fechar(); avisar('Perfil salvo.'); });
    });
}

// Carteirinha digital (redesign v2, fase 3): o cartão da pessoa no Hub, com
// foto, nome, papel e ministério. O reflexo é uma faixa de luz lisa (sem
// degradê) que anda quando a pessoa arrasta o dedo sobre o cartão ou, se
// ela permitir, quando inclina o celular.
function carteirinha(conta, pessoa, nome) {
    // Onde serve (D71): "Louvor · Kids"; quem lidera aparece primeiro
    const vinculos = (pessoa.membro_ministerio ?? []).filter((m) => m.ativo)
        .sort((a, b) => b.e_lider - a.e_lider)
        .map((m) => `${m.ministerio?.nome ?? 'Louvor'}${m.e_lider ? ' (líder)' : ''}`);
    const ministerios = vinculos.length ? vinculos.join(' · ') : null;
    const desde = conta.criado_em ? `${MESES[Number(conta.criado_em.slice(5, 7)) - 1]} de ${conta.criado_em.slice(0, 4)}` : null;
    const cartao = h('section', { class: 'carteirinha', 'aria-label': `Carteirinha de ${nome}` },
        h('div', { class: 'carteirinha-topo' },
            h('img', { src: '/simbolo-fogo-iejb.png', alt: '', width: 15, height: 30 }),
            h('span', null, `IEJB · ${nomeDoTitulo(pessoa.titulo)}`)),
        h('div', { class: 'carteirinha-meio' },
            avatar(pessoa, 'pessoa-avatar carteirinha-foto'),
            h('div', null,
                h('p', { class: 'carteirinha-nome' }, nome),
                h('p', { class: 'carteirinha-papel' }, papelPrincipal(conta)),
                ministerios && h('p', { class: 'carteirinha-ministerio' }, ministerios))),
        desde && h('p', { class: 'carteirinha-desde' }, `No IEJB Hub desde ${desde}`),
        h('span', { class: 'carteirinha-brilho', 'aria-hidden': 'true' }));
    // A carteirinha escolhida na coleção (D174): já abre com a guardada e
    // confere no banco; os selos em destaque entram no canto
    vestirCarteirinha(cartao, pessoa.visual?.card ?? 'iejb');
    carregarColecao().then((colecao) => {
        if (!colecao) return;
        vestirCarteirinha(cartao, colecao.escolha.card);
        cartao.querySelector('.carteirinha-selos')?.remove();
        const faixa = faixaDeSelos(colecao.escolha.destaque, colecao);
        if (faixa) cartao.append(faixa);
    });

    const mover = (px, py) => {
        cartao.style.setProperty('--brilho', `${(px * 160 - 40).toFixed(1)}%`);
        cartao.style.setProperty('--incl-x', `${((py - 0.5) * -20).toFixed(2)}deg`);
        cartao.style.setProperty('--incl-y', `${((px - 0.5) * 26).toFixed(2)}deg`);
    };
    cartao.addEventListener('pointermove', (e) => {
        const r = cartao.getBoundingClientRect();
        mover((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    cartao.addEventListener('pointerleave', () => mover(0.5, 0.5));
    // Inclinar o celular (D131): no Android já mexe; no iPhone, o primeiro
    // toque no cartão pede a permissão do sensor (a dica some quando liga)
    const sensor = ouvirInclinacao(cartao, (x, y) => mover(0.5 + x / 2, 0.5 + y / 2));
    if (sensor.disponivel && precisaPedirMovimento() && matchMedia('(pointer: coarse)').matches) {
        const dica = h('span', { class: 'carteirinha-dica', hidden: true }, 'Toque e incline o celular');
        cartao.append(dica);
        // Se em 1 s não chegou nada do sensor (iPhone sem permissão), mostra a dica
        sensor.retomar();
        setTimeout(() => { dica.hidden = sensor.recebendo(); }, 1000);
        cartao.addEventListener('click', async () => { if (await sensor.pedir()) dica.remove(); });
    }
    mover(0.5, 0.5);
    return cartao;
}

// Perfil (D157): ver como os outros te veem e, se quiser, ocultar. O
// interruptor só aparece depois de ler a escolha atual no banco.
function secaoPerfilPublico(conta) {
    const lugar = h('div', { class: 'voce-perfil-chave' });
    const lugarRanking = h('div', { class: 'voce-perfil-chave' });
    // Guarda o espaço dos interruptores: o que vem embaixo não é empurrado (D195)
    const soltar = reservarAltura(lugar, 'voce-oculto');
    const soltarRanking = reservarAltura(lugarRanking, 'voce-ranking');
    // Consulta separada: se a coluna ainda não existir no banco, só este interruptor some
    supabase.from('pessoa').select('fora_do_ranking').eq('id', conta.pessoa.id).maybeSingle().then(({ data, error }) => {
        soltarRanking();
        if (error || !data) return;
        lugarRanking.replaceChildren(interruptor({
            rotulo: 'Aparecer no ranking do mês',
            descricao: 'Desligado, seu nome sai do ranking e seus pontos e conquistas continuam. Com o perfil oculto você já fica fora.',
            ligado: !data.fora_do_ranking,
            aoMudar: async (v) => {
                const { error: erro } = await supabase.rpc('definir_fora_do_ranking', { p_fora: !v });
                if (erro) { avisar(mensagemDoBanco(erro)); return false; }
                avisar(v ? 'Você volta a aparecer no ranking.' : 'Você saiu do ranking.');
                return true;
            },
        }));
    });
    supabase.from('pessoa').select('perfil_oculto').eq('id', conta.pessoa.id).maybeSingle().then(({ data, error }) => {
        soltar();
        if (error || !data) return;
        lugar.replaceChildren(interruptor({
            rotulo: 'Ocultar meu perfil',
            descricao: 'Seu perfil mostra só nome e foto, e você sai do ranking do mês. Escalas e equipes continuam mostrando onde você serve.',
            ligado: data.perfil_oculto,
            aoMudar: async (v) => {
                const { error: erro } = await supabase.rpc('definir_perfil_oculto', { p_oculto: v });
                if (erro) { avisar(mensagemDoBanco(erro)); return false; }
                avisar(v ? 'Perfil oculto.' : 'Perfil visível de novo.');
                return true;
            },
        }));
    });
    return h('section', { 'aria-labelledby': 'titulo-perfil-publico' },
        h('h2', { id: 'titulo-perfil-publico', class: 'rotulo-secao' }, 'Perfil'),
        lugar,
        lugarRanking);
}

export function telaVoce(conta) {
    const pessoa = conta.pessoa ?? { nome: conta.nome_informado };
    const nome = pessoa.apelido || pessoa.nome || conta.nome_informado || 'Você';

    const botaoSair = h('button', { type: 'button', class: 'botao-texto-perigo voce-sair' }, 'Sair da conta');
    botaoSair.addEventListener('click', () => { botaoSair.disabled = true; botaoSair.classList.add('carregando'); sair(); });

    return h('div', { class: 'tela tela-app tela-voce' },
        cabecalhoApp(conta),
        h('main', { id: 'conteudo', class: 'app-conteudo' },
            h('h1', { class: 'sr-only', tabindex: -1 }, 'Você'),
            carteirinha(conta, pessoa, nome),
            // Como no Instagram: as duas ações do perfil logo abaixo dele
            conta.pessoa && h('div', { class: 'voce-acoes' },
                h('button', { type: 'button', class: 'botao-secundario', onclick: () => folhaPerfil(conta) }, 'Editar perfil'),
                h('a', { class: 'botao-secundario', href: `#/pessoa/${conta.pessoa.id}` }, 'Ver perfil')),
            conta.login && h('p', { class: 'voce-login' }, `Você entra com ${conta.login}`),
            h('h2', { class: 'rotulo-secao' }, 'Você na igreja'),
            h('ul', { class: 'grupo-lista' },
                conta.pessoa && linhaLista({ href: '#/conquistas', nome: 'Conquistas', nomeIcone: 'estrela' }),
                conta.pessoa && linhaBotao({ nome: 'Aniversário', texto: textoAniversario(conta.pessoa) ?? 'Adicionar', nomeIcone: 'presente',
                    aoTocar: (b) => folhaAniversario(conta, () => { b.querySelector('.item-apoio').textContent = textoAniversario(conta.pessoa) ?? 'Adicionar'; }) }),
                linhaLista({ href: '#/oracao', nome: 'Pedidos de oração', nomeIcone: 'coracao' }),
                linhaBotao({ nome: 'Como usar o app', nomeIcone: 'info', aoTocar: () => abrirTour(conta) })),
            conta.pessoa && secaoPerfilPublico(conta),
            secaoAparencia(),
            h('h2', { class: 'rotulo-secao' }, 'Sobre o app'),
            h('ul', { class: 'grupo-lista' },
                linhaLista({ href: '#/privacidade', nome: 'Política de privacidade', nomeIcone: 'escudo' }),
                linhaLista({ href: '#/termos', nome: 'Termos de uso', nomeIcone: 'livro' })),
            h('div', { class: 'voce-rodape' },
                botaoSair,
                h('p', { class: 'voce-igreja' }, 'IEJB · Igreja Evangélica do Jardim Brasil')),
        ),
    );
}
