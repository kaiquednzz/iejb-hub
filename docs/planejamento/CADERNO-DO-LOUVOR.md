# Caderno do Louvor (proposta)

> Status: ✅ Fase 1 feita (D91, 28/11/2026). Ideia do Kaique: um caderno de registros dos cultos, um memorial do que o Louvor tocou e de quem serviu.
>
> Decisões do Kaique: o caderno abre por um botão nos Repertórios ("Abrir caderno"); a lista e a busca continuam sendo a tela. **Sem fotos.**

## Ideia em uma frase

Cada culto que passou vira uma página de caderno: a data escrita à mão, as músicas na ordem com o tom na margem, quem serviu e os carimbos do dia (Ceia, Natal). As páginas se folheiam com o dedo.

## O que não fazer

- **Nada de "page curl" 3D de biblioteca de flipbook.** Fica pesado no celular, briga com a rolagem nativa, quebra o leitor de tela e é exatamente o tipo de efeito que entrega que é web.
- **Não esconder a busca.** O uso diário dos líderes é "quando tocamos essa?" e "o que tocamos domingo?". O caderno é a vitrine; a busca continua a um toque.
- **Sem gradiente** (regra do projeto): papel, pauta e sombra são cores sólidas com opacidade, e a pauta é um padrão SVG.

## Estrutura

1. **Capa do ano**, em vermelho IEJB (`--cor-marca-capa`): "Caderno do Louvor · 2026", quantos cultos e quantas músicas. Cada ano é um volume, e dá pra trocar de ano.
2. **Divisórias por mês**: abas na borda do caderno (no topo no celular, na lateral no computador). Tocar numa aba pula direto pro mês.
3. **Uma página por culto**, do mais novo para o mais antigo.
4. **Última página do ano: "O ano em músicas"**: as mais tocadas, as que estrearam e quantos cultos tiveram louvor. Sem ranking de pessoas (ninguém precisa ser comparado).

## Anatomia da página

| Parte | Conteúdo | De onde vem |
|---|---|---|
| Cabeçalho | "Domingo, 23 de novembro" em letra manuscrita, nome do culto, grupo | `culto`, `escala_grupo` |
| Carimbos | Ceia, época (selo do Advento, Páscoa), evento especial | `culto.rotulo`, `util/epocas.js`, `eventoDoCulto` |
| Músicas | Lista numerada, tom num círculo na margem; tocar abre o "Ouvir" | `repertorio_item`, `folhaOuvir` |
| Notas de margem | "Primeira vez que tocamos", "12ª vez", "Não tocávamos desde março" | Calculado no app a partir do histórico |
| Quem serviu | Nomes como assinaturas, instrumento pequeno embaixo; a Mesa entra | `escala_item` (sem quem marcou "não vou") |

A letra manuscrita fica só nos detalhes (data, notas de margem). Músicas e nomes usam a fonte do app, pela leitura de quem tem vista cansada. O tamanho de texto (D87) vale no caderno inteiro.

**Papel:** creme no tema claro, com pauta fina e margem vermelha. No escuro, o caderno vira capa preta com papel grafite (sem branco estourando à noite).

## Folhear: rolagem e animação

- **Rolagem nativa horizontal com `scroll-snap`** (uma página por vez, `scroll-snap-stop: always`). O dedo manda: tem inércia, dá pra voltar no meio do gesto e funciona igual em iPhone e Android.
- **A "virada" é ligada à rolagem** (`animation-timeline: view(inline)`): a página que sai gira até uns 8° no eixo da lombada, com perspectiva, e escurece um pouco do lado da lombada; a que entra assenta. Só usa `transform` e `opacity`, então roda na GPU a 60 fps e acompanha o dedo exatamente. Onde o navegador não tem animação por rolagem, sobra o deslize com snap, que já é bom.
- **Pilha de páginas**: 2 ou 3 bordas finas aparecendo atrás da página atual, mais grossas no começo do caderno e mais finas no fim, pra dar a sensação de volume.
- **Capa abrindo**: na primeira vez da sessão, a capa gira na lombada (mola do app, ~0,6 s) e revela a primeira página. Nas próximas, abre direto.
- **Pular pra uma página** (divisória ou resultado da busca): passada rápida de 3 ou 4 páginas fantasmas e para na certa, em vez de teleporte. Pulos longos não animam página por página.
- **Reduzir movimento**: sem giro nem passada, só a troca simples.

## Navegação e acessibilidade

- Botões grandes ‹ › embaixo e "23 de 41" no meio, pra quem não sabe que pode arrastar. No computador, setas do teclado.
- Cada página é uma `section` com `aria-roledescription="página"`, e uma região viva anuncia "Domingo, 23 de novembro, página 3 de 41".

## Desempenho

- Uma busca só (o histórico inteiro): ~100 cultos por ano é leve, e as notas de margem precisam de tudo.
- Todas as páginas ficam montadas. Se um dia passar de alguns anos de histórico, montar só as páginas perto da atual.
- Notas de margem calculadas uma vez por ano carregado, não a cada virada.

## Como ficou (fase 1)

- Código: `app/src/telas/caderno.js` e `app/src/estilo/caderno.css`; rota `#/caderno` (tela cheia, sem barras).
- Notas de margem só nos marcos (5ª, 10ª, 15ª vez...) e em "não tocávamos desde..." (60 dias ou mais). Sem "primeira vez": o histórico só começa em nov/2026 e quase tudo pareceria estreia.
- "Quem serviu" assina com o tratamento quando o nome começa por Seu, Dona, Irmão... ("Seu Antônio", não "Seu").
- Letra manuscrita: Caveat (OFL), servida pelo app, só nos detalhes.
- Navegação de teclado: setas e Esc. Arrastar de lado nunca vira "voltar" do navegador.

## Próximos passos

1. "O ano em músicas" na última página do ano.
2. Página dupla aberta no computador.
3. Carimbo de evento especial (cantata) ligando o culto ao evento do site.
