// Testes de fumaça: cada um abre uma tela como uma pessoa de verdade usaria
// e confere o essencial. Supabase simulado (simulador.js).
import { test, expect, umaConta, MINISTERIOS, LOUVOR, KIDS, MIDIA } from './simulador.js';

// Nenhuma tela pode estourar erro no console
test.beforeEach(async ({ page }, info) => {
    info.erros = [];
    page.on('pageerror', (e) => info.erros.push(e.message));
});
test.afterEach(async ({ page }, info) => {
    expect(info.erros, 'erros de JavaScript na tela').toEqual([]);
    // "null", "false" ou "undefined" escritos na tela = condição sem filtro
    const texto = await page.locator('body').innerText();
    expect(texto, 'valor vazio vazou para a tela').not.toMatch(/\b(null|false|undefined)\b/);
});

const PUBLICACAO = {
    id: 'pub-1', tipo: 'aviso', titulo: 'Cantata de Natal', texto: 'Dia 20, às 18h.', referencia: null, fotos: [],
    fixado_ate: '2026-12-20', criado_em: '2026-11-22T12:00:00Z', criado_por: 'p-com',
    autor: { nome: 'Bia Lima', apelido: 'Bia', foto: null }, mural_reacao: [],
};
const PASTORES = [
    { id: 'pr-1', nome: 'Rodrigo Alves', apelido: 'Pr. Rodrigo', foto: null },
    { id: 'pr-2', nome: 'Marcos Lima', apelido: 'Pr. Marcos', foto: null },
];

test('membro sem área: Início abre no mural, sem cartão de escala', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [PUBLICACAO] });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Boa tarde, Ana/);
    await expect(page.locator('.mural-cartao')).toContainText('Cantata de Natal');
    await expect(page.locator('.inicio-compromisso')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Escreva um aviso/ })).toHaveCount(0); // membro não publica
});

test('reagir com Amém grava a reação', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [PUBLICACAO] });
    const amem = page.locator('.reacao-amem');
    await amem.click();
    await expect(amem).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => simular.chamadas.find((c) => c.tabela?.startsWith('mural_reacao'))?.corpo)
        .toMatchObject({ publicacao_id: 'pub-1', tipo: 'amem' });
});

test('Comunicação publica um aviso no mural', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ cargos: ['comunicacao'] }), { rpc: { publicar_no_mural: 'novo' } });
    await page.getByRole('button', { name: /Escreva um aviso/ }).click();
    await page.getByLabel('Título').fill('Mutirão de limpeza');
    await page.locator('.mural-form button[type=submit]').click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'publicar_no_mural')?.args)
        .toMatchObject({ p_tipo: 'aviso', p_titulo: 'Mutirão de limpeza', p_avisar: false });
});

test('Comunicação publica fotos com texto, sem escolher o tipo (D154)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ cargos: ['comunicacao'] }), { rpc: { publicar_no_mural: 'novo' } });
    await page.getByRole('button', { name: /Escreva um aviso/ }).click();
    await page.locator('#mural-escolher-fotos').setInputFiles(['public/icone-192.png', 'public/icone-512.png']);
    await expect(page.locator('.mural-escolhida')).toHaveCount(2);
    await page.getByLabel('Legenda (opcional)').fill('Que culto!');
    await page.locator('.mural-form button[type=submit]').click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'publicar_no_mural')?.args)
        .toMatchObject({ p_tipo: 'fotos', p_titulo: null, p_texto: 'Que culto!', p_referencia: null, p_fotos: [expect.stringMatching(/^[0-9a-f-]{36}.(webp|jpg)$/), expect.any(String)] });
});

test('Enquadrar a foto antes de publicar: formato 16:9 corta a foto (D163)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ cargos: ['comunicacao'] }), { rpc: { publicar_no_mural: 'novo' } });
    await page.getByRole('button', { name: /Escreva um aviso/ }).click();
    await page.locator('#mural-escolher-fotos').setInputFiles('public/icone-192.png'); // quadrada
    await page.getByRole('button', { name: 'Enquadrar a foto 1' }).click();
    await page.getByRole('radio', { name: '16:9' }).click();
    await page.getByRole('button', { name: 'Usar foto' }).click();
    // A prévia já é o recorte: deitada, 16:9
    await expect.poll(() => page.locator('.mural-escolhida img').evaluate((img) => img.complete && img.naturalWidth / img.naturalHeight)).toBeCloseTo(16 / 9, 1);
    await page.locator('.mural-form button[type=submit]').click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'publicar_no_mural')?.args?.p_tipo).toBe('fotos');
});

test('quem publica edita o texto do aviso', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ cargos: ['comunicacao'] }), { mural_publicacao: [PUBLICACAO] });
    await page.getByRole('button', { name: 'Opções da publicação' }).click();
    await page.getByRole('button', { name: 'Editar o texto' }).click();
    await page.getByLabel('Título').fill('Cantata de Natal: mudou o horário');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.tabela?.startsWith('mural_publicacao') && c.metodo === 'PATCH')?.corpo)
        .toMatchObject({ titulo: 'Cantata de Natal: mudou o horário', texto: 'Dia 20, às 18h.' });
});

test('oração fica no cabeçalho, ao lado do avatar', async ({ page, simular }) => {
    await simular.abrir('#/agenda', umaConta(), { rpc: { pastores_da_igreja: PASTORES } });
    await page.getByRole('link', { name: 'Pedidos de oração' }).click();
    await expect(page).toHaveURL(/#\/oracao$/);
    await expect(page.locator('.cabecalho-oracao')).toHaveCount(0); // na própria tela, some
});

test('pastor com pedido esperando vê o pontinho', async ({ page, simular }) => {
    const pedido = { id: 'o-1', texto: 'Oi.', anonimo: false, autor_nome: 'Ana', autor_apelido: null, autor_foto: null,
        criado_em: '2026-11-23T12:00:00Z', orado_em: null, orado_por_nome: null };
    await simular.abrir('#/agenda', umaConta({ titulo: 'pastor' }), { rpc: { pedidos_de_oracao_para_mim: [pedido] } });
    await expect(page.locator('.cabecalho-oracao')).toHaveClass(/tem-pedido/);
    await expect(page.locator('.cabecalho-oracao')).toHaveAttribute('aria-label', 'Pedidos de oração: 1 esperando');
});

test('membro compartilha uma foto depois do culto', async ({ page, simular }) => {
    const espaco = { pode: true, volta_em: '2026-11-29', culto_recente: 'Culto da Família' };
    await simular.abrir('#/inicio', umaConta(), { rpc: { posso_compartilhar: [espaco], compartilhar_no_mural: 'novo' } });
    await page.getByRole('button', { name: /Foi no Culto da Família\?/ }).click();
    await expect(page.locator('#mural-texto')).toHaveAttribute('maxlength', '280');
    await page.locator('#mural-escolher-fotos').setInputFiles('public/icone-192.png');
    // Com foto, o texto vira legenda: até 140, e a referência some
    await expect(page.locator('#mural-texto')).toHaveAttribute('maxlength', '140');
    await expect(page.getByLabel('Referência (opcional)')).toBeHidden();
    await page.getByLabel('Legenda (opcional)').fill('Que culto!');
    await page.locator('form').getByRole('button', { name: 'Compartilhar' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'compartilhar_no_mural')?.args)
        .toMatchObject({ p_tipo: 'fotos', p_texto: 'Que culto!', p_referencia: null, p_foto: expect.stringMatching(/^membros\/p-eu\/[0-9a-f-]{36}\.(webp|jpg)$/) });
    // Subiu a foto e a miniatura, na pasta da própria pessoa
    expect(simular.chamadas.filter((c) => c.storage?.includes('/object/mural/membros/p-eu/')).length).toBe(2);
});

test('membro compartilha uma palavra, sem culto recente', async ({ page, simular }) => {
    const espaco = { pode: true, volta_em: '2026-11-29', culto_recente: null };
    await simular.abrir('#/inicio', umaConta(), { rpc: { posso_compartilhar: [espaco], compartilhar_no_mural: 'novo' } });
    await expect(page.getByRole('button', { name: /Foi no/ })).toHaveCount(0);
    await page.locator('.mural-publicar').click();
    await expect(page.getByRole('tab')).toHaveCount(0); // sem escolher o tipo antes (D154)
    await page.getByLabel('Texto', { exact: true }).fill('O Senhor é o meu pastor; nada me faltará.');
    await page.getByLabel('Referência (opcional)').fill('Salmo 23:1');
    await page.locator('form').getByRole('button', { name: 'Compartilhar' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'compartilhar_no_mural')?.args)
        .toMatchObject({ p_tipo: 'palavra', p_texto: 'O Senhor é o meu pastor; nada me faltará.', p_referencia: 'Salmo 23:1', p_foto: null });
    expect(simular.chamadas.filter((c) => c.storage).length).toBe(0);
});

test('quem já compartilhou na semana não vê convite nem botão', async ({ page, simular }) => {
    const espaco = { pode: false, volta_em: '2026-11-29', culto_recente: 'Culto da Família' };
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [PUBLICACAO], rpc: { posso_compartilhar: [espaco] } });
    await expect(page.locator('.mural-cartao')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /Foi no/ })).toHaveCount(0);
    await expect(page.locator('.mural-publicar')).toHaveCount(0);
});

test('o autor da foto só edita a legenda e apaga', async ({ page, simular }) => {
    const minha = { ...PUBLICACAO, id: 'pub-m', tipo: 'fotos', titulo: null, texto: 'Que culto!', fixado_ate: null,
        fotos: ['membros/p-eu/44444444-4444-4444-4444-444444444444.webp'], de_membro: true, guardar: false,
        criado_por: 'p-eu', culto: { nome: 'Culto da Família' }, autor: { nome: 'Ana Souza', apelido: null, foto: null } };
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [minha, PUBLICACAO] });
    await expect(page.locator('#mural-pub-m .mural-chapeu')).toHaveText('Culto da Família');
    await expect(page.getByRole('button', { name: 'Opções da publicação' })).toHaveCount(1); // só na dela
    await page.getByRole('button', { name: 'Opções da publicação' }).click();
    await expect(page.getByRole('button', { name: 'Fixar no topo' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Editar a legenda' }).click();
    await page.getByLabel('Legenda (opcional)').fill('Que culto abençoado!');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.metodo === 'PATCH')?.corpo).toEqual({ texto: 'Que culto abençoado!' });
});

test('mostra quem reagiu', async ({ page, simular }) => {
    const comReacoes = { ...PUBLICACAO, mural_reacao: [
        { pessoa_id: 'a', tipo: 'amem', pessoa: { nome: 'Bia Lima', apelido: 'Bia', foto: null } },
        { pessoa_id: 'b', tipo: 'coracao', pessoa: { nome: 'João Pedro', apelido: null, foto: null } },
        { pessoa_id: 'a', tipo: 'coracao', pessoa: { nome: 'Bia Lima', apelido: 'Bia', foto: null } },
        { pessoa_id: 'c', tipo: 'amem', pessoa: { nome: 'Carla Dias', apelido: null, foto: null } },
    ] };
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [comReacoes] });
    await expect(page.locator('.mural-quem-texto')).toHaveText('Bia, João e mais 1');
    await page.locator('.mural-amem, .reacao-amem').first().click(); // eu dou Amém: viro o primeiro
    await expect(page.locator('.mural-quem-texto')).toHaveText('Você, Bia e mais 2');
    await page.locator('.mural-quem').click();
    await expect(page.locator('.reagiram-grupo')).toHaveCount(2);
    await expect(page.locator('.reagiram-grupo').first()).toContainText('Carla');
});

test('primeira vez: boas-vindas e tour, uma vez só', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), {}, { primeiraVez: true });
    await page.getByRole('button', { name: 'Começar' }).click();
    const proximo = page.locator('.tour-proximo');
    await expect(page.locator('.tour-titulo')).toHaveText('Início');
    while (await proximo.textContent() !== 'Entendi') await proximo.click();
    await proximo.click();
    await expect(page.locator('dialog.tour')).toHaveCount(0);
    await expect(page.locator('dialog')).toHaveCount(0); // nada de pergunta extra no fim
    await page.reload();
    await expect(page.getByRole('button', { name: 'Começar' })).toHaveCount(0);
});

test('o balão do tour nunca sai da tela, nem rolando', async ({ page, simular }) => {
    const longo = { ...PUBLICACAO, texto: 'Texto comprido. '.repeat(60) };
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [longo, { ...PUBLICACAO, id: 'pub-2' }] }, { primeiraVez: true });
    await page.getByRole('button', { name: 'Começar' }).click();
    await page.locator('.tour-proximo').click();
    await expect(page.locator('.tour-titulo')).toHaveText('Mural');
    await page.waitForTimeout(700);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(300);
    const caixa = await page.locator('.tour-balao').boundingBox();
    const tela = page.viewportSize();
    expect(caixa.y).toBeGreaterThanOrEqual(0);
    expect(caixa.y + caixa.height).toBeLessThanOrEqual(tela.height);
});

test('aniversário se põe em Você', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta());
    await page.getByRole('button', { name: /Aniversário/ }).click();
    await page.locator('#aniv-dia').selectOption('15');
    await page.locator('#aniv-mes').selectOption('3');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'definir_meu_aniversario')?.args).toEqual({ p_dia: 15, p_mes: 3 });
    await expect(page.getByRole('button', { name: /Aniversário/ })).toContainText('15 de março');
});

test('pedir oração escolhendo o pastor, sem nome', async ({ page, simular }) => {
    await simular.abrir('#/oracao', umaConta(), { rpc: { pastores_da_igreja: PASTORES, pedir_oracao: 'novo' } });
    await page.getByRole('button', { name: /Pr\. Rodrigo/ }).click();
    await page.getByLabel('Seu pedido').fill('Pela minha família.');
    await page.getByRole('switch', { name: /Não mostrar meu nome/ }).click();
    await page.getByRole('button', { name: 'Mandar pedido' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'pedir_oracao')?.args)
        .toEqual({ p_texto: 'Pela minha família.', p_pastores: ['pr-1'], p_anonimo: true });
});

test('com um pastor só, ele já vem escolhido', async ({ page, simular }) => {
    await simular.abrir('#/oracao', umaConta(), { rpc: { pastores_da_igreja: PASTORES.slice(0, 1), pedir_oracao: 'novo' } });
    await expect(page.getByRole('button', { name: /Pr\. Rodrigo/ })).toHaveAttribute('aria-pressed', 'true');
});

test('pastor vê o pedido sem nome e marca que orou', async ({ page, simular }) => {
    const pedido = { id: 'o-1', texto: 'Pelo emprego.', anonimo: true, autor_nome: null, autor_apelido: null, autor_foto: null,
        criado_em: '2026-11-23T12:00:00Z', orado_em: null, orado_por_nome: null };
    await simular.abrir('#/oracao', umaConta({ titulo: 'pastor' }), { rpc: { pedidos_de_oracao_para_mim: [pedido], pastores_da_igreja: [] } });
    await expect(page.locator('.oracao-quem-nome')).toHaveText('Sem nome');
    await page.getByRole('button', { name: 'Orei por você' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'marcar_orei')?.args).toEqual({ p_pedido: 'o-1' });
});

test('admin abre o QR de convite', async ({ page, simular }) => {
    await simular.abrir('#/pessoas', umaConta({ admin: true }), { pessoa: [] });
    await page.getByRole('button', { name: 'Convidar com QR' }).click();
    await expect(page.getByRole('img', { name: /QR code do convite/ })).toBeVisible();
    await expect(page.locator('.convite-link')).toContainText('?convite=1');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.convite')).toHaveCount(0);
});

test('aniversário de amanhã aparece no Início', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), {
        pessoa: [{ id: 'p-2', nome: 'João Pedro', apelido: null, foto: null, aniversario_dia: 24, aniversario_mes: 11 }],
    });
    // Vira um destaque em círculo no topo (D111); tocar abre a folha com o nome
    const destaque = page.getByRole('button', { name: 'Amanhã é aniversário de João' });
    await expect(destaque).toContainText('João');
    await destaque.click();
    await expect(page.locator('.folha .aniversario-faixa')).toContainText('Amanhã é aniversário de João!');
});

test('as quatro abas abrem, cada uma com um só título principal', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ louvor: true }));
    for (const [aba, rota] of [['Agenda', '#/agenda'], ['Ministérios', '#/ministerios'], ['Você', '#/voce'], ['Início', '#/inicio']]) {
        await page.locator('.barra-abas').getByRole('link', { name: aba }).click();
        await expect(page).toHaveURL(new RegExp(`${rota}$`));
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('.barra-abas [aria-current="page"]')).toContainText(aba);
    }
});

test('botões de WhatsApp são só o logo, com nome para leitor de tela', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [PUBLICACAO] });
    const whats = page.locator('.mural-whats');
    await expect(whats).toHaveAttribute('aria-label', 'Mandar no WhatsApp');
    await expect(whats).toHaveText('');
});

// --- Cadastro da igreja toda (D71) ------------------------------------------
const PESSOAS = [
    { id: 'p-1', nome: 'Gabi Rocha', apelido: 'Gabi', instrumentos: ['Voz'], ativa: true, foto: null, titulo: 'membro',
        membro_ministerio: [{ ministerio_id: LOUVOR, e_lider: false, ativo: true }], cargo_pessoa: [], conta: null },
    { id: 'p-2', nome: 'Bia Lima', apelido: 'Tia Bia', instrumentos: [], ativa: true, foto: null, titulo: 'diaconisa',
        membro_ministerio: [{ ministerio_id: KIDS, e_lider: true, ativo: true }], cargo_pessoa: [], conta: null },
    { id: 'p-3', nome: 'Seu Antônio', apelido: null, instrumentos: [], ativa: true, foto: null, titulo: 'presbitero',
        membro_ministerio: [], cargo_pessoa: [], conta: null },
];

test('Louvor mostra só quem é do Louvor; Pessoas mostra a igreja toda', async ({ page, simular }) => {
    await simular.abrir('#/equipe', umaConta({ admin: true, louvor: true, lider: true }), { pessoa: PESSOAS, ministerio: MINISTERIOS });
    await page.getByRole('tab', { name: 'Pessoas' }).click();
    await expect(page.locator('.linha-pessoa, .mural-pessoa, .lista-linhas li')).toHaveCount(1);
    await page.goto('/#/pessoas');
    await page.getByRole('tab', { name: 'Cadastro' }).click();
    await expect(page.locator('.lista-linhas li')).toHaveCount(3);
    await expect(page.locator('.lista-linhas')).toContainText('Diaconisa · Kids');
    await page.getByRole('button', { name: 'Kids', exact: true }).click();
    await expect(page.locator('.lista-linhas li')).toHaveCount(1);
    await page.getByRole('button', { name: 'Sem área' }).click();
    await expect(page.locator('.lista-linhas')).toContainText('Seu Antônio');
});

test('admin cadastra presbítero no Kids, com Gmail de convite', async ({ page, simular }) => {
    await simular.abrir('#/pessoas', umaConta({ admin: true }), {
        pessoa: PESSOAS, ministerio: MINISTERIOS, rpc: { cadastrar_pessoa: 'p-novo', definir_email_de_convite: 'esperando' },
    });
    await page.getByRole('tab', { name: 'Cadastro' }).click();
    await page.getByRole('button', { name: 'Cadastrar pessoa' }).click();
    await page.getByLabel('Nome completo').fill('João Batista');
    await page.getByLabel('Título na igreja').selectOption('presbitero');
    await page.getByRole('checkbox', { name: 'Kids' }).check();
    await expect(page.getByText('O que toca ou canta no Louvor')).toBeHidden(); // instrumento é coisa do Louvor
    await page.getByLabel('Gmail para entrar').fill('Joao.Batista@gmail.com');
    await page.getByRole('button', { name: 'Cadastrar', exact: true }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'cadastrar_pessoa')?.args)
        .toMatchObject({ p_nome: 'João Batista', p_titulo: 'presbitero', p_ministerios: [KIDS] });
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'definir_email_de_convite')?.args)
        .toEqual({ p_pessoa: 'p-novo', p_email: 'joao.batista@gmail.com' });
});

test('primeiro acesso oferece os ministérios que existem e o título', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ estado: 'pendente', apresentou: false }), {
        rpc: { ministerios_para_escolher: MINISTERIOS.map(({ id, nome }) => ({ id, nome })), apresentar_me: null },
    });
    await page.getByLabel('Como quer ser chamado?').fill('Maria');
    await page.getByLabel('Tem algum cargo na igreja?').selectOption('diaconisa');
    await page.getByRole('button', { name: 'Kids', exact: true }).click();
    await expect(page.getByRole('group', { name: 'Toca ou canta o quê?' })).toBeHidden();
    await page.getByRole('button', { name: 'Pedir acesso' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'apresentar_me')?.args)
        .toMatchObject({ p_nome: 'Maria', p_titulo: 'diaconisa', p_ministerios: [KIDS], p_cargos: [], p_instrumentos: [] });
});

test('Ministérios mostra o Kids e a página dele lista quem serve', async ({ page, simular }) => {
    const kids = { id: KIDS, nome: 'Kids', ativo: true, membro_ministerio: [
        { e_lider: true, ativo: true, pessoa: { id: 'p-2', nome: 'Bia Lima', apelido: 'Tia Bia', foto: null, titulo: 'diaconisa', ativa: true } },
        { e_lider: false, ativo: true, pessoa: { id: 'p-4', nome: 'Carla Dias', apelido: null, foto: null, titulo: 'membro', ativa: true } },
    ] };
    await simular.abrir('#/ministerios', umaConta(), { ministerio: [kids] });
    await page.getByRole('link', { name: /Kids/ }).click();
    await expect(page).toHaveURL(new RegExp(`#/ministerio/${KIDS}$`));
    await expect(page.locator('h1')).toHaveText('Kids');
    await expect(page.locator('.mural').first()).toContainText('Tia Bia');
    await expect(page.locator('.mural').nth(1)).toContainText('Carla');
    await expect(page.locator('.barra-abas [aria-current="page"]')).toContainText('Ministérios');
});

test('pastor sem "vê o caixa" não vê o Financeiro', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta({ titulo: 'pastor' }), {});
    await expect(page.getByRole('link', { name: /Financeiro/ })).toHaveCount(0);
    await expect(page.locator('.carteirinha, body')).toBeTruthy();
});

test('quem tem "vê o caixa" vê o Financeiro', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta({ cargos: ['ve_financeiro'] }), {});
    await expect(page.getByRole('link', { name: /Financeiro/ })).toHaveCount(1);
});


// --- Cultos da igreja e eventos do site (D73) --------------------------------
const culto = (id, nome, data, horario, escalado = false) => ({
    id, nome, rotulo: null, data, horario, estado: 'ativo',
    escala: escalado ? [{ estado: 'publicada', escala_item: [{ pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], saiu_em: null,
        pessoa: { nome: 'Ana Souza', apelido: null, foto: null } }] }] : [],
    repertorio_item: [],
});
const evento = (titulo, data, horario, extra = {}) => ({
    titulo, destaque: null, categoria: 'Culto especial', descricao: 'Venha!', data, data_fim: null, horario,
    local_nome: null, local_cidade: null, link_inscricao: null, imagem: null, ...extra,
});

test('Agenda: evento no horário de um culto aparece uma vez só, com o nome do evento', async ({ page, simular }) => {
    await simular.abrir('#/agenda', umaConta(), {
        culto: [culto('c1', 'Culto da Família', '2026-11-29', '18:00:00'), culto('c2', 'Culto de Oração', '2026-12-01', '19:30:00')],
        rpc: { eventos_do_site: [
            evento('Cantata de Natal', '2026-11-29', '18:00:00'),
            evento('Grudão', '2026-11-29', '18:00:00', { local_nome: 'Chácara', local_cidade: 'Pirapora' }), // fora da igreja: é outro encontro
        ] },
    });
    const linhas = page.locator('.agenda-mes .item-lista');
    await expect(linhas).toHaveCount(3);
    await expect(page.getByText('Culto da Família')).toHaveCount(0);
    await page.getByRole('button', { name: /Cantata de Natal/ }).click();
    await expect(page.locator('.folha')).toContainText('Venha!');
});

test('Início: o próximo culto leva o nome do evento e o "Vem aí" não repete', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), {
        culto: [culto('c1', 'Culto da Família', '2026-11-29', '18:00:00')],
        rpc: { eventos_do_site: [evento('Cantata de Natal', '2026-11-29', '18:00:00'), evento('Confraternização', '2026-11-28', '19:00:00', { local_nome: 'Sítio', local_cidade: 'Araçariguama' })] },
    });
    await expect(page.locator('.compromisso-titulo')).toHaveText('Cantata de Natal');
    await expect(page.locator('.bolhas')).toContainText('Confraternização');
    await expect(page.locator('.bolhas')).not.toContainText('Cantata de Natal');
});

test('Início: quem toca amanhã vê o próprio compromisso, sem capa, mesmo com outro culto antes (D175)', async ({ page, simular }) => {
    // Hoje é segunda 23/11 às 15h; a EBD de terça cedo vem antes do culto em que a pessoa toca
    await simular.abrir('#/inicio', umaConta({ louvor: true }), {
        culto: [culto('c0', 'EBD', '2026-11-24', '09:00:00'), culto('c1', 'Culto de Oração', '2026-11-24', '19:30:00', true)],
    });
    await expect(page.locator('.inicio-compromisso.meu .compromisso-titulo')).toHaveText('Culto de Oração');
    await expect(page.locator('.inicio-dia, .inicio-depois')).toHaveCount(0);
});

test('Início: quem está escalado vê "Seu compromisso" ao lado do próximo culto', async ({ page, simular }) => {
    // Hoje é segunda 23/11 às 15h. A EBD (domingo 9h) é o próximo culto da igreja;
    // a pessoa toca no culto das 18h, que vem depois
    await simular.abrir('#/inicio', umaConta({ louvor: true }), {
        culto: [culto('c0', 'EBD', '2026-11-29', '09:00:00'), culto('c1', 'Culto da Família', '2026-11-29', '18:00:00', true)],
    });
    // Uma linha só, baixinha: o quadradinho do culto e a faixa do compromisso
    const meu = page.getByRole('link', { name: /Seu compromisso/ });
    await expect(meu.locator('.compromisso-titulo')).toHaveText('Culto da Família');
    await expect(meu.locator('.compromisso-chip')).toContainText('Violão');   // o que ela toca
    await expect(meu).toHaveAttribute('href', '#/culto/c1');                  // leva direto ao culto
    expect((await page.locator('.inicio-destaque').boundingBox()).height).toBeLessThan(100);
    // O quadradinho mostra o dia e a hora; tocar abre o nome e o link da Agenda
    const quadradinho = page.getByRole('button', { name: /Próximo .*EBD/ });
    await expect(quadradinho).toContainText('9h');
    await expect(page.getByRole('link', { name: 'Ver agenda' })).toBeHidden();
    await quadradinho.click();
    await expect(quadradinho).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.quadradinho-detalhes .compromisso-titulo')).toHaveText('EBD');
    await expect(page.getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '#/agenda');
});

test('Início: quem não está escalado vê só o cartão do culto', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), {
        culto: [culto('c0', 'EBD', '2026-11-29', '09:00:00'), culto('c1', 'Culto da Família', '2026-11-29', '18:00:00')],
    });
    await expect(page.locator('.inicio-destaque .inicio-compromisso')).toHaveCount(1);
    await expect(page.locator('.compromisso-titulo')).toHaveText('EBD');
    await expect(page.getByText('Seu compromisso')).toHaveCount(0);
});

const CONQUISTAS = {
    total: 180, mes: 55, em_ministerio: false,
    extrato: [
        { motivo: 'servir', dia: '2026-11-22', pontos: 10, descricao: 'Serviu no Culto da Família, 22/11' },
        { motivo: 'servir', dia: '2026-11-15', pontos: 0, descricao: 'Serviu no Culto da Família, 15/11 (já conta nos 40 do mês)' },
        { motivo: 'acesso', dia: '2026-11-14', pontos: 1, descricao: 'Entrou no app' },
    ],
};
const RANKING = [
    { posicao: 1, pessoa_id: 'p-a', nome: 'Bia Lima', apelido: 'Bia', foto: null, pontos: 90, eu: false },
    { posicao: 2, pessoa_id: 'p-b', nome: 'João Pedro', apelido: null, foto: null, pontos: 70, eu: false },
    { posicao: 12, pessoa_id: 'p-eu', nome: 'Ana Souza', apelido: null, foto: null, pontos: 55, eu: true },
];

test('Conquistas: nível, ranking do mês com a minha posição e extrato (D156)', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta(), { rpc: { minhas_conquistas: CONQUISTAS, ranking_do_mes: RANKING } });
    await page.getByRole('link', { name: /Conquistas/ }).click();
    await expect(page).toHaveURL(/#\/conquistas$/);
    await expect(page.locator('.conquistas-nome')).toHaveText('Brasa');           // 180: entre 120 e 250
    await expect(page.locator('.conquistas-falta')).toHaveText('Faltam 70 pontos para Chama');
    await expect(page.locator('.conquistas-mes')).toHaveText('Este mês: 55 pontos');
    await expect(page.locator('.conquistas-aviso')).toContainText('não está em nenhum ministério');
    await expect(page.locator('.ranking-linha')).toHaveCount(3);
    await expect(page.locator('.ranking-linha.eu')).toContainText('12º');           // fora do top 10, depois do "…"
    await expect(page.locator('.ranking-linha.eu .ranking-nome')).toHaveText('Você');
    await expect(page.locator('.extrato-linha')).toHaveCount(3);
    await expect(page.locator('.extrato-pontos.zero')).toHaveText('0');
    await expect(page.getByRole('link', { name: 'Voltar para Você' })).toBeVisible();
});

// A coleção de selos (D174): Servir em Chama, Palavra em Faísca, um secreto achado
const COLECAO = {
    oculto: false, eu: true, fundador_aberto: false,
    escolha: { card: 'iejb', destaque: ['servir'] },
    cards: ['iejb'],
    selos: [
        { id: 'servir', tipo: 'fases', pisos: [1, 10, 50, 100], fase: 3, valor: 64, presente: false },
        { id: 'constancia', tipo: 'fases', pisos: [4, 12, 26, 52], fase: 0, valor: 2, presente: false },
        { id: 'palavra', tipo: 'fases', pisos: [10, 50, 150, 250], fase: 1, valor: 12, presente: false },
        { id: 'mural', tipo: 'fases', pisos: [1, 10, 25, 52], fase: 0, valor: 0, presente: false },
        { id: 'ministerio', tipo: 'fases', pisos: [3, 12, 24, 48], fase: 0, valor: 1, presente: false },
        { id: 'casa', tipo: 'fases', pisos: [1, 12, 24, 36], fase: 1, valor: 4, presente: false },
        { id: 'fundador', tipo: 'unico', pisos: [1], fase: 0, valor: null, presente: false },
    ],
    secretos: [{ n: 1, tem: false, quantos: 2 }, { id: 'trinta-dias', tem: true, presente: false, quantos: 1 }, { n: 3, tem: false, quantos: 0 }],
    anos: [{ id: 'ano-2026', presente: false, quantos: 40 }],
    quantos: { 'servir:3': 21, 'servir:4': 3, 'trinta-dias:1': 1, 'ano-2026:1': 40 },
    quem: { servir: [{ id: 'p-bia', nome: 'Bia Lima', apelido: 'Bia', foto: null }] },
};
const jaViuColecao = () => localStorage.setItem('iejb-colecao-vista', JSON.stringify({ servir: 3, palavra: 1, casa: 1, 'trinta-dias': 1, 'ano-2026': 1 }));

test('Conquistas: a coleção mostra selos, fases, secretos e carteirinhas (D174)', async ({ page, simular }) => {
    await page.addInitScript(jaViuColecao);
    await simular.abrir('#/conquistas', umaConta(), { rpc: { minhas_conquistas: CONQUISTAS, ranking_do_mes: RANKING, colecao_da_pessoa: COLECAO,
        escolher_colecao: { card: 'iejb', destaque: ['servir', 'palavra'] } } });
    await expect(page.locator('.colecao-grade .colecao-item')).toHaveCount(6);
    await expect(page.locator('.colecao-contagem')).toHaveText('5 de 10'); // 3 selos + 1 secreto + 2026, de 6 + 3 + 1
    await expect(page.locator('.colecao-grade .insignia[data-fase="3"]')).toHaveCount(1);
    await expect(page.locator('.insignia[data-tipo="oculto"]')).toHaveCount(2);   // a regra dos secretos não aparece
    await expect(page.locator('.colecao')).toContainText('2 pessoas têm');
    await expect(page.locator('.card-mini')).toHaveCount(8);
    await expect(page.locator('.card-mini.travado')).toHaveCount(7);
    // Servir em Chama: rara, quantos têm, quanto falta para o Fogo
    await page.locator('.colecao-grade .colecao-item').first().click();
    await expect(page.locator('dialog .raridade')).toHaveText('Rara');
    await expect(page.locator('dialog .selo-folha-quantos')).toHaveText('21 pessoas da igreja têm');
    await expect(page.locator('dialog .selo-progresso')).toContainText('64 de 100 cultos servidos para Fogo');
    await expect(page.locator('dialog')).toContainText('O Fogo libera a carteirinha Altar.');
    await expect(page.locator('dialog')).not.toContainText('liderança');
    await expect(page.locator('dialog').getByRole('button', { name: 'Tirar da carteirinha' })).toBeVisible();
    await page.locator('dialog .folha-fechar').click();
    await expect(page.locator('dialog')).toHaveCount(0);
    // Palavra (Faísca, comum): não mostra quantos têm, e dá para destacar
    await page.locator('.colecao-grade .colecao-item').nth(2).click();
    await expect(page.locator('dialog .selo-folha-quantos')).toHaveCount(0);
    await page.locator('dialog').getByRole('button', { name: 'Destacar na carteirinha' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'escolher_colecao')?.args).toEqual({ p_card: 'iejb', p_destaque: ['servir', 'palavra'] });
    // O "?" explica como cada selo sobe
    await page.getByRole('button', { name: 'Como funciona a coleção' }).click();
    await expect(page.locator('dialog .ajuda-lista li')).toHaveCount(6);
    await expect(page.locator('dialog')).toContainText('1 · 10 · 50 · 100');
    await page.locator('dialog .folha-fechar').click();
    await expect(page.locator('dialog')).toHaveCount(0);
    // Carteirinha travada diz como liberar e não deixa usar
    await page.getByRole('button', { name: /^Altar, travada/ }).click();
    await expect(page.locator('dialog')).toContainText('Para liberar: Servir em Fogo.');
    await expect(page.locator('dialog').getByRole('button', { name: 'Usar esta' })).toHaveCount(0);
});

test('Coleção: sem a migração no banco, Conquistas continua como antes (D174)', async ({ page, simular }) => {
    await simular.abrir('#/conquistas', umaConta(), { rpc: { minhas_conquistas: CONQUISTAS, ranking_do_mes: RANKING } });
    await expect(page.locator('.conquistas-nome')).toHaveText('Brasa');
    await expect(page.locator('.colecao')).toHaveCount(0);
    await expect(page.locator('.revelacao')).toHaveCount(0);
});

test('Revelação: subiu de fase, abre em tela cheia uma vez (D174)', async ({ page, simular }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem('ja')) { sessionStorage.setItem('ja', '1'); localStorage.setItem('iejb-colecao-vista', JSON.stringify({ servir: 2, palavra: 1, casa: 1, 'trinta-dias': 1, 'ano-2026': 1 })); } });
    await simular.abrir('#/inicio', umaConta(), { rpc: { colecao_da_pessoa: COLECAO } });
    const revelacao = page.locator('.revelacao');
    await expect(revelacao).toBeVisible({ timeout: 5000 });
    await expect(revelacao.locator('.revelacao-chapeu')).toHaveText('Subiu de fase');
    await expect(revelacao.locator('.revelacao-nome')).toHaveText('Servir · Chama');
    await expect(revelacao.locator('.revelacao-raridade')).toHaveText('Rara');
    await revelacao.getByRole('button', { name: 'Continuar' }).click();
    await expect(revelacao).toHaveCount(0);
    expect(JSON.parse(await page.evaluate(() => localStorage.getItem('iejb-colecao-vista'))).servir).toBe(3);
});

test('Revelação: selo sem fase (Fundador) não escreve "null" (D174)', async ({ page, simular }) => {
    await page.addInitScript(() => localStorage.setItem('iejb-colecao-vista', JSON.stringify({ servir: 3, palavra: 1, casa: 1, 'trinta-dias': 1, 'ano-2026': 1 })));
    const c = { ...COLECAO, fundador_aberto: true, selos: COLECAO.selos.map((x) => x.id === 'fundador' ? { ...x, fase: 1 } : x) };
    await simular.abrir('#/inicio', umaConta(), { rpc: { colecao_da_pessoa: c } });
    await expect(page.locator('.revelacao-nome')).toHaveText('Fundador', { timeout: 5000 });
    await expect(page.locator('.revelacao-raridade')).toHaveCount(0);
    await expect(page.locator('.revelacao')).not.toContainText('null');
});

test('Revelação: na primeira vez, uma só "Sua coleção chegou" (D174)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { rpc: { colecao_da_pessoa: COLECAO } });
    await expect(page.locator('.revelacao-nome')).toHaveText('Sua coleção chegou', { timeout: 5000 });
    await expect(page.locator('.revelacao-texto')).toContainText('5 selos');
});

test('Admin dá selo em qualquer fase e carteirinha no perfil (D174)', async ({ page, simular }) => {
    await simular.abrir('#/pessoa/p-bia', umaConta({ admin: true }), { rpc: { perfil_da_pessoa: PERFIL_BIA }, colecao_presente: [] });
    await page.getByRole('button', { name: 'Dar selos e carteirinhas' }).click();
    await page.getByRole('radiogroup', { name: 'Presente de Servir' }).getByRole('radio', { name: 'Fogo' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'presentear_colecao')?.args).toEqual({ p_pessoa: 'p-bia', p_item: 'servir', p_fase: 4, p_dar: true });
    await expect(page.locator('dialog .presente-selo').first().locator('.insignia')).toHaveAttribute('data-fase', '4');
    await page.locator('dialog .presente-item', { hasText: 'Fundador' }).filter({ hasText: 'Selo Fundador' }).locator('.interruptor').click();
    await expect.poll(() => simular.chamadas.filter((c) => c.rpc === 'presentear_colecao').at(-1)?.args).toEqual({ p_pessoa: 'p-bia', p_item: 'card:fundador', p_fase: null, p_dar: true });
});

test('Quem não é admin não vê "Dar selos" (D174)', async ({ page, simular }) => {
    await simular.abrir('#/pessoa/p-bia', umaConta(), { rpc: { perfil_da_pessoa: PERFIL_BIA } });
    await expect(page.locator('.perfil-chip').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dar selos e carteirinhas' })).toHaveCount(0);
});

const QUIZ = { pergunta: 'Quem construiu a arca antes do dilúvio?', opcoes: ['Moisés', 'Noé', 'Davi', 'Abraão'], respondida: false, acertos: 0 };
const respondido = (resposta, acertou) => ({ ...QUIZ, respondida: true, resposta, acertou, correta: 'Noé', referencia: 'Gn 6:14', acertos: acertou ? 1 : 0 });

test('barra de abas: a pílula sai na hora do toque, e arrastar escolhe a aba (D172)', async ({ page, simular }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await simular.abrir('#/inicio', umaConta());
    const barra = page.locator('.barra-abas');
    await expect(barra).toHaveCSS('--i', '0');
    // Toque: a pílula já está indo para Agenda antes da tela trocar
    await barra.getByRole('link', { name: 'Agenda' }).click();
    await expect(barra.locator('.aba[aria-current="page"]')).toContainText('Agenda');
    await expect(page).toHaveURL(/#\/agenda$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Agenda' })).toBeVisible();
    await page.waitForTimeout(600); // a tela entrou e a pílula assentou
    // Arrasto de Agenda até Você: a lente segue o dedo, os ícones não mudam, e ao soltar abre Você
    const caixa = await page.locator('.barra-abas').boundingBox();
    const y = caixa.y + caixa.height / 2;
    const passo = caixa.width / 4;
    await page.mouse.move(caixa.x + passo * 1.5, y);
    await page.mouse.down();
    for (let x = caixa.x + passo * 1.5; x <= caixa.x + passo * 3.5; x += 12) { await page.mouse.move(x, y); await page.waitForTimeout(16); }
    await expect(page.locator('.barra-abas')).toHaveClass(/arrastando/);
    await expect(page.locator('.barra-abas .aba[aria-current="page"]')).toContainText('Agenda');
    await page.waitForTimeout(150);
    await page.mouse.up();
    await expect(page).toHaveURL(/#\/voce$/);
    await expect(page.locator('.barra-abas .aba[aria-current="page"]')).toContainText('Você');
});

test('barra de abas: tocar na aba da tela atual volta ao topo (D172)', async ({ page, simular }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await simular.abrir('#/voce', umaConta());
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.locator('.barra-abas').getByRole('link', { name: 'Você' }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page).toHaveURL(/#\/voce$/);
});

test('Pergunta do dia: a bolinha abre a pergunta; acertar dá +1 e o anel fica cinza (D161/D171)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { rpc: { quiz_do_dia: QUIZ, responder_quiz: respondido('Noé', true) } });
    // Primeira bolinha dos destaques, com o anel aceso até responder
    const bolha = page.getByRole('button', { name: 'Pergunta do dia, vale 1 ponto' });
    await expect(page.locator('.bolhas-lista li').first()).toContainText('Pergunta');
    await expect(bolha).not.toHaveClass(/visto/);
    await bolha.click();
    const quiz = page.locator('.folha .quiz');
    await expect(quiz.locator('.quiz-pergunta')).toHaveText(QUIZ.pergunta);
    await expect(quiz.locator('.quiz-opcao')).toHaveCount(4);
    await quiz.getByRole('button', { name: 'B: Noé' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'responder_quiz')?.args).toEqual({ p_resposta: 'Noé' });
    await expect(quiz.locator('.quiz-opcao.certa')).toContainText('Noé');
    await expect(quiz.locator('.quiz-resultado')).toContainText('Acertou! +1 ponto.');
    await expect(quiz.locator('.quiz-resultado')).toContainText('Gn 6:14');
    await expect(quiz.locator('.quiz-opcao:disabled')).toHaveCount(4);
    await expect(bolha).toHaveClass(/visto/);
});

test('Pergunta do dia: já respondida, a bolinha fica cinza e mostra o resultado (D161/D171)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { rpc: { quiz_do_dia: respondido('Davi', false) } });
    const bolha = page.getByRole('button', { name: 'Pergunta do dia, já respondida' });
    await expect(bolha).toHaveClass(/visto/);
    await bolha.click();
    const quiz = page.locator('.folha .quiz');
    await expect(quiz.locator('.quiz-opcao.errada')).toContainText('Davi');
    await expect(quiz.locator('.quiz-opcao.certa')).toContainText('Noé');
    await expect(quiz.locator('.quiz-resultado')).toContainText('Não foi dessa vez.');
    await expect(quiz.locator('.quiz-resultado')).toContainText('Amanhã tem outra.');
});

test('Pergunta do dia: sem pergunta, a bolinha não aparece (D161)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta());
    await expect(page.locator('.inicio-ola')).toBeVisible();
    await expect(page.locator('.bolha-pergunta')).toHaveCount(0);
});

test('Conquistas: festeja quando sobe de nível (D161)', async ({ page, simular }) => {
    await page.addInitScript(() => localStorage.setItem('iejb-nivel-visto', '1'));
    await simular.abrir('#/conquistas', umaConta(), { rpc: { minhas_conquistas: CONQUISTAS, ranking_do_mes: RANKING } });
    await expect(page.locator('.festa-titulo')).toHaveText('Você chegou em Brasa!');
    expect(await page.evaluate(() => localStorage.getItem('iejb-nivel-visto'))).toBe('2');
});

test('Pessoas da igreja: buscar e abrir o perfil de quem nunca postou (D160)', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta(), { pessoa: [{ id: 'p-bia', nome: 'Bia Lima', apelido: 'Bia', foto: null, ativa: true }, { id: 'p-joao', nome: 'João Pereira', apelido: null, foto: null, ativa: true }],
        rpc: { perfil_da_pessoa: PERFIL_BIA } });
    await page.getByRole('link', { name: /Pessoas da igreja/ }).click();
    await expect(page.locator('.igreja-lista a')).toHaveCount(2);
    await page.getByRole('searchbox', { name: 'Buscar pelo nome' }).fill('joao');
    await expect(page.locator('.igreja-lista a')).toHaveCount(1);
    await page.getByRole('searchbox', { name: 'Buscar pelo nome' }).fill('bia');
    await page.locator('.igreja-lista a').first().click();
    await expect(page).toHaveURL(/#\/pessoa\/p-bia$/);
});

test('Perfil mostra a carteirinha escolhida, os selos em destaque e a fileira de selos (D174)', async ({ page, simular }) => {
    await page.addInitScript(jaViuColecao);
    const bia = { ...COLECAO, eu: false, escolha: { card: 'altar', destaque: ['servir', 'trinta-dias'] }, cards: ['iejb', 'altar'] };
    await simular.abrir('#/pessoa/p-bia', umaConta(), { rpc: { perfil_da_pessoa: PERFIL_BIA, colecao_da_pessoa: bia } });
    await expect(page.locator('.perfil-cartao')).toHaveAttribute('data-card', 'altar');
    await expect(page.locator('.perfil-cartao .carteirinha-selos .insignia')).toHaveCount(2);
    await expect(page.locator('.perfil-cartao .carteirinha-selos')).toHaveAttribute('aria-label', 'Selos em destaque: Servir · Chama, Firme na Palavra');
    await expect(page.locator('.colecao-linha .colecao-item')).toHaveCount(5); // Servir, Palavra, Casa, o secreto e 2026
});

test('Mural: o selo mais alto aparece ao lado do nome (D174)', async ({ page, simular }) => {
    const post = { id: 'm1', tipo: 'palavra', titulo: null, texto: 'Que culto!', referencia: null, fotos: [], fixado_ate: null, criado_em: new Date().toISOString(),
        criado_por: 'p-bia', de_membro: true, guardar: false, culto: null, autor: { nome: 'Bia Lima', apelido: 'Bia', foto: null }, mural_reacao: [] };
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [post], rpc: { selo_mais_alto: [{ pessoa_id: 'p-bia', selo: 'servir', fase: 4 }] } });
    await expect(page.locator('.mural-selo .insignia[data-fase="4"]')).toHaveAttribute('aria-label', 'Servir · Fogo');
});

test('Conquistas: quem está em ministério não vê o aviso (nem "false" solto)', async ({ page, simular }) => {
    await simular.abrir('#/conquistas', umaConta(), { rpc: { minhas_conquistas: { ...CONQUISTAS, em_ministerio: true }, ranking_do_mes: RANKING } });
    await expect(page.locator('.conquistas-nome')).toHaveText('Brasa');
    await expect(page.locator('.conquistas-aviso')).toHaveCount(0);
    await expect(page.locator('.conquistas')).not.toContainText('false');
});

const PERFIL_BIA = { id: 'p-bia', nome: 'Bia Lima', apelido: 'Bia', foto: null, titulo: 'membro', oculto: false, eu: false, perfil_oculto: false,
    instrumentos: ['Violão'], membro_desde: '2026-03-10', total: 180, ministerios: [{ nome: 'Louvor', e_lider: true }, { nome: 'Kids', e_lider: false }] };

test('Perfil: tocar no nome de quem postou abre o perfil, com nível, onde serve e os posts (D157)', async ({ page, simular }) => {
    const post = { ...PUBLICACAO, id: 'pub-b', criado_por: 'p-bia', autor: { nome: 'Bia Lima', apelido: 'Bia', foto: null }, titulo: 'Ensaio sábado', texto: null };
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [post], rpc: { perfil_da_pessoa: PERFIL_BIA } });
    await page.locator('#mural-pub-b a.mural-autor-nome').click();
    await expect(page).toHaveURL(/#\/pessoa\/p-bia$/);
    await expect(page.locator('.perfil-nivel')).toHaveText('Brasa · 180 pontos');
    await expect(page.locator('.perfil-chip')).toHaveText(['Louvor · líder', 'Kids', 'Violão']);
    await expect(page.locator('.carteirinha-desde')).toHaveText('No IEJB Hub desde março de 2026');
    await expect(page.locator('.perfil-post')).toHaveCount(1);
    await expect(page.locator('.perfil-post')).toHaveAttribute('href', '#/mural/pub-b');
    await expect(page.locator('.perfil')).not.toContainText('false'); // nada de "false" solto na tela
    expect(simular.chamadas.find((c) => c.rpc === 'perfil_da_pessoa')?.args).toEqual({ p_pessoa: 'p-bia' });
    await page.getByRole('link', { name: 'Voltar' }).click();
    await expect(page).toHaveURL(/#\/inicio$/);
});

test('Perfil oculto mostra só nome e foto (D157)', async ({ page, simular }) => {
    await simular.abrir('#/pessoa/p-bia', umaConta(), { rpc: { perfil_da_pessoa: { id: 'p-bia', nome: 'Bia Lima', apelido: 'Bia', foto: null, oculto: true, eu: false } } });
    await expect(page.locator('.carteirinha-nome')).toHaveText('Bia');
    await expect(page.locator('.perfil-oculto')).toContainText('preferiu deixar o perfil oculto');
    await expect(page.locator('.perfil-chip, .perfil-grade, .perfil-nivel')).toHaveCount(0);
});

test('Você: ocultar o meu perfil (D157)', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta(), { pessoa: [{ id: 'p-eu', perfil_oculto: false }] });
    await expect(page.getByRole('link', { name: 'Ver perfil', exact: true })).toHaveAttribute('href', '#/pessoa/p-eu');
    await page.getByText('Ocultar meu perfil').click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'definir_perfil_oculto')?.args).toEqual({ p_oculto: true });
});

test('Você: sair do ranking sem ocultar o perfil (D167)', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta(), { pessoa: [{ id: 'p-eu', perfil_oculto: false, fora_do_ranking: false }] });
    const chave = page.getByRole('switch', { name: /Aparecer no ranking do mês/ });
    await expect(chave).toBeChecked();
    await page.getByText('Aparecer no ranking do mês').click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'definir_fora_do_ranking')?.args).toEqual({ p_fora: true });
    expect(simular.chamadas.some((c) => c.rpc === 'definir_perfil_oculto')).toBe(false);
});

test('entrar no app registra o ponto do dia uma vez só (D156)', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta());
    await expect.poll(() => simular.chamadas.filter((c) => c.rpc === 'registrar_acesso').length).toBe(1);
    await page.getByRole('link', { name: 'Agenda' }).last().click();
    await page.reload();
    await expect(page.locator('#conteudo')).toBeVisible();
    expect(simular.chamadas.filter((c) => c.rpc === 'registrar_acesso').length).toBe(1);
});

test('Aparência: escolher Escuro vale na hora e fica salvo', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta());
    await page.getByRole('button', { name: 'Escuro' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0E0D0C');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
    await expect(page.getByRole('button', { name: 'Escuro' })).toHaveAttribute('aria-pressed', 'true');
});

// --- Montar escala em calendário (D81) ----------------------------------------
const cultoDoMes = (id, data, horario, nome, escala = null) => ({
    id, nome, rotulo: null, data, horario, estado: 'ativo', tipo_culto_id: 't1', tipo: { gerar_sozinho: true, grupo_padrao_id: null }, escala: escala ? [escala] : [],
});
const DADOS_MONTAR = {
    culto: [
        cultoDoMes('c1', '2026-12-06', '18:00:00', 'Culto da Família', { id: 'e1', estado: 'publicada', escala_item: [{ id: 'i1', pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], origem_grupo_id: 'g2', saiu_em: null }], escala_grupo: [{ grupo_id: 'g2' }] }),
        cultoDoMes('c2', '2026-12-08', '19:30:00', 'Culto de Oração', { id: 'e2', estado: 'publicada', escala_item: [{ id: 'i2', pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], origem_grupo_id: 'g2', saiu_em: null }], escala_grupo: [{ grupo_id: 'g2' }] }),
        cultoDoMes('c3', '2026-12-13', '18:00:00', 'Culto da Família'),
        cultoDoMes('c4', '2026-12-15', '19:30:00', 'Culto de Oração'),
    ],
    grupo: [{ id: 'g2', nome: 'G2', grupo_membro: [{ pessoa_id: 'p-eu' }] }, { id: 'g3', nome: 'G3', grupo_membro: [{ pessoa_id: 'p-eu' }] }],
    pessoa: [{ id: 'p-eu', nome: 'Ana Souza', apelido: null, instrumentos: ['Violão'], foto: null, ativa: true, membro_ministerio: [{ ministerio_id: LOUVOR, ativo: true }] }],
    ministerio: [{ id: LOUVOR }],
    tipo_culto: [],
    rpc: { gerar_cultos: null, definir_grupos_do_culto: null, eventos_do_site: [] },
};

test('Montar: o mês é um calendário com o grupo de cada semana', async ({ page, simular }) => {
    await simular.abrir('#/montar', umaConta({ louvor: true, lider: true }), DADOS_MONTAR);
    const semanas = page.locator('.cal-semana');
    await expect(semanas.first().locator('.cal-grupo')).toHaveText('G2');
    await expect(page.locator('.cal-dia[data-estado="publicada"]')).toHaveCount(2);
    await expect(page.locator('.cal-dia[data-estado="vazio"]')).toHaveCount(2);
    // A folha do dia já diz quem toca (D140)
    await page.getByRole('button', { name: /domingo 6/i }).click();
    await expect(page.locator('.folha-curta-quem')).toHaveText('Ana');
    await page.getByRole('button', { name: 'Fechar' }).click();
    await expect(page.locator('.folha-curta')).toHaveCount(0);
    // O dia vazio já pede o grupo; escolher escala só aquele culto
    await page.getByRole('button', { name: /domingo 13/i }).click();
    await expect(page.locator('.folha-curta')).toContainText('Culto da Família');
    await expect(page.locator('.folha-curta [aria-pressed="true"]')).toHaveCount(0); // ninguém escalado
    await page.locator('.folha-curta').getByRole('button', { name: /G3/ }).click();
    await expect(page.locator('.folha-curta')).toHaveCount(0); // escolheu, a folha fecha
    await expect.poll(() => simular.chamadas.filter((c) => c.rpc === 'definir_grupos_do_culto').map((c) => c.args.p_culto)).toEqual(['c3']);
});

test('Montar: o grupo da semana escala domingo e terça de uma vez', async ({ page, simular }) => {
    await simular.abrir('#/montar', umaConta({ louvor: true, lider: true }), DADOS_MONTAR);
    await page.locator('.cal-semana').nth(1).locator('.cal-grupo').click();
    await expect(page.locator('.folha-curta')).toContainText('Vale para domingo e terça');
    await page.locator('.folha-curta').getByRole('button', { name: /G2/ }).click();
    await expect.poll(() => simular.chamadas.filter((c) => c.rpc === 'definir_grupos_do_culto').map((c) => c.args.p_culto).sort()).toEqual(['c3', 'c4']);
});

// --- Seu perfil (D83) -----------------------------------------------------------
test('Você: a pessoa corrige o nome e diz como gosta de ser chamada', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta(), { rpc: { atualizar_meu_nome: null } });
    await page.getByRole('button', { name: 'Editar perfil' }).click();
    await expect(page.getByRole('button', { name: 'Pôr foto' })).toBeVisible();
    await page.getByLabel('Nome completo').fill('Ana Paula  Souza');
    await page.getByLabel(/Como prefere ser chamado/).fill('Aninha');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'atualizar_meu_nome')?.args)
        .toEqual({ p_nome: 'Ana Paula  Souza', p_apelido: 'Aninha' });
    await expect(page.locator('.carteirinha-nome')).toHaveText('Aninha');
});

// --- Primeiros passos (D86) ----------------------------------------------------
test('conta nova vê os primeiros passos; ocultar não volta', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta());
    const cartao = page.locator('.primeiros-passos');
    await expect(cartao).toContainText('Pôr sua foto');
    await expect(cartao).toContainText('Informar seu aniversário');
    await cartao.getByRole('button', { name: 'Ocultar' }).click();
    await expect(cartao).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.inicio-ola')).toBeVisible();
    await expect(page.locator('.primeiros-passos')).toHaveCount(0);
});

test('Tamanho do texto: escolher Muito grande aumenta o app e fica salvo', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta());
    await page.getByRole('button', { name: /Muito grande/ }).click();
    await expect(page.locator('html')).toHaveAttribute('data-texto', 'maior');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-texto', 'maior');
    await page.getByRole('button', { name: /Normal/ }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-texto', /.+/);
});

// --- Novidades e conexão (D88) ---------------------------------------------------
test('quem já usa vê as novidades da versão uma vez', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta());
    // Espera o Início desenhar: ele marca a versão como vista ao abrir, e sem
    // esta espera ele podia fazer isso depois da linha de baixo (corrida)
    await expect(page.locator('.inicio-ola')).toBeVisible();
    await page.evaluate(() => localStorage.setItem('iejb-novidades-vistas', '2026-01-01'));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'O que há de novo' })).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.reload();
    await expect(page.locator('.inicio-ola')).toBeVisible();
    await page.waitForTimeout(1200);
    await expect(page.getByRole('heading', { name: 'O que há de novo' })).toHaveCount(0);
});

test('sem internet aparece a faixa, e some quando volta', async ({ page, simular, context }) => {
    await simular.abrir('#/inicio', umaConta());
    await context.setOffline(true);
    await expect(page.locator('.faixa-conexao.visivel')).toContainText('Sem internet');
    await context.setOffline(false);
    await expect(page.locator('.faixa-conexao')).toContainText('Conectado de novo');
    await expect(page.locator('.faixa-conexao.visivel')).toHaveCount(0, { timeout: 5000 });
});

test('quem não é do Louvor vê repertórios e equipe, sem a escala (D90)', async ({ page, simular }) => {
    await simular.abrir('#/escala', umaConta(), { culto: [] });
    const subnav = page.getByRole('navigation', { name: 'Partes do Louvor' });
    await expect(subnav.getByRole('link', { name: 'Repertórios' })).toHaveAttribute('aria-current', 'page');
    await expect(subnav.getByRole('link', { name: 'Equipe' })).toBeVisible();
    await expect(subnav.getByRole('link', { name: 'Escala' })).toHaveCount(0);
});

// D178: o Louvor segue a regra de todo ministério: capa só para quem serve nele
const comVinculo = (ids = []) => MINISTERIOS.map((m) => ({ ...m, membro_ministerio: ids.filter(([min]) => min === m.id).map(([, p]) => ({ pessoa_id: p, ativo: true })) }));

test('quem não é do Louvor vê o Louvor na lista, levando aos repertórios (D178)', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta(), { ministerio: comVinculo(), culto: [] });
    await expect(page.locator('.capa-ministerio')).toHaveCount(0);
    const louvor = page.getByRole('link', { name: /^Louvor/ });
    await expect(louvor).toHaveAttribute('href', '#/repertorios');
    await expect(louvor).toContainText('Repertórios e quem serve');
});

test('quem serve no Louvor continua vendo a escala (D90)', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta({ louvor: true }), { ministerio: comVinculo([[LOUVOR, 'p-eu']]), culto: [] });
    await expect(page.locator('.capa-louvor')).toHaveAttribute('href', '#/escala');
});

test('quem é de fora do Louvor mas já foi escalado (Mesa) vê a escala (D90)', async ({ page, simular }) => {
    const conta = umaConta();
    conta.pessoa.escalado = [{ id: 'item-1' }];
    await simular.abrir('#/ministerios', conta, { ministerio: comVinculo(), culto: [] });
    await expect(page.getByRole('link', { name: /^Louvor/ })).toHaveAttribute('href', '#/escala');
});

test('Ministérios: capas de onde a pessoa serve, com o próximo compromisso (D178)', async ({ page, simular }) => {
    const culto = { id: 'c-ter', data: '2026-11-24', horario: '19:30:00', estado: 'ativo', escala: [
        { estado: 'publicada', ministerio: { nome: 'Mídia' }, escala_item: [{ pessoa_id: 'p-eu', instrumento_exibido: [], funcao_midia: 'foto_video', saiu_em: null }] },
        { estado: 'publicada', ministerio: { nome: 'Louvor' }, escala_item: [{ pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], funcao_midia: null, saiu_em: null }] },
    ] };
    await simular.abrir('#/ministerios', umaConta({ louvor: true, midia: true }), {
        ministerio: comVinculo([[LOUVOR, 'p-eu'], [MIDIA, 'p-eu']]), culto: [culto],
    });
    const capas = page.locator('.capas-servindo .capa-ministerio');
    await expect(capas).toHaveCount(2);
    // O Louvor primeiro, depois a Mídia
    await expect(capas.nth(0)).toContainText('Louvor');
    await expect(capas.nth(0)).toContainText('Violão');
    await expect(capas.nth(1)).toContainText('Mídia');
    await expect(capas.nth(1)).toContainText('Foto e vídeo');
    await expect(capas.nth(1)).toHaveAttribute('href', '#/midia/escala');
    // O Kids, de que a pessoa não é, vai para a lista
    await expect(page.getByRole('link', { name: /^Kids/ })).toHaveAttribute('href', `#/ministerio/${KIDS}`);
});

test('quem não é da Mídia vê a equipe dela, sem Escala nem Montar (D178)', async ({ page, simular }) => {
    await simular.abrir('#/ministerios', umaConta(), { ministerio: comVinculo(), culto: [] });
    await expect(page.getByRole('link', { name: /^Mídia/ })).toHaveAttribute('href', '#/midia/equipe');
    await simular.abrir('#/midia/equipe', umaConta(), { ministerio: [{ ...MINISTERIO_MIDIA[0], membro_ministerio: MEMBROS_MIDIA.filter((v) => v.pessoa_id !== 'p-eu') }] });
    const partes = page.getByRole('navigation', { name: 'Partes da Mídia' });
    await expect(partes.getByRole('link', { name: 'Equipe' })).toHaveAttribute('aria-current', 'page');
    await expect(partes.getByRole('link', { name: 'Escala' })).toHaveCount(0);
    await expect(partes.getByRole('link', { name: 'Montar' })).toHaveCount(0);
    await expect(page.locator('.ministerio-pagina')).toContainText('Davi');
    await expect(page.locator('.barra-abas [aria-current="page"]')).toContainText('Ministérios');
});

test('a página antiga da Mídia leva para a Equipe dela (D178)', async ({ page, simular }) => {
    await simular.abrir(`#/ministerio/${MIDIA}`, umaConta({ midia: true }), { ministerio: MINISTERIO_MIDIA });
    await expect(page).toHaveURL(/#\/midia\/equipe$/);
    const partes = page.getByRole('navigation', { name: 'Partes da Mídia' });
    await expect(partes.getByRole('link', { name: 'Escala' })).toBeVisible();
});

// Caderno do Louvor (D91): os cultos que passaram, página por página
const CULTOS_DO_CADERNO = [
    { id: 'c1', nome: 'Culto da Família', rotulo: 'Ceia', data: '2026-11-01', horario: '18:00:00',
        escala: [{ escala_grupo: [{ grupo: { nome: 'G3' } }], escala_item: [
            { instrumento_exibido: ['Mesa'], saiu_em: null, pessoa: { nome: 'Seu Antônio', apelido: null } }] }],
        repertorio_item: [{ id: 'r1', posicao: 1, tom: 'G', musica: { id: 'm1', titulo: 'Grande é o Senhor', artista: 'Adhemar de Campos' } }] },
    { id: 'c2', nome: 'Culto da Família', rotulo: null, data: '2026-11-22', horario: '18:00:00',
        escala: [{ escala_grupo: [], escala_item: [] }],
        repertorio_item: [{ id: 'r2', posicao: 1, tom: 'D', musica: { id: 'm2', titulo: 'Santo Espírito', artista: null } }] },
];

test('o caderno abre pela capinha, folheia e fecha (D91)', async ({ page, simular }) => {
    await simular.abrir('#/repertorios', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    await page.getByRole('link', { name: 'Abrir o Caderno do Louvor' }).click();
    await expect(page).toHaveURL(/#\/caderno$/);
    await expect(page.getByRole('heading', { name: 'Sumário' })).toBeVisible();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 1 de 5');
    // Sumário › divisória de novembro › 1º culto › 2º culto
    await page.getByRole('button', { name: 'Ir para o último culto', exact: true }).click();   // a fita marcadora
    await expect(page.locator('.caderno-contador')).toHaveText('Página 4 de 5');
    await page.getByRole('button', { name: 'Página anterior' }).click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 3 de 5');
    // As abas dos meses na borda levam à divisória
    await page.getByRole('button', { name: 'Nov, Novembro', exact: true }).click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 2 de 5');
    await page.getByRole('button', { name: 'Próxima página' }).click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 3 de 5');
    const culto = page.locator('.pag-culto').first();
    await expect(culto).toContainText('1 de novembro');
    await expect(culto).toContainText('Grande é o Senhor');
    await expect(culto.locator('.carimbo')).toHaveText('Ceia');
    await expect(culto).toContainText('Seu Antônio');   // quem serviu assina com o tratamento
    // Quem serviu (D130): os rostos abrem a lista com nome e função
    const quem = culto.locator('.quem-botao');
    await expect(quem).toHaveAttribute('aria-expanded', 'false');
    await quem.click();
    await expect(culto.locator('.culto-quem')).toBeVisible();
    await expect(culto.locator('.culto-quem')).toContainText('mesa');
    // Procurar: a música leva à página do culto
    await page.getByRole('button', { name: 'Procurar no caderno' }).click();
    await page.getByRole('searchbox', { name: 'Procurar no caderno' }).fill('santo');
    await page.locator('.busca-data').first().click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 4 de 5');
    await page.getByRole('button', { name: 'Fechar o caderno' }).click();
    await expect(page).toHaveURL(/#\/repertorios$/);
});

test('o caderno fechado gira com o dedo sem abrir; tocar abre (D130)', async ({ page, simular }) => {
    await simular.abrir('#/repertorios', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    const caderno = page.getByRole('link', { name: 'Abrir o Caderno do Louvor' });
    await caderno.scrollIntoViewIfNeeded();
    const caixa = await page.locator('.fechado-palco').boundingBox();
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
    await page.mouse.down();
    await page.mouse.move(caixa.x + caixa.width / 2 - 240, caixa.y + caixa.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page).toHaveURL(/#\/repertorios$/);
    await expect(page.locator('.fechado-livro')).toHaveAttribute('style', /--giro: -180deg/);
    await caderno.click();   // de costas: o primeiro toque vira de frente
    await expect(page).toHaveURL(/#\/repertorios$/);
    await caderno.click();
    await expect(page).toHaveURL(/#\/caderno$/);
});

test('caderno sem nenhum culto abre no Sumário, sem erro (D185)', async ({ page, simular }) => {
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: [] });
    await expect(page.getByRole('heading', { name: 'Sumário' })).toBeVisible();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 1 de 2');
    expect(erros).toEqual([]);
});

test('Esc com a ficha aberta fecha só a ficha; o segundo fecha o caderno (D185)', async ({ page, simular }) => {
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    await page.getByRole('button', { name: 'Ir para o último culto', exact: true }).click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 4 de 5');
    await page.locator('.caderno-miolo > .pag .culto-musica').first().click();
    await expect(page.getByRole('dialog', { name: 'Ficha da música' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#\/caderno$/);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/#\/repertorios$/);
});

test('inclinar o celular mexe o caderno fechado (D131)', async ({ page, simular }) => {
    await simular.abrir('#/repertorios', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    await page.getByRole('link', { name: 'Abrir o Caderno do Louvor' }).scrollIntoViewIfNeeded();
    const inclinar = (gamma, beta) => page.evaluate(([g, b]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { gamma: g, beta: b, alpha: 0 })), [gamma, beta]);
    await inclinar(0, 40);   // o jeito que a pessoa segura vira o repouso
    await page.waitForTimeout(100);
    await inclinar(20, 40);
    await expect(page.locator('.fechado-inclina')).toHaveAttribute('style', /--incl-y: [1-9]/);
});

test('busca nos Repertórios abre o culto direto no caderno (D92)', async ({ page, simular }) => {
    await simular.abrir('#/repertorios', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    await page.getByRole('button', { name: /Abrir Culto da Família de 1 nov 2026 no caderno/ }).click();
    await expect(page).toHaveURL(/#\/caderno$/);
    await expect(page.locator('.caderno-contador')).toHaveText('Página 3 de 5', { timeout: 8000 });
});

// D168: a ficha da música, O ano em músicas, o carimbo do evento e a página dupla
const MAIS_CULTOS = [
    ...CULTOS_DO_CADERNO,
    { id: 'c3', nome: 'Culto da Família', rotulo: null, data: '2026-11-15', horario: '18:00:00',
        escala: [{ escala_grupo: [], escala_item: [] }],
        repertorio_item: [{ id: 'r3', posicao: 1, tom: 'A', musica: { id: 'm1', titulo: 'Grande é o Senhor', artista: 'Adhemar de Campos' } }] },
].sort((a, b) => a.data.localeCompare(b.data));
const CANTATA = [{ titulo: 'Cantata de Natal', categoria: 'Especial', data: '2026-11-22', horario: '18:00:00' }];

test('tocar na música abre a ficha antes do Ouvir (D168)', async ({ page, simular }) => {
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: MAIS_CULTOS });
    await page.getByRole('button', { name: 'Nov, Novembro', exact: true }).click();
    await page.getByRole('button', { name: 'Próxima página' }).click();
    await page.locator('.pag-culto .culto-musica').first().click();
    const ficha = page.getByRole('dialog', { name: 'Ficha da música' });
    await expect(ficha).toContainText('Grande é o Senhor');
    await expect(ficha).toContainText('Tocada 2 vezes');
    await expect(ficha.locator('.ficha-tons li')).toHaveCount(2);   // G e A
    await expect(ficha.locator('.ficha-mes.com-vez')).toHaveCount(1);   // novembro
    await expect(ficha.locator('.ficha-data-atual')).toHaveText(/1 nov/);
    // Tocar numa data leva o caderno até ela
    await ficha.getByRole('button', { name: /15 nov/ }).click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 4 de 6');
    // O Ouvir continua lá
    await page.locator('.pag-culto .culto-musica').first().click();
    await page.getByRole('dialog', { name: 'Ficha da música' }).getByRole('button', { name: 'Ouvir' }).click();
    await expect(page.getByRole('dialog', { name: 'Grande é o Senhor' })).toBeVisible();
});

test('a última página é O ano em músicas; a divisória tem a régua e as mais cantadas (D168)', async ({ page, simular }) => {
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: MAIS_CULTOS });
    await page.getByRole('button', { name: 'o ano em músicas →' }).click();
    const ano = page.locator('.caderno-miolo > .pag-ano');
    await expect(ano).toContainText('O ano em músicas');
    await expect(ano.locator('.ano-valor')).toHaveText(['3', '2', '3']);   // cultos, músicas, cantadas
    await expect(ano.locator('.cantada').first()).toContainText('Grande é o Senhor');
    await expect(ano.locator('.cantada').first()).toContainText('2×');
    await page.getByRole('button', { name: 'Nov, Novembro', exact: true }).click();
    const mes = page.locator('.caderno-miolo > .pag-mes');
    await expect(mes.locator('.regua-dia')).toHaveCount(30);
    await expect(mes.locator('.regua-dia.com-culto')).toHaveCount(3);
    await expect(mes.locator('.mes-cantadas .cantada')).toHaveCount(1);   // só o que voltou no mês
    await mes.locator('.mes-cantadas .cantada').click();
    await expect(page.getByRole('dialog', { name: 'Ficha da música' })).toContainText('Tocada 2 vezes');
});

test('o culto no dia de um evento do site ganha o carimbo do evento (D168)', async ({ page, simular }) => {
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO, rpc: { eventos_do_caderno: CANTATA } });
    await page.getByRole('button', { name: 'Ir para o último culto', exact: true }).click();
    await expect(page.locator('.pag-culto .carimbo-evento')).toContainText('Cantata de Natal');
    await expect(page.locator('.pag-culto .carimbo-evento')).toContainText('Especial');
    // O índice do mês usa o nome do evento
    await page.getByRole('button', { name: 'Nov, Novembro', exact: true }).click();
    await expect(page.locator('.pag-mes .indice-culto').last()).toContainText('Cantata de Natal');
});

test('sem a função de eventos no banco, o caderno abre sem carimbo (D168)', async ({ page, simular }) => {
    await page.route('**/rest/v1/rpc/eventos_do_caderno', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"PGRST202"}' }));
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    await page.getByRole('button', { name: 'Ir para o último culto', exact: true }).click();
    await expect(page.locator('.pag-culto').first()).toContainText('22 de novembro');
    await expect(page.locator('.carimbo-evento')).toHaveCount(0);
});

test('a próxima folha fica pronta e escondida antes do toque (D169)', async ({ page, simular }) => {
    await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
    await expect(page.locator('.caderno-contador')).toHaveText('Página 1 de 5');
    // No sumário só existe a folha da frente (não há página antes)
    await expect(page.locator('.folha-virando.em-espera')).toHaveCount(1);
    await expect(page.locator('.folha-virando.em-espera')).toBeHidden();
    await page.getByRole('button', { name: 'Próxima página' }).click();
    await expect(page.locator('.caderno-contador')).toHaveText('Página 2 de 5');
    // Na divisória: a da frente e a de trás, e nenhuma folha no ar
    await expect(page.locator('.folha-virando.em-espera')).toHaveCount(2);
    await expect(page.locator('.folha-virando:not(.em-espera)')).toHaveCount(0);
});

test.describe('com "reduzir movimento"', () => {
    test.use({ reducedMotion: 'reduce' });
    test('não monta folha nenhuma (D169)', async ({ page, simular }) => {
        await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
        await page.getByRole('button', { name: 'Próxima página' }).click();
        await expect(page.locator('.caderno-contador')).toHaveText('Página 2 de 5');
        await page.waitForTimeout(600);
        await expect(page.locator('.folha-virando')).toHaveCount(0);
    });
});

test.describe('no computador', () => {
    test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

    test('o caderno abre em página dupla e vira de duas em duas (D168)', async ({ page, simular }) => {
        await simular.abrir('#/caderno', umaConta({ louvor: true }), { culto: CULTOS_DO_CADERNO });
        await expect(page.locator('.caderno-livro')).toHaveClass(/dupla/);
        await expect(page.locator('.caderno-esquerda > .pag-guarda')).toBeVisible();
        await expect(page.locator('.caderno-contador')).toHaveText('Página 1 de 5');
        await page.getByRole('button', { name: 'Próxima página' }).click();
        await expect(page.locator('.caderno-contador')).toHaveText('Páginas 2 e 3 de 5');
        await expect(page.locator('.caderno-esquerda > .pag-mes')).toBeVisible();
        await expect(page.locator('.caderno-miolo > .pag-culto')).toContainText('1 de novembro');
        // Ir a uma página da esquerda abre a dupla dela; a última folha tem verso em branco
        await page.getByRole('button', { name: 'Ir para o último culto', exact: true }).click();
        await expect(page.locator('.caderno-contador')).toHaveText('Páginas 4 e 5 de 5');
        await expect(page.getByRole('button', { name: 'Próxima página' })).toBeDisabled();
        await page.keyboard.press('ArrowLeft');
        await expect(page.locator('.caderno-contador')).toHaveText('Páginas 2 e 3 de 5');
    });
});

// D112: o mural vem de 10 em 10 conforme a pessoa rola; o fixado fica no topo
const muitas = (n) => Array.from({ length: n }, (_, i) => ({
    ...PUBLICACAO, id: `pub-r${i + 1}`, titulo: `Aviso ${i + 1}`, fixado_ate: null,
    criado_em: new Date(Date.parse('2026-11-23T12:00:00Z') - (i + 1) * 3600e3).toISOString(),
}));

test('mural carrega mais ao rolar até o fim', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta(), { mural_publicacao: [PUBLICACAO, ...muitas(23)] });
    const cartoes = page.locator('.mural-lista .mural-cartao');
    await expect(cartoes).toHaveCount(11); // o fixado + 10
    await expect(cartoes.first()).toContainText('Cantata de Natal');
    await page.locator('.mural-sentinela').scrollIntoViewIfNeeded();
    await expect(cartoes).toHaveCount(21);
    await page.locator('.mural-sentinela').scrollIntoViewIfNeeded();
    await expect(cartoes).toHaveCount(24);
    await expect(page.locator('.mural-fim')).toHaveText('Isso é tudo do mural.');
    await expect(cartoes.last()).toContainText('Aviso 23');
});

test('link do WhatsApp para um post antigo carrega até ele', async ({ page, simular }) => {
    await simular.abrir('#/mural/pub-r17', umaConta(), { mural_publicacao: muitas(23) });
    const alvo = page.locator('#mural-pub-r17');
    await expect(alvo).toBeVisible();
    await expect(alvo).toHaveClass(/destacado/);
});

// --- Telas que lembram (D97) ------------------------------------------------------
const CULTOS_DA_AGENDA = Array.from({ length: 14 }, (_, i) => ({
    id: `ag${i}`, nome: 'Culto da Família', rotulo: null, estado: 'ativo', escala: [],
    data: `2026-12-${String(i * 2 + 1).padStart(2, '0')}`, horario: '18:00:00',
}));

test('tela já vista abre na hora, sem esqueleto, e busca o novo por trás (D97)', async ({ page, simular }) => {
    await simular.abrir('#/agenda', umaConta(), { culto: CULTOS_DA_AGENDA });
    await expect(page.locator('.agenda-culto').first()).toBeVisible();
    // Daqui pra frente o banco demora: a Agenda tem que vir da memória
    await page.route('**/rest/v1/**', async (r) => { await new Promise((ok) => setTimeout(ok, 3000)); return r.fallback(); });
    await page.getByRole('link', { name: 'Ministérios' }).last().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ministérios');
    const antes = simular.chamadas.length;
    await page.getByRole('link', { name: 'Agenda' }).last().click();
    await expect(page.locator('.agenda-culto').first()).toBeVisible({ timeout: 1000 });
    await expect(page.locator('.agenda .esqueleto')).toHaveCount(0);
    expect(simular.chamadas.length).toBe(antes); // só leitura: nada foi gravado
});

test('voltar à aba devolve a rolagem; tocar na aba ativa sobe ao topo (D97)', async ({ page, simular }) => {
    await simular.abrir('#/agenda', umaConta(), { culto: CULTOS_DA_AGENDA });
    await expect(page.locator('.agenda-culto').nth(10)).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
    await page.getByRole('link', { name: 'Você' }).last().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0); // tela nova começa do topo
    await page.getByRole('link', { name: 'Agenda' }).last().click();
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(600);
    await page.getByRole('link', { name: 'Agenda' }).last().click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('esqueleto tem a forma da tela pronta e as abas da Equipe já nascem no lugar (D121)', async ({ page, simular }) => {
    await page.route('**/rest/v1/**', async (r) => { if (!r.request().url().includes('/conta')) await new Promise((ok) => setTimeout(ok, 2000)); return r.fallback(); });
    await simular.abrir('#/agenda', umaConta(), { culto: CULTOS_DA_AGENDA });
    await expect(page.locator('.agenda .item-lista.esqueleto')).toHaveCount(4);
    await expect(page.locator('.agenda-culto').first()).toBeVisible({ timeout: 6000 });
    await expect(page.locator('.agenda .esqueleto')).toHaveCount(0);
    await page.evaluate(() => { location.hash = '#/equipe'; });
    await expect(page.getByRole('tab', { name: 'Grupos' })).toBeVisible({ timeout: 1000 });
});

// --- Folha que fecha arrastando (D122) ---------------------------------------------
async function arrastar(page, de, ate, passos = 8, intervalo = 16) {
    const cdp = await page.context().newCDPSession(page);
    const toque = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: de.x, y }] });
    await toque('touchStart', de.y);
    for (let i = 1; i <= passos; i++) {
        await toque('touchMove', de.y + ((ate - de.y) * i) / passos);
        await page.waitForTimeout(intervalo);
    }
    await toque('touchEnd', ate);
}

test('folha: arrastar pouco e devagar volta; arrastar para baixo fecha (D122)', async ({ page, simular }) => {
    await simular.abrir('#/montar', umaConta({ louvor: true, lider: true }), DADOS_MONTAR);
    await page.getByRole('button', { name: /domingo 13/i }).click();
    const folha = page.locator('.folha-curta');
    await expect(folha).toBeVisible();
    await page.waitForTimeout(700); // terminou de subir
    const alca = await page.locator('.folha-alca').boundingBox();
    const ponto = { x: alca.x + alca.width / 2, y: alca.y + 2 };
    await arrastar(page, ponto, ponto.y + 40, 8, 60); // pouco e devagar
    await page.waitForTimeout(600);
    await expect(folha).toBeVisible();
    await expect.poll(() => page.locator('.folha-caixa').evaluate((c) => c.getBoundingClientRect().top)).toBeLessThan(ponto.y + 10);
    await arrastar(page, ponto, ponto.y + 320);
    await expect(folha).toHaveCount(0);
});

test('Agenda: tocar no culto em que você serve abre esse culto na Escala (D124)', async ({ page, simular }) => {
    const item = { id: 'i9', pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], saiu_em: null, pessoa: { id: 'p-eu', nome: 'Ana Souza', apelido: null, foto: null } };
    const culto = (id, data, esc) => ({ id, nome: 'Culto da Família', rotulo: null, estado: 'ativo', data, horario: '18:00:00', repertorio_item: [],
        escala: esc ? [{ id: `e-${id}`, estado: 'publicada', escala_item: [item], escala_grupo: [] }] : [] });
    await simular.abrir('#/agenda', umaConta({ louvor: true }), { culto: [culto('c1', '2026-11-29'), culto('c2', '2026-12-06', true)] });
    await page.locator('a.agenda-culto').click();
    await expect(page).toHaveURL(/#\/escala$/);
    await expect(page.locator('.bloco-dia[data-culto="c2"]')).toHaveClass(/\bsel\b/);
});

test('Agenda: grupos "Esta semana", "Semana que vem" e o mês; filtro Meus (D155)', async ({ page, simular }) => {
    const item = { id: 'i9', pessoa_id: 'p-eu', instrumento_exibido: ['Violão'], saiu_em: null, pessoa: { id: 'p-eu', nome: 'Ana Souza', apelido: null, foto: null } };
    const culto = (id, data, esc) => ({ id, nome: 'Culto da Família', rotulo: null, estado: 'ativo', data, horario: '18:00:00', repertorio_item: [],
        escala: esc ? [{ id: `e-${id}`, estado: 'publicada', escala_item: [item], escala_grupo: [] }] : [] });
    // Hoje é segunda, 23/11: a semana vai até sábado, 28
    await simular.abrir('#/agenda', umaConta({ louvor: true }), { culto: [culto('c0', '2026-11-25'), culto('c1', '2026-11-29'), culto('c2', '2026-12-06', true)] });
    await expect(page.locator('.agenda-mes-nome')).toHaveText(['Esta semana', 'Semana que vem', 'Dezembro']);
    await page.getByRole('tab', { name: 'Meus' }).click();
    await expect(page.locator('.agenda-mes .item-lista')).toHaveCount(1);
    await expect(page.locator('.agenda-mes-nome')).toHaveText(['Dezembro']);
    await page.getByRole('tab', { name: 'Tudo' }).click();
    await expect(page.locator('.agenda-mes .item-lista')).toHaveCount(3);
});

test('Agenda: quem não serve em nenhum culto não vê o filtro', async ({ page, simular }) => {
    await simular.abrir('#/agenda', umaConta(), { culto: [{ id: 'c1', nome: 'Culto da Família', rotulo: null, estado: 'ativo', data: '2026-11-29', horario: '18:00:00', escala: [] }] });
    await expect(page.locator('.agenda-mes-nome')).toHaveText(['Semana que vem']);
    await expect(page.locator('.agenda-filtro')).toBeHidden();
});

// Sair precisa funcionar com sinal ruim e não derrubar os outros aparelhos (D165)
test('Sair sem internet sai mesmo, e só deste aparelho', async ({ page, simular }) => {
    await simular.abrir('#/voce', umaConta());
    const pedidos = [];
    await page.route('**/auth/v1/logout**', (rota) => {
        pedidos.push(new URL(rota.request().url()).search);
        return rota.abort('internetdisconnected');
    });
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Que bom ter você aqui');
    expect(pedidos).toEqual(['?scope=local']);
});

test('Sair da tela de espera também desliga os avisos deste aparelho (D165)', async ({ page, simular }) => {
    await page.addInitScript(() => {
        const inscricao = { endpoint: 'https://push.teste/aparelho', unsubscribe: async () => true };
        navigator.serviceWorker.getRegistration = async () => ({ pushManager: { getSubscription: async () => inscricao } });
    });
    await simular.abrir('#/inicio', umaConta({ estado: 'pendente' }));
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Que bom ter você aqui');
    expect(simular.chamadas.find((c) => c.tabela === 'dispositivo_push')).toMatchObject({ metodo: 'DELETE' });
});


const MEMBROS_MIDIA = [
    { pessoa_id: 'p-eu', e_lider: true, ativo: true, pessoa: { id: 'p-eu', nome: 'Ana Souza', apelido: 'Ana', foto: null, ativa: true } },
    { pessoa_id: 'p-davi', e_lider: false, ativo: true, pessoa: { id: 'p-davi', nome: 'Davi Lima', apelido: 'Davi', foto: null, ativa: true } },
];
const MINISTERIO_MIDIA = [{ id: MIDIA, nome: 'Mídia', ativo: true, membro_ministerio: MEMBROS_MIDIA }];
const CULTO_MIDIA = {
    id: 'culto-midia-1', nome: 'Culto da Família', rotulo: null, data: '2026-11-29',
    horario: '18:00:00', estado: 'ativo',
    escala: [{ id: 'escala-midia-1', ministerio_id: MIDIA, estado: 'publicada',
        escala_item: [
            { id: 'item-midia-1', pessoa_id: 'p-eu', funcao_midia: 'foto_video',
                pessoa: { id: 'p-eu', nome: 'Ana Souza', apelido: 'Ana', foto: null } },
            { id: 'item-midia-2', pessoa_id: 'p-davi', funcao_midia: 'redes_sociais',
                pessoa: { id: 'p-davi', nome: 'Davi Lima', apelido: 'Davi', foto: null } },
        ] }],
};

test('integrante de Mídia vê a escala como a do Louvor, com a função dele em destaque', async ({ page, simular }) => {
    await simular.abrir('#/midia/escala', umaConta({ midia: true }), {
        ministerio: [{ ...MINISTERIO_MIDIA[0], membro_ministerio: MEMBROS_MIDIA.map((v) => ({ ...v, e_lider: false })) }],
        culto: [CULTO_MIDIA, { ...CULTO_MIDIA, id: 'culto-midia-2', data: '2026-11-30', escala: [] }],
    });
    await expect(page.getByRole('heading', { name: 'Mídia' })).toBeVisible();
    await expect(page.locator('.destaque-area')).toContainText('Sua próxima escala');
    await expect(page.locator('.destaque-area')).toContainText('Foto e vídeo');
    await expect(page.locator('.semana-escala')).toHaveCount(1);
    await expect(page.locator('.bloco-dia')).toHaveCount(2);
    const lista = page.locator('.cartao-culto.vis .lista-pessoas');
    await expect(lista).toContainText('Foto e vídeo');
    await expect(lista).toContainText('Ana');
    await expect(lista).toContainText('Redes sociais');
    await expect(lista).toContainText('Davi');
    await expect(page.locator('.lista-cultos')).not.toContainText('Rascunho');
    await expect(page.getByRole('link', { name: 'Montar' })).toHaveCount(0);
});

test('integrante de Mídia avisa que não vai, e a liderança é avisada pelo banco', async ({ page, simular }) => {
    await simular.abrir('#/midia/escala', umaConta({ midia: true }), {
        ministerio: [{ ...MINISTERIO_MIDIA[0], membro_ministerio: MEMBROS_MIDIA.map((v) => ({ ...v, e_lider: false })) }],
        culto: [CULTO_MIDIA],
    });
    await page.locator('.cartao-culto.vis').getByRole('button', { name: 'Não vou poder ir' }).click();
    await page.getByRole('button', { name: 'Avisar que não vou' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'marcar_presenca')?.args)
        .toMatchObject({ p_escala: 'escala-midia-1', p_vai: false });
});

test('líder de Mídia monta no calendário: um toque em cada função salva', async ({ page, simular }) => {
    await simular.abrir('#/midia/montar', umaConta({ midia: true, liderMidia: true }), {
        ministerio: MINISTERIO_MIDIA,
        culto: [{ ...CULTO_MIDIA, escala: [] }],
    });
    // Hoje é 23/11: depois do dia 20 o Montar já abre no mês seguinte (como no Louvor)
    await page.getByRole('button', { name: 'Mês anterior' }).click();
    await expect(page.locator('.cal-sete')).toBeVisible();
    await page.getByRole('button', { name: /Domingo 29: Culto da Família, falta escalar/ }).click();
    const folha = page.getByRole('dialog');
    await expect(folha).toBeVisible();
    await folha.getByRole('radiogroup', { name: 'Foto e vídeo' }).getByRole('radio', { name: /Ana/ }).click();
    // Quem já está numa função não pode ficar na outra
    await expect(folha.getByRole('radiogroup', { name: 'Redes sociais' }).getByRole('radio', { name: /Ana/ })).toBeDisabled();
    expect(simular.chamadas.find((c) => c.rpc === 'definir_funcoes_midia_culto')).toBeUndefined();
    await folha.getByRole('radiogroup', { name: 'Redes sociais' }).getByRole('radio', { name: /Davi/ }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'definir_funcoes_midia_culto')?.args)
        .toMatchObject({ p_culto: 'culto-midia-1', p_foto_video: 'p-eu', p_redes_sociais: 'p-davi', p_publicar: false });
});

test('líder de Mídia publica os rascunhos do mês de uma vez', async ({ page, simular }) => {
    const rascunho = { ...CULTO_MIDIA, escala: [{ ...CULTO_MIDIA.escala[0], estado: 'rascunho' }] };
    await simular.abrir('#/midia/montar', umaConta({ midia: true, liderMidia: true }), {
        ministerio: MINISTERIO_MIDIA,
        culto: [rascunho],
    });
    await page.getByRole('button', { name: 'Mês anterior' }).click();
    await page.getByRole('button', { name: 'Publicar 1 culto' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.tabela === 'escala' && c.metodo === 'PATCH'))
        .toMatchObject({ corpo: { estado: 'publicada' } });
    expect(simular.chamadas.find((c) => c.tabela === 'escala' && c.metodo === 'PATCH').filtro).toContain('escala-midia-1');
});

test('a permissão atual do ministério prevalece sobre a cópia antiga da sessão', async ({ page, simular }) => {
    // A sessão ainda diz membro, mas o banco já promoveu a pessoa a líder.
    // O roteador não pode redirecionar antes de a tela conferir o vínculo atual.
    await simular.abrir('#/midia/montar', umaConta({ midia: true }), {
        ministerio: MINISTERIO_MIDIA,
        culto: [{ ...CULTO_MIDIA, escala: [] }],
    });
    await expect(page.getByRole('heading', { name: 'Mídia' })).toBeVisible();
    await expect(page.locator('.cal-sete')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Montar' })).toBeVisible();
});

test('falha ao carregar a escala de Mídia apresenta erro e opção de tentar de novo', async ({ page, simular }) => {
    await simular.abrir('#/midia/escala', umaConta({ midia: true }), {
        ministerio: MINISTERIO_MIDIA,
        erros: { culto: { code: 'XX000', message: 'Falha simulada ao consultar cultos.' } },
    });
    await expect(page.getByText('Não foi possível carregar a escala.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
});

test('integrante de Mídia não acessa a montagem', async ({ page, simular }) => {
    await simular.abrir('#/midia/montar', umaConta({ midia: true }), {
        ministerio: [{ ...MINISTERIO_MIDIA[0], membro_ministerio: MEMBROS_MIDIA.map((v) => ({ ...v, e_lider: false })) }],
        culto: [CULTO_MIDIA],
    });
    await expect(page).toHaveURL(/#\/midia\/escala$/);
    await expect(page.getByRole('heading', { name: 'Mídia' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Montar' })).toHaveCount(0);
    await expect(page.locator('.cal')).toHaveCount(0);
});

test('admin pode consultar escala publicada de Mídia, sem poder montar', async ({ page, simular }) => {
    await simular.abrir('#/midia/escala', umaConta({ admin: true }), {
        ministerio: MINISTERIOS.map((m) => m.nome === 'Mídia' ? { ...m, membro_ministerio: [] } : m),
        culto: [CULTO_MIDIA],
    });
    await expect(page.getByRole('heading', { name: 'Mídia' })).toBeVisible();
    await expect(page.locator('.cartao-culto.vis .lista-pessoas')).toContainText('Foto e vídeo');
    await expect(page.locator('.cartao-culto.vis .lista-pessoas')).toContainText('Redes sociais');
    await expect(page.getByRole('link', { name: 'Montar' })).toHaveCount(0);
});

// D177: o culto pode trazer a escala do Louvor e a da Mídia. A do Louvor tem
// que ser a do Louvor mesmo que a da Mídia venha primeiro.
const ESCALA_LOUVOR_DO_CULTO = { id: 'escala-louvor-1', estado: 'publicada', ministerio: { nome: 'Louvor' },
    escala_grupo: [], escala_item: [{ id: 'item-louvor-1', pessoa_id: 'p-joao', instrumento_exibido: ['Violão'], saiu_em: null,
        pessoa: { nome: 'João Pereira', apelido: 'João', foto: null } }] };
const ESCALA_MIDIA_DO_CULTO = { ...CULTO_MIDIA.escala[0], ministerio: { nome: 'Mídia' },
    escala_grupo: [], escala_item: CULTO_MIDIA.escala[0].escala_item.map((i) => ({ ...i, instrumento_exibido: [], saiu_em: null })) };

test('a Escala do Louvor mostra a escala do Louvor quando o culto também tem a da Mídia', async ({ page, simular }) => {
    await simular.abrir('#/escala', umaConta({ louvor: true, midia: true }), {
        culto: [{ ...CULTO_MIDIA, repertorio_item: [], escala: [ESCALA_MIDIA_DO_CULTO, ESCALA_LOUVOR_DO_CULTO] }],
    });
    const cartao = page.locator('.cartao-culto.vis');
    await expect(cartao.locator('.lista-pessoas')).toContainText('João');
    await expect(cartao.locator('.lista-pessoas')).not.toContainText('Davi');
    await expect(cartao).not.toContainText('Você toca');
});

test('quem só está na Mídia não ganha a aba Escala do Louvor', async ({ page, simular }) => {
    const conta = umaConta({ midia: true });
    conta.pessoa.escalado = [{ id: 'item-midia-1', funcao_midia: 'foto_video' }];
    await simular.abrir('#/escala', conta, { repertorio_item: [], culto: [] });
    // #/escala cai em Repertórios, sem a aba Escala
    const partes = page.getByRole('navigation', { name: 'Partes do Louvor' });
    await expect(partes.getByRole('link', { name: 'Repertórios' })).toHaveAttribute('aria-current', 'page');
    await expect(partes.getByRole('link', { name: 'Escala' })).toHaveCount(0);
});

test('Início: o compromisso da Mídia mostra a função e leva para a escala da Mídia', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ midia: true }), {
        culto: [{ ...CULTO_MIDIA, escala: [ESCALA_MIDIA_DO_CULTO] }],
    });
    const compromisso = page.locator('.inicio-compromisso.meu, .inicio-compromisso.compacto').first();
    await expect(compromisso).toContainText('Foto e vídeo');
    await expect(compromisso).toHaveAttribute('href', '#/midia/escala');
});

// --- Acesso de quem chega (D179) --------------------------------------------
// Sem sessão: abre o app "deslogado" e devolve o que foi enviado ao cadastro
async function abrirDeslogado(page, hash = '') {
    const cadastros = [];
    await page.route('https://api.pwnedpasswords.com/**', (rota) => rota.fulfill({ body: '' }));
    await page.route('https://hqalztygktkabwybmdyl.supabase.co/**', (rota) => {
        const caminho = new URL(rota.request().url()).pathname;
        if (caminho.endsWith('/signup')) cadastros.push(rota.request().postDataJSON());
        const corpo = caminho.endsWith('/settings') ? { external: { google: true } } : {};
        return rota.fulfill({ contentType: 'application/json', body: JSON.stringify(corpo) });
    });
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'standalone', { get: () => true });
        const mm = window.matchMedia.bind(window);
        window.matchMedia = (q) => (q.includes('standalone')
            ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }
            : mm(q));
    });
    await page.goto(`/${hash}`);
    return cadastros;
}

test('a abertura monta a logo, pula com um toque e entrega as boas-vindas', async ({ page }) => {
    await abrirDeslogado(page);
    await expect(page.locator('#abertura .mi-frase')).toContainText('FAMÍLIA');
    await page.locator('#abertura').click();
    await expect(page.locator('#abertura')).toHaveCount(0, { timeout: 2000 });
    await expect(page.getByRole('heading', { name: 'Que bom ter você aqui' })).toBeVisible();
    await expect(page.getByRole('img', { name: /uma igreja família/i })).toBeVisible();
});

test('quem é novo responde uma pergunta por tela e o cadastro leva o nome', async ({ page }) => {
    const cadastros = await abrirDeslogado(page);
    await page.getByRole('link', { name: 'Sou novo aqui' }).click();
    await page.getByRole('button', { name: 'Usar meu e-mail' }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('alert')).toHaveText('Escreva seu nome.');
    await page.getByLabel('Seu nome').fill('Marina');
    await page.getByLabel('Seu nome').press('Enter');
    await page.getByLabel('E-mail').fill('marina@teste.com');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.getByLabel('E-mail')).toHaveValue('marina@teste.com');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.getByLabel('Senha').fill('uma-senha-de-teste');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect.poll(() => cadastros[0]).toMatchObject({ email: 'marina@teste.com', data: { nome: 'Marina' } });
});

test('já tenho conta leva ao login, e o voltar retorna às boas-vindas', async ({ page }) => {
    await abrirDeslogado(page);
    await page.getByRole('link', { name: 'Já tenho conta' }).click();
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
    await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
    await expect(page.getByText('Peça uma senha nova ao administrador.')).toBeVisible();
    await page.getByRole('link', { name: 'Voltar' }).click();
    await expect(page.getByRole('link', { name: 'Sou novo aqui' })).toBeVisible();
});

test('quem já disse o nome não responde de novo e pode pular as áreas', async ({ page, simular }) => {
    await page.addInitScript(() => sessionStorage.setItem('iejb-nome-informado', '1'));
    await simular.abrir('#/inicio', umaConta({ estado: 'pendente', apresentou: false }), {
        rpc: { ministerios_para_escolher: MINISTERIOS.map(({ id, nome }) => ({ id, nome })), apresentar_me: null },
    });
    await expect(page.getByRole('heading', { name: 'Onde você serve?' })).toBeVisible();
    await expect(page.getByLabel('Como quer ser chamado?')).toBeHidden();
    await page.getByRole('button', { name: 'Pular por agora' }).click();
    await expect.poll(() => simular.chamadas.find((c) => c.rpc === 'apresentar_me')?.args)
        .toMatchObject({ p_nome: 'Ana Souza', p_titulo: 'membro', p_ministerios: [] });
});

test('a espera mostra em que etapa o pedido está', async ({ page, simular }) => {
    await simular.abrir('#/inicio', umaConta({ estado: 'pendente' }));
    await expect(page.getByRole('heading', { name: 'Quase lá, Ana' })).toBeVisible();
    await expect(page.locator('.etapas [aria-current="step"]')).toHaveText('Liderança conferindo');
});

// --- Financeiro: fechamento do mês (D182) e em espécie / digital (D183) ------------
const CONTAS_FIN = [
    { id: 'cx', nome: 'Caixa', tipo: 'dinheiro', ordem: 1, ativa: true, saldo_inicial_centavos: 0, saldo_inicial_em: '2026-10-01' },
    { id: 'pb', nome: 'PagBank', tipo: 'banco', ordem: 2, ativa: true, saldo_inicial_centavos: 100000, saldo_inicial_em: '2026-10-01' },
];
const lanc = (id, tipo, data, valor, conta, extra = {}) => ({ id, tipo, data, valor_centavos: valor, conta_id: conta, conta_destino_id: null,
    categoria_id: tipo === 'entrada' ? 'diz' : tipo === 'saida' ? 'agu' : null, descricao: null, forma: conta === 'cx' ? 'dinheiro' : 'pix',
    contagem_id: null, culto_id: null, cancelado_em: null, motivo_cancelamento: null, criado_em: `${data}T20:00:00Z`,
    criado: { nome: 'Marta', apelido: null }, contagem: null, ...extra });
// Hoje é 23/11. Caixa: 500 em outubro, +300 em novembro (contagem conferida), −100 levados ao PagBank.
// PagBank: 1.000 de saldo inicial, −200 da luz, +100 do depósito. Fim de novembro: 700 + 900.
const DADOS_FIN = {
    conta_financeira: CONTAS_FIN,
    categoria_financeira: [{ id: 'diz', nome: 'Dízimos', tipo: 'entrada', papel: 'dizimos', ativa: true }, { id: 'agu', nome: 'Água e luz', tipo: 'saida', papel: null, ativa: true }],
    lancamento: [
        lanc('l1', 'entrada', '2026-10-10', 50000, 'cx'),
        lanc('l2', 'entrada', '2026-11-08', 30000, 'cx', { contagem_id: 'k1', culto_id: 'cu-8', contagem: { modo: 'conferente', testemunha_nome: null, conferente: { nome: 'Rui', apelido: null } } }),
        lanc('l3', 'saida', '2026-11-10', 20000, 'pb'),
        lanc('l4', 'transferencia', '2026-11-12', 10000, 'cx', { conta_destino_id: 'pb', forma: null, categoria_id: null }),
        lanc('l5', 'saida', '2026-11-13', 5000, 'pb', { cancelado_em: '2026-11-13T21:00:00Z', motivo_cancelamento: 'Duplicado' }),
    ],
    contagem: [{ id: 'k2', data: '2026-11-22', culto_id: 'cu-22', dizimos_centavos: 10000, ofertas_centavos: 2000, observacao: null, estado: 'aguardando', motivo: null,
        decidido_em: null, criado_em: '2026-11-22T22:00:00Z', modo: 'conferente', tentativas: 0, testemunha_nome: null, conferente: { nome: 'Rui Alves', apelido: 'Rui' } }],
    culto: [{ id: 'cu-8', nome: 'Culto da Família', data: '2026-11-08', horario: '18:00:00', estado: 'ativo' },
        { id: 'cu-15', nome: 'Culto da Família', data: '2026-11-15', horario: '18:00:00', estado: 'ativo' },
        { id: 'cu-22', nome: 'Culto da Família', data: '2026-11-22', horario: '18:00:00', estado: 'ativo' }],
    rpc: { resumo_financeiro: { contas: [{ id: 'cx', nome: 'Caixa', tipo: 'dinheiro', saldo: 70000 }, { id: 'pb', nome: 'PagBank', tipo: 'banco', saldo: 90000 }],
        entradas: 30000, saidas: 20000, por_categoria: [{ categoria_id: 'diz', nome: 'Dízimos', tipo: 'entrada', total: 30000 }, { categoria_id: 'agu', nome: 'Água e luz', tipo: 'saida', total: 20000 }] } },
};

test('Financeiro: o saldo mostra em espécie e digital, não o nome das contas (D183)', async ({ page, simular }) => {
    await simular.abrir('#/financeiro', umaConta({ cargos: ['tesouraria'] }), DADOS_FIN);
    await expect(page.locator('.fin-saldo-rotulo')).toHaveText('Saldo da igreja hoje');
    await expect(page.locator('.fin-conta-nome')).toHaveText(['Em espécie', 'Digital']);
    await expect(page.locator('.fin-saldo .fin-conta-valor')).toHaveText(['R$ 700,00', 'R$ 900,00']);
    // A tesouraria começa pela lista; a transferência diz de onde para onde pela natureza
    await expect(page.getByRole('tab', { name: 'Lançamentos' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.fin-linha.transferencia .fin-linha-titulo')).toHaveText('Em espécie → Digital');
    await expect(page.locator('.fin-numeros dt')).toHaveText(['Entrou', 'Saiu', 'Sobrou']);
});

test('Financeiro: o fechamento mostra começo e fim do mês por conta e o que falta conferir (D182)', async ({ page, simular }) => {
    await simular.abrir('#/financeiro', umaConta({ cargos: ['tesouraria'] }), DADOS_FIN);
    await page.getByRole('tab', { name: 'Resumo' }).click();
    const fech = page.locator('.fech');
    await expect(fech.locator('.fech-linha-tempo strong')).toHaveText(['R$ 1.500,00', 'R$ 1.600,00']);
    await expect(fech.locator('.fech-variacao')).toContainText('+ R$ 100,00');
    await expect(fech.locator('.fech-conta').first()).toContainText('Em espécie');
    await expect(fech.locator('.fech-conta').first().locator('.fech-para')).toHaveText('R$ 700,00');
    await expect(fech.locator('.fech-conta').first().locator('.fech-de')).toHaveText('começou com R$ 500,00');
    await expect(fech.locator('.fech-conta').nth(1)).toContainText('Confira com o extrato do PagBank');
    await expect(fech.locator('.fech-checagem-titulo')).toHaveText('Antes de fechar');
    await expect(fech.locator('.fech-item')).toHaveText([
        'Pendente: Contagem de 22/11 esperando Rui conferir',
        'Sem contagem lançada: Culto da Família (15/11)',          // o de 22/11 tem contagem esperando
        '1 lançamento cancelado, com motivo no histórico',
    ]);
    await expect(fech.locator('.fech-checagem-apoio')).toHaveText('1 contagem conferida por duas pessoas');
});

test('Financeiro: o pastor abre direto no Resumo, sem as dicas da tesouraria (D182)', async ({ page, simular }) => {
    await simular.abrir('#/financeiro', umaConta({ titulo: 'pastor', cargos: ['ve_financeiro'] }), DADOS_FIN);
    await expect(page.getByRole('tab', { name: 'Resumo' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.fech-linha-tempo strong')).toHaveText(['R$ 1.500,00', 'R$ 1.600,00']);
    await expect(page.locator('.fech')).not.toContainText('Confira com');
    await expect(page.locator('.fech')).not.toContainText('Sem contagem lançada');
    await expect(page.locator('.fech')).toContainText('A tesouraria resolve as pendências pelo app.');
    await expect(page.getByRole('button', { name: 'Lançar' })).toHaveCount(0);
});

test('Financeiro: saídas muito acima do normal não dizem "nada fora do normal" (D182)', async ({ page, simular }) => {
    const meses = ['2026-08-10', '2026-09-10', '2026-10-10'].map((d, i) => lanc(`h${i}`, 'saida', d, 20000, 'pb'));
    await simular.abrir('#/financeiro', umaConta({ titulo: 'pastor', cargos: ['ve_financeiro'] }), {
        ...DADOS_FIN, lancamento: [...meses, lanc('n1', 'saida', '2026-11-10', 60000, 'pb')] });
    await expect(page.locator('.fin-pontos')).toContainText('Saídas 200% acima do normal (R$ 200,00)');
    await expect(page.locator('.fin-pontos')).not.toContainText('Nada fora do normal');
});

test('quem contou não confere o próprio QR (D186)', async ({ page, simular }) => {
    await simular.abrir(`#/testemunha/${'a'.repeat(64)}`, umaConta({ cargos: ['tesouraria'] }), { rpc: { testemunha_abrir: { situacao: 'mesma_pessoa' } } });
    await expect(page.getByText('Este QR é seu')).toBeVisible();
    await expect(page.getByText('Quem confere é outra pessoa')).toBeVisible();
});
