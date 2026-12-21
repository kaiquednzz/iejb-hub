// Auditoria visual e de acessibilidade (L0): percorre as telas em 3 larguras
// e 2 temas, tira captura (auditoria-saida/) e mede o que dá para medir
// sem olho humano: rolagem lateral, alvos de toque < 44 px, botões sem nome,
// foco visível por teclado, violações do axe e tela em erro ou presa no
// esqueleto (tela em erro tem pouco botão e passaria nas outras medidas sem
// ter sido auditada de verdade).
//   npm run auditoria            (ou: npx playwright test auditoria)
// Falha quando passa dos limites de LIMITES; as capturas são para olhar.
import { test, expect, umaConta } from './simulador.js';
import { dadosDemo, COLECAO_VISTA } from './dados-demo.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
// Fora de test-results: o Playwright limpa aquela pasta a cada execução e as
// capturas das primeiras rotas sumiam antes de alguém olhar (ignorada no git)
const SAIDA = 'auditoria-saida';
const conta = umaConta({ nome: 'Ana Martins', apelido: 'Ana', admin: true, louvor: true, lider: true, midia: true, liderMidia: true, cargos: ['tesouraria', 'comunicacao', 've_financeiro'] });
const ROTAS = ['inicio', 'agenda', 'escala', 'repertorios', 'montar', 'equipe', 'pessoas', 'ministerios', 'voce', 'oracao', 'conquistas', 'igreja', 'eventos', 'financeiro', 'midia/escala', 'midia/montar', 'midia/equipe', 'caderno', 'privacidade', 'termos', 'ministerio/min-louvor', 'pessoa/p-lucas'];
const TELAS = [['celular', 390, 844, 'claro'], ['celular-escuro', 390, 844, 'escuro'], ['tablet', 820, 1180, 'claro'], ['computador', 1440, 900, 'claro'], ['computador-escuro', 1440, 900, 'escuro']];
// Alvos pequenos tolerados por tela. Baixar com o tempo. Hoje sobram dois que
// têm 44 px de toque por fora do desenho e a medida não enxerga: o interruptor
// de Você (o rótulo inteiro é o alvo) e o "?" da coleção (::after de 44 px).
const LIMITES = { pequenos: 2 };

const medir = () => {
    const visivel = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    // Link no meio de um texto corrido fica de fora (exceção da WCAG 2.5.8)
    const alvos = [...document.querySelectorAll('button,a[href],[role=button],[role=tab],input:not([type=hidden]),select,textarea,summary')].filter(visivel);
    const corrido = (e) => (e.matches('a') && getComputedStyle(e).display === 'inline') || e.matches('.caderno-aba, .caderno-fita'); // abas e fita do Caderno: ver alvos.css
    const pequenos = alvos.filter((e) => !corrido(e)).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; })
        .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0] || (e.textContent.trim().slice(0, 18))} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
    const semNome = alvos.filter((e) => e.getAttribute('aria-hidden') !== 'true').filter((e) => !e.matches('input,select,textarea') && !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.getAttribute('title') || e.textContent.trim() || e.querySelector('img[alt]:not([alt=""])')))
        .map((e) => e.outerHTML.slice(0, 80));
    const de = document.documentElement;
    // A tela tem que ter carregado: nada de aviso de erro nem esqueleto esperando
    const travada = [
        ...[...document.querySelectorAll('.estado.erro, .estado-vazio-titulo')].filter((e) => e.matches('.estado.erro') || /Não foi possível/.test(e.textContent))
            .map((e) => `erro: ${e.textContent.trim().slice(0, 60)}`),
        // aria-busy esquecido ligado, ou o esqueleto que ficou porque a tela quebrou no meio
        ...[...document.querySelectorAll('[aria-busy="true"], .esqueleto')].filter(visivel).map((e) => `esqueleto: ${e.tagName.toLowerCase()}.${String(e.className).replace(/ /g, '.')}`),
    ];
    return { rolagemLateral: de.scrollWidth - de.clientWidth, pequenos, semNome, travada, h1: document.querySelectorAll('h1').length };
};

for (const rota of ROTAS) for (const [tela, w, h, tema] of TELAS) {
    test(`auditoria ${rota} ${tela}`, async ({ page, simular }) => {
        await mkdir(SAIDA, { recursive: true });
        await page.setViewportSize({ width: w, height: h });
        await page.addInitScript(([t, vista]) => {
            localStorage.setItem('iejb-aparencia', t);
            localStorage.setItem('iejb-colecao-vista', vista);
        }, [tema, JSON.stringify(COLECAO_VISTA)]);
        await simular.abrir(`#/${rota}`, conta, dadosDemo);
        await page.clock.runFor(3500);
        await page.locator('#abertura').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
        await page.waitForTimeout(700);
        const id = `${rota.replace(/\//g, '_')}__${tela}`;
        await page.screenshot({ path: `${SAIDA}/${id}.png`, animations: 'disabled' });
        const m = await page.evaluate(medir);
        if (tela === 'celular' || tela === 'computador') {
            await page.evaluate(await readFile(AXE, 'utf8'));
            // Exceção: o axe conta como texto visível a inicial do avatar ("Escreva um aviso");
            // é decorativa e o nome está certo. (O Caderno fechado saiu daqui: o nome vem do conteúdo.)
            m.axe = await page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations
                .map((v) => ({ ...v, nodes: v.nodes.filter((n) => !(v.id === 'label-content-name-mismatch' && ['.mural-publicar'].includes(n.target[0]))) }))
                .filter((v) => v.nodes.length)
                .map((v) => ({ id: v.id, n: v.nodes.length, ex: v.nodes[0].target.join(' ').slice(0, 80) })));
            m.foco = [];
            for (let i = 0; i < 8; i++) {
                await page.keyboard.press('Tab');
                // O anel pode estar no próprio elemento ou num filho (ex.: o anel da bolha)
                m.foco.push(await page.evaluate(() => {
                    const e = document.activeElement; if (!e || e === document.body) return null;
                    const tem = (x) => { const s = getComputedStyle(x); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow !== 'none'); };
                    return { alvo: `${e.tagName}.${String(e.className).split(' ')[0]}`, anel: tem(e) || [...e.querySelectorAll('*')].some(tem) };
                }));
            }
        }
        await writeFile(`${SAIDA}/${id}.json`, JSON.stringify(m, null, 1));
        expect(m.travada, 'tela em erro ou presa no esqueleto').toEqual([]);
        expect(m.rolagemLateral, 'rolagem lateral').toBeLessThanOrEqual(0);
        expect(m.semNome, 'controles sem nome').toEqual([]);
        expect(m.pequenos.length, `alvos < 44px: ${m.pequenos.join('; ')}`).toBeLessThanOrEqual(LIMITES.pequenos);
        expect(m.axe ?? [], 'axe').toEqual([]);
        expect((m.foco ?? []).filter((f) => f && !f.anel), 'foco sem anel').toEqual([]);
    });
}
