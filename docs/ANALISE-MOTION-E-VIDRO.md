# Análise de motion e vidro líquido (01/12/2026)

Duas lentes sobre o mesmo app: `motion-craft` (movimento com intenção, estilo
Apple) e `liquid-glass-elastic` (material de vidro + física elástica).
Stack: JS puro + Vite + CSS, sem biblioteca de animação.

## 1. Motion (lente motion-craft)

### O que já é bom (e não deve ser mexido)
- Tokens de movimento (`--ease-out`, `--ease-ios`, `--mola` em `linear()` com
  ~4,6% de overshoot, `--dur-*`) e uso consistente.
- Troca de tela por View Transitions, com três linguagens (aba: fade 140 ms;
  avança/volta: empurra a 320–380 ms com `--ease-ios`).
- Pressed com mola (`scale(.97)` rápido na ida, mola ao soltar) em botões,
  linhas, cartões e abas; folhas arrastáveis; contador do saldo; confete.
- `prefers-reduced-motion` tratado na base e em quase toda animação por JS.

### Lacunas encontradas
| # | Achado | Estado |
|---|--------|--------|
| 1 | Reset global de reduced-motion (0,01 ms, 1 iteração) congelava o spinner `.carregando`: sem sinal de espera | **Corrigido** (pulso de opacidade) |
| 2 | Toast saía com a mesma mola da entrada (quicava para baixo ao sair) | **Corrigido** (saída 220 ms acelerando) |
| 3 | Botão secundário/perigo sem cor de pressed; aviso `ok` do formulário aparecia seco | **Corrigido** |
| 4 | Gota da barra de abas: chapada, sem material, deslizava sem deformação | **Corrigido** (ver seção 2) |
| 5 | `@keyframes modulo-entra` (inicio.css) é código morto: nada o usa | Aberto. Religar faria o Início reanimar a cada troca de aba; só vale na 1ª visita da sessão |
| 6 | `.aba` e `.barra-abas` têm regras duplicadas entre `equipe.css` (originais) e `sistema.css` (overrides): risco de manutenção | Aberto |
| 7 | `html[data-tema="escuro"] .botao-secundario:hover` (sistema.css) já tinha override; o `color-mix` do hover que adicionei vale só no claro | Informativo. **Correção de um erro meu**: na rodada anterior afirmei que o hover era rosa no escuro; não era |
| 8 | Reset global usa 0,01 ms em vez de decidir caso a caso | Aberto, baixo risco |
| 9 | **A troca para o Início era "seca"**: vindo de Ministérios/Você a view transition acabava em ~30 ms (as outras, ~480 ms). O esqueleto do cartão de compromisso tinha `view-transition-name: compromisso`; o Início o remove assim que o dado chega, e remover um elemento nomeado no meio da transição faz o Chrome encerrá-la | **Corrigido** (nome só no cartão real, `:not(.esqueleto)`). Medido: 481–496 ms nas três trocas. Confirmado por experimento (com o nome desligado por CSS o resultado era o mesmo) |

## 2. Vidro (lente liquid-glass-elastic)

### Diagnóstico honesto
- **Não há refração real em lugar nenhum**, e não dá para ter sobre DOM vivo
  com CSS/SVG puros: `backdrop-filter` desfoca, não dobra pixels. Refração
  verdadeira exigiria renderizar o fundo num canvas/WebGL controlado.
- A barra de abas **não é vidro, de propósito** (`.barra-fundo` a 97% opaca, sem
  blur): o `backdrop-filter` não enxerga através das camadas de view
  transition, e texto nítido passando por trás atrapalha a leitura. O sistema
  de design do app é "plano, só borda"; vidro em tudo violaria "use com
  parcimônia".
- Onde há vidro real (blur): cabeçalho em cápsula (`::before`) e toast.
  No escuro o cabeçalho fica quase opaco (96%) por legibilidade.

### O que foi implementado (aproximação, rotulada como tal)
Só na **gota** da aba atual, o único elemento "líquido" da navegação:
- Material em camadas: tinta da marca com brilho que clareia para cima, aro de
  luz no topo, aro de sombra embaixo, anel de 1 px e sombra curta. Versão
  própria para o tema escuro.
- **Esticar em voo** (`gotaEsticar`, em `::view-transition-image-pair(aba-gota)`,
  450 ms, mesmo tempo do grupo): alonga no eixo, afina no perpendicular e
  assenta com leve contra-pulso. O aro vai junto porque é parte da imagem.
- Movimento reduzido: sem animação.

### Gota arrastável (substituída na D172 por `src/util/barra-liquida.js`, o comportamento da barra do Instagram no iOS 26; o texto abaixo fica como histórico)
Arrastar a barra leva a gota junto com o dedo; ao soltar ela assenta na aba
mais próxima e abre a tela. Tocar numa aba continua sendo um link comum (só
vira arrasto depois de 6 px).
- **Geometria real:** contorno SVG gerado por quadro a partir de duas bordas.
  Junções com tangente horizontal (sem quinas), cintura côncava no meio, ponta
  de trás afinando e a da frente engordando com a tensão, altura quase
  conservando o volume. Largura limitada a 1,85× a da aba; elástico além da
  primeira/última aba.
- **Física:** cada borda é uma mola. A que lidera segue firme (rigidez 520,
  ζ 0,9); a de trás atrasa e estica o corpo (rigidez 190, ζ 0,55). Ao soltar,
  as duas vão à aba destino com uma sobra pequena (ζ 0,62), e a velocidade do
  dedo empurra a escolha (arremesso curto vale a aba vizinha). Subpassos de
  1/120 s; quadro longo é cortado. Tudo em `CONFIG`, no topo do arquivo.
- **Óptica acoplada à física:** `--t` (tensão) e `--lift` alimentam espessura e
  luz do aro, sombra e brilho sob o dedo, que seguem o contorno deformado.
- **Estados:** `idle → pressed → dragging → releasing → idle`. Pointer capture,
  `pointercancel` devolve a gota à aba de origem sem navegar, clique pós-arrasto
  descartado, `touch-action: none` só na barra.
- **Sem loop ocioso:** o rAF descansa com o dedo parado e ao assentar.
- **Movimento reduzido:** o arrasto fica desligado; os links seguem funcionando.
- **Teclado/leitor de tela:** as abas são links; a camada é `aria-hidden`.
- **Integração:** ao chegar, abre a tela sem view transition (`semTransicao`,
  o mesmo mecanismo do gesto de voltar), senão a gota animaria duas vezes.

Continua sendo vidro por camadas, não refração.

## 3. O que foi realmente verificado

| Verificação | Resultado |
|---|---|
| `vite build` | passa |
| Suíte de fumaça (Playwright, Chromium) | 56 passam, 3 falham; **as mesmas 3 falham sem as minhas mudanças** (época de Advento vs. teste "fora de época", zoom do texto, giro do caderno) |
| Gota em Chromium real, tema claro e escuro | estilos computados conferem; capturas em repouso/assentada conferidas |
| `gotaEsticar` ativa no pseudo-elemento certo (450 ms) | confirmado via `document.getAnimations()` |
| Movimento reduzido | nenhuma animação de view transition roda; arrasto desligado |
| Arrasto Início → Você (Chromium, mouse) | tensão chegou a 0,25–0,28, largura dentro do limite, abriu `#/voce`, aba sob a gota ganhou a cor da marca |
| Loop após assentar | 0 quadros ociosos (contado por patch em `requestAnimationFrame`) |
| Toque simples numa aba | continua navegando |
| Soltar na própria aba / `pointercancel` | não navega; gota volta (o cancelamento navegava até eu corrigir) |
| Arremesso curto | vale a aba vizinha |
| Capturas: pressionada, arrasto rápido, escuro | contorno deformado com cintura visível; aro e sombra acompanham |

Os testes de arrasto foram feitos com uma spec descartável, não incluída na
suíte (dependem da abertura de ~2,65 s e de medidas do layout).

**Não verificado:** toque real em iOS/Safari (os eventos foram de mouse num
Chromium com perfil iPhone 13, então `pointercancel` de gesto do sistema e
`touch-action` em toque de verdade não foram exercitados), desempenho em
aparelho modesto, e o esticar da view transition quadro a quadro.
