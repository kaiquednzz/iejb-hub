// Contas do Caderno do Louvor (D168): o que a ficha da música, a divisória
// do mês e "O ano em músicas" mostram. Só funções puras sobre a lista de
// cultos que o caderno já buscou (nenhuma ida ao banco).
//
// "Tocada" segue a regra do caderno: culto ativo que já aconteceu e tem
// repertório. Uma música conta uma vez por culto, mesmo que apareça duas
// vezes no repertório (é assim que a busca do caderno já contava).

// Cada culto em que a música foi tocada, com o tom daquele dia
function vezesDaMusica(cultos, musicaId) {
    const vezes = [];
    for (const c of cultos) {
        const item = c.repertorio_item.find((i) => i.musica.id === musicaId);
        if (item) vezes.push({ culto: c, tom: item.tom || null });
    }
    return vezes;
}

// Ficha da música: quantas vezes, os tons (do mais usado ao menos), os
// meses e as datas. `cultos` em ordem de data, como o caderno guarda.
export function fichaDaMusica(cultos, musicaId) {
    const vezes = vezesDaMusica(cultos, musicaId);
    const tons = new Map();   // tom -> { vezes, ultima }
    for (const v of vezes) {
        if (!v.tom) continue;
        const t = tons.get(v.tom) ?? { vezes: 0, ultima: '' };
        t.vezes++;
        t.ultima = v.culto.data;
        tons.set(v.tom, t);
    }
    const porMes = new Map();
    for (const v of vezes) {
        const mes = v.culto.data.slice(0, 7);
        porMes.set(mes, (porMes.get(mes) ?? 0) + 1);
    }
    return {
        vezes: vezes.length,
        cultos: vezes.map((v) => v.culto),
        // Empate: o tom mais recente na frente (é o que o grupo lembra)
        tons: [...tons].map(([tom, t]) => ({ tom, ...t }))
            .sort((a, b) => b.vezes - a.vezes || b.ultima.localeCompare(a.ultima)),
        porMes,
        primeira: vezes[0]?.culto ?? null,
        ultima: vezes.at(-1)?.culto ?? null,
    };
}

// As mais cantadas de um conjunto de cultos (o mês, o ano). Empate: a que
// foi tocada mais recentemente vem antes; depois, ordem do título.
export function maisCantadas(cultos, { limite = 5, minimo = 1 } = {}) {
    const contagem = new Map();
    for (const c of cultos) {
        const vistas = new Set();
        for (const i of c.repertorio_item) {
            if (vistas.has(i.musica.id)) continue;
            vistas.add(i.musica.id);
            const r = contagem.get(i.musica.id) ?? { musica: i.musica, vezes: 0, ultima: '' };
            r.vezes++;
            r.ultima = c.data;
            contagem.set(i.musica.id, r);
        }
    }
    return [...contagem.values()]
        .filter((r) => r.vezes >= minimo)
        .sort((a, b) => b.vezes - a.vezes || b.ultima.localeCompare(a.ultima) || a.musica.titulo.localeCompare(b.musica.titulo, 'pt-BR'))
        .slice(0, limite);
}

// O tom em que mais se cantou (contando cada música de cada culto)
export function tomMaisUsado(cultos) {
    const tons = new Map();
    let total = 0;
    for (const c of cultos) for (const i of c.repertorio_item) {
        if (!i.tom) continue;
        tons.set(i.tom, (tons.get(i.tom) ?? 0) + 1);
        total++;
    }
    if (!total) return null;
    const [tom, vezes] = [...tons].sort((a, b) => b[1] - a[1])[0];
    return { tom, vezes, total };
}

// Os números de um conjunto de cultos
export function numerosDe(cultos) {
    const musicas = new Set();
    let vezes = 0;
    for (const c of cultos) {
        const doCulto = new Set(c.repertorio_item.map((i) => i.musica.id));
        vezes += doCulto.size;
        for (const id of doCulto) musicas.add(id);
    }
    return { cultos: cultos.length, musicas: musicas.size, vezes };
}

// Os dias de um mês ('AAAA-MM') e em quais teve culto: a régua da divisória
export function reguaDoMes(mesId, cultos) {
    const [a, m] = mesId.split('-').map(Number);
    const dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
    const comCulto = new Set(cultos.map((c) => Number(c.data.slice(8, 10))));
    return Array.from({ length: dias }, (_, i) => ({ dia: i + 1, culto: comCulto.has(i + 1) }));
}
