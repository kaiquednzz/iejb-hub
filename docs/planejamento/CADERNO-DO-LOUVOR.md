# Caderno do Louvor (proposta)

> Status: ✅ Fase 1 feita (D91, 28/11/2026); segunda edição (D130), terceira (D168, 04/12/2026) e a folha como papel (D169, 05/12/2026). Ideia do Kaique: um caderno de registros dos cultos, um memorial do que o Louvor tocou e de quem serviu.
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

**Papel:** creme, com pauta fina e margem vermelha. No escuro o caderno continua igual (D130); só a mesa escurece.

## Folhear (D92: folha que vira de verdade)

A primeira versão (D91) deslizava a página com rolagem nativa; o Kaique achou que não parecia caderno. Agora:

- **A folha gira na lombada e curva.** Ela é cortada em 12 tiras verticais encadeadas; cada tira gira um pouco mais que a anterior, e a soma dá a curva do papel (mais forte no meio da virada, nenhuma no começo e no fim). Cada tira mostra a sua fatia de uma cópia da página na frente e papel pautado no verso.
- **Luz e sombra pelo ângulo:** cada tira escurece conforme vira de lado; a página de baixo recebe a sombra da folha e uma sombra desfocada acompanha a ponta. Camadas de cor sólida com opacidade, sem gradiente.
- **Segue o dedo:** a ponta da folha "cai" onde o dedo está. Soltou depois da metade (ou num gesto rápido) termina de virar; senão volta, com a mola do app. Arrasto de pé rola a página; de lado vira.
- **Botões ‹ › e setas do teclado** viram com a mesma animação. Pular longe (sumário, divisória, busca) vira algumas folhas em sequência e para na certa.
- **Capa:** abre girando na lombada, com o pulinho do elástico soltando.
- **Carimbo** bate quando a página chega.
- **Reduzir movimento:** a página só troca.
- Só transform e opacity mudam a cada quadro (JS em requestAnimationFrame só durante a virada).

## Detalhes de caderno de verdade (D92, segunda rodada)

- **Capa:** textura de couro (ruído SVG fixo), costura tracejada, chama da IEJB em baixo-relevo, elástico com volume.
- **Fita marcadora** saindo de baixo do caderno: marca o último culto; tocar leva até ele (a fita balança).
- **Abas das divisórias** saindo da borda direita, uma cor por mês (rodízio de 4); a aba do mês atual fica puxada para fora; tocar vai para a divisória.
- **Divisórias** em papel na cor da aba, com um pedaço de durex segurando o nome do mês.
- **Papel** com textura; **orelha** no canto de baixo (onde se pega para virar); data escrita levemente torta.
- **Folha que passa da lombada some** (o miolo recorta): no celular só cabe uma página, e a folha em pé na lombada parecia defeito.
- O caderno aberto tem a **mesma proporção** do fechado: abre sem esticar.
- **Navegação:** além de arrastar, tocar na beirada direita ou esquerda da folha vira (como em livro); botões ‹ › mais discretos; "Página 3 de 13" à mão.

## Navegação e acessibilidade

- Botões grandes ‹ › embaixo e "23 de 41" no meio, pra quem não sabe que pode arrastar. No computador, setas do teclado.
- Cada página é uma `section` com `aria-roledescription="página"`, e uma região viva anuncia "Domingo, 23 de novembro, página 3 de 41".

## Desempenho

- Uma busca só (o histórico inteiro): ~100 cultos por ano é leve, e as notas de margem precisam de tudo.
- Todas as páginas ficam montadas. Se um dia passar de alguns anos de histórico, montar só as páginas perto da atual.
- Notas de margem calculadas uma vez por ano carregado, não a cada virada.

## Como ficou (fase 1)

- Código: `app/src/telas/caderno.js` e `app/src/estilo/caderno.css`; rota `#/caderno` (tela cheia, sem barras).
- Nos Repertórios: busca no topo e, embaixo, o caderno fechado no tamanho dele, só com o nome na capa (some enquanto busca). Cada cartão de culto tem o botão do livro, que abre o caderno naquela página.
- Dentro do caderno: lupa no topo procura música, artista, data ("22 nov") ou nome do culto; tocar leva à página.
- Notas de margem só nos marcos (5ª, 10ª, 15ª vez...) e em "não tocávamos desde..." (60 dias ou mais). Sem "primeira vez": o histórico só começa em nov/2026 e quase tudo pareceria estreia.
- "Quem serviu" assina com o tratamento quando o nome começa por Seu, Dona, Irmão... ("Seu Antônio", não "Seu").
- Letra manuscrita: Caveat (OFL), servida pelo app, só nos detalhes.
- Navegação de teclado: setas e Esc. Arrastar de lado nunca vira "voltar" do navegador.

## Segunda edição (D130)

Diagnóstico de 30/11/2026: num celular de 360×640 a folha mostrava uma música só (topo, botões, abas e fita comiam quase metade da tela; título e artista quebravam em duas linhas cada). O que mudou:

- **A folha ocupa a tela.** Livro de borda a borda no celular (até 520 px no computador), pauta de 26 px, música em duas linhas, data em uma. Abas dos meses no topo da folha, fita em cima, número da página na margem.
- **Quem serviu com fotos:** rostos sobrepostos + nomes; um toque abre a lista (foto maior, nome assinado, instrumento). As fotos são as do perfil (~25 KB, guardadas no aparelho por um ano).
- **Escuro igual ao claro.** O caderno é um objeto: não muda de cor à noite. Só a mesa escurece.
- **Caderno fechado em 3D** nos Repertórios: faces de uma caixa (capa, lombada, folhas, contracapa), só transform. O nome da troca de tela (`view-transition-name`) fica no palco, fora do livro: no próprio livro ele achata o 3D.
- **Folhear sem gesto escondido:** sem toque na beirada; dica na primeira vez.
- **Modo leve:** `navigator.deviceMemory` ≤ 3 → 6 tiras e sem sombra desfocada.

## Terceira edição (D168)

Os próximos passos da segunda edição, feitos em 04/12/2026:

- **Ficha da música** (`abrirFicha` em `caderno.js`, contas em `caderno-contas.js`). Tocar numa música abre uma ficha de arquivo antes do Ouvir: vezes, há quantos dias foi a última, tons (o principal circulado mais forte), os doze meses com um ponto por vez e as datas, que levam à página. "Tocada" é a regra do caderno, uma vez por culto.
- **Divisória com a régua do mês** (um tracinho por dia, ponto de caneta nos dias de culto, enfeite: o índice já diz as datas) e **mais cantadas no mês** (até 3, só as que voltaram).
- **O ano em músicas**, a última página do ano: números, as 5 mais cantadas com risquinhos de contagem (||||/), o tom do ano e os dias especiais. "Até aqui" no ano corrente. Sem "estreias", pelo mesmo motivo da nota de margem: o caderno começa em nov/2026.
- **Carimbo de evento especial**: culto no mesmo dia e hora de um evento do site, na igreja (regra da D77), ganha um carimbo redondo com a categoria e o nome. Os eventos que já passaram vêm da função `eventos_do_caderno()` (migração `20261205000100`); sem ela, o caderno abre sem carimbo.
- **Página dupla no computador** (900 px ou mais, deitado, 560 px de altura): pares à direita, ímpares à esquerda, a guarda ao lado do sumário. A folha que vira tem a página seguinte no verso, nas mesmas tiras; o miolo continua sendo a página da direita, só deixa a folha passar da lombada.

## A folha vira como papel (D169)

A forma e o movimento da folha estão em `app/src/telas/caderno-folha.js`:

- **Dois ângulos:** H (a parte presa na costura) e T (a ponta). A dobra é T − H e fica nas tiras perto da ponta.
- **Puxando:** a ponta segue o dedo, a costura vem atrás com mola, sempre um pouco enrolada (`ENROLA`).
- **Solta:** a costura cai com aceleração e ar; a ponta vem atrasada e flutua; na mesa quica de leve.
- **Folhas prontas:** a da frente e a de trás ficam montadas e escondidas (`.em-espera`), uma por vez em momento ocioso. Era o engasgo do começo.
- **Luz:** duas metades por tira, com o tom entre o da tira e o da vizinha; brilho quando passa pelo ângulo da luz. Sem gradiente.
- **Descartado:** torção pela altura do dedo (abre fresta entre as tiras).
- **Em aberto:** luz contínua de verdade pede gradiente dentro da tira (a regra do projeto proíbe).

## O que é clicável (D170)

Quieto em repouso, físico ao tocar. Em repouso, os dois traços de caneta (›) numa coluna na margem direita de tudo que abre algo, e a página do índice (p. 3) em tinta azul. Ao tocar, a linha afunda 1 px e o papel embaixo escurece de leve. A "tecla de papel" (um cartão por linha) foi testada e saiu: apagava a pauta e poluía a página. As regras ficam no fim do `caderno.css` (precisam vir depois das definições de cada linha).

## Ideias para depois (sugestões, sem decisão)

1. Carimbo de evento também para culto especial cadastrado sem evento no site (hoje só liga pelo dia e hora).
2. Ficha da música fora do caderno (nos Repertórios e no editor), se o Louvor sentir falta.
