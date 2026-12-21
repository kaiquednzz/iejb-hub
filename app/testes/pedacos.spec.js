// Telas em pedaços e service worker (plano do front 2.2 e 3.2).
// Arquivo próprio para não misturar com os testes de fumaça: aqui o que se
// confere é o caminho dos ARQUIVOS (pedaço do JS, cache do service worker,
// rede lenta, sem internet), não o conteúdo das telas.
import { test, expect, umaConta } from './simulador.js';

const TESOURARIA = () => umaConta({ cargos: ['ve_financeiro'] });

test.beforeEach(async ({ page }, info) => {
    info.erros = [];
    page.on('pageerror', (e) => info.erros.push(e.message));
});
test.afterEach(async ({ page }, info) => {
    expect(info.erros, 'erros de JavaScript na tela').toEqual([]);
});

// Espera o service worker assumir a página e guardar o pedaço do Financeiro
async function esperarServiceWorker(page) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 10_000 }).toBe(true);
    await expect.poll(() => page.evaluate(async () => {
        const assets = await caches.open('iejb-hub-assets');
        return (await assets.keys()).some((p) => /\/assets\/financeiro-[^/]+\.js$/.test(p.url));
    }), { timeout: 10_000 }).toBe(true);
}

test.describe('sem service worker (o pedaço vem da rede)', () => {
    test.use({ serviceWorkers: 'block' });

    test('rota pesada mostra o esqueleto enquanto o pedaço baixa e abre a tela depois', async ({ page, simular }) => {
        // O pedaço do Financeiro demora 1,5 s para chegar
        let liberar;
        const segurar = new Promise((pronto) => { liberar = pronto; });
        await page.route(/\/assets\/financeiro-[^/]+\.js$/, async (rota) => { await segurar; await rota.continue(); });
        await simular.abrir('#/inicio', TESOURARIA());
        await expect(page.locator('.inicio-ola')).toBeVisible();
        await page.evaluate(() => { location.hash = '#/financeiro'; });
        // O toque respondeu: a tela provisória (com as barras) já está lá
        await expect(page.locator('.tela-carregando')).toBeVisible();
        await expect(page.locator('.tela-carregando .barra-abas')).toHaveCount(1);
        liberar();
        await expect(page.locator('.tela-financeiro')).toBeVisible();
        await expect(page.locator('.tela-carregando')).toHaveCount(0);
    });

    test('pedaço que chega no meio da troca animada não se perde (fica no esqueleto para sempre)', async ({ page, simular }) => {
        // Chega logo depois da espera de 100 ms: a provisória ainda está
        // entrando pela View Transition quando a tela de verdade fica pronta
        await page.route(/\/assets\/financeiro-[^/]+\.js$/, async (rota) => { await new Promise((ok) => setTimeout(ok, 110)); await rota.continue(); });
        await simular.abrir('#/inicio', TESOURARIA());
        await expect(page.locator('.inicio-ola')).toBeVisible();
        await page.evaluate(() => { location.hash = '#/financeiro'; });
        await expect(page.locator('.tela-financeiro')).toBeVisible();
        await expect(page.locator('.tela-carregando')).toHaveCount(0);
    });

    test('o caderno chega com o CSS dele (caderno-aberto.css vem no pedaço)', async ({ page, simular }) => {
        await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: [] });
        await expect(page.locator('.tela-caderno')).toBeVisible();
        // O CSS da tela aberta é um arquivo à parte, que entrou com o pedaço
        const css = await page.evaluate(() => [...document.styleSheets].some((f) => /\/assets\/caderno-[^/]+\.css$/.test(f.href ?? '')));
        expect(css).toBe(true);
    });

    test('deploy no meio do uso: o pedaço sumiu, o app recarrega UMA vez e depois avisa', async ({ page, simular }) => {
        await page.route(/\/assets\/financeiro-[^/]+\.js$/, (rota) => rota.fulfill({ status: 404, body: '' }));
        let aberturas = 0;
        page.on('request', (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) aberturas++; });
        await simular.abrir('#/financeiro', TESOURARIA());
        await expect(page.getByText('Não foi possível abrir esta tela')).toBeVisible({ timeout: 10_000 });
        await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
        // Abriu, faltou o pedaço, recarregou (2) e na segunda falha parou
        expect(aberturas).toBe(2);
        expect(await page.evaluate(() => sessionStorage.getItem('iejb-recarregou-por-pedaco'))).toBeTruthy();
    });
});

test.describe('com service worker', () => {
    test('depois de uma visita, sem internet, o app abre e as telas em pedaço também', async ({ page, simular, context }) => {
        await simular.abrir('#/inicio', TESOURARIA());
        await expect(page.locator('.inicio-ola')).toBeVisible();
        await esperarServiceWorker(page);

        await context.setOffline(true);
        await page.reload();
        await expect(page.locator('.tela').first()).toBeVisible();
        // O Financeiro nunca foi aberto nesta visita: o pedaço vem do cache do SW
        await page.evaluate(() => { location.hash = '#/financeiro'; });
        await expect(page.locator('.tela-financeiro')).toBeVisible();
        await expect(page.locator('.tela-sem-pedaco')).toHaveCount(0);
        await context.setOffline(false);
    });

    test('rede lenta: depois de 3 s abre a cópia guardada, e só limpa o cache na abertura seguinte pela rede', async ({ page, simular, context }) => {
        await simular.abrir('#/inicio', TESOURARIA());
        await expect(page.locator('.inicio-ola')).toBeVisible();
        await esperarServiceWorker(page);
        // Um arquivo "do build anterior" no cache: a cópia antiga da página
        // poderia precisar dele, então não pode sumir numa abertura pela cópia
        await page.evaluate(async () => {
            const assets = await caches.open('iejb-hub-assets');
            await assets.put('/assets/velho-AAAA.js', new Response('// build anterior', { headers: { 'Content-Type': 'text/javascript' } }));
        });
        const temVelho = () => page.evaluate(async () => Boolean(await (await caches.open('iejb-hub-assets')).match('/assets/velho-AAAA.js')));

        // A página demora 6 s para vir da rede
        let devagar = true;
        await context.route((url) => url.pathname === '/', async (rota) => {
            if (devagar) await new Promise((pronto) => setTimeout(pronto, 6000));
            await rota.continue();
        });
        const inicio = Date.now();
        await page.reload({ waitUntil: 'commit' });
        await expect(page.locator('.inicio-ola')).toBeVisible({ timeout: 5000 });
        expect(Date.now() - inicio).toBeLessThan(5000);
        // A rede termina por trás (6 s) e atualiza a cópia, sem limpar o cache
        await page.waitForTimeout(4000);
        expect(await temVelho()).toBe(true);

        // Próxima abertura com a rede boa: aí sim o build velho sai do cache
        devagar = false;
        await page.reload();
        await expect(page.locator('.inicio-ola')).toBeVisible();
        await expect.poll(temVelho, { timeout: 10_000 }).toBe(false);
    });
});
