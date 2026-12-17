// Janela ao vivo: abre o app (servidor de desenvolvimento, recarrega sozinho a cada
// edição) num Chrome visível, com dados de demonstração. Para ver o trabalho em tempo
// real e navegar de verdade:   npm run ao-vivo      (feche a janela para encerrar)
import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './testes',
    testMatch: /ao-vivo\.spec\.js/,
    timeout: 0,
    workers: 1,
    reporter: 'line',
    use: {
        baseURL: 'http://localhost:5174',
        locale: 'pt-BR',
        timezoneId: 'America/Sao_Paulo',
        headless: false,
        viewport: null, // a janela redimensiona de verdade: dá para ver celular, tablet e computador
        launchOptions: { args: ['--window-size=1360,920', '--window-position=40,30'] },
    },
    webServer: { command: 'npx vite --port 5174 --strictPort', url: 'http://localhost:5174', reuseExistingServer: true, timeout: 60_000 },
});
