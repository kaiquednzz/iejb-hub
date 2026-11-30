// Enfeites da igreja (D151): o administrador escolhe, em Ministérios →
// Administração, entre o automático (cada época na sua data), usar uma época
// por um período (com a prévia do céu antes de salvar) ou pausar para todo
// mundo. O banco confere que é admin (definir_enfeite); o interruptor do
// Você continua valendo por cima, em cada aparelho.
import { h, comCarregando } from '../util/dom.js';
import { supabase } from '../supabase.js';
import { abrirFolha, avisar } from '../util/folha.js';
import { mensagemDoBanco } from '../util/erros.js';
import { caixaDeAviso } from '../telas/moldura.js';
import { hojeEmBrasilia, somarDias } from '../util/datas.js';
import { escolhaDaIgreja, guardarEscolhaDaIgreja, enfeitesLigados } from '../util/epocas.js';
import { NOMES_DAS_EPOCAS, nomeDaEpoca, TEMAS } from './temas.js';
import { atualizarEnfeites } from './index.js';
import { W, H } from './ceus.js';

const NS = 'http://www.w3.org/2000/svg';
const dataCurta = (iso) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${iso}T12:00:00Z`)).replace('.', '');

// O texto da linha em Ministérios: o que vale agora
export function textoDaEscolha(escolha = escolhaDaIgreja(), hoje = hojeEmBrasilia()) {
    if (escolha?.modo === 'pausado') return 'Pausados para todo mundo';
    if (escolha?.modo === 'epoca' && escolha.ate >= hoje) {
        return `${nomeDaEpoca(escolha.epoca)}, ${dataCurta(escolha.de)} a ${dataCurta(escolha.ate)}`;
    }
    return 'Automático, pela data';
}

// A prévia: o mesmo céu do Início, pequeno, com as cores da época escolhida
function previa(epoca) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    svg.setAttribute('class', 'ceu-desenho');
    svg.innerHTML = TEMAS[epoca].ceu({ progresso: 0.5 });
    return h('div', { class: 'ceu-previa', 'data-epoca': epoca, 'aria-hidden': 'true' }, svg);
}

export function folhaEnfeitesDaIgreja(aoSalvar) {
    const hoje = hojeEmBrasilia();
    const atual = escolhaDaIgreja() ?? { modo: 'automatico' };
    const vigente = atual.modo === 'epoca' && atual.ate < hoje ? { modo: 'automatico' } : atual;
    let modo = vigente.modo;

    const opcoes = [['automatico', 'Automático'], ['epoca', 'Uma época'], ['pausado', 'Pausar']];
    const grupo = h('div', { class: 'aparencia-opcoes', role: 'group', 'aria-label': 'O que a igreja vê' });
    const explicacao = h('p', { class: 'aparencia-descricao', 'aria-live': 'polite' });

    const epoca = h('select', { id: 'enfeite-epoca', class: 'campo-select' },
        NOMES_DAS_EPOCAS.map(([id, nome]) => h('option', { value: id, selected: id === (vigente.epoca ?? 'natal') }, nome)));
    const de = h('input', { type: 'date', id: 'enfeite-de', min: hoje, value: vigente.de && vigente.de >= hoje ? vigente.de : hoje });
    const ate = h('input', { type: 'date', id: 'enfeite-ate', min: hoje, value: vigente.ate ?? somarDias(hoje, 7) });
    const lugarDaPrevia = h('div', { class: 'enfeite-previa' });
    const detalhes = h('div', { class: 'enfeite-detalhes' },
        h('div', { class: 'campo' }, h('label', { for: 'enfeite-epoca' }, 'Época'), epoca),
        h('div', { class: 'enfeite-periodo' },
            h('div', { class: 'campo' }, h('label', { for: 'enfeite-de' }, 'De'), de),
            h('div', { class: 'campo' }, h('label', { for: 'enfeite-ate' }, 'Até'), ate)),
        lugarDaPrevia,
        h('p', { class: 'campo-dica' }, 'Depois do último dia, volta sozinho para o automático.'));

    const TEXTOS = {
        automatico: 'Cada época aparece na sua data: Natal, Páscoa, Pentecostes e as outras.',
        epoca: 'A época escolhida aparece para todo mundo no período, mesmo fora da data.',
        pausado: 'Ninguém vê enfeite até você voltar para o automático.',
    };
    const desenhar = () => {
        grupo.replaceChildren(...opcoes.map(([valor, nome]) => {
            const b = h('button', { type: 'button', class: 'aparencia-opcao', 'aria-pressed': String(modo === valor) }, nome);
            b.addEventListener('click', () => { modo = valor; desenhar(); });
            return b;
        }));
        explicacao.textContent = TEXTOS[modo];
        detalhes.hidden = modo !== 'epoca';
        if (modo === 'epoca') lugarDaPrevia.replaceChildren(previa(epoca.value));
    };
    epoca.addEventListener('change', desenhar);
    desenhar();

    const aviso = caixaDeAviso();
    const salvar = h('button', { type: 'submit', class: 'botao-principal botao-largo' }, 'Salvar para todo mundo');
    const form = h('form', { class: 'form enfeites-igreja', novalidate: true },
        h('div', { class: 'aparencia-controles' }, grupo, explicacao),
        detalhes,
        !enfeitesLigados() && h('p', { class: 'campo-dica' }, 'Neste aparelho os enfeites estão desligados (Você → Aparência): aqui você não vai ver.'),
        aviso.elemento, salvar);
    const folha = abrirFolha({ titulo: 'Enfeites da igreja', conteudo: form });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        aviso.limpar();
        const escolha = modo === 'epoca'
            ? { modo, epoca: epoca.value, de: de.value, ate: ate.value }
            : { modo, epoca: null, de: null, ate: null };
        if (modo === 'epoca' && (!escolha.de || !escolha.ate)) return aviso.mostrar('Escolha de quando até quando.');
        if (modo === 'epoca' && escolha.ate < escolha.de) return aviso.mostrar('A data final precisa ser depois da inicial.');
        comCarregando(salvar, async () => {
            const { error } = await supabase.rpc('definir_enfeite',
                { p_modo: modo, p_epoca: escolha.epoca, p_de: escolha.de, p_ate: escolha.ate });
            if (error) return aviso.mostrar(mensagemDoBanco(error));
            guardarEscolhaDaIgreja(escolha);
            atualizarEnfeites();
            aoSalvar?.(escolha);
            folha.fechar();
            avisar(modo === 'pausado' ? 'Enfeites pausados.' : 'Enfeites salvos.');
        });
    });
}
