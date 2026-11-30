// Peças dos eventos do site (D50): a folhinha, a linha do evento (Agenda) e a
// folha de detalhes. No Início, os eventos viraram destaques em círculo
// (D111, telas/destaques.js), que abrem a mesma folha de detalhes.
import { h, icone } from '../util/dom.js';
import { abrirFolha } from '../util/folha.js';
import { partesDaData, formatarHorario, rotuloDoDia } from '../util/datas.js';
import { urlDaImagem, enderecoNoSite } from '../util/eventos.js';

// Folhinha (componente do design system): a folha de um calendário de mesa,
// com as duas argolas, a faixa do mês em cima e o dia grande no papel.
// Usada nos eventos, na Agenda e onde mais houver uma data.
export function blocoData(dataISO) {
    const p = partesDaData(dataISO);
    return h('span', { class: 'bloco-data folhinha', 'aria-hidden': 'true' },
        h('span', { class: 'folhinha-argolas' }),
        h('span', { class: 'bloco-data-mes folhinha-mes' }, p.mes),
        h('span', { class: 'bloco-data-dia folhinha-dia' }, p.dia));
}

// Linha do evento como uma notinha de agenda: folhinha, a categoria como
// "chapéu" de revista, o título, quando e onde, e a miniatura se houver foto
export function linhaDoEvento(e) {
    const p = partesDaData(e.data);
    const agora = e.situacao === 'agora';
    const semana = `${p.semana.charAt(0).toUpperCase()}${p.semana.slice(1)}`;
    const onde = e.local_nome || 'Na IEJB';
    const imagem = urlDaImagem(e.imagem);
    const b = h('button', { type: 'button', class: `item-lista evento-linha${agora ? ' agora' : ''}${imagem ? ' com-foto' : ''}` },
        blocoData(e.data),
        h('span', { class: 'item-textos' },
            e.categoria && h('span', { class: 'evento-chapeu' }, e.categoria),
            h('span', { class: 'item-nome' }, e.titulo),
            h('span', { class: 'item-apoio' },
                agora ? h('span', { class: 'evento-agora' }, 'Acontecendo agora') : `${semana} · ${formatarHorario(e.horario)} · ${onde}`)),
        imagem
            ? h('img', { class: 'evento-miniatura', src: imagem, alt: '', loading: 'lazy', decoding: 'async', width: 56, height: 56 })
            : icone('seta', 'icone icone-p item-seta'),
    );
    b.setAttribute('aria-label', `${e.categoria ? `${e.categoria}: ` : ''}${e.titulo}, ${agora ? 'acontecendo agora' : `${rotuloDoDia(e.data)}, ${formatarHorario(e.horario)}, ${onde}`}`);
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
