import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
    testDir: 'C:/Users/kaique.andrade/Documents/Projetos/iejb-hub/.claude/worktrees/front-camadas/app/testes',
    testMatch: /tmp-capas\.spec\.js/, timeout: 60_000, workers: 1, reporter: 'line',
    use: { ...devices['iPhone 13'], browserName: 'chromium', baseURL: 'http://localhost:5174', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', headless: true },
});
