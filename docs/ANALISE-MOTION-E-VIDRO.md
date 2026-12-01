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

### Limite conhecido
O esticar é `scale` sobre o snapshot da view transition. **Não é deformação de
contorno** (a skill pede path/malha para arrastar). Dentro de uma view
transition não há geometria para deformar.

### Próximo passo recomendado (não feito)
Gota arrastável ("scrub" da barra, como no iOS 26): SVG path gerado por frame,
spring-damper com parâmetros nomeados (rigidez, amortecimento, esticar máximo),
estados `idle → pressed → dragging → releasing → settled`, pointer capture,
`requestAnimationFrame` que para ao assentar, alternativa por teclado (as abas
já são links). Não foi feito porque mexe na navegação principal e muda o modelo
de camadas da barra; precisa de decisão de produto.

## 3. O que foi realmente verificado

| Verificação | Resultado |
|---|---|
| `vite build` | passa |
| Suíte de fumaça (Playwright, Chromium) | 56 passam, 3 falham; **as mesmas 3 falham sem as minhas mudanças** (época de Advento vs. teste "fora de época", zoom do texto, giro do caderno) |
| Gota em Chromium real, tema claro e escuro | estilos computados conferem; capturas em repouso/assentada conferidas |
| `gotaEsticar` ativa no pseudo-elemento certo (450 ms) | confirmado via `document.getAnimations()` |
| Movimento reduzido | nenhuma animação de view transition roda |

**Não verificado:** o esticar em si quadro a quadro (a captura em 160 ms já
mostra a gota no destino; ela é rápida demais para um quadro isolado), toque
real em iOS/Safari (o teste usa o perfil iPhone 13 num Chromium) e desempenho
em aparelho modesto.
