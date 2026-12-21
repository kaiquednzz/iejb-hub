import { test, expect, umaConta } from './simulador.js';
import { dadosDemo, COLECAO_VISTA } from './dados-demo.js';

test('os círculos de eventos abrem as histórias: avança, volta, fecha e leva aos detalhes (I3)', async ({ page, simular }) => {
    await page.addInitScript((vista) => localStorage.setItem('iejb-colecao-vista', vista), JSON.stringify(COLECAO_VISTA)); // sem a revelação por cima
    await simular.abrir('#/inicio', umaConta({ nome: 'Ana Martins', apelido: 'Ana' }), dadosDemo);
    await page.getByRole('button', { name: /Encontro de Famílias/ }).first().click();
    const historia = page.getByRole('dialog', { name: /Evento 1 de/ });
    await expect(historia).toBeVisible();
    await page.screenshot({ path: 'test-results/historia.png' });
    await historia.getByRole('button', { name: 'Próximo evento' }).click();
    await expect(page.getByRole('dialog', { name: /Evento 2 de/ })).toBeVisible();
    await page.getByRole('button', { name: 'Evento anterior' }).click();
    await expect(page.getByRole('dialog', { name: /Evento 1 de/ })).toBeVisible();
    await page.getByRole('button', { name: 'Ver detalhes' }).click();
    await expect(page.getByRole('dialog', { name: /Evento/ })).toHaveCount(0);
    await expect(page.getByText('Ver no site e compartilhar')).toBeVisible();
    await page.keyboard.press('Escape');
    // Esc fecha
    await page.getByRole('button', { name: /Encontro de Famílias/ }).first().click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.historia')).toHaveCount(0);
});
