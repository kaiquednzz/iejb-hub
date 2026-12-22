// Navegação e computador (plano do front, Fases 4 e 6): Mídia na barra
// lateral igual ao Louvor, rótulos em frase, título do ministério enxuto e
// lista e detalhe lado a lado na Escala e no Cadastro (só em tela larga).
import { test, expect, umaConta, MINISTERIOS, LOUVOR, KIDS } from './simulador.js';
import { dadosDemo, COLECAO_VISTA } from './dados-demo.js';

// Com os dados de demonstração completos, a revelação da coleção pode abrir por
// cima e engolir o clique: aqui ela já foi vista.
test.beforeEach(async ({ page }) => {
    await page.addInitScript((vista) => localStorage.setItem('iejb-colecao-vista', vista), JSON.stringify(COLECAO_VISTA));
});

const COMPUTADOR = { width: 1440, height: 900 };
const lateral = (page) => page.locator('aside.lateral');

// --- 4.2 e 4.4: barra lateral ------------------------------------------------
test('lateral: líder da Mídia vê a Mídia como o Louvor, com Montar, e a pílula acende nela', async ({ page, simular }) => {
    await page.setViewportSize(COMPUTADOR);
    await simular.abrir('#/midia/escala', umaConta({ midia: true, liderMidia: true }), dadosDemo);
    const midia = lateral(page).getByRole('list', { name: 'Mídia' });
    await expect(midia.getByRole('link')).toHaveText(['Escala', 'Montar escala', 'Equipe']);
    await expect(midia.getByRole('link', { name: 'Escala', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(midia.getByRole('link', { name: 'Escala', exact: true })).toHaveAttribute('href', '#/midia/escala');
    // Com a Mídia na lateral, as abas da página sobram (como no Louvor)
    await expect(page.getByRole('navigation', { name: 'Partes da Mídia' })).toBeHidden();
});

test('lateral: quem só serve na Mídia não vê o Montar dela; quem não serve não vê a Mídia', async ({ page, simular }) => {
    await page.setViewportSize(COMPUTADOR);
    await simular.abrir('#/inicio', umaConta({ midia: true }), dadosDemo);
    await expect(lateral(page).getByRole('list', { name: 'Mídia' }).getByRole('link')).toHaveText(['Escala', 'Equipe']);
    await page.goto('about:blank');
    await simular.abrir('#/inicio', umaConta({ louvor: true }), dadosDemo);
    await expect(lateral(page).getByRole('list', { name: 'Louvor' })).toBeVisible();
    await expect(lateral(page).getByRole('list', { name: 'Mídia' })).toHaveCount(0);
});

test('lateral: o admin vê a Mídia inteira; os rótulos dos grupos são em frase (D171)', async ({ page, simular }) => {
    await page.setViewportSize(COMPUTADOR);
    await simular.abrir('#/inicio', umaConta({ admin: true }), dadosDemo);
    await expect(lateral(page).getByRole('list', { name: 'Mídia' }).getByRole('link')).toHaveText(['Escala', 'Montar escala', 'Equipe']);
    const rotulo = lateral(page).locator('.lateral-grupo').first();
    await expect(rotulo).toHaveText('Louvor');
    await expect(rotulo).toHaveCSS('text-transform', 'none');
});

// --- 4.3: título do ministério enxuto ------------------------------------------
test('Louvor e Mídia: só o nome do ministério no topo, do mesmo tamanho em todas as partes', async ({ page, simular }) => {
    await simular.abrir('#/escala', umaConta({ louvor: true, lider: true }), dadosDemo);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Louvor/);
    await expect(page.locator('.casa-topo')).not.toContainText('Ministério de');
    const escala = await page.locator('.casa-nome').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    await page.getByRole('navigation', { name: 'Partes do Louvor' }).getByRole('link', { name: 'Repertórios' }).click();
    await expect(page).toHaveURL(/#\/repertorios/);
    // Espera a troca de tela assentar (durante a transição há dois topos)
    await expect.poll(() => page.locator('.casa-nome').evaluateAll((els) => els.length === 1 ? parseFloat(getComputedStyle(els[0]).fontSize) : NaN))
        .toBe(escala);
});

test('Ministérios: o Financeiro continua capa, no mesmo vinho das outras', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta({ midia: true, cargos: ['tesouraria'] }), dadosDemo);
    const financeiro = page.locator('a.capa-ministerio[href="#/financeiro"]');
    await expect(financeiro).toHaveClass('capa-ministerio capa-vinho');
    await expect(page.locator('a.capa-ministerio[href="#/midia/escala"]')).toHaveClass('capa-ministerio capa-vinho');
});

// --- Fase 6: Escala lado a lado ----------------------------------------------
test('Escala no computador: o culto escolhido aparece na coluna da direita, um só', async ({ page, simular }) => {
    await page.setViewportSize(COMPUTADOR);
    await simular.abrir('#/escala', umaConta({ louvor: true, lider: true }), dadosDemo);
    const coluna = page.locator('.escala-detalhe');
    await expect(coluna.locator('.cartao-culto')).toHaveCount(1);
    // O primeiro culto da lista (pela ordem do banco) já vem aberto à direita
    const primeiro = await page.locator('.bloco-dia').first().getAttribute('data-culto');
    await expect(page.locator(`.bloco-dia.sel[data-culto="${primeiro}"]`)).toHaveCount(1);
    await page.locator('.bloco-dia[data-culto="c-2"]').click();
    await expect(coluna.locator('.cartao-culto')).toHaveCount(1);
    await expect(coluna).toContainText('Culto de Oração');
    // O dia da outra semana fechou: só um bloco marcado na lista
    await expect(page.locator('.bloco-dia.sel')).toHaveCount(1);
    // Tocar de novo no mesmo dia não esvazia a coluna
    await page.locator('.bloco-dia[data-culto="c-2"]').click();
    await expect(coluna).toContainText('Culto de Oração');
    await expect(page.locator('.painel-semana').first()).toBeHidden();
});

test('Escala no celular: nada muda, o culto abre embaixo da semana', async ({ page, simular }) => {
    await simular.abrir('#/escala', umaConta({ louvor: true, lider: true }), dadosDemo);
    await expect(page.locator('.palco-semana .cartao-culto.vis')).toHaveCount(1);
    await expect(page.locator('.escala-detalhe')).toBeHidden();
    await expect(page.locator('.escala-detalhe .cartao-culto')).toHaveCount(0);
});

test('Escala da Mídia no computador: também lado a lado', async ({ page, simular }) => {
    await page.setViewportSize(COMPUTADOR);
    // A tela lê o vínculo do banco (com a pessoa ativa): a Ana serve na Mídia
    const eu = { id: 'p-eu', nome: 'Ana Souza', apelido: null, foto: null, ativa: true };
    const ministerio = dadosDemo.ministerio.map((m) => (m.nome === 'Mídia'
        ? { ...m, membro_ministerio: [{ pessoa_id: 'p-eu', ativo: true, e_lider: true, pessoa: eu }] } : m));
    await simular.abrir('#/midia/escala', umaConta({ midia: true, liderMidia: true }), { ...dadosDemo, ministerio });
    await expect(page.locator('.escala-detalhe .cartao-culto')).toHaveCount(1);
});

// --- Fase 6: Cadastro lado a lado --------------------------------------------
const PESSOAS = [
    { id: 'p-1', nome: 'Gabi Rocha', apelido: 'Gabi', instrumentos: ['Voz'], ativa: true, foto: null, titulo: 'membro',
        membro_ministerio: [{ ministerio_id: LOUVOR, e_lider: false, ativo: true }], cargo_pessoa: [], conta: null },
    { id: 'p-2', nome: 'Bia Lima', apelido: 'Tia Bia', instrumentos: [], ativa: true, foto: null, titulo: 'diaconisa',
        membro_ministerio: [{ ministerio_id: KIDS, e_lider: true, ativo: true }], cargo_pessoa: [], conta: null },
];

test('Cadastro no computador: tocar numa pessoa abre a ficha ao lado, sem folha', async ({ page, simular }) => {
    await page.setViewportSize(COMPUTADOR);
    await simular.abrir('#/pessoas', umaConta({ admin: true }), { pessoa: PESSOAS, ministerio: MINISTERIOS });
    await page.getByRole('tab', { name: 'Cadastro' }).click();
    const painel = page.getByRole('complementary', { name: 'Pessoa escolhida' });
    await expect(painel).toContainText('Escolha alguém na lista.');
    await page.getByRole('button', { name: /Tia Bia/ }).click();
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(painel.getByRole('heading', { name: 'Tia Bia' })).toBeVisible();
    await expect(painel.getByLabel('Nome completo')).toHaveValue('Bia Lima');
    await expect(page.getByRole('button', { name: /Tia Bia/ })).toHaveAttribute('aria-current', 'true');
    await painel.getByRole('button', { name: 'Fechar' }).click();
    await expect(painel).toContainText('Escolha alguém na lista.');
});

test('Cadastro no celular: a pessoa continua abrindo na folha', async ({ page, simular }) => {
    await simular.abrir('#/pessoas', umaConta({ admin: true }), { pessoa: PESSOAS, ministerio: MINISTERIOS });
    await page.getByRole('tab', { name: 'Cadastro' }).click();
    await page.getByRole('button', { name: /Tia Bia/ }).click();
    await expect(page.getByRole('dialog', { name: 'Tia Bia' })).toBeVisible();
});
