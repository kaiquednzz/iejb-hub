// Itens que se desbloqueiam com os pontos (D158). O banco confere o nível
// (privado.item_visual); aqui ficam os nomes e como cada um aparece.
// Cor, gota e enfeite valem no app inteiro (atributos no <html>); a
// carteirinha veste só o cartão. A escolha também fica guardada no aparelho
// para o app já abrir com ela, sem piscar o vermelho padrão.
export const CATEGORIAS = [
    ['card', 'Carteirinha'], ['cor', 'Cor do app'], ['gota', 'Gota da barra'], ['enfeite', 'Enfeite do Início'],
];
// [id, categoria, nome, pontos (piso do nível), amostra para a escolha]
export const ITENS = [
    ['vitral', 'card', 'Vitral', 80, 'conic-gradient(from 200deg, #7a1d4f, #1d4f7a, #1f6b4a, #8a6a12, #7a1d4f)'],
    ['noite', 'card', 'Noite', 600, 'linear-gradient(160deg, #1b2440, #0b1020)'],
    ['ouro', 'card', 'Ouro', 2400, 'linear-gradient(135deg, #6b4708, #c9962e 55%, #8a5f10)'],
    ['oliveira', 'cor', 'Oliveira', 80, '#3F6B2A'],
    ['ceu', 'cor', 'Céu', 250, '#1D5A8C'],
    ['ametista', 'cor', 'Ametista', 1200, '#6A3A8C'],
    ['ambar', 'gota', 'Âmbar', 250, 'linear-gradient(180deg, #fff3d6, #f6c86b)'],
    ['orvalho', 'gota', 'Orvalho', 600, 'linear-gradient(180deg, #ffffff, #dbe9f2)'],
    ['brasa', 'gota', 'Brasa', 1200, 'linear-gradient(180deg, #ffd29a, #ff8a4c)'],
    ['estrelas', 'enfeite', 'Estrelas', 80, 'radial-gradient(circle at 30% 40%, #f2c66d 0 2px, transparent 3px), radial-gradient(circle at 70% 60%, #f2c66d 0 1.5px, transparent 2.5px), #2a2340'],
    ['ramos', 'enfeite', 'Ramos', 600, 'linear-gradient(135deg, #e3eedb, #b9d1a6)'],
    ['labareda', 'enfeite', 'Labareda', 2400, 'radial-gradient(circle at 50% 80%, #ffcf6b, #e2552b 45%, #8f0d0b)'],
].map(([id, categoria, nome, pontos, amostra]) => ({ id, categoria, nome, pontos, amostra }));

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
