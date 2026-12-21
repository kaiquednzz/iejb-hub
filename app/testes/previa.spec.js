// Prévia ao segurar (D187): a cópia do post aparece inteira, as fotos passam
// de lado dentro dela e o toque não deixa anel de foco no primeiro item.
import { test, expect, umaConta } from './simulador.js';

const POST = {
    id: 'pub-f', tipo: 'fotos', titulo: null, referencia: null, fixado_ate: null,
    texto: 'No último culto de Santa Ceia nosso irmão Rodrigo foi ungido como diácono da igreja.',
    fotos: ['membros/p-x/1.webp', 'membros/p-x/2.webp', 'membros/p-x/3.webp'],
    criado_em: '2026-11-22T12:00:00Z', criado_por: 'p-x', de_membro: true,
    autor: { nome: 'Kaique', apelido: null, foto: null }, mural_reacao: [],
};

for (const [nome, tela] of [['celular', { width: 390, height: 844 }], ['computador', { width: 1440, height: 900 }]]) {
    test(`prévia do post com fotos ocupa a largura e deixa passar as fotos (${nome})`, async ({ page, simular }) => {
        await page.setViewportSize(tela);
        await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [POST] });
        const post = page.locator('#mural-pub-f');
        await post.scrollIntoViewIfNeeded();
        await post.locator('.mural-fotos').click({ button: 'right' }); // segurar do sistema / clique direito
        const cartao = page.locator('.segurar-cartao');
        await expect(cartao).toBeVisible();

        // A cópia ocupa o cartão inteiro (antes ficava espremida em 74 px)
        const [larguraCartao, larguraCopia] = await cartao.evaluate((c) => [c.clientWidth, c.firstElementChild.getBoundingClientRect().width]);
        expect(larguraCopia).toBeGreaterThan(larguraCartao * 0.9);

        // As fotos passam de lado e o contador acompanha
        const trilho = cartao.locator('.mural-trilho');
        await trilho.evaluate((t) => { t.scrollLeft = t.clientWidth; t.dispatchEvent(new Event('scroll')); });
        await expect(cartao.locator('.mural-contador')).toHaveText('2/3');

        // Aberta por toque/clique, o foco fica no menu, não no primeiro item
        await expect(page.locator('.segurar-menu')).toBeFocused();
        if (process.env.CAPTURA) await page.screenshot({ path: `/tmp/rep/previa-${nome}.png` });
    });
}

test('passar as fotos do post não abre a prévia nem mexe no cartão', async ({ page, simular }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [POST] });
    const post = page.locator('#mural-pub-f');
    await post.scrollIntoViewIfNeeded();
    const foto = post.locator('.mural-foto').first();
    const caixa = await foto.boundingBox();
    // Encosta o dedo e, logo em seguida, as fotos rolam de lado
    await foto.dispatchEvent('pointerdown', { button: 0, pointerType: 'touch', clientX: caixa.x + 50, clientY: caixa.y + 50 });
    const trilho = post.locator('.mural-trilho');
    await page.waitForTimeout(60);
    // No começo do gesto o cartão continua parado (nada de animação nele)
    expect(await post.evaluate((a) => a.getAnimations().length)).toBe(0);
    await trilho.evaluate((t) => { t.scrollLeft = t.clientWidth; });
    await page.waitForTimeout(700);
    await expect(page.locator('dialog.segurar')).toHaveCount(0);
    await expect(post.locator('.mural-contador')).toHaveText('2/3');
});
