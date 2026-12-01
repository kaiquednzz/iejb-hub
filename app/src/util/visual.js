// Itens que se desbloqueiam com os pontos (D158, catálogo ampliado na D160).
// Uma escada por categoria, do mais simples (Centelha, de graça) ao mais
// caprichado (Fogo Consumidor, com movimento); carteirinhas têm mais de uma por nível. Cada um lembra uma
// passagem da Bíblia. O banco confere o nível (privado.item_visual); aqui
// ficam o nome, a passagem e como cada um aparece.
// Cor, gota e enfeite valem no app inteiro (atributos no <html>); a
// carteirinha veste só o cartão. A escolha também fica guardada no aparelho
// para o app já abrir com ela, sem piscar o vermelho padrão.
export const CATEGORIAS = [
    ['card', 'Carteirinha'], ['cor', 'Cor do app'], ['gota', 'Gota da barra'], ['enfeite', 'Enfeite do Início'],
];
// [id, categoria, nome, pontos (piso do nível), passagem, amostra]
export const ITENS = [
    ['linho', 'card', 'Linho Fino', 0, 'Vestes de linho fino, brilhante e puro (Ap 19:8)', 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.06) 0 2px, transparent 2px 5px), linear-gradient(160deg, #6b5a45, #4a3d2e)'],
    ['vitral', 'card', 'Vitral', 80, 'Eu sou a luz do mundo (Jo 8:12)', 'conic-gradient(from 200deg, #8a2357, #224f86, #1f6b4a, #8a6a12, #8a2357)'],
    ['mar', 'card', 'Mar Aberto', 250, 'E as águas se dividiram (Êx 14:21)', 'linear-gradient(90deg, #0d3b66 0 30%, #e9d8a6 30% 70%, #0d3b66 70%)'],
    ['noite', 'card', 'Estrela de Belém', 600, 'Vimos a sua estrela no oriente (Mt 2:2)', 'radial-gradient(circle at 70% 30%, #fff 0 3px, rgb(255 240 200 / 0.5) 4px, transparent 12px), linear-gradient(160deg, #1b2440, #0b1020)'],
    ['sarca', 'card', 'Sarça Ardente', 1200, 'A sarça ardia no fogo e não se consumia (Êx 3:2)', 'radial-gradient(circle at 50% 90%, #ffd36b, #ff7a1a 35%, #b3200e 65%, #3a0a05)'],
    ['ouro', 'card', 'Nova Jerusalém', 2000, 'A cidade era de ouro puro, como vidro limpo (Ap 21:18)', 'linear-gradient(135deg, #6b4708, #e8c25a 45%, #fff2c4 52%, #c9962e 60%, #6e4a0a)'],

    ['areia', 'cor', 'Deserto', 0, 'Quarenta anos o conduziu pelo deserto (Dt 8:2)', '#7A5230'],
    ['oliveira', 'cor', 'Oliveira', 80, 'Como a oliveira verde na casa de Deus (Sl 52:8)', '#3F6B2A'],
    ['ceu', 'cor', 'Céu', 250, 'Os céus proclamam a glória de Deus (Sl 19:1)', '#1D5A8C'],
    ['jordao', 'cor', 'Jordão', 600, 'Jesus foi batizado no Jordão (Mc 1:9)', '#0F6B6B'],
    ['ametista', 'cor', 'Púrpura Real', 1200, 'Lídia, vendedora de púrpura (At 16:14)', '#6A3A8C'],
    ['ofir', 'cor', 'Ouro de Ofir', 2000, 'A rainha está à tua direita, com ouro de Ofir (Sl 45:9)', 'linear-gradient(135deg, #8A6100, #D4A72C)'],

    ['barro', 'gota', 'Barro', 0, 'Como o barro na mão do oleiro (Jr 18:6)', 'linear-gradient(180deg, #e7b49a, #b8694a)'],
    ['ambar', 'gota', 'Mel', 80, 'Terra que mana leite e mel (Êx 3:8)', 'linear-gradient(180deg, #fff3d6, #f6c86b)'],
    ['orvalho', 'gota', 'Orvalho', 250, 'Como o orvalho do Hermom (Sl 133:3)', 'linear-gradient(180deg, #ffffff, #cfe3ef)'],
    ['brasa', 'gota', 'Brasa Viva', 600, 'Uma brasa viva, tirada do altar (Is 6:6)', 'radial-gradient(circle at 50% 70%, #fff0c0, #ff9a5c 50%, #e0481c)'],
    ['coluna', 'gota', 'Coluna de Fogo', 1200, 'De noite, numa coluna de fogo (Êx 13:21)', 'linear-gradient(0deg, #b3200e, #ff7a1a 45%, #ffd36b)'],
    ['gloria', 'gota', 'Glória', 2000, 'A glória do Senhor encheu o tabernáculo (Êx 40:34)', 'conic-gradient(from 0deg, #fff6d6, #ffd1f0, #d6e8ff, #d9ffe8, #fff6d6)'],

    ['trigo', 'enfeite', 'Trigo', 0, 'Se o grão de trigo morrer, dá muito fruto (Jo 12:24)', 'linear-gradient(135deg, #f3e6c4, #d9b86a)'],
    ['estrelas', 'enfeite', 'Estrelas de Abraão', 80, 'Olha para os céus e conta as estrelas (Gn 15:5)', 'radial-gradient(circle at 30% 40%, #f2c66d 0 2px, transparent 3px), radial-gradient(circle at 70% 60%, #f2c66d 0 1.5px, transparent 2.5px), #2a2340'],
    ['pomba', 'enfeite', 'Pomba', 250, 'O Espírito desceu como pomba (Mt 3:16)', 'linear-gradient(160deg, #ffffff, #dde7f2)'],
    ['ramos', 'enfeite', 'Ramos de Oliveira', 600, 'A pomba voltou com uma folha de oliveira (Gn 8:11)', 'linear-gradient(135deg, #e3eedb, #b9d1a6)'],
    ['arco', 'enfeite', 'Arco da Aliança', 1200, 'Pus o meu arco nas nuvens (Gn 9:13)', 'linear-gradient(180deg, #e8524a, #f2a33a, #f5d547, #5cb85c, #3a8fd6, #6a4fb3)'],
    ['labareda', 'enfeite', 'Línguas de Fogo', 2000, 'Línguas como de fogo pousaram sobre cada um (At 2:3)', 'radial-gradient(circle at 50% 80%, #ffcf6b, #e2552b 45%, #8f0d0b)'],

    // D161: dois níveis no topo (Fornalha, Fogo Consumidor) e mais carteirinhas
    ['pergaminho', 'card', 'Pergaminho', 80, 'Traze os livros, principalmente os pergaminhos (2Tm 4:13)', 'repeating-linear-gradient(0deg, rgb(90 60 20 / 0.18) 0 1px, transparent 1px 7px), linear-gradient(160deg, #e9d6a8, #c9a86a)'],
    ['eden', 'card', 'Jardim do Éden', 250, 'Plantou o Senhor Deus um jardim no Éden (Gn 2:8)', 'radial-gradient(circle at 30% 30%, #9fd36b 0 18%, transparent 19%), radial-gradient(circle at 70% 60%, #5fae4a 0 22%, transparent 23%), linear-gradient(160deg, #1f5130, #0f3320)'],
    ['tabuas', 'card', 'Tábuas da Lei', 600, 'Tábuas de pedra, escritas pelo dedo de Deus (Êx 31:18)', 'linear-gradient(90deg, transparent 48%, rgb(0 0 0 / 0.3) 48% 52%, transparent 52%), linear-gradient(160deg, #a9a49a, #6f6a61)'],
    ['fornalha', 'card', 'Fornalha Ardente', 3200, 'Vejo quatro homens soltos, andando no meio do fogo (Dn 3:25)', 'radial-gradient(ellipse at 50% 100%, #fff0b0, #ffb02e 25%, #e8401c 50%, #5a0c04 80%)'],
    ['escada', 'card', 'Escada de Jacó', 3200, 'Os anjos de Deus subiam e desciam por ela (Gn 28:12)', 'linear-gradient(90deg, transparent 40%, rgb(255 236 170 / 0.9) 50%, transparent 60%), linear-gradient(180deg, #0b1636, #23306b)'],
    ['trono', 'card', 'Trono de Glória', 4800, 'Ao redor do trono, um arco-íris como esmeralda (Ap 4:3)', 'conic-gradient(from 0deg, #0fbf7a, #5ad1ff, #b98cff, #ffd36b, #0fbf7a)'],
    ['transfiguracao', 'card', 'Transfiguração', 4800, 'As suas vestes ficaram resplandecentes, muito brancas (Mc 9:3)', 'radial-gradient(circle, #ffffff 0 30%, #fff4d6 50%, #e8d7ff 75%, #c9d8ff)'],
    ['safira', 'cor', 'Safira', 3200, 'Debaixo dos seus pés, como um pavimento de safira (Êx 24:10)', 'linear-gradient(135deg, #0E2A6B, #2F5BD3)'],
    ['esmeralda', 'cor', 'Esmeralda', 4800, 'Um arco-íris semelhante à esmeralda (Ap 4:3)', 'linear-gradient(135deg, #04563A, #0FBF7A)'],
    ['mana', 'gota', 'Maná', 3200, 'Uma coisa miúda, como a geada sobre a terra (Êx 16:14)', 'radial-gradient(circle at 30% 30%, #fff 0 2px, transparent 3px), radial-gradient(circle at 65% 55%, #fff 0 2px, transparent 3px), linear-gradient(180deg, #f7f1e1, #e6dcc2)'],
    ['cristal', 'gota', 'Mar de Vidro', 4800, 'Diante do trono, como um mar de vidro, semelhante ao cristal (Ap 4:6)', 'linear-gradient(120deg, #e6f7ff, #ffffff 35%, #c7ecff 50%, #f3e6ff 65%, #e6f7ff)'],
    ['coroa', 'enfeite', 'Coroa da Vida', 3200, 'Sê fiel até a morte, e dar-te-ei a coroa da vida (Ap 2:10)', 'linear-gradient(160deg, #fff2c4, #e8c25a 45%, #a87a22)'],
    ['coro', 'enfeite', 'Coro Celestial', 4800, 'Uma multidão dos exércitos celestiais, louvando a Deus (Lc 2:13)', 'radial-gradient(circle at 50% 50%, #ffffff 0 12%, #fff3c4 25%, #b9c8ff 55%, #3b3f8f)'],
].map(([id, categoria, nome, pontos, passagem, amostra]) => ({ id, categoria, nome, pontos, passagem, amostra }))
    .sort((a, b) => a.pontos - b.pontos);

// Cores com fundo de cartão próprio no tokens.css (--capa-<cor>)
export const CORES = ITENS.filter((i) => i.categoria === 'cor').map((i) => i.id);

const CHAVE = 'iejb-visual';
const GLOBAIS = ['cor', 'gota', 'enfeite'];

export function aplicarVisual(visual) {
    const v = visual ?? {};
    for (const c of GLOBAIS) {
        if (v[c]) document.documentElement.dataset[c] = v[c];
        else delete document.documentElement.dataset[c];
    }
    try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch { /* vale nesta sessão */ }
}

// Ao abrir: o que estava guardado no aparelho, até a conta chegar
try { aplicarVisual(JSON.parse(localStorage.getItem(CHAVE) ?? '{}')); } catch { /* sem armazenamento */ }
