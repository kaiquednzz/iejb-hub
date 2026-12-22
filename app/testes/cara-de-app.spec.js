// O que denuncia "site" (D195): título que muda de tamanho, aba que recarrega,
// conteúdo empurrado, toque engolido pela transição. Cada teste trava um.
import { test, expect, umaConta } from './simulador.js';
import { dadosDemo, COLECAO_VISTA } from './dados-demo.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
test.beforeEach(async ({ page }) => {
    await page.addInitScript((vista) => localStorage.setItem('iejb-colecao-vista', vista), JSON.stringify(COLECAO_VISTA));
});
const TUDO = umaConta({ louvor: true, lider: true, midia: true, liderMidia: true });
const barra = (page, nome) => page.locator('#app .barra-abas').getByRole('link', { name: nome });
// Tela montada, sem nada carregando nem animando. Sem exigir a tela, uma página
// ainda em branco também contava como "parada".
const parado = (page) => expect.poll(() => page.evaluate(() => (document.querySelector('#app > .tela main')
    ? document.querySelectorAll('#app [aria-busy="true"], #app .esqueleto').length
        + document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length
    : -1))).toBe(0);

test('título grande: mesmo tamanho e mesma altura em todas as telas; as abas não pulam', async ({ page, simular }) => {
    await simular.abrir('#/escala', TUDO, dadosDemo);
    const medidas = [];
    for (const rota of ['#/escala', '#/montar', '#/repertorios', '#/equipe', '#/midia/escala', '#/agenda', '#/ministerios']) {
        await page.evaluate((r) => { location.hash = r; }, rota);
        await expect(page.locator(`#app > .tela[data-rota="${rota}"], #app > .tela`)).toHaveCount(1);
        await parado(page);
        medidas.push(await page.evaluate((r) => {
            const h1 = document.querySelector('main h1:not(.sr-only)');
            const c = h1.getBoundingClientRect();
            const nav = document.querySelector('main .subnav')?.getBoundingClientRect();
            return { r, fonte: getComputedStyle(h1).fontSize, meio: Math.round(c.top + c.height / 2), nav: nav ? Math.round(nav.top) : null, transform: h1.style.transform };
        }, rota));
    }
    expect(new Set(medidas.map((m) => m.fonte)), JSON.stringify(medidas)).toEqual(new Set(['34px']));
    const meios = medidas.map((m) => m.meio);
    expect(Math.max(...meios) - Math.min(...meios), JSON.stringify(medidas)).toBeLessThanOrEqual(1);
    expect(new Set(medidas.map((m) => m.nav).filter(Boolean)).size, JSON.stringify(medidas)).toBe(1);
    // com a tela no topo ninguém nasce já encolhido
    expect(medidas.every((m) => !m.transform)).toBe(true);
});

test('título encolhe até o cabeçalho e desfaz ao voltar para o topo', async ({ page, simular }) => {
    await simular.abrir('#/escala', TUDO, dadosDemo);
    await parado(page);
    expect(await page.evaluate(() => { window.scrollTo({ top: 400, behavior: 'instant' }); return scrollY; })).toBeGreaterThan(100);
    await expect(page.locator('.cabecalho')).toHaveClass(/titulo-fora/);
    await expect(page.locator('.cabecalho-compacto')).toHaveCSS('opacity', '1');
    await expect(page.locator('.casa-nome')).toHaveCSS('opacity', '0');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('.cabecalho-compacto')).toHaveCSS('opacity', '0');
    await expect(page.locator('.casa-nome')).toHaveCSS('transform', 'none');
});

test('aba viva: voltar traz a mesma tela, sem esqueleto e com a rolagem', async ({ page, simular }) => {
    await simular.abrir('#/inicio', TUDO, dadosDemo);
    await parado(page);
    const y = await page.evaluate(() => { document.querySelector('#app > .tela').marca = 'a-mesma'; window.scrollTo({ top: 90, behavior: 'instant' }); return scrollY; });
    expect(y).toBeGreaterThan(50);
    await barra(page, 'Agenda').click();
    await expect(page).toHaveURL(/#\/agenda/);
    await parado(page);
    const naHora = await page.evaluate(async () => {
        [...document.querySelectorAll('.barra-abas a')].find((a) => a.getAttribute('href') === '#/inicio').click();
        await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
        const t = document.querySelector('#app > .tela');
        return { marca: t.marca, esqueletos: t.querySelectorAll('.esqueleto, [aria-busy="true"]').length, y: scrollY,
            entrando: t.getAnimations({ subtree: true }).filter((a) => a.animationName && a.playState === 'running' && a.effect.getTiming().iterations !== Infinity).length };
    });
    expect(naHora).toEqual({ marca: 'a-mesma', esqueletos: 0, y, entrando: 0 });
});

test('aba viva: o que mudou no banco aparece sozinho, sem sair do lugar', async ({ page, simular }) => {
    await simular.abrir('#/inicio', TUDO, dadosDemo);
    await parado(page);
    await barra(page, 'Agenda').click();
    await parado(page);
    simular.trocar({ mural_publicacao: dadosDemo.mural_publicacao.map((p) => ({ ...p, texto: 'Mudou enquanto você estava na Agenda' })) });
    const antes = await page.evaluate(async () => {
        [...document.querySelectorAll('.barra-abas a')].find((a) => a.getAttribute('href') === '#/inicio').click();
        await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
        window.scrollTo({ top: 60, behavior: 'instant' });
        const t = document.querySelector('#app > .tela'); t.marca = 'velha';
        return t.querySelector('main').textContent;
    });
    await expect.poll(() => page.evaluate(() => document.querySelector('#app > .tela').marca ?? 'nova')).toBe('nova');
    expect(await page.locator('#app > .tela main').textContent()).not.toBe(antes);
    expect(await page.locator('#app .esqueleto').count()).toBe(0);
    expect(await page.evaluate(() => scrollY)).toBe(60);
});

test('troca de aba não congela a tela: nada de View Transition e dois toques seguidos valem', async ({ page, simular }) => {
    await simular.abrir('#/escala', TUDO, dadosDemo);
    await parado(page);
    const r = await page.evaluate(async () => {
        let vts = 0;
        const original = document.startViewTransition?.bind(document);
        if (original) document.startViewTransition = (f) => { vts += 1; return original(f); };
        const ir = (h) => [...document.querySelectorAll('#app .subnav a')].find((a) => a.getAttribute('href') === h).click();
        const quadro = () => new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); });
        ir('#/repertorios'); await quadro();
        const traco = document.querySelector('.subnav a[aria-current="page"]').getAnimations({ subtree: true }).length;
        ir('#/equipe');
        for (let i = 0; i < 20 && !document.querySelector('.subnav a[aria-current="page"][href="#/equipe"]'); i += 1) await quadro();
        return { vts, traco, rota: location.hash, atual: document.querySelector('.subnav a[aria-current="page"]').getAttribute('href') };
    });
    expect(r).toEqual({ vts: 0, traco: 1, rota: '#/equipe', atual: '#/equipe' });
});

test('voltar arrastando: a tela anterior aparece por baixo e o topo e a barra não saem do lugar', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', TUDO, dadosDemo);
    await parado(page);
    await page.locator('a.capa-ministerio[href="#/escala"]').click();
    await expect(page).toHaveURL(/#\/escala/);
    await parado(page);
    const lugar = () => page.evaluate(() => ['.barra-abas', '.cabecalho'].map((s) => Math.round(document.querySelector(`#app ${s}`).getBoundingClientRect().left)));
    const parados = await lugar();
    const cdp = await page.context().newCDPSession(page);
    const toque = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 500 }] });
    await toque('touchStart', 6);
    for (const x of [20, 60, 120, 200, 240]) await toque('touchMove', x);
    const meio = await page.evaluate(() => {
        const x = (s) => Math.round(document.querySelector(s).getBoundingClientRect().left);
        return { main: x('#app > .tela > main'), embaixo: document.querySelectorAll('.tela-embaixo .capa-ministerio').length };
    });
    if (process.env.FOTOS) await page.screenshot({ path: '/tmp/med/arrastando.png' });
    expect(meio.main).toBeGreaterThan(180);
    expect(await lugar()).toEqual(parados);
    expect(meio.embaixo).toBeGreaterThan(0);
    await toque('touchEnd');
    await expect(page).toHaveURL(/#\/ministerios/);
    await expect(page.locator('.tela-embaixo')).toHaveCount(0);
    await expect(page.locator('#app > .tela a.capa-ministerio[href="#/escala"]')).toBeVisible();
    await expect(page.locator('html[data-arrastando]')).toHaveCount(0);
});

test('Montar já visto: aparece na hora, travado até o banco confirmar', async ({ page, simular }) => {
    await simular.abrir('#/montar', TUDO, dadosDemo);
    await parado(page);
    await page.evaluate(() => { location.hash = '#/escala'; });
    await parado(page);
    await page.route('https://*.supabase.co/**', async (r) => { await new Promise((s) => { setTimeout(s, 500); }); await r.fallback(); });
    await page.evaluate(() => { location.hash = '#/montar'; });
    const area = page.locator('.montar-area');
    await expect(area).toHaveAttribute('inert', '');
    expect(await page.locator('#app .esqueleto').count()).toBe(0);
    await expect(area).not.toHaveAttribute('inert', '');
});
