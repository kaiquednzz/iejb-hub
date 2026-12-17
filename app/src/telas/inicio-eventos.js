// Peças dos eventos do site (D50): a data da linha, a linha do evento (Agenda) e a
// folha de detalhes. No Início, os eventos viraram destaques em círculo
// (D111, telas/destaques.js), que abrem a mesma folha de detalhes.
import { h, icone } from '../util/dom.js';
import { abrirFolha } from '../util/folha.js';
import { partesDaData, formatarHorario, rotuloDoDia, diasEntre, hojeEmBrasilia } from '../util/datas.js';
import { urlDaImagem, enderecoNoSite } from '../util/eventos.js';

// Data da linha, sem moldura: dia da semana pequeno e o número grande, como na
// lista do Apple Calendar. Hoje ganha o número num círculo da marca; o 2º
// compromisso do mesmo dia deixa a coluna em branco (só alinha). O mês só
// aparece quando a semana muda de mês (nos grupos por mês, o título já diz).
export function blocoData(dataISO, { hoje = false, repetido = false } = {}) {
    const p = partesDaData(dataISO);
    return h('span', { class: `agenda-dia${hoje ? ' hoje' : ''}${repetido ? ' repetido' : ''}`, 'aria-hidden': 'true' },
        h('span', { class: 'agenda-dia-mes' }, p.mes),
        h('span', { class: 'agenda-dia-numero' }, p.dia),
        h('span', { class: 'agenda-dia-semana' }, p.semana));
}

// "18h · Voz", com "Hoje" ou "Amanhã" na frente. O dia da semana já está na
// coluna da data; quem usa leitor de tela ouve a data inteira (a coluna é muda)
export function apoioDoDia(dataISO, horario, ...extras) {
    const dias = diasEntre(hojeEmBrasilia(), dataISO);
    const perto = dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : null;
    return [
        h('span', { class: 'sr-only' }, `${rotuloDoDia(dataISO, true)}. `),
        [perto, formatarHorario(horario), ...extras].filter(Boolean).join(' · '),
    ];
}

// Linha do evento: data, a categoria como "chapéu" de revista, o título,
// quando e onde, e a miniatura se houver foto
export function linhaDoEvento(e, dia) {
    const agora = e.situacao === 'agora';
    const onde = e.local_nome || 'Na IEJB';
    const imagem = urlDaImagem(e.imagem);
    const b = h('button', { type: 'button', class: `item-lista evento-linha${agora ? ' agora' : ''}${imagem ? ' com-foto' : ''}` },
        blocoData(e.data, dia),
        h('span', { class: 'item-textos' },
            e.categoria && h('span', { class: 'evento-chapeu' }, e.categoria),
            h('span', { class: 'item-nome' }, e.titulo),
            h('span', { class: 'item-apoio' },
                agora ? h('span', { class: 'evento-agora' }, 'Acontecendo agora') : apoioDoDia(e.data, e.horario, onde))),
        imagem
            ? h('img', { class: 'evento-miniatura', src: imagem, alt: '', loading: 'lazy', decoding: 'async', width: 56, height: 56 })
            : icone('seta', 'icone icone-p item-seta'),
    );
    b.addEventListener('click', () => detalhesDoEvento(e));
    return b;
}

export function detalhesDoEvento(e) {
    const imagem = urlDaImagem(e.imagem);
    const quando = e.data_fim
        ? `${rotuloDoDia(e.data)} a ${rotuloDoDia(e.data_fim)} · ${formatarHorario(e.horario)}`
        : `${rotuloDoDia(e.data)} · ${formatarHorario(e.horario)}`;
    const onde = e.local_nome ? `${e.local_nome} · ${e.local_cidade}` : 'Na IEJB';
    abrirFolha({
        titulo: e.titulo,
        conteudo: h('div', { class: 'form evento-detalhe' },
            // Capa de revista: a imagem grande com a data em cima; sem imagem,
            // uma capa tipográfica com a mesma data
            h('div', { class: `evento-capa${imagem ? ' com-imagem' : ''}` },
                imagem && h('img', { class: 'evento-detalhe-img', src: imagem, alt: '', decoding: 'async', width: 800, height: 450 }),
                h('div', { class: 'evento-capa-data', 'aria-hidden': 'true' },
                    h('span', { class: 'evento-capa-dia' }, partesDaData(e.data).dia),
                    h('span', { class: 'evento-capa-mes' }, partesDaData(e.data).mes),
                    h('span', { class: 'evento-capa-semana' }, partesDaData(e.data).semana))),
            h('p', { class: 'evento-detalhe-categoria' }, e.categoria),
            h('ul', { class: 'evento-detalhe-fatos' },
                h('li', null, icone('calendario', 'icone icone-p'), quando),
                h('li', null, icone('local', 'icone icone-p'), onde)),
            h('p', { class: 'evento-detalhe-texto' }, e.descricao),
            e.link_inscricao && h('a', { class: 'botao-principal botao-largo', href: e.link_inscricao, target: '_blank', rel: 'noopener' }, 'Inscreva-se'),
            h('a', { class: 'botao-secundario botao-largo', href: enderecoNoSite(e), target: '_blank', rel: 'noopener' },
                icone('externo', 'icone icone-p'), 'Ver no site e compartilhar')),
    });
}
