import { test, umaConta } from './simulador.js';
import { dadosDemo } from './dados-demo.js';

for (const [nome, vp] of [['cel', { width: 390, height: 844 }], ['pc', { width: 1440, height: 900 }]]) {
    test(`capas ${nome}`, async ({ page, simular }) => {
        await page.setViewportSize(vp);
        const conta = umaConta({ nome: 'Ana Martins', apelido: 'Ana', admin: true, louvor: true, lider: true, midia: true, liderMidia: true, cargos: ['tesouraria', 'comunicacao', 've_financeiro'] });
        await simular.abrir('#/inicio', conta, dadosDemo);
        await page.evaluate(() => {
            window.__montagens = 0;
            new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches?.('.capa-ministerio') || n.querySelector?.('.capa-ministerio'))) window.__montagens++; })
                .observe(document.body, { childList: true, subtree: true });
        });
        await page.locator('a[href="#/ministerios"]:visible').first().click();
        await page.locator('.capa-ministerio').first().waitFor();
        await page.waitForTimeout(300);
        console.log(nome, 'montagens', await page.evaluate(() => window.__montagens));
        const card = page.locator('.capa-ministerio').first();
        for (const t of [0, 100, 200, 300, 450, 600, 800, 1000, 1300]) {
            await page.evaluate((t) => { for (const a of document.querySelector('.capa-ministerio').getAnimations()) { a.pause(); a.currentTime = t; } }, t);
            await card.screenshot({ path: `C:/tmp/minis/shots/${process.env.TAG}-${nome}-${String(t).padStart(4, '0')}.png`, animations: 'allow' });
        }
    });
}
