// Boas-vindas e tour (D69).
//
// Na primeira vez que uma conta aprovada abre o Início: um cartão de
// boas-vindas ("Mostrar" ou "Agora não") e, se a pessoa quiser, um tour de
// poucos passos que acende uma parte da tela de cada vez (a luz desliza de
// um ponto ao outro). O aniversário fica de fora (é detalhe, mora em Você).
//
// Sem forçar: dá para pular a qualquer momento (botão, Esc ou tocar fora),
// e ele não volta sozinho. Quem quiser rever acha em Você > Como usar o app.
//
// Por que um <dialog>? Ele já prende o foco, deixa o resto da tela inerte
// para o leitor de tela e fecha no Esc, sem a gente reinventar nada disso.
import { h } from '../util/dom.js';
import { serveNoLouvor, eLiderDeLouvor, veFinanceiro } from '../sessao.js';
import { publicaNoMural } from './mural.js';

// v2: tour corrigido (o balão saía da tela no passo do Mural); quem já viu
// a versão 1 vê de novo uma vez
// v3 (D162): tour com a pergunta do dia, Conquistas e Pessoas da igreja; quem
// já tinha visto o antigo recebe um convite de "tem coisa nova"
// v4 (D174): a coleção de selos e carteirinhas no lugar dos itens por pontos
const chaveVisto = (conta) => `iejb-tour-v4-visto-${conta.id}`;
const chaveAntiga = (conta) => `iejb-tour-v3-visto-${conta.id}`;
const reduzir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Roda `fim` quando a animação de saída acaba (ou em `ms`, se ela não
// disparar), uma vez só: sem a trava, o fim rodava duas vezes e abria o
// próximo passo em dobro.
function aoTerminarSaida(el, fim, ms = 400) {
    if (reduzir()) return fim();
    let feito = false;
    const uma = () => { if (!feito) { feito = true; fim(); } };
    el.addEventListener('animationend', (e) => { if (e.target === el) uma(); });
    setTimeout(uma, ms);
}

export function mostrarBoasVindasSePrimeiraVez(conta) {
    let veterano = false;
    try {
        if (localStorage.getItem(chaveVisto(conta))) return false;
        veterano = Boolean(localStorage.getItem(chaveAntiga(conta)));
        localStorage.setItem(chaveVisto(conta), new Date().toISOString());
    } catch { return false; } // sem armazenamento (modo privado): não insiste
    // Espera o Início assentar (as abas entram com animação)
    setTimeout(() => boasVindas(conta, veterano), reduzir() ? 0 : 700);
    // Conta nova: as novidades da versão não fazem sentido (o tour mostra tudo)
    if (!veterano) try { localStorage.setItem('iejb-novidades-vistas', '9999'); } catch { /* ok */ }
    return true;
}

function boasVindas(conta, veterano = false) {
    const nome = conta.pessoa?.apelido?.trim() || (conta.pessoa?.nome ?? '').split(' ')[0];
    const mostrar = h('button', { type: 'button', class: 'botao-principal botao-largo', autofocus: true }, 'Começar');
    const depois = h('button', { type: 'button', class: 'botao-texto' }, 'Agora não');
    const dialogo = h('dialog', { class: 'boas-vindas', 'aria-labelledby': 'bv-titulo' },
        h('img', { class: 'boas-vindas-logo', src: '/icone-192.png', alt: '', width: 72, height: 72 }),
        h('h2', { id: 'bv-titulo', class: 'boas-vindas-titulo' }, veterano ? 'Tem coisa nova no app!' : nome ? `Boas-vindas, ${nome}!` : 'Boas-vindas!'),
        h('p', { class: 'boas-vindas-texto' }, veterano
            ? 'Chegou a coleção de selos e carteirinhas. Veja em poucos passos onde ela fica e como ganhar.'
            : 'Este é o app da IEJB. Em poucos passos, veja onde fica cada coisa.'),
        h('div', { class: 'boas-vindas-acoes' }, mostrar, depois));
    document.body.append(dialogo);
    const fechar = (depoisDeFechar) => {
        dialogo.classList.add('saindo');
        aoTerminarSaida(dialogo, () => { dialogo.close(); dialogo.remove(); depoisDeFechar?.(); });
    };
    mostrar.addEventListener('click', () => fechar(() => abrirTour(conta)));
    depois.addEventListener('click', () => fechar());
    dialogo.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
    dialogo.showModal();
}

// --- O tour ------------------------------------------------------------------
// Cada passo procura o alvo visível (barra de abas no celular, barra lateral
// no computador). Passo sem alvo na tela é pulado.
// O texto muda com o papel da pessoa (D86): quem lidera ouve onde monta a
// escala, quem publica ouve onde publica, a Tesouraria ouve do caixa.
function passos(conta) {
    const serve = serveNoLouvor(conta); // tem escala
    const lidera = eLiderDeLouvor(conta);
    const publica = publicaNoMural(conta);
    const caixa = veFinanceiro(conta);
    const aba = (rota) => [`.barra-abas a[href="${rota}"]`, `.barra-lateral a[href="${rota}"]`];
    const ministerios = [
        serve ? 'Cada ministério tem a sua página: escala, repertórios e equipe.' : 'Os ministérios da igreja e quem serve em cada um.',
        lidera ? 'Em Louvor → Montar, você escolhe o grupo de cada semana.' : null,
        caixa ? 'O Financeiro também fica aqui.' : null,
        'Em Pessoas da igreja, ache qualquer um e veja o perfil.',
    ].filter(Boolean).join(' ');
    return [
        { alvo: aba('#/inicio'), titulo: 'Início', texto: serve ? 'O que importa hoje: sua próxima escala, os cultos e os avisos da igreja.' : 'O que importa hoje: o próximo culto e os avisos da igreja.' },
        // O primeiro cartão (não o mural inteiro, que pode ser mais alto que a tela)
        { alvo: ['.bolha:has(.bolha-pergunta)'], titulo: 'Pergunta do dia',
            texto: 'Uma pergunta da Bíblia por dia, no primeiro círculo. Acertou, ganha 1 ponto; errou, vê a resposta e a passagem, e amanhã tem outra.' },
        { alvo: ['.mural-lista > li:first-child .mural-cartao', '.mural-secao:not([hidden])'], titulo: 'Mural', rolar: true,
            texto: publica ? 'Avisos, fotos e palavras da igreja. Para publicar, toque em "Escreva um aviso", no topo do mural.' : 'Avisos, fotos e palavras da igreja. Toque em Amém ou no coração para reagir.' },
        { alvo: ['.cabecalho-oracao', '.lateral a[href="#/oracao"]'], titulo: 'Oração', texto: 'Envie um pedido de oração a um pastor. Só ele lê, e você pode enviar sem o nome.' },
        { alvo: ['.cabecalho-conta'], titulo: 'Seu perfil', texto: 'Sua foto fica aqui no canto. Tocar nela leva para Você. A chaminha acende na semana em que você serve.' },
        { alvo: aba('#/agenda'), titulo: 'Agenda', texto: serve ? 'Os cultos em que você serve e os eventos da igreja, mês a mês.' : 'Os cultos e os eventos da igreja, mês a mês.' },
        { alvo: aba('#/ministerios'), titulo: 'Ministérios', texto: ministerios },
        { alvo: aba('#/voce'), titulo: 'Você', texto: 'Sua foto, seu perfil, a aparência do app e este tutorial, quando quiser rever.' },
        { alvo: aba('#/voce'), titulo: 'Conquistas', texto: 'Em Você → Conquistas ficam seus selos. Eles sobem sozinhos quando você serve, entra no app, acerta a pergunta do dia e posta no mural. Chegar no Fogo libera uma carteirinha. O "?" explica cada um.' },
        // Termina onde a pessoa começa (D86): só aparece para conta nova
        { alvo: ['.primeiros-passos'], titulo: 'Comece por aqui', texto: 'Sua foto, seu aniversário e os avisos no celular. Leva um minuto.', rolar: true },
    ];
}

const visivel = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};

export function abrirTour(conta) {
    if (location.hash !== '#/inicio' && location.hash !== '') {
        location.hash = '#/inicio';
        setTimeout(() => abrirTour(conta), 600);
        return;
    }
    const lista = passos(conta)
        .map((p) => ({ ...p, el: p.alvo.map((s) => document.querySelector(s)).find(visivel) }))
        .filter((p) => p.el);
    if (!lista.length) return;

    const luz = h('div', { class: 'tour-luz', 'aria-hidden': 'true' });
    const titulo = h('h2', { class: 'tour-titulo', id: 'tour-titulo' });
    const texto = h('p', { class: 'tour-texto', id: 'tour-texto' });
    const pontos = h('div', { class: 'tour-pontos', 'aria-hidden': 'true' }, lista.map(() => h('span')));
    const contagem = h('span', { class: 'sr-only' });
    const proximo = h('button', { type: 'button', class: 'botao-principal tour-proximo' });
    const pular = h('button', { type: 'button', class: 'botao-texto tour-pular' }, 'Pular');
    const balao = h('div', { class: 'tour-balao', role: 'group', 'aria-labelledby': 'tour-titulo', 'aria-describedby': 'tour-texto' },
        contagem, titulo, texto, h('div', { class: 'tour-rodape' }, pontos, pular, proximo));
    const dialogo = h('dialog', { class: 'tour', 'aria-label': 'Como usar o app' }, luz, balao);
    document.body.append(dialogo);

    let i = 0;
    let terminou = false;
    const sair = () => {
        if (terminou) return;
        terminou = true;
        removeEventListener('resize', posicionar);
        dialogo.classList.add('saindo');
        aoTerminarSaida(dialogo, () => { dialogo.close(); dialogo.remove(); });
    };

    function posicionar() {
        const passo = lista[i];
        const r = passo.el.getBoundingClientRect();
        const folga = 6;
        luz.style.setProperty('--x', `${r.left - folga}px`);
        luz.style.setProperty('--y', `${r.top - folga}px`);
        luz.style.setProperty('--w', `${r.width + folga * 2}px`);
        luz.style.setProperty('--h', `${r.height + folga * 2}px`);
        // O balão vai do lado que tem mais espaço e NUNCA sai da tela: se o
        // alvo ocupa quase tudo, o balão fica por cima dele, preso na borda
        const largura = Math.min(340, innerWidth - 32);
        const x = Math.max(16, Math.min(innerWidth - largura - 16, r.left + r.width / 2 - largura / 2));
        balao.style.width = `${largura}px`;
        balao.style.left = `${x}px`;
        const alto = balao.offsetHeight;
        const margem = 16;
        const espacoAcima = r.top - margem;
        const espacoAbaixo = innerHeight - r.bottom - margem;
        const embaixo = espacoAbaixo >= espacoAcima;
        let y = embaixo ? r.bottom + margem : r.top - margem - alto;
        y = Math.max(margem + seguro('top'), Math.min(innerHeight - alto - margem - seguro('bottom'), y));
        balao.style.top = `${y}px`;
        balao.style.bottom = 'auto';
        balao.dataset.lado = embaixo ? 'baixo' : 'cima';
    }

    function ir(n) {
        i = n;
        const passo = lista[i];
        if (passo.rolar) {
            // Rola com a página destravada por um instante, e trava de novo
            document.documentElement.style.overflow = '';
            passo.el.scrollIntoView({ block: 'center', behavior: reduzir() ? 'auto' : 'smooth' });
            setTimeout(() => { document.documentElement.style.overflow = 'hidden'; }, reduzir() ? 0 : 500);
        }
        titulo.textContent = passo.titulo;
        texto.textContent = passo.texto;
        contagem.textContent = `Passo ${i + 1} de ${lista.length}. `;
        proximo.textContent = i === lista.length - 1 ? 'Entendi' : 'Próximo';
        [...pontos.children].forEach((p, k) => p.classList.toggle('atual', k === i));
        balao.classList.remove('troca');
        void balao.offsetWidth; // reinicia a animação do texto
        balao.classList.add('troca');
        // Depois de rolar, mede de novo (a rolagem suave leva um instante)
        posicionar();
        if (passo.rolar) setTimeout(posicionar, reduzir() ? 0 : 450);
        proximo.focus({ focusVisible: false });
    }

    proximo.addEventListener('click', () => (i < lista.length - 1 ? ir(i + 1) : sair()));
    pular.addEventListener('click', () => sair());
    dialogo.addEventListener('cancel', (e) => { e.preventDefault(); sair(); });
    dialogo.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' && i < lista.length - 1) ir(i + 1);
        if (e.key === 'ArrowLeft' && i > 0) ir(i - 1);
    });
    addEventListener('resize', posicionar);

    // A página não rola por baixo do tour (no iPhone o dedo arrastava o fundo
    // e o alvo fugia da luz); se rolar mesmo assim, a luz acompanha
    const travaAntes = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    addEventListener('scroll', posicionar, { passive: true, capture: true });
    dialogo.addEventListener('close', () => {
        document.documentElement.style.overflow = travaAntes;
        removeEventListener('scroll', posicionar, { capture: true });
    });

    dialogo.showModal();
    ir(0);
}

// Área segura do iPhone (entalhe e barra de gestos)
function seguro(lado) {
    const sonda = document.createElement('div');
    sonda.style.cssText = `position:fixed;${lado}:0;height:env(safe-area-inset-${lado});visibility:hidden`;
    document.body.append(sonda);
    const px = sonda.offsetHeight;
    sonda.remove();
    return px;
}
