// Equipe da Mídia (D178): quem lidera e quem serve, como a aba Equipe do
// Louvor. Aberta a toda a igreja (como a página de qualquer ministério); as
// abas Escala e Montar só aparecem para quem pode usá-las.
import { h } from '../../util/dom.js';
import { supabase } from '../../supabase.js';
import { cabecalhoApp, navMidia } from '../moldura.js';
import { MIDIA } from '../../util/escala.js';
import { mensagemDoBanco } from '../../util/erros.js';
import { equipeDoMinisterio } from '../ministerios.js';

export function telaEquipeMidia(conta) {
    const nav = navMidia('#/midia/equipe');
    const lugar = h('div', { class: 'ministerio-pagina', 'aria-busy': 'true' }, h('div', { class: 'esqueleto ministerio-esqueleto' }));
    const tela = h('div', { class: 'tela tela-app tela-midia' },
        cabecalhoApp(conta, { modulo: 'Mídia' }),
        h('main', { id: 'conteudo', class: 'app-conteudo' }, nav, lugar));
    carregar();
    return tela;

    async function carregar() {
        const { data: m, error } = await supabase.from('ministerio')
            .select('id, nome, membro_ministerio ( pessoa_id, e_lider, ativo, pessoa ( id, nome, apelido, foto, titulo, ativa ) )')
            .eq('nome', MIDIA).eq('ativo', true).maybeSingle();
        lugar.removeAttribute('aria-busy');
        if (error || !m) {
            lugar.replaceChildren(h('div', { class: 'estado-vazio' },
                h('p', { class: 'estado-vazio-titulo' }, error ? 'Não foi possível carregar a equipe.' : 'A Mídia não está ativa.'),
                error && h('p', { class: 'estado-vazio-texto' }, mensagemDoBanco(error)),
                h('a', { class: 'botao-secundario', href: '#/ministerios' }, 'Voltar')));
            return;
        }
        const meu = m.membro_ministerio.find((v) => v.ativo && v.pessoa_id === conta.pessoa?.id);
        nav.mostrarAbas({ escala: Boolean(meu) || conta.e_administrador, montar: Boolean(meu?.e_lider) });
        lugar.replaceChildren(...equipeDoMinisterio(conta, m));
    }
}
