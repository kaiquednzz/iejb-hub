// Ver o app funcionando enquanto ele é editado (playwright.aovivo.config.js).
import { test, umaConta } from './simulador.js';
import { dadosDemo } from './dados-demo.js';

test('app ao vivo', async ({ page, simular }) => {
    const conta = umaConta({ nome: 'Ana Martins', apelido: 'Ana', admin: true, louvor: true, lider: true, midia: true, liderMidia: true, cargos: ['tesouraria', 'comunicacao', 've_financeiro'] });
    await simular.abrir(process.env.ROTA ?? '#/inicio', conta, dadosDemo);
    await new Promise((resolver) => page.on('close', resolver)); // fica aberta até a janela ser fechada
});
