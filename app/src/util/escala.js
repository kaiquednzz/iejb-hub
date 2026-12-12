// Regras de exibição da escala que valem em mais de uma tela.

// A mesa de som entra na escala como uma "função", igual a um instrumento.
// O nome precisa bater com o usado no banco (migração 11, definir_mesa).
export const FUNCAO_MESA = 'Mesa';

export const fazMesa = (item) => item.instrumento_exibido.includes(FUNCAO_MESA);

// Separa quem toca de quem está na mesa. Quem toca E opera a mesa aparece nos dois.
export function separarMesa(itens) {
    return {
        tocam: itens.filter((i) => i.instrumento_exibido.some((x) => x !== FUNCAO_MESA) || !fazMesa(i)),
        mesa: itens.filter(fazMesa),
    };
}

// "Não vou poder ir" (D35): a pessoa continua na escala, riscada
export const naoVai = (item) => Boolean(item.saiu_em);

// O culto já começou? Comparado no relógio de Brasília (o banco faz igual)
export function cultoJaComecou(culto) {
    const agora = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).format(new Date()).replace(' ', 'T');
    return `${culto.data}T${culto.horario}` <= agora;
}

// --- Mais de um ministério com escala (D177) ----------------------------------
// Um culto pode ter a escala do Louvor e a da Mídia. Toda consulta que embute
// "escala" traz também ministerio:ministerio_id ( nome ), e cada tela pega a
// do seu ministério por aqui (nunca culto.escala[0]: a ordem não é garantida).
// Cópia offline antiga, sem o ministério: quem tem função de Mídia é da Mídia,
// o resto é do Louvor (era o único).
export const MIDIA = 'Mídia';
export const LOUVOR = 'Louvor';
export const ministerioDaEscala = (escala) => escala?.ministerio?.nome
    ?? (escala?.escala_item?.some((i) => i.funcao_midia) ? MIDIA : LOUVOR);
export const escalaDoMinisterio = (culto, nome = LOUVOR) =>
    (culto?.escala ?? []).find((e) => ministerioDaEscala(e) === nome) ?? null;

// As duas funções fixas da Mídia, na ordem em que aparecem
export const FUNCOES_MIDIA = [
    { chave: 'foto_video', nome: 'Foto e vídeo' },
    { chave: 'redes_sociais', nome: 'Redes sociais' },
];
export const nomeDaFuncaoMidia = (chave) => FUNCOES_MIDIA.find((f) => f.chave === chave)?.nome ?? MIDIA;

// O que a pessoa faz no culto, em texto: instrumentos no Louvor, a função na Mídia
export const funcoesDoItem = (item) => (item?.funcao_midia
    ? [nomeDaFuncaoMidia(item.funcao_midia)]
    : (item?.instrumento_exibido ?? []).map((x) => (x === FUNCAO_MESA ? 'Mesa de som' : x)));
