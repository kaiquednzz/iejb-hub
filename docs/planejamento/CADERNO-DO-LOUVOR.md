# Caderno do Louvor (proposta)

> Status: 💡 Proposto (28/11/2026). Ideia do Kaique: os Repertórios viram um caderno de registros dos cultos, um memorial do que o Louvor tocou e de quem serviu.

## Ideia em uma frase

Cada culto que passou vira uma página de caderno: a data escrita à mão, as músicas na ordem com o tom na margem, quem serviu, os carimbos do dia (Ceia, Natal, cantata) e, quando tiver, a foto do culto presa com fita. As páginas se folheiam com o dedo.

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
| Foto | Polaroid com fita, levemente torta, tocar amplia | `mural_publicacao` com `culto_id` (ver decisão das fotos) |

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
- **Computador: página dupla aberta** (duas páginas lado a lado com a lombada no meio).
- Lupa no topo: digitar troca o caderno pela lista de resultados ("tocada 3 vezes · última em ..."); tocar num resultado abre o caderno naquela página.
- Cada página é uma `section` com `aria-roledescription="página"`, e uma região viva anuncia "Domingo, 23 de novembro, página 3 de 41".

## Desempenho

- Só ficam montadas a página atual e duas de cada lado; as outras são reservas de espaço do mesmo tamanho.
- Dados por mês (a paginação de 40 cultos que já existe), e as fotos carregam só quando a página chega perto.
- Notas de margem calculadas uma vez por ano carregado, não a cada virada.

## Dados e banco

Quase tudo já existe. Pendências:

1. **Repertório passado para a igreja toda** (migração `20261128000200`, branch `repertorio-da-igreja`): sem ela, quem não é do Louvor abre o caderno vazio.
2. **Fotos somem em 90 dias** (D70), menos as que a Comunicação marca "guardar". Para um memorial, a foto do culto precisa ficar. Opções: (a) mostrar só as guardadas; (b) a primeira foto de cada culto fica guardada sozinha. Uma foto por culto, ~100 por ano, ~25 MB por ano, longe do limite do plano gratuito.

## Fases

1. Caderno com capa, divisórias, páginas, folhear com animação, busca integrada, tema escuro, página dupla no computador.
2. Notas de margem e "O ano em músicas".
3. Fotos (depois da decisão acima).
