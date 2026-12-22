# IEJB Hub: Visão Geral do Projeto

| Campo | Valor |
|---|---|
| **Nome** | IEJB Hub |
| **Instituição** | IEJB, Igreja Evangélica do Jardim Brasil |
| **Responsável pelo projeto e desenvolvimento** | Kaique |
| **Status** | Em desenvolvimento (etapa 4): banco, login, escala, PWA gestão de pessoas e acessos, montagem da escala, repertório com botões de streaming, fotos de perfil, avisos por push e ajuste da escala pelo líder de grupo prontos (todas as regras do piloto têm tela); app publicado em `app.iejb.com.br`. Sem aprovação institucional definitiva. |
| **Versão deste documento** | 3.49 (o que é clicável no caderno) |
| **Última atualização** | 05/12/2026 |

> Este documento registra a visão atual do IEJB Hub para que ela possa evoluir depois.
> Ele **não** é uma especificação técnica, **não** representa aprovação da liderança e **não** autoriza o início da implementação.

---

## Como ler este documento

Cada ponto relevante está marcado com o seu grau de maturidade:

| Marcador | Significado |
|---|---|
| ✅ **Definido** | Premissa ou diretriz já estabelecida por Kaique para o projeto. Ainda depende da aprovação institucional da IEJB. |
| 💡 **Proposto** | Ideia ou caminho considerado, mas que pode mudar. |
| ❓ **Em aberto** | Ponto explicitamente indefinido, que precisa de conversa ou decisão futura. |

Quando uma seção inteira tem o mesmo status, o marcador aparece no título dela. A seção [11. Registro de status](#11-registro-de-status) consolida tudo em uma tabela.

---

## Sumário

1. [Conceito e visão geral](#1-conceito-e-visão-geral)
2. [Os cinco pilares do sistema](#2-os-cinco-pilares-do-sistema)
3. [Módulos funcionais previstos](#3-módulos-funcionais-previstos)
4. [Cargos, responsabilidades e permissões](#4-cargos-responsabilidades-e-permissões)
5. [Experiência do usuário e interface](#5-experiência-do-usuário-e-interface)
6. [Arquitetura e tecnologias consideradas](#6-arquitetura-e-tecnologias-consideradas)
7. [Modelo financeiro inicialmente imaginado](#7-modelo-financeiro-inicialmente-imaginado)
8. [Problemas que o IEJB Hub pretende resolver](#8-problemas-que-o-iejb-hub-pretende-resolver)
9. [Benefícios esperados](#9-benefícios-esperados)
10. [Etapas previstas](#10-etapas-previstas)
11. [Registro de status](#11-registro-de-status)
12. [Diretriz principal do projeto](#12-diretriz-principal-do-projeto)
13. [Escopo do MVP: piloto Louvor](#13-escopo-do-mvp-piloto-louvor)

---

## 1. Conceito e visão geral

O IEJB Hub será uma **central digital da IEJB**, funcionando como um aplicativo web próprio da igreja.

A ideia é reunir em um único ambiente grande parte das informações, atividades, compromissos, registros e ferramentas administrativas da instituição.

O Hub **não** deve ser pensado apenas como um sistema de gestão de escalas, mas como uma plataforma que conecte **a comunidade, os ministérios e a liderança**.

### Objetivo

Facilitar a organização da igreja, centralizar informações, preservar sua memória institucional e proporcionar uma experiência digital organizada e acessível.

### O que as pessoas poderão fazer no Hub

- Consultar informações da igreja.
- Acompanhar datas, eventos e compromissos.
- Consultar suas escalas e responsabilidades.
- Acessar informações dos ministérios.
- Consultar pregações e registros de cultos anteriores.
- Receber comunicados.
- Organizar atividades e responsabilidades.
- Acessar ferramentas administrativas conforme suas permissões.

---

## 2. Os cinco pilares do sistema

### 2.1. Informação e comunicação

Centralização de:

- Programação da igreja.
- Cultos e horários.
- Eventos.
- Comunicados.
- Documentos institucionais.
- Informações importantes.
- Calendário geral.

### 2.2. Organização e participação

Ferramentas para organizar:

- Escalas ministeriais.
- Compromissos.
- Disponibilidade dos integrantes.
- Confirmações de participação.
- Substituições.
- Atividades dos ministérios.
- Calendário compartilhado.

### 2.3. Memória e conhecimento

Um dos diferenciais imaginados para o IEJB Hub é **preservar a memória da igreja**.

Possibilidades:

- Arquivo de pregações.
- Temas e resumos de mensagens.
- Pregadores e datas.
- Estudos bíblicos.
- Registros de ceias.
- Eventos, congressos e conferências.
- Documentos e conteúdos históricos.

**Exemplo de uso:** uma pessoa poderia procurar uma mensagem pregada em uma ceia anterior e consultar seu tema, resumo, pregador e referências bíblicas.

O acervo deverá permitir pesquisas por **data, tema, pregador** e outras informações relevantes.

### 2.4. Gestão e administração

Centralização da estrutura organizacional da igreja:

- Cadastro de pessoas.
- Ministérios e departamentos.
- Cargos e funções.
- Responsáveis por atividades.
- Usuários e permissões.
- Documentos administrativos.
- Configurações gerais.

### 2.5. Gestão financeira

Módulo **restrito** à tesouraria e a pessoas autorizadas:

- Entradas.
- Saídas.
- Dízimos e ofertas, quando aplicável.
- Categorias financeiras.
- Controle de caixa.
- Saldo.
- Relatórios.
- Prestação de contas.
- Histórico de movimentações.

✅ **Definido:** o módulo financeiro deverá ter controles de segurança, rastreabilidade e permissões específicas.

---

## 3. Módulos funcionais previstos

> ❓ **Em aberto:** a lista definitiva de módulos ainda não foi fechada. Os módulos abaixo são os previstos até agora.

### Louvor

- Cadastro de grupos e integrantes.
- Cadastro de instrumentos e funções.
- Organização de equipes.
- Escalas por culto.
- Disponibilidade dos músicos.
- Confirmação de participação.
- Substituição de integrantes.
- Cadastro de músicas.
- Repertórios por culto.
- Tons, cifras, letras e links de referência.
- Histórico de escalas e repertórios.

### Cultos

- Cadastro e programação de cultos.
- Datas e horários.
- Responsáveis.
- Direção.
- Organização das atividades.
- Integração com as escalas dos ministérios.

### Pregações

- Cadastro de pregadores.
- Escalas de pregação.
- Temas.
- Referências bíblicas.
- Resumos das mensagens.
- Histórico e pesquisa no acervo.

### Ministério Kids

- Cadastro de professores e auxiliares.
- Turmas.
- Organização das aulas.
- Escalas.
- Responsáveis.
- Registros necessários para o funcionamento do ministério.

✅ **Definido:** deverá existir atenção especial à **privacidade e à proteção de dados de crianças**.

### Pessoas e ministérios

- Cadastro de integrantes.
- Departamentos e ministérios.
- Cargos.
- Funções.
- Responsáveis.
- Vinculação de pessoas aos ministérios.

### Administração

- Gestão de usuários.
- Configuração de cargos.
- Permissões.
- Comunicados.
- Documentos.
- Configurações do sistema.

### Funcionalidades compartilhadas

- Dashboard personalizado.
- Calendário central.
- Notificações e avisos.
- Confirmações de escalas.
- Histórico de atividades.
- Compartilhamento de informações.
- Pesquisa geral.

### Integração entre módulos

Todos os módulos deverão compartilhar informações quando fizer sentido.

**Exemplo:** um culto poderá reunir sua programação, a equipe de louvor, o repertório, o pregador e a equipe do Kids.

---

## 4. Cargos, responsabilidades e permissões

A gestão de acesso é **um dos pontos mais importantes do projeto**.

### Três conceitos distintos

| Conceito | O que é | Exemplos |
|---|---|---|
| **Cargo** | Posição da pessoa na organização da igreja. | Pastor, tesoureiro, líder de louvor, professor, integrante. |
| **Responsabilidade** | Aquilo pelo qual a pessoa responde. | Organizar escalas, cadastrar repertórios, administrar o Kids. |
| **Permissão** | Aquilo que a pessoa pode executar no sistema. | Visualizar, cadastrar, editar, excluir, administrar. |

### Comportamento esperado

Os administradores deverão conseguir definir **quais pessoas podem acessar cada módulo** e **quais operações podem realizar**.

Exemplos:

- Um músico consulta suas escalas, mas não consegue editar as escalas gerais.
- Um líder de louvor administra seu ministério.
- Um tesoureiro administra movimentações financeiras.
- Um pastor pode consultar informações gerais autorizadas.
- Um administrador gerencia usuários e configurações.

✅ **Definido:** as permissões deverão ser aplicadas **também no backend e no banco de dados**, não apenas na interface.

❓ **Em aberto:** a estrutura definitiva de cargos e permissões.

---

## 5. Experiência do usuário e interface

O IEJB Hub deverá ter **aparência e experiência de um aplicativo real**.

### Características desejadas

- Interface moderna e profissional.
- Design responsivo.
- Excelente experiência mobile.
- Instalação como PWA (obrigatória no celular, ver seção 13.11).
- Navegação organizada por módulos.
- Dashboard personalizado conforme o usuário.
- Menu lateral ou estrutura de navegação equivalente.
- Central de notificações.
- Área pessoal.
- Atalhos para compromissos e atividades.
- Interface simples para pessoas com pouca familiaridade tecnológica.

### Identidade

A proposta **não** é criar uma interface administrativa genérica. A identidade visual deverá transmitir a personalidade da IEJB e manter consistência em todos os módulos.

❓ **Em aberto:** o design final.

### Relação com o WhatsApp

O WhatsApp continuará sendo útil como canal de comunicação. O Hub deverá funcionar como **fonte organizada e confiável** das informações e compromissos, sem necessariamente tentar substituir as conversas.

---

## 6. Arquitetura e tecnologias consideradas

### Relação com o site institucional

✅ **Definido:** o site institucional já existe e deverá **continuar funcionando independentemente** do novo sistema.

| Endereço | Uso | Status |
|---|---|---|
| `iejb.com.br` | Site institucional | Em produção |
| `app.iejb.com.br` | IEJB Hub | ✅ Definido |

### Repositório

✅ **Definido:** repositório independente e privado, `iejb-hub`.

### Stack inicialmente considerada

| Camada | Opção considerada | Status |
|---|---|---|
| Front-end | Vite com JavaScript puro em módulos, sem framework na v1 (escolha delegada por Kaique, ver registro de decisões técnicas). | ✅ **Definido** |
| Backend | Supabase | ✅ **Definido** |
| Banco de dados | PostgreSQL | ✅ **Definido** |
| Autenticação | Supabase Auth | ✅ **Definido** |
| Segurança | Políticas RLS (Row Level Security) | ✅ **Definido** |
| Hospedagem | Cloudflare (Workers com arquivos estáticos) | ✅ **Definido** |
| Versionamento | GitHub | ✅ **Definido** |
| Domínio | Subdomínio `app.iejb.com.br` | ✅ **Definido** |

> As decisões técnicas e seus motivos estão no [registro de decisões técnicas](REGISTRO-DE-DECISOES-TECNICAS.md).

### Custos de infraestrutura

✅ **Definido** (Kaique, 13/11/2026): utilizar os planos gratuitos dos serviços, sem assumir custos adicionais de infraestrutura durante o planejamento e o desenvolvimento, respeitando os limites e condições de cada serviço. O plano gratuito do Supabase pausa o projeto por inatividade e não tem backup; as mitigações estão no registro de decisões técnicas (DT-06).

---

## 7. Modelo financeiro inicialmente imaginado

> 💡 **Proposto, sujeito a conversa e aprovação da liderança da IEJB.**

O sistema será desenvolvido inicialmente para **uso exclusivo da IEJB**.

Existe a possibilidade de estabelecer um modelo de manutenção mensal após a implantação.

### Proposta inicial

| Item | Condição |
|---|---|
| Implantação | Gratuita |
| Período de testes e adaptação | 2 meses gratuitos |
| Mensalidade (após os 2 meses) | A definir com a liderança |

A mensalidade contemplaria: utilização, hospedagem, manutenção, correções, atualizações, backups e suporte básico.

### Propriedade dos dados

✅ **Definido:** os dados **pertencem à igreja** e deverão ter possibilidade de exportação.

---

## 8. Problemas que o IEJB Hub pretende resolver

- Informações espalhadas em conversas, planilhas e documentos.
- Dificuldade de consultar programações e compromissos.
- Falta de centralização das escalas.
- Dificuldade em organizar substituições e confirmações.
- Falta de histórico de atividades.
- Dificuldade em recuperar informações de pregações e eventos antigos.
- Dependência de pessoas específicas para encontrar informações.
- Falta de clareza sobre responsabilidades.
- Dificuldade em controlar permissões e acessos.
- Retrabalho administrativo.
- Falta de centralização de informações financeiras.

---

## 9. Benefícios esperados

- Centralização das informações.
- Melhor organização dos ministérios.
- Facilidade de comunicação.
- Economia de tempo.
- Melhor distribuição de responsabilidades.
- Maior previsibilidade na organização dos cultos.
- Facilidade de consulta às escalas.
- Preservação da memória institucional.
- Maior controle administrativo.
- Melhor acompanhamento financeiro.
- Continuidade das informações mesmo quando os responsáveis mudarem.

---

## 10. Etapas previstas

> ❓ **Em aberto:** o cronograma de desenvolvimento ainda não foi definido. A sequência abaixo é a ordem prevista, sem datas.

1. Planejamento e levantamento das necessidades com a liderança.
2. Definição de requisitos e regras de negócio.
3. Planejamento do banco de dados e das permissões.
4. Desenvolvimento do MVP.
5. Testes com usuários reais da IEJB.
6. Expansão dos módulos.
7. Implantação definitiva.
8. Dois meses de utilização gratuita para validação.
9. Possível início da mensalidade, mediante aprovação.

### Escopo da primeira versão (MVP)

✅ **Definido:** a primeira versão deverá priorizar (detalhado na [seção 13](#13-escopo-do-mvp-piloto-louvor), aplicado apenas ao ministério de Louvor):

- Autenticação.
- Pessoas.
- Ministérios.
- Cultos.
- Escalas.
- Repertórios.

✅ **Definido:** o módulo financeiro e outros módulos mais sensíveis poderão ser desenvolvidos **posteriormente**, com os cuidados necessários.

---

## 11. Registro de status

### ✅ Definido (premissas de Kaique, sujeitas à aprovação institucional)

| # | Item |
|---|---|
| D1 | Nome do projeto: **IEJB Hub**. |
| D2 | O Hub é uma plataforma da comunidade, dos ministérios e da liderança, não apenas um sistema de escalas. |
| D3 | O site institucional continua funcionando de forma independente do Hub. |
| D4 | Permissões aplicadas também no backend e no banco de dados, não só na interface. |
| D5 | Cargo, responsabilidade e permissão são conceitos distintos. |
| D6 | Módulo financeiro com segurança, rastreabilidade e permissões específicas. |
| D7 | Atenção especial à privacidade e à proteção de dados de crianças. |
| D8 | Os dados pertencem à igreja e devem poder ser exportados. |
| D9 | O WhatsApp continua como canal de conversa; o Hub é a fonte organizada das informações. |
| D10 | MVP prioriza autenticação, pessoas, ministérios, cultos, escalas e repertórios. |
| D11 | Financeiro e módulos sensíveis ficam para depois do MVP. |
| D12 | Uso inicial exclusivo da IEJB. |
| D13 | O MVP é um piloto restrito ao ministério de Louvor. |
| D14 | Acesso inicial apenas para integrantes do Louvor; a arquitetura já deve prever a comunidade inteira, liberada por etapas. |
| D15 | Repositório do Hub privado durante o planejamento; pode ficar público depois da aprovação. |
| D16 | Substituições não têm fluxo próprio no MVP: são combinadas pessoalmente e o líder de louvor atualiza a escala no Hub. |
| D17 | No celular, o Hub só é usado instalado como PWA; no computador, funciona no navegador sem exigir instalação. |
| D18 | Avisos de mudança do líder de louvor: notificação push como canal principal e mensagem pronta para o WhatsApp como reserva. |
| D19 | O Hub não envia e-mail. A conta é criada pelo administrador (senha temporária) ou solicitada pela pessoa e aprovada pelo administrador; senha esquecida é redefinida pelo administrador. |
| D20 | Backend e banco: Supabase (PostgreSQL, Supabase Auth, RLS). Motivos: não hospedar o backend por conta própria e custo zero. |
| D21 | Planos gratuitos dos serviços no piloto, com atividade programada e backup próprio para reduzir os riscos do plano gratuito. |
| D22 | Front-end: Vite com JavaScript puro em módulos, sem framework na v1 (escolha delegada por Kaique). |
| D23 | Login com Supabase Auth, sem e-mail: conta criada pelo administrador ou solicitada pela pessoa (cadastro aberto com confirmação de e-mail desligada) e aprovada por ele. A conta pendente não acessa nada. |
| D24 | Hospedagem no Cloudflare (Workers com arquivos estáticos, na conta da IEJB, deploy automático a cada push), código no GitHub, endereço `app.iejb.com.br`. O domínio está na mesma conta do Cloudflare. |
| D25 | Push com service worker próprio, chaves VAPID e função de servidor, com a mensagem de WhatsApp como reserva. |
| D26 | Músicas nas plataformas de streaming sem integração de conta: cada música do repertório tem botões "Ouvir no Spotify / YouTube Music / Apple Music" que abrem a busca da plataforma com título e artista, e o culto tem "Tocar o repertório no YouTube", que monta a fila na ordem do repertório com os links do YouTube das músicas (endereço `youtube.com/watch_videos?video_ids=`). Sem criar playlist nas contas das pessoas e sem campo de playlist do culto. Motivos: a API do Spotify em modo de desenvolvimento aceita só 5 usuários e exige Premium do dono; a da Apple exige conta paga de desenvolvedor. Risco aceito: o endereço do YouTube não é oficial; se parar, os botões por música continuam. Entra na tela de montar repertório. |
| D27 | No celular, a instalação como PWA vem antes do login, porque no iPhone o app da tela de início não enxerga a sessão do Safari. O app guarda no aparelho a última escala vista, para abrir sem internet, e apaga essa cópia ao sair da conta. |
| D28 | Toda a gestão de pessoas e acessos é feita pelo próprio Hub, na tela Equipe: aprovar ou recusar pedidos, cadastrar e desativar pessoas, criar acesso com senha temporária, redefinir senha, desligar acesso, tornar administrador, marcar líder de louvor e montar os grupos. Criar acesso e redefinir senha usam uma função de servidor do Supabase (`admin-acesso`), a única parte que tem a chave de serviço. |
| D29 | Montagem da escala espelha a planilha atual do líder: o mês é formado pelas semanas que começam nele; o grupo é escolhido por semana (vale para domingo e terça) e pode ser trocado culto a culto; cada culto tem a **Mesa** (quem opera o som), registrada como uma pessoa da escala com a função "Mesa"; culto pode ter o rótulo **Ceia**; e o resumo do mês sai em texto para o WhatsApp, no lugar do PDF. Veio da planilha de novembro/2026 (a confirmar com o líder de louvor, A12). |
| D33 | Login com Google **em teste**, ao lado de e-mail e senha (que continuam). Motivo: pessoas leigas; no Android costuma ser um toque. Risco: no iPhone com o app instalado o retorno do Google já falhou em versões antigas do iOS; por isso só vira oficial depois do teste no iPhone do Kaique. O botão só aparece com o Google ligado no Supabase. Revê a tabela da RN-64. |
| D35 | **"Não vou poder ir".** Com a escala publicada e até o culto começar, o próprio integrante marca que não vai. Ele continua na escala, riscado ("Não vai"), e o líder do grupo do culto e o(s) líder(es) de louvor recebem aviso na hora; dá para voltar atrás, com novo aviso. Não é o fluxo de substituição (D16 continua): quem troca é o líder. Precisa ser confirmado com o líder de louvor (A12). |
| D36 | **Repertório só de quem é do culto.** Veem o repertório de um culto: os escalados, os integrantes dos grupos do culto, o líder do grupo, o líder de louvor e o administrador (regra no banco). Revê a Q6 só para o repertório: a escala continua visível para todos. |
| D37 | **Links que abrem a música** (ajusta a D26). No iPhone, os links de busca abrem o Spotify e o Apple Music sem a busca. Apple Music: uma função de servidor (`links-da-musica`) acha a faixa no catálogo público do iTunes (prefere título igual e a mesma versão, estúdio ou ao vivo) e guarda na música; o botão abre a faixa. Spotify: no celular usa o endereço do próprio app (`spotify:search:`), que abre já buscando, e cai na busca do navegador se o app não abrir. O song.link, que traduziria a faixa para o Spotify, fechou a API pública em 14/11/2026. Ícones oficiais dos quatro serviços em `public/marcas`. |
| D41 | **Culto de Jovens.** É em alguns sábados, não todos; o G3 é o grupo oficial, mas pode mudar (Kaique, 15/11/2026). Vira um tipo de culto "quando tiver": não é criado sozinho; no Montar, "Adicionar culto" › Culto de Jovens escolhe o sábado e já escala o G3. Fica fora do "grupo da semana" (escolher o G2 da semana não troca o grupo do jovens). |
| D42 | **Escala acompanha o grupo.** Entrar, sair ou mudar de instrumento num grupo atualiza as escalas em rascunho de cultos futuros com aquele grupo (ajuste feito à mão no culto não é desfeito; escala publicada não muda sozinha). Escolher de novo o mesmo grupo recarrega. Grupo sem ninguém aparece como "vazio" e avisa onde cadastrar. |
| D43 | **Semana em blocos na escala.** Cada semana é um cartão ("Esta semana", "Semana que vem") com o grupo no topo e um bloco por culto (DOM 15 · TER 17 · SÁB 21, hora e rostos de quem toca, ponto "Você"). Tocar num bloco abre os detalhes embaixo; trocar de dia desliza sem fechar; tocar de novo fecha. A semana atual já abre no próximo culto. Escolhida pelo Kaique entre 3 propostas (calendário, pilha, blocos) em 15/11/2026. Se a terça tem as mesmas pessoas do domingo, aparece "Mesmas pessoas de domingo". |
| D44 | **Repetir o repertório de domingo.** O repertório de domingo e terça costuma se repetir: com o da terça vazio, quem edita tem "Repetir o repertório de domingo" (copia músicas, ordem e tom). Depois de copiado, é um repertório normal, editável. |
| D45 | **Cargos fora dos ministérios** (Kaique, 15/11/2026): Tesouraria (lança e edita o financeiro), Pastor (vê o financeiro, sem editar) e Comunicação (cuida dos eventos do site junto com o admin). Só o admin dá e tira cargo, na tela Equipe, e fica no registro de auditoria. O admin **não** vê o financeiro por ser admin. |
| D46 | **Financeiro manual.** A igreja usa PagBank, sem API de extrato utilizável; Open Finance via agregador é caro e burocrático para conta PJ com vários assinantes. Lançamentos à mão, em centavos, com duas contas (Caixa em dinheiro e PagBank), saldo inicial por conta e transferências entre elas. Nada se apaga: lançamento errado é cancelado com motivo, e toda criação, edição e cancelamento fica no histórico. Próximo passo: importar o CSV que o PagBank exporta. |
| D47 | **Dízimo por total, sem nome de dizimista** (LGPD: dízimo com nome revela religião, dado sensível). |
| D48 | **Contagem do dinheiro com dupla conferência.** A tesouraria registra dízimos e ofertas do culto e escolhe quem confere (qualquer pessoa com acesso ao app); essa pessoa recebe aviso e confirma ou diz o que não bateu na tela Início. Só a contagem conferida vira lançamento no Caixa, e esse lançamento não se edita (só se cancela). |
| D49 | **Relatórios ficam dentro do módulo** (tesouraria e pastor): resumo do mês por categoria e planilha do mês para baixar. |
| D50 | **Eventos também no Hub.** O evento publicado pela comunicação aparece pra todos na Início, na seção "Vem aí" (até 4, numa faixa que desliza pro lado): fechado mostra só dia, nome e hora; tocar abre imagem, local, descrição, inscrição e link do site. Mesma fonte do site (`eventos_do_site`) e mesma regra de sumir: 3h depois do início, ou no fim do último dia em evento de vários dias; durante esse tempo mostra "Acontecendo agora". A lista da comunicação usa a mesma regra para separar "Já aconteceram". |
| D51 | **Abertura animada e som de entrada.** Ao abrir o app (uma vez por abertura), a logo se monta a partir das 11 peças recortadas da própria logo original (4 cantos da cruz, I, E, J, B e as 3 línguas da chama), então o fim é a logo exata: a cruz fica parada desde o começo, as letras saem de dentro dela e deslizam cada uma para o seu canto, a chama acende língua por língua, um brilho acende atrás e a logo sai crescendo (~2,6s; só um instante com "reduzir movimento"). Som ("plim" gerado no aparelho): na abertura, junto da chama, onde o celular permite tocar sem toque (Android com o app instalado); no iPhone, nenhuma página toca som sem toque, então lá ele toca ao entrar com e-mail e senha. Respeita o silencioso do iPhone. |
| D52 | **Hub no computador.** A partir de 1024 px a cápsula de cima e as abas de baixo dão lugar a uma barra lateral de vidro com todos os módulos que a pessoa pode abrir, a conta dela e o botão de sair; a pílula do item atual desliza de um item para o outro na troca de tela. Início e Financeiro usam a largura (módulos em 3 colunas; saldo parado à esquerda e o mês à direita, "Lançar" vira botão flutuante no canto); as telas de lista ficam numa coluna de leitura de 760 px. As folhas viram cartões no meio da tela. No celular nada muda. |
| D53 | **Política de privacidade e termos de uso** em `#/privacidade` e `#/termos`, abertos com ou sem login (links na tela de entrar, na de pedir acesso e na barra lateral). Descrevem o que o banco guarda de fato; módulo novo que guardar dado pessoal atualiza o texto na mesma mudança. Contato: contatoiejb@gmail.com. |
| D54 | **Senha vazada barrada no app.** A proteção do Supabase contra senha vazada só existe no plano pago; no lugar, o app confere a senha nova (pedir acesso e trocar senha) na API gratuita do Have I Been Pwned por k-anonimato (só 5 caracteres do hash saem do celular). Se o serviço não responder em 4 s, deixa passar. Mínimo de 8 caracteres continua. |
| D55 | **Resumo do mês no Financeiro.** Aba "Resumo" ao lado de "Lançamentos": a frase do mês (sobrou ou faltou), entradas x saídas dos últimos 6 meses (tocar num mês abre ele), pontos de atenção e para onde foi / de onde veio, cada categoria com a parte do total e o "normal". Normal = média dos até 3 meses anteriores com movimento; categoria que não aparece na maioria desses meses é "eventual" e não ganha porcentagem (evita "700% acima"). No mês em andamento as entradas não são comparadas. Alertas: mês no vermelho, saída 30% acima do normal, entradas 20% abaixo, uma categoria acima de metade das saídas e quantos meses de saídas o saldo cobre. Calculado no app a partir dos lançamentos (sem mudança no banco). |
| D56 | **Meus cultos na agenda do celular.** Na Escala, um botão redondo de calendário no canto do título (com um pontinho de novidade até a pessoa assinar naquele aparelho) dá à pessoa um link secreto de **assinatura** de calendário (não um arquivo baixado): o Calendário do iPhone assina pelo `webcal://`, o Google Agenda pelo `?cid=`. A função `agenda` (aberta, sem login) devolve o .ics com os cultos publicados em que ela está e não marcou "não vou", com horário de Brasília, endereço e as funções; troca de escala, "não vou" e culto cancelado se refletem sozinhos na próxima atualização da agenda (pedido de 6 em 6 h; o Google decide, em geral 8 a 24 h). O link é guardado em `agenda_link` (só lido por funções) e pode ser trocado, desligando o antigo. Conta desligada: agenda vazia. |
| D57 | ~~**Código do app autenticador (TOTP) no dinheiro e nos cargos.** O banco só libera o financeiro (ver e lançar) numa sessão confirmada com o código de 6 dígitos (`aal2`); dar ou tirar cargo e mudar administradores também pedem o código, para que a senha roubada de um admin não sirva de atalho. O app pede o código só nessas horas, uma vez por login; o resto (escala, repertório, avisos, conferir contagem) continua só com senha. Celular perdido: o admin do Supabase apaga o fator no painel e a pessoa cadastra de novo (sem botão no app, de propósito).~~ **Revogada em 16/11/2026** (migração 31): o código ia virar dor de cabeça para quem tem mais idade e para celular trocado ou perdido. O financeiro voltou a pedir só a senha; cargos, só ser admin. |
| D58 | **Cabeçalhos de segurança e fonte própria.** O build gera `dist/_headers` com CSP (hash exato do script e do estilo inline da abertura), bloqueio de iframe, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS. A CSP começou em modo de teste (Report-Only) com os avisos indo para o log da função `csp`; com uns dias de log vazio, passa a valer (`CSP_VALENDO` em `app/vite.config.js`). A Playfair Display passou a ser servida pelo próprio app (sem Google Fonts, sem IP para o Google). |
| D59 | **Ícones que reagem ao toque.** Cada ícone tem um gesto próprio ao ser tocado (sino balança, moeda gira, relógio dá uma volta, olho pisca, pin quica, "+" gira, setas deslizam), ligado por um ouvinte só no documento (`util/toques.js`) e feito só com translate/rotate/scale (`estilo/toques.css`). Botões de copiar viram "✓ Copiado!" com o ✓ se desenhando e voltam sozinhos. Tudo desligado com "reduzir movimento". |
| D60 | **Comemoração nos momentos que fecham uma tarefa.** Círculo vermelho com ✓ que se desenha e confetes nas cores da igreja (`util/comemorar.js`), por cima de tudo, some sozinha em ~2 s ou com um toque. Só em: publicar escala (o mês ou um culto), confirmar a contagem conferida e terminar o cadastro do código. Rara de propósito: em todo "Salvo" ela viraria espera. Com "reduzir movimento", vira o aviso comum; no Android dá uma vibrada curta. |
| D61 | **Testemunha da contagem, com contagem cega.** Quatro jeitos de conferir o dinheiro do culto: **testemunha com celular (padrão)**: a tesouraria mostra um QR, a pessoa abre no celular dela sem login e sem instalar, digita o que ELA contou sem ver o número de quem pediu, e o banco compara (bateu: entra no caixa e comemora; não bateu: diz em qual parte e recontam; QR de uso único, 15 minutos, até 5 tentativas); **testemunha sem celular**: a pessoa anota no papel antes de ver o número e a tesouraria digita o nome e o valor dela; **alguém com conta no app** (como era, D48); **contei sozinha**: entra no caixa marcado "sem conferência" e o pastor recebe aviso. A testemunha nunca vê caixa, saldo nem lançamentos. Limite assumido: o app não prova que eram duas pessoas; por isso o modo fica registrado em cada lançamento e visível ao pastor. |
| D62 | **Primeiro acesso.** Antes de esperar a aprovação, a pessoa diz como quer ser chamada, pode pôr foto e dizer o que faz na igreja (Louvor com instrumentos, Tesouraria, Comunicação, Pastor). É só um pedido: na aprovação o admin vê tudo já marcado e desmarca o que não concordar; cargo pede o código do admin (D57). Conta aprovada só entra no Louvor se o Louvor for aprovado (antes entrava sempre). A foto fica em `fotos/contas/<conta>/` e vai para o cadastro na aprovação. |
| D63 | **Pessoas fora do Louvor.** O admin tem a área Pessoas (Início e barra lateral) com Pedidos e Cadastro, sem precisar entrar no Louvor. Admin e líder de louvor criam, renomeiam e desativam grupos em Louvor > Equipe > Grupos. Sem zoom no app (pedido do Kaique). |
| D64 | **Telas com menos texto, para todas as idades.** Regra daqui pra frente: sem subtítulo explicativo, sem dica no rodapé, selo só quando pede atenção (o estado normal é um ✓ discreto), botão de ação só aparece quando há o que fazer, e cada informação em um lugar só. Aplicado no Montar escala: mesa na mesma linha do culto, WhatsApp no canto do título, "Publicar" só com rascunho. |
| D65 | **Recomeçar do zero.** A pedido do Kaique, as escalas, cultos e repertórios montados até 16/11 foram apagados para testar o fluxo do começo (cópia guardada antes). Ficaram músicas, pessoas, grupos, eventos e financeiro; os cultos fixos voltam sozinhos, vazios. |
| D66 | **Redesign com design system** (17/11/2026, `REDESIGN-E-DESIGN-SYSTEM.md`). Tokens em três camadas (primitivas, semânticas, apelidos antigos); superfícies planas com borda creme, sem sombras nem brilhos; uma barra de abas igual para todos (Início, Escala, Repertórios, Equipe, Você); "Montar" virou seletor dentro da Escala (só o líder, RN-02); tela Você junta conta, áreas por papel e o Sair; o admin se diferencia pelo que vê (avisos e números), não por selo; Início com o nome do culto no destaque, "Vem aí" em lista e "Em breve" numa linha; zoom de pinça religado (WCAG 1.4.4). Nenhuma regra ou permissão mudou. |
| D67 | **Redesign v2: identidade** (20/11/2026, `REDESIGN-E-DESIGN-SYSTEM.md` seção 13). Abas da pessoa (Início, Agenda, Ministérios, Você) e casa própria por ministério; linguagem de boletim e a chama do logo como elemento de interface; Início que muda com a semana (véspera, dia de culto, depois do culto); repertório e escala do mês no WhatsApp (texto e imagem); contar pelas notas e prestação de contas em PDF no Financeiro; carteirinha digital. Regra: ousadia na apresentação, convenção nos controles. Nenhuma regra de negócio ou permissão mudou. |
| D68 | **Mural da igreja e Hub para a igreja toda** (22/11/2026). O Início ganha o Mural: Aviso, Fotos do culto (até 10, bucket **privado** com links assinados de 1 h e miniatura de 480 px) e Palavra. Publica: administrador, pastor e Comunicação (`privado.publica_no_mural()`, porta única `publicar_no_mural`). Vê: toda conta aprovada. Sem comentários (ninguém precisa moderar): só Amém e coração. Fixar no topo até uma data. Notificar a igreja é opcional e começa desligado. Compartilhar no WhatsApp leva o texto e o link `#/mural/<id>` (as fotos não vão, são privadas). O primeiro acesso aceita "não sirvo em nenhuma área": a pessoa entra como membro, e o Início dela começa no mural. Consequência: o **contato deixa de ser visível para todos** (revê Q22): só quem serve (ministério ativo ou cargo) e o admin veem, por `contatos_da_equipe()`; a coluna saiu do SELECT. Todos os botões de WhatsApp viram só o logo. |
| D69 | **Igreja toda abrindo o Hub fora do domingo** (23/11/2026). **Pedidos de oração:** a pessoa escolhe para qual pastor vai (um ou mais), pode mandar sem nome; só esses pastores leem (`pedidos_de_oracao_para_mim`, que esconde o autor dos anônimos), nem o administrador; a notificação não leva o texto; o pastor toca "Orei por você" e a pessoa é avisada; apagado em 30 dias; até 5 por dia. **Aniversário:** opcional, só dia e mês, posto em Você; faixa "Hoje/Amanhã é aniversário de…" no Início; push para a igreja toda às 9h da véspera, vários nomes numa mensagem só (o Kaique preferiu a igreja toda, ciente do risco de cansar as notificações). **Lembrete de ensaio:** 19h, 3 dias antes do culto, para quem está escalado e não saiu. **QR de convite** em Pessoas (tela cheia, imprime) + notificação ao admin quando alguém pede acesso. **Boas-vindas e tour** de 5 passos na primeira entrada, pulável, revisto em Você (o aniversário fica fora do tour, a pedido). Limpeza de 85 regras de CSS mortas e **testes de fumaça do front** (`npm test`, Playwright com Supabase simulado). |
| D70 | **Membro posta foto do último culto e quem reagiu** (23/11/2026). Qualquer conta aprovada posta **uma foto por culto**, com legenda de até 140 letras, nas **48h depois** que o culto começa (convite discreto no topo do Mural); vira um post normal com o nome do culto (o Kaique preferiu post a álbum, ciente do risco de encher o mural). Aparece na hora; o autor edita a legenda e apaga; pastor, Comunicação e admin apagam qualquer uma e podem **guardar**. As não guardadas **somem em 90 dias** (função `limpar-mural`, diária), para caber no plano grátis. Foto do membro vai para `membros/<pessoa>/` no bucket privado, 1280 px. No Mural, a linha "Bia, João e mais 3" mostra quem deu Amém e coração. |
| D71 | **Cadastro da igreja toda** (23/11/2026). Separadas três coisas que estavam misturadas: **título na igreja** (`pessoa.titulo`: membro, diácono, diaconisa, presbítero, evangelista, missionário(a), pastor(a); só o admin muda), **onde serve** (ministérios criados pelo admin, cada um com líderes; fora o Louvor, por enquanto só a lista de quem serve e quem lidera; instrumento é coisa do Louvor) e **o que pode no app** (`cargo_pessoa`: tesouraria, `ve_financeiro`, comunicação). "Pastor" deixou de ser cargo: o título pastor/pastora recebe oração e publica no mural, mas **o caixa só abre para a Tesouraria e para quem o admin marcar "Vê o caixa"** (decisão do Kaique). Primeiro acesso oferece os ministérios que existem e pergunta o título; a aprovação escolhe título, ministérios e permissões. **Convite pelo Gmail:** o admin cadastra a pessoa com o Gmail dela e, ao entrar com o Google com esse e-mail, a conta nasce ativa e ligada à ficha (só Google: no cadastro com senha qualquer um digitaria o e-mail de outra pessoa). Ministérios ganham página própria (`#/ministerio/<id>`). |
| D72 | **Membro compartilha foto ou palavra, uma vez por semana** (23/11/2026). Amplia a D70: em vez de só a foto do último culto, o membro escolhe **Foto** (uma imagem, legenda até 140 letras) ou **Palavra** (versículo ou mensagem até 280 letras, referência opcional). A trava passa a ser **um post por pessoa por semana** (domingo a sábado, horário de Brasília), de qualquer tipo; aviso continua só do pastor e da Comunicação. O botão "Compartilhar" fica no título do Mural e, nas 48h depois de um culto, o convite discreto continua; quem já compartilhou na semana não vê nenhum dos dois. O Kaique pensou num + no centro da barra de baixo; ficou no mural porque postar não é a função principal do app, o botão passaria a semana bloqueado e não existe barra de baixo no computador. Mantido: aparece na hora, some em 90 dias se não for guardado, pastor/Comunicação/admin apagam. Os Termos pedem que o mural tenha só o que edifica (sem venda, política ou corrente). |
| D73 | **Próximo culto no Início para todos** (25/11/2026). Havendo culto ativo futuro cadastrado, o destaque aparece a qualquer conta aprovada, inclusive a quem não serve em ministério ou não está escalado. Se a pessoa estiver numa escala publicada desse culto, o cartão mantém as informações pessoais do Louvor (instrumentos e, na véspera/no dia, repertório e equipe); sem escala pessoal, abre a Agenda. A Agenda passa a listar os cultos ativos da igreja e indica a participação pessoal quando houver. Sem culto futuro cadastrado, o destaque não aparece. Cultos futuros continuam sendo gerados pelo fluxo autorizado da Escala/Montar; esta decisão não amplia permissões. Avisos fixados são buscados além das 30 publicações recentes para permanecerem visíveis até a data definida. |
| D74 | **Aparência clara, escura ou do sistema** (25/11/2026). A pessoa escolhe em Você entre Seguir sistema, Claro e Escuro. O padrão sem preferência salva é Claro; Seguir sistema só é aplicado quando escolhido explicitamente. A escolha fica no aparelho, sem gravar no Supabase. No tema escuro, superfícies neutras inspiradas em redes sociais usam texto claro e cinza claro em links, ações e foco; os botões principais usam grafite médio. O vinho não é usado como cor de superfície ou acento geral. A preferência se aplica à interface, à tela de entrada e à abertura HTML; a tela nativa do PWA continua com a cor estática do manifesto. |
| D75 | **Símbolo compacto do Hub** (25/11/2026). Cabeçalho, menu, entrada, carregamento, carteirinha, PWA, ícone do iPhone e favicon usam o fogo sem as letras IEJB. O brasão completo permanece na animação de abertura e em materiais institucionais. Os ícones do PWA têm caminhos próprios e são precacheados, para atualizar instalações existentes. |
| D76 | **Escuro com a cor da IEJB** (27/11/2026). Revisa a paleta da D74: em vez de cinzas de rede social, um **preto quente** (fundo `#0C0A0A`, cartão `#181515`, rebaixada `#221E1D`) e o **vermelho mantido**: `#F0574C` em texto e ícones (5,4:1 sobre o cartão), `#D63A30` nos botões e selos com texto branco (4,7:1) e o vinho profundo `#8A1511` nas capas grandes (dia de culto, carteirinha, ministério). Texto em creme (`#F4EEE8`), não branco puro. Sem sombra no preto: o que flutua ganha contorno. Cores fixas das telas antigas (branco, creme translúcido, linhas vinho) viraram tokens (`--cor-superficie`, `--fundo-rgb`, `--tinta-rgb`, `--marca-rgb`), então o claro ficou idêntico e o escuro deixou de ter remendos por tela. Dentro da capa vermelha do dia de culto os botões e rostos continuam claros. |
| D77 | **Um culto, um cartão** (27/11/2026). Evento do site marcado no **mesmo dia e hora** de um culto, na IEJB (sem local próprio), é o mesmo encontro: a Agenda mostra uma linha só, com o nome e a categoria do evento (abre os detalhes; quem serve vai para a escala), e o cartão do Início usa o nome do evento e tira ele do "Vem aí". Evento em outro lugar no mesmo horário continua separado. Mesma regra do `eventoNoHorario` do site. Corrigido junto: com a D73, a capa de véspera/dia de quem toca sumia quando havia outro culto antes (a EBD das 9h escondia o culto das 18h); agora a capa é sempre do próximo culto em que a pessoa serve, e o cartão comum segue sendo o próximo culto da igreja. Na Agenda, só o culto em que a pessoa serve tem a folhinha vermelha; "Culto da igreja" ficou neutro. |
| D78 | **Movimento de app, não de site** (28/11/2026). Inspirado num vídeo de dashboard que o Kaique trouxe. O que entregava "site": na troca de tela as duas telas apareciam **sobrepostas** num cruzamento (dupla exposição). Agora a velha sai rápido desfocando e só depois a nova entra saindo do desfoque; e o movimento depende do tipo de troca (`data-troca`, `main.js`): entre abas, troca no lugar; ao entrar num nível mais fundo (Ministérios → Louvor), a tela nova **empurra da direita** como no iPhone; ao voltar, o contrário. Cabeçalho e barra de baixo continuam parados. Toque: o ícone da aba e o ícone das linhas afundam ao apertar e voltam com mola. Abertura: em vez de esmaecer, um **círculo se abre a partir da logo** e revela o app (máscara com `@property`, sem degradê visível; navegador velho fica no esmaecer). |
| D79 | **Datas especiais** (28/11/2026). Ideia do Kaique: o app "se importar com o momento". Automático, sem cadastro (`util/epocas.js`): Advento (1 a 23/12, a coroa acende uma vela por domingo do Advento), Natal (24 a 26/12), Ano Novo (31/12 a 2/1), **Sexta-feira Santa e Sábado (sóbrios: sem festa, cruzes em cinza)**, Páscoa (domingo e segunda), Pentecostes (sábado e domingo, 49 dias depois da Páscoa), Dia das Mães, dos Pais e do Pastor (2º domingo de maio, agosto e junho, com a véspera), Namorados (12/6), Reforma (31/10) e **o mês inteiro de julho, aniversário da IEJB**. A Páscoa é calculada (Meeus/Jones/Butcher) e arrasta as outras. Onde aparece: só no Início, um cartão com desenho da época (SVG feito no próprio código, que se monta uma vez) e um versículo curto; no dia de Natal, Ano Novo e Páscoa a saudação vira "Feliz Natal, Fulano"; nos dias de festa, uma chuva de enfeites de ~2,5 s na primeira abertura do dia. Datas de comércio e Carnaval/Halloween ficam de fora. Pedido de um "mini Jesus": ficou o **menino na manjedoura, sem rosto**, aceito em quase toda tradição evangélica; nada de retrato de Jesus adulto. Desliga em Você → "Enfeites das datas especiais". Para testar fora da data: `?epoca=natal`. |
| D80 | **Datas especiais por temporada** (28/11/2026). Revisa a D79 a pedido do Kaique: o enfeite vale pela época, não só pelo dia. Advento a partir do **1º domingo do Advento** (27/11 a 3/12, calculado) até 23/12; Natal de 24 a 30/12; Ano Novo de 31/12 a 2/1; **Semana Santa** (Domingo de Ramos a quarta, ramos cruzados e "Hosana!"), Sexta e Sábado sóbrios, Páscoa do domingo ao sábado seguinte; Mães, Pais e Pastor na semana que termina no domingo; Namorados de 10 a 12/6 (ganha da semana do Pastor quando cruzam). A chuva de enfeites e o "Feliz Natal/Páscoa/Ano Novo" na saudação continuam só nos dias em si (24 e 25/12, 31/12, 1º/1, domingo de Páscoa, domingo de Pentecostes). |
| D81 | **Montar escala em calendário** (28/11/2026). A tela abria tudo de uma vez (fileira de grupos em cada semana, cada culto com horário, grupo, mesa e selo): ~40 elementos para ~4 decisões. Agora é um **calendário do mês em que cada linha é uma semana**, com o grupo da semana na frente (é como o líder decide: um grupo por semana; domingo e terça sempre, sábado às vezes). Os dias com culto ganham a cor do estado e um sinal (✓ publicado, • rascunho, ! falta escalar), para não depender só da cor; eventos do site ganham uma estrelinha. Tocar no **grupo** abre, logo abaixo da semana, a escolha do grupo (escala os cultos fixos da semana); tocar no **dia** abre o painel do dia: primeiro o grupo escalado (com os rostos e a mesa) ou, se não tiver ninguém, os grupos para escalar ali mesmo; "Abrir o culto" leva à folha de detalhes de sempre. O painel continua aberto depois de escalar e os dias da semana "acendem" em sequência. Corrigido junto: o selo "Falta montar" usava a classe `estado-vazio`, a mesma do estado vazio de tela, e herdava layout dela (o ponto ficava em cima do texto). Ideia do Kaique para depois: ligar culto especial a evento do site. |
| D82 | **Calendário do Montar sem piscar, folha curta** (28/11/2026). Revisa a D81 depois do vídeo do Kaique no iPhone: tocar num dia redesenhava o calendário inteiro e as semanas re-entravam com desfoque (o "some e aparece" que entrega site); o painel embaixo da semana empurrava o calendário e mostrava coisa demais. Agora: tocar no dia ou no grupo abre uma **folha curta** por cima (o calendário fica parado e o dia tocado fica marcado), só com o nome do culto (ou do evento), os grupos em botões grandes e "Mais detalhes" (a folha completa de sempre). Escolher o grupo fecha a folha e, com o calendário à vista, os dias da semana acendem. A entrada em cascata das semanas só roda na 1ª vez e ao trocar de mês; depois de escalar, o calendário se atualiza parado. |
| D83 | **Seu perfil** (28/11/2026). O Kaique notou que o membro não conseguia trocar a própria foto nem o nome depois do primeiro acesso: o banco já deixava trocar a foto (`definir_foto` aceita a própria pessoa), mas não havia tela, e nome só o admin mudava. Agora Você → "Seu perfil" tem a foto (com o recorte de sempre), o nome completo (3 a 60 letras) e "Como te chamam" (até 20; é o que aparece na escala, no mural e na saudação). Nova função `atualizar_meu_nome`, que só muda a própria pessoa e arruma espaços. Título, ministérios e permissões continuam só com o admin. |
| D84 | **Telas abrem prontas** (28/11/2026). Revisa a D78: no iPhone, a troca de tela parecia "carregando" porque tudo entrava desfocado (a tela inteira e cada bloco, com `subir` de até 0,8 s e desfoque). Agora: **nenhum desfoque** em troca de tela nem em entrada de bloco; troca de aba como no iPhone (a nova surge por cima em 0,14 s); entrar/voltar desliza a tela inteira (empurra da direita), sem desfoque; e o que nasce junto com a tela **aparece pronto** (`pularEntradas` em `main.js` termina na hora as entradas dos blocos que já vieram com a tela). Só o que chega depois do banco entra animado, curto (0,35 s, 6 px, cascata de no máximo 6 itens). |
| D85 | **Voz do app** (28/11/2026). Guia curto em `docs/planejamento/VOZ-DO-APP.md`: direto e gentil, sem gíria e sem linguagem de sistema (o público vai dos 16 aos 80). "Você", nunca "te"; "para", nunca "pra"; o app não fala em primeira pessoa; confirmação sem exclamação ("Escala publicada."); erro diz o que houve e o que fazer ("Não foi possível salvar. Tente de novo."); "Remover" no lugar de "Tirar" (confundia com tirar foto). Revisados ~80 textos das telas; corrigida a privacidade, que mandava trocar a foto na tela Equipe (agora é Você → Seu perfil). |
| D86 | **Tutorial por papel e Primeiros passos** (28/11/2026). O tour fala com o papel da pessoa: quem lidera o Louvor ouve onde monta o mês, quem publica ouve onde publica, a Tesouraria ouve onde fica o caixa; o botão virou "Começar" e o último passo aponta para o novo cartão **Primeiros passos** do Início (conta nova): pôr a foto, informar o aniversário e ativar os avisos, com barra de progresso; cada item fica marcado ao ser feito, o cartão some quando tudo está pronto ou em "Ocultar" (não volta). |
| D87 | **Tamanho do texto** (28/11/2026). Em Você → Aparência: Normal, Grande (112%) e Muito grande (125%), pensado no pessoal mais velho (no app instalado o zoom do navegador quase nunca funciona). Usa `zoom` no `html`, como o "Zoom da tela" do iPhone: letras, botões e espaços crescem juntos e as telas se reorganizam, nada fica cortado. Aplicado antes da primeira pintura (script do `index.html`), sem pulo. |
| D88 | **Acabamentos de app** (28/11/2026). (1) **Faixa de conexão**: sem internet, uma cápsula discreta embaixo do topo diz "Sem internet. Mostrando o que já estava salvo."; quando volta, "Conectado de novo." e some (`util/conexao.js`). (2) **O que há de novo**: folha curta com até 3 novidades na primeira abertura do Início depois de uma versão anunciada (lista no topo de `util/novidades.js`), uma vez por aparelho; conta nova não vê (o tour já mostra tudo). (3) **Voltar arrastando** da borda esquerda, como no iPhone, só no app instalado (no Safari o navegador já tem o gesto) e só em telas com o botão de voltar: a tela acompanha o dedo e volta passando de um terço ou num gesto rápido; senão, retorna com mola (`util/voltar-arrastando.js`). |
| D89 | **Monitor de erros e CSP valendo** (28/11/2026). Erros de JavaScript no celular das pessoas vão para o log da função `erro-do-app` (mensagem, onde, pilha, tela, versão e navegador; **sem nome, e-mail ou conta**; no máximo 5 por abertura, sem repetir; queda de internet não conta; nada é enviado em desenvolvimento nem nos testes). A privacidade cita o relatório. A CSP passou a **valer** (`CSP_VALENDO = true`): o log da função `csp` só tinha avisos de `style-src-attr` vindos do Safari, então o atributo `style` foi liberado (não executa código); o resto continua fechado, e os bloqueios seguem indo para o log. |
| D90 | **Louvor para quem não serve nele** (28/11/2026). A escala é do time: veem a aba Escala quem serve no Louvor, **quem já foi escalado numa escala publicada** (a Mesa é feita por gente de fora do Louvor, Kaique 28/11/2026), o pastor e o admin. Os outros membros entram no Louvor e caem em **Repertórios**, com a aba **Equipe** (só leitura) para ver quem serve. `#/escala` e links de culto levam esses membros aos Repertórios. É restrição de tela: o banco continua deixando membro ler escala (não é dado sensível). |
| D91 | **Caderno do Louvor** (28/11/2026). Nos Repertórios, a capinha "Abrir caderno" (decisão do Kaique: botão, não a tela principal; a lista e a busca continuam) abre os cultos que passaram como um caderno: capa vermelha do ano que cresce até a tela e abre girando na lombada, sumário, divisória por mês e uma página por culto (data à mão, carimbos de Ceia e da época, músicas com o tom circulado, marcos como "10ª vez" e "não tocávamos desde...", quem serviu). Folheia com rolagem nativa e a virada ligada ao dedo (a folha de cima levanta, a de baixo fica parada); botões ‹ › e setas do teclado. **Sem fotos** (decisão do Kaique). Detalhes em `CADERNO-DO-LOUVOR.md`. |
| D92 | **Caderno vira folha de verdade** (28/11/2026, pedido do Kaique depois de ver a D91). A rolagem com snap saiu: a folha agora gira na lombada e curva, seguindo o dedo (12 tiras encadeadas, cada uma com a sua fatia de uma cópia da página na frente e papel pautado no verso; luz e sombra calculadas pelo ângulo; só transform e opacity). Soltou depois da metade ou num gesto rápido, termina de virar; senão volta. Pular longe passa algumas folhas em sequência. Nos Repertórios o caderno aparece fechado, no tamanho dele, só com o nome na capa, logo abaixo da busca. Procurar: lupa dentro do caderno (música, artista, data ou nome do culto, tocar leva à página) e, nos cartões dos Repertórios, o botão do livro abre o culto direto no caderno. Segunda rodada (mesmo dia): detalhes de caderno real (couro, costura, fita marcadora, abas coloridas dos meses na borda, durex nas divisórias, orelha, textura do papel), a folha some ao passar da lombada, proporção igual fechado e aberto, tocar na beirada vira. |
| D93 | **Enfeites da época, sem frase** (29/11/2026, revê a D79/D80). O cartão com versículo no Início e a saudação "Feliz Natal" saíram: o Kaique pediu enfeites, não texto, e que nada ocupe espaço no Início. Cada época decora três lugares fixos (`app/src/enfeites/`): uma **guirlanda** pendurada na barra de abas (no Natal, pisca-pisca que corre quando se troca de tela; no computador, no topo da lateral), uma **cena pequena no meio da barra de cima do Início** (no Natal, o presépio desenhado: tocar na estrela solta faíscas até a manjedoura, o menino acena, a ovelha pula, o boi mexe a cabeça) e um **personagem** em outra tela (no Natal e na Páscoa, o mini Jesus acenando ao lado do título da Agenda; tocar faz acenar e sobe um coração). O Advento usa o Natal (o presépio já fica montado). As outras épocas usam os desenhos antigos como cena e uma guirlanda própria (folhas, flores, chamas, corações, bandeirinhas); a Sexta-feira Santa fica sóbria. A chuva de enfeites dos dias de festa continua. Nada recebe toque da guirlanda; o que repete só mexe em opacidade e posição; "reduzir movimento" para tudo; o interruptor do Você desliga tudo. |
| D94 | **Todas as épocas no nível do presépio** (29/11/2026). Desenhos novos em `app/src/enfeites/cenas.js`, na mesma linguagem (chapado, luz em dois tons, três níveis de detalhe), cada um com toques: Ano Novo (igreja com fogos estourando; tocar solta confete), Semana Santa (Jesus no jumentinho chegando ao portão de Jerusalém, ramos no chão), Sexta-feira Santa (as três cruzes com o pano roxo, sóbria e parada), Páscoa (túmulo vazio, lençol dobrado, pedra que rola, sol nascendo, lírios, borboleta), Pentecostes (pomba que bate as asas, línguas de fogo sobre a Bíblia aberta), Dia das Mães (buquê no vaso com cartãozinho), Dia dos Pais (Bíblia aberta na mesa, óculos e café com vapor), Namorados (dois passarinhos no galho), Dia do Pastor (cajado e ovelhas no pasto), Reforma (porta com as 95 teses, martelo, rosa de Lutero), **Dia das Crianças** (nova: semana até 12/10, pipa, balões e barquinho) e Aniversário da IEJB (bolo com a chama, bandeirinhas). Personagens na Agenda: mini Jesus (Natal e Páscoa), pombinha (Pentecostes) e ovelhinha (Dia do Pastor). |
| D95 | **Mural com cara de feed, etapa 1** (30/11/2026, pedido do Kaique: o app parecia site, inspirar no Instagram). Revê a linguagem de boletim (D67) só no post do Mural: quem publicou vem **em cima** (rosto, nome, há quanto tempo, Fixado e o tipo); as reações viram uma **fileira de ícones sem caixa** (mãos + Amém, coração e o logo do WhatsApp à direita, sem o círculo verde para não competir com o conteúdo), com o número ao lado; nas fotos a legenda fica embaixo das reações, com o nome em negrito; o filete vermelho do fixado saiu (o pino com "Fixado" no topo diz o mesmo). **Toque duplo na foto dá Amém**, com as mãos grandes aparecendo na foto; por isso o toque simples espera 260 ms antes de abrir o visor; o botão Amém continua para quem não conhece o gesto. Dar a reação abre um anel em volta do ícone. Sem comentários, como na D68. Próximas etapas: feed de ponta a ponta com fotos grandes, Início reordenado com destaques, rolagem contínua e menos Playfair fora das capas. |
| D96 | **Escuro mais calmo** (30/11/2026, revê a paleta da D76). O vermelho continua, mas em menos área e mais suave: no preto, vermelho saturado "acende" e parece alerta. Texto/ícone de marca `#F2766B` (6,4:1 no cartão), botão `#C8372D` com branco (5,2:1), capas grandes em vinho fechado `#5E1713`. Fundos "sutis" de marca (botão secundário, aba escolhida, voltar) viram quase neutros (`#312725`), como as redes sociais fazem. Superfícies com degraus maiores e menos puxadas para o vermelho: fundo `#0E0D0C`, cartão `#1A1817`, rebaixada `#282524`. Barras de vidro mais opacas no escuro (96%). Claro não muda. |
| D97 | **Telas que lembram** (30/11/2026, etapa 1 do UX premium, pedido do Kaique). Agenda, Ministérios, Escala, Repertórios (primeira página) e Equipe/Pessoas guardam na memória o último dado que a pessoa viu (`app/src/util/memoria.js`): voltar a uma tela já vista mostra tudo na hora, sem esqueleto, e o banco é consultado por trás; a tela só é redesenhada se algo mudou. Fica só na memória (some ao fechar o app e ao sair da conta); não substitui a cópia offline. Montar e Financeiro ficam de fora: são telas de quem edita, e dado velho ali confunde. Cada tela guarda a rolagem: trocar de aba ou voltar devolve no mesmo ponto; entrar num nível mais fundo começa do topo. Tocar na aba em que já se está sobe ao topo. |
| D110 | **Feed de ponta a ponta, fotos em carrossel** (30/11/2026, etapa 2 da D95). No celular (até 599 px) o Mural deixa de ser uma pilha de cartões: os posts vão de uma borda à outra, separados por uma linha, como nas redes; no computador continua o cartão. As fotos saem do mosaico de até 4 com "+N" e viram um **carrossel de uma por vez**, na largura do post, passando com o dedo (`scroll-snap`, nativo), com pontinhos e "2/4" no canto; a proporção vem da primeira foto, entre 4:5 em pé e 1,91:1 deitada, com altura máxima de 640 px no computador. **Nitidez sem mudar o Storage:** entra a miniatura de 480 px e, quando a foto aparece de fato na tela (60% visível), a grande é pedida e trocada por cima depois de decodificada; quem só passa rolando não baixa as grandes, e sem rede fica a miniatura. A Palavra vira um bloco de citação dentro do post, em vez de pintar o cartão inteiro. |
| D111 | **Início com destaques em círculo** (30/11/2026, etapa 3 da D95). No topo do Início entra uma fileira de **até 5 círculos**, como os stories das redes, feita só do que o Hub já tem: aniversariante de hoje ou amanhã (o rosto com um presentinho; tocar abre os nomes) e os eventos do site (a imagem ou a data; tocar abre os mesmos detalhes do antigo "Vem aí"). Culto, fixados e pedidos de oração **não** viram círculo, porque já aparecem logo abaixo e repetir seria ruído. Sem rolagem lateral (5 cabem no celular; abaixo de 360 px, 4), porque faixa que rola escondida some para o pessoal mais velho. Anel colorido no que ainda não foi aberto, cinza depois ("visto" fica no aparelho); o que está acontecendo agora respira de leve. Com isso saem os blocos de Aniversários e "Vem aí" do meio da tela; o cartão do próximo culto fica numa linha só (texto, ícones das funções e seta); Primeiros passos começa **fechado**, mostrando só o título, a contagem e a barra; a data por extenso some do cumprimento. Ordem: cumprimento, destaques, primeiros passos, conferir, avisos do admin, culto, Mural. |
| D112 | **Mural com rolagem contínua** (30/11/2026, etapa 4 da D95). Saem o limite de 30 publicações e o "Ver mais (N)" depois de 3: o Mural mostra os fixados e as **10 mais recentes**, e as próximas 10 vêm sozinhas quando a pessoa chega perto do fim (uma sentinela invisível com `IntersectionObserver`, 800 px antes), com três pontinhos enquanto carrega. A paginação é **por cursor** (`criado_em` menor que o do último post na tela), não por número de página: um post novo publicado no meio não faz nada repetir nem pular. Os fixados continuam vindo todos de uma vez, no topo, e não se repetem quando a data deles chega. No fim, "Isso é tudo do mural."; se a rede falhar, "Tentar de novo". Depois de publicar ou editar, a recarga traz de novo tudo o que já estava na tela, para a pessoa não perder onde estava. O link do WhatsApp para um post antigo carrega até a data dele antes de rolar até lá. Navegador sem `IntersectionObserver` ganha um botão "Ver mais". |
| D113 | **Títulos de app, não de boletim** (30/11/2026, etapa 5 da D95). Revê parte da D67. Saem os **algarismos romanos** das seções ("I. MURAL" vira "MURAL"); o filete fino acima de cada seção continua. Os títulos do dia a dia (título da tela, título do post, nome do culto no cartão, mês da Agenda e os números de data nos círculos e folhinhas) vão para a **fonte do sistema**, em negrito e um pouco mais justos, como nos apps nativos. A **Playfair fica para os momentos de marca**: o nome "IEJB Hub", capas (casa do ministério, Dia do culto, evento), Caderno, carteirinha, convite, boas-vindas, tour, relatório impresso e a Palavra no Mural. Telas do Louvor (Montar, escala, histórico) e do Financeiro ficaram como estão nesta etapa; a troca foi feita nos tokens `--texto-display` e `--texto-titulo-1`, e cada uso direto de `--fonte-titulo` que sobrou é de marca ou de uma dessas telas. |
| D120 | **Barra de abas flutuante** (30/11/2026, pedido do Kaique: como a do Instagram e do WhatsApp no iOS). A barra de baixo deixa de ser presa de ponta a ponta e vira uma cápsula solta das bordas (16 px dos lados, até 440 px de largura), com a aba atual numa pílula que ocupa ícone e nome e desliza na troca de tela. No iPhone sem botão ela desce para dentro da área segura sem encostar na barrinha de início (`--abas-respiro`); o conteúdo e o que flutua acima dela seguem `--altura-abas`. Os nomes das abas ficam (ajudam quem não decora ícone). Quase opaca e sem desfoque: com as camadas da troca de tela o desfoque não pegava o fundo, e texto nítido atrás dos ícones atrapalha a leitura. O nome da aba atual, que ficava cinza por uma regra mais forte, volta a ficar vermelho junto com o ícone. A guirlanda das épocas continua pendurada no topo da cápsula. |
| D121 | **Esqueletos com a forma da tela pronta** (30/11/2026, etapa 2 do UX premium). O esqueleto desenha as mesmas caixas da tela que vai chegar: semanas com os blocos dos dias na Escala, mês e linhas com a folhinha na Agenda, lugar do botão de cadastrar e linhas com rosto na Equipe (as abas Pessoas/Grupos já nascem no lugar), capas pequenas em Ministérios (`app/src/estilo/esqueletos.css`). Em rede boa ninguém vê esqueleto: ele só acende se a espera passar de 150 ms (`@starting-style` nos contêineres com `aria-busy`). Abrindo o app de novo, a Escala já desenha a última cópia salva no aparelho e o banco confirma logo depois. |
| D122 | **Folha que fecha arrastando** (30/11/2026, etapa 3 do UX premium). A alça desenhada no topo das folhas prometia um gesto que não existia. Agora, no celular, a folha segue o dedo para baixo (pela alça, pelo título ou pelo conteúdo quando ele já está no topo da rolagem) e o fundo escuro clareia junto. Soltou depois de 1/3 da altura ou num gesto rápido: fecha, continuando na velocidade do dedo. Senão volta para o lugar. Campos de texto não iniciam o gesto. O X, o Esc e o toque fora continuam (`util/folha.js`, vale para todas as folhas do app de uma vez). |
| D123 | **Ícone que reage só nas confirmações** (30/11/2026, etapa 4 do UX premium, revê a D59). O gesto do ícone ao tocar (sino balança, moeda gira...) fica só nos botões que confirmam algo: o botão principal e o de enviar formulário. Nos outros botões e links ele cansava e competia com o "afundar" do próprio botão, que já responde ao toque. O ✓ que se desenha ao copiar e a comemoração continuam. |
| D124 | **Revisão tela a tela, parte 1** (30/11/2026, etapa 5 do UX premium). Equipe/Pessoas: os selos (Líder de louvor, Sem acesso...) descem para baixo do nome em vez de espremê-lo em três linhas. Cabeçalho quase opaco: o desfoque não pegava o fundo e o texto da tela passava nítido por trás. Agenda: tocar num culto em que você serve abre esse culto na Escala (dentro das 6 semanas que ela mostra), não o topo dela. |
| D130 | **Caderno do Louvor, segunda edição: a folha do tamanho da tela** (30/11/2026, pedido do Kaique). Revê partes da D91/D92. Num celular de 360×640 a folha mostrava uma música só; agora o livro ocupa a largura da tela, a pauta anda de 26 em 26 px, cada música cabe em duas linhas (título, e o artista com a nota de margem) e um culto de 5 músicas cabe inteiro sem rolar. As abas dos meses saem do **topo** da folha, a fita pende de cima, perto da lombada, e o número da página vai para a margem. **Quem serviu** vira uma fileira de rostos sobrepostos com os nomes; um toque abre a lista com a foto maior (como foto colada), o nome assinado e o que tocou (fotos do perfil, iniciais quando não há; a regra "sem fotos" da D91 era sobre fotos do culto). **No escuro o caderno é o mesmo do claro** (decisão do Kaique): papel creme, capa vermelha; só a mesa em volta escurece. **Nos Repertórios o caderno continua grande, agora em 3D** (capa, lombada, grossura das folhas, contracapa): descansa de lado mostrando a lombada, gira com o dedo de lado (para de frente ou de costas), a capa levanta duas vezes chamando para abrir e embaixo tem "Toque para abrir". **Folhear mais óbvio:** sai o toque na beirada da folha (virava sem querer); na primeira vez aparece "Arraste a ponta da folha ou use as setas" e a orelha pisca. **Celular fraco** (o Chrome informa até 3 GB): a folha vira com 6 tiras em vez de 12 e sem a sombra desfocada. Reduzir movimento: livro parado, sem convite, página só troca. |
| D131 | **Inclinar o celular mexe as peças** (30/11/2026, pedido do Kaique: "o efeito espacial do iPhone"). O Caderno do Louvor fechado e a carteirinha (Você) respondem ao giroscópio, com o movimento relativo a como a pessoa segura o celular (o repouso acompanha a mão devagar). Por que não funcionava no iPhone: o Safari só manda o sensor depois que a pessoa aceita, e o pedido precisa sair de um toque; a carteirinha pedia no toque, mas nada dizia que era para tocar. Agora a carteirinha mostra "Toque e incline o celular" quando o sensor não responde, e o caderno pede quando a pessoa gira o livro com o dedo. Depois de aceito, o app tenta religar sozinho nas próximas aberturas (`util/inclinacao.js`). No Android já funciona sem pedir. Reduzir movimento: desligado. |
| D140 | **Montar escala com o mês na primeira tela** (30/11/2026, pedido do Kaique: "fácil pro usuário padrão"). Num celular de 360×640 o calendário começava embaixo do botão Publicar: o `.mes-nome` do Caderno é global e deixava "Dezembro de 2026" com 48px em duas linhas. O título do mês volta a ter uma linha (classe própria, `montar-mes-nome`), e montados, publicados e "sem ninguém" viram uma linha só embaixo da barra (antes eram três lugares). A folha curta do dia passa a dizer quem toca e quem fica na mesa, para o líder conferir sem abrir os detalhes. G1/G2/G3 com algarismos alinhados. Calendário, grupo da semana e folha curta (D81/D82) não mudaram. |
| D141 | **Escala mais fácil de ler** (30/11/2026). Nos blocos dos dias, até 3 rostos maiores e "+N" para o resto (antes eram iniciais espremidas umas sobre as outras). Título da semana curto: "6 a 12 de dez" (virando o mês, "27 dez a 2 jan"); "Esta semana" e "Semana que vem" continuam. O cartão "Sua próxima escala" some quando é o mesmo culto que a primeira semana já abre logo embaixo (era o culto duas vezes na primeira tela); aparece quando seu culto está mais longe. A semana em blocos (D43) não mudou. |
| D150 | **Enfeites da época viram atmosfera** (30/11/2026, revê a D93/D94 a pedido do Kaique: "muito simples, mal lembra o acontecimento", e o pisca-pisca chamava mais atenção que os botões). Sai a guirlanda pendurada na barra de abas (a barra volta à altura normal e é só navegação) e sai a cena pequena no meio da barra de cima. Entra o **céu da época**: um desenho em SVG atrás do topo do Início (marca e saudação), que se dissolve no fundo antes dos cartões; o cabeçalho fica transparente sobre ele até a pessoa rolar. Na época a saudação desce ~125 px para o desenho caber (fora da época, nada muda). Cada data tem o seu: Advento (noite de inverno, estrela de Belém apontando a cidade e **os três magos andando um pouco por dia** do 1º domingo do Advento até chegarem no dia 24), Natal (a estrela parada sobre a estrebaria acesa, os magos chegaram), Ano Novo (fogos dourados sobre a igreja), Semana Santa (muralha e portão de Jerusalém, palmas balançando), Sexta-feira Santa (as três cruzes, sóbria e parada), Páscoa (o sol nasce de trás do túmulo vazio, lírios), Pentecostes (a pomba, vento e línguas de fogo), Mães (flores e pétalas), Pais (a árvore firme junto ao riacho, Salmo 1), Namorados (dois passarinhos no galho, corações subindo), Pastor (pasto e águas tranquilas, Salmo 23), Crianças (pipas e balões), Reforma (a porta com as teses e a rosa de Lutero) e Aniversário da IEJB (bandeirinhas e confete). Neve, pétalas, brasas etc.: até 18 partículas, só no céu, só transform/opacity; o céu para quando sai da tela. No Natal e no Advento, a barra ganha só neve parada na borda de cima (sem cor, sem piscar, sem toque). **Abertura do dia**: na primeira abertura do dia, em qualquer dia da época (antes era só no dia da festa), ~4 s de neve/pétalas/confete pela tela toda; na Páscoa, o sol nasce. Sem abertura na Sexta-feira Santa, Dia do Pastor e Reforma. Os personagens da Agenda ficam. Cores do céu são tokens por época (`--ceu-1..3`, `--ceu-silhueta`, `--ceu-brilho`, `--ceu-particula`...) com valor no claro (céu de entardecer suave) e no escuro (noite de verdade). "Reduzir movimento": o céu fica, parado, só a neve parada aparece e não tem abertura. O interruptor do Você continua desligando tudo. Datas e períodos não mudaram (D80/D94). Código em `app/src/enfeites/` (`ceus.js`, `temas.js`, `index.js`, `personagens.js`); o presépio pequeno e as cenas antigas saíram. |
| D151 | **O administrador escolhe os enfeites da igreja** (30/11/2026, pedido do Kaique; escolhida a opção "época por período + pausar"). Em Ministérios → Administração, só para admin, "Enfeites da igreja" com três modos: **Automático** (padrão: cada época na sua data, D80/D94), **Uma época** (escolhe a época e de quando até quando, com a prévia do céu antes de salvar; pode marcar com antecedência; depois do último dia volta sozinho ao automático) e **Pausar** (ninguém vê enfeite até voltar ao automático; sem data). Uma linha só no banco (`enfeite_da_igreja`): toda conta logada lê, só o admin muda pela função `definir_enfeite` (confere `privado.e_admin()`, recusa período invertido ou que já passou). O app guarda a escolha no aparelho (abre já com ela, inclusive sem internet) e busca a nova uma vez por abertura; quando muda, os enfeites da tela aberta se refazem sem recarregar. O interruptor pessoal do Você continua valendo por cima. Sem a tabela no banco o app segue no automático. |
| D152 | **Fim dos enfeites de data** (01/12/2026, decisão do Kaique, que autorizou apagar tudo). Saem o céu da época, as partículas, a neve na barra, a abertura do dia, os personagens da Agenda, o interruptor "Enfeites das datas especiais" do Você e a tela "Enfeites da igreja" da Administração (código em `app/src/enfeites/` e `estilo/enfeites.css` apagados, 7 testes de tela e o teste de banco `22_enfeite_da_igreja.sql` também). Revoga a D79, D80, D93, D94, D150 e D151. Motivo: os enfeites passam a ser **pessoais e desbloqueáveis** (skins de card, cor do app, gota da barra e enfeite do Início, ganhos por pontos), e não mais globais por data. O banco perde a tabela `enfeite_da_igreja` e a função `definir_enfeite` pela migração `20261201000100_remover_enfeites_de_data.sql` (**publicar o app novo antes de aplicá-la**). Fica uma única coisa do calendário: `util/epocas.js` só calcula a época (Advento, Natal, Páscoa...) para o **carimbo do Caderno do Louvor**, que é rótulo da página do culto e não enfeite. |
| D153 | **Card "Seu compromisso" no Início** (01/12/2026). Quem está escalado num culto que **não é** o próximo vê dois cartões lado a lado: à esquerda "Próximo culto" (neutro, leva à Agenda) e à direita "Seu compromisso" (vermelho, com dia, hora, quanto falta e os chips dos instrumentos/funções; leva ao culto na escala, ou à Escala se faltar 6 semanas ou mais). Quem está escalado no próprio próximo culto continua com o cartão único destacado; quem não está escalado vê só o cartão do culto. **Ajuste do mesmo dia** (o Kaique achou os dois cartões grandes demais): virou uma linha só, da altura da faixa compacta. O próximo culto é um **quadradinho** ("Próximo · Dom 29 · 9h") que, ao tocar, abre na largura toda com o nome, quanto falta e "Ver agenda"; o seu compromisso é a **faixa vermelha** estreita ao lado ("Seu compromisso · Culto da Família · Dom 6 dez · 18h" + os ícones do que toca). |
| D154 | **Publicar no mural sem escolher o tipo** (01/12/2026, inspirado no Instagram). Uma folha só, "Nova publicação", para membro e equipe: fotos em cima, texto embaixo. O tipo sai do conteúdo: com foto é `fotos` (o texto vira legenda); sem foto, com título e sem referência (só a equipe) é `aviso`; o resto é `palavra`. Membro continua com 1 foto, legenda até 140 ou texto até 280 e um post por semana que some em 90 dias (D72); a equipe (pastor, Comunicação, admin) continua com até 10 fotos, título, fixar e notificar. Sem mudança no banco. Vídeo e comentários continuam fora. A palavra deixa de ser citação (caixa creme, itálico grande e aspas, que ficava estranho): aparece como texto de post comum, com a referência pequena embaixo. |
| D155 | **Agenda mais simples** (01/12/2026, pedido do Kaique: "mais simplicidade e facilidade de entender"). Continua uma lista só (sem calendário em grade), mas os grupos falam como a gente: **"Esta semana"**, **"Semana que vem"** e depois o nome do mês (a semana começa no domingo, como no banco). A folhinha da data fica maior na Agenda (60×68). Quem está escalado em algum culto ganha o filtro **"Tudo \| Meus"** (Meus = só os cultos em que serve; some quando não tem nenhum); a escolha fica lembrada na sessão. |
| D156 | **Pontos, níveis, extrato e ranking do mês** (01/12/2026, etapa 4a das recompensas; decidido no brainstorm Q13 a Q32). **Valores:** servir num culto que já aconteceu (escala publicada, sem "não vou") 10, uma vez por culto; estar ativo em algum ministério 40 por mês, no dia 1º, uma vez por mês; para quem também serve, o mês vale o **maior** entre os 40 e a soma dos cultos (os 4 primeiros cultos do mês aparecem no extrato "já contados nos 40"); postar no mural 5, uma vez por semana; entrar no app 1 por dia; semana seguida participando +5. Servir e postar contam para trás; acesso, semana seguida e os 40 começam no lançamento. **Níveis** pelo total (nunca cai): Centelha 0, Faísca 80, Brasa 250, Chama 600, Fogueira 1.200, Labareda 2.400. **Ranking do mês** (zera todo dia 1º): os 10 primeiros e a sua posição; quem ocultar o perfil (`pessoa.perfil_oculto`, a escolha chega na etapa 4b) pontua mas fica fora. **Extrato**: cada ponto com o motivo. Tela **Conquistas** no Você (`#/conquistas`), com o aviso "você ainda não está em nenhum ministério" para quem não está. Toda entrada e saída de ministério passa a ficar no `registro_auditoria` (Q31). Banco: tabela `ponto` (só o banco escreve; cada um lê o seu), `apurar_pontos` (roda ao abrir as Conquistas e todo dia pelo pg_cron), `registrar_acesso`, `minhas_conquistas`, `ranking_do_mes`; migração `20261202000100_pontos.sql` e cenário `22_pontos.sql`. |
| D157 | **Perfil de cada pessoa e "ocultar meu perfil"** (02/12/2026, etapa 4b; Q10, Q11, Q27). Tela inteira `#/pessoa/<id>`: a carteirinha com o nível e os pontos, "Serve em" (ministérios, quem lidera, e instrumentos), "No IEJB Hub desde" e a grade dos posts que ainda estão no mural (toca e abre o post). Abre ao tocar no nome ou na foto de quem postou, numa linha do ranking ou numa pessoa da página do ministério; "Voltar" volta para onde estava. Telefone continua fora (D68). No Você, seção **Perfil**: "Ver meu perfil" e o interruptor "Ocultar meu perfil"; oculto, os outros veem só nome e foto e a pessoa sai do ranking, mas continua pontuando. Banco: `perfil_da_pessoa` e `definir_perfil_oculto` (migração `20261202000200_perfil_da_pessoa.sql`, cenário `23_perfil_da_pessoa.sql`). |
| D158 | **Os 12 itens que se desbloqueiam com os pontos** (02/12/2026, etapa 4c; Q15, Q20, Q29). Escolha em Conquistas → "Personalizar": cada categoria tem "Padrão" e 3 itens; o que ainda não liberou fica cinza com o cadeado e o nome do nível. **Carteirinha:** Vitral (Faísca), Noite (Chama), Ouro (Labareda). **Cor do app:** Oliveira (Faísca), Céu (Brasa), Ametista (Fogueira); troca a cor da marca no app todo, claro e escuro, e o vermelho de erro continua vermelho. **Gota da barra de abas:** Âmbar (Brasa), Orvalho (Chama), Brasa (Fogueira). **Enfeite do Início**, atrás da saudação: Estrelas (Faísca), Ramos (Chama), Labareda (Labareda). Os outros veem a carteirinha e a cor no seu perfil; gota e enfeite são só seus. A escolha fica em `pessoa.visual` e o banco confere o nível (`escolher_visual`, tabela `privado.item_visual`); o aparelho guarda uma cópia para abrir sem piscar o vermelho, e ao sair volta ao padrão. Migração `20261202000300_itens_visuais.sql`, cenário `24_itens_visuais.sql`. Os enfeites de data (D152) continuam fora: a tabela antiga `enfeite_da_igreja` ainda existe no banco, sem uso, até alguém aplicar a `20261201000100`. |
| D159 | **O administrador dá itens de presente** (02/12/2026). No perfil de qualquer pessoa (mesmo oculto), o admin vê "Dar itens": um interruptor por item e "Dar todos" / "Tirar todos". O item dado fica liberado sem o nível; a pessoa escolhe se usa, em Conquistas (o item aparece com "Presente"). Tirar um presente que a pessoa estava usando, e que o nível não cobre, volta aquela categoria ao padrão. Dar e tirar ficam no `registro_auditoria`. Banco: tabela `item_presente` (a pessoa lê os dela, o admin lê todos; só a função escreve), `presentear_itens` e `privado.item_liberado`; migração `20261202000400_presentes.sql`, cenário `25_presentes.sql`. |
| D160 | **Coleção bíblica, Pessoas da igreja e perfil mais bonito** (02/12/2026). O catálogo passa de 12 para 24 itens: em cada categoria (carteirinha, cor, gota, enfeite), um item por nível, do simples (Centelha, de graça) ao mais caprichado (Labareda, com movimento), cada um com uma passagem bíblica (ex.: Linho Fino, Mar Aberto, Sarça Ardente, Nova Jerusalém; Deserto, Jordão, Ouro de Ofir; Barro, Coluna de Fogo, Glória; Trigo, Pomba, Arco da Aliança, Línguas de Fogo). Mel, Orvalho e Brasa Viva mudam de nível para caber na escada. Em Conquistas, a seção Coleção mostra os 6 níveis com o que cada um libera e onde a pessoa está; tocar num item abre a folha com a prévia, a passagem, o nível, quanto falta e "Usar". Animações respeitam "reduzir movimento". Nova tela Pessoas da igreja (`#/igreja`, em Ministérios) com busca, para abrir o perfil de qualquer um; quem reagiu num post também abre o perfil. A grade "No mural" do perfil ganhou blocos arredondados e o interruptor "Ocultar meu perfil" ganhou margem. Migração `20261202000600_mais_itens.sql`. |
| D161 | **Pontos de longo prazo, itens do topo e a pergunta do dia** (02/12/2026). Estar num ministério passa de 40 para **10 por mês** e soma com os cultos (10 cada, sempre); os 40 já dados viraram 10. Dois níveis novos no topo: Labareda 2.000, **Fornalha 3.200** e **Fogo Consumidor 4.800** (quem participa bem faz uns 125 por mês: o topo leva uns 3 anos). Mais 13 itens (37 no total): carteirinhas Pergaminho, Jardim do Éden, Tábuas da Lei, Fornalha Ardente e Escada de Jacó (animadas), Trono de Glória e Transfiguração (topo, com muito movimento); cores Safira e Esmeralda; gotas Maná e Mar de Vidro; enfeites Coroa da Vida e Coro Celestial. Itens travados aparecem coloridos com cadeado, os do topo com aro dourado; o cartão de nível mostra o que o próximo nível libera; subir de nível tem festa. **Pergunta do dia** no Início: uma pergunta bíblica por dia (269 no banco, sem repetir enquanto houver inédita), acertou vale 1 ponto e festa, errou mostra a certa e a passagem e só amanhã. A certa fica no banco (privado.quiz_pergunta) até a resposta; opções embaralhadas por pessoa e dia. Banco: quiz_resposta, quiz_do_dia, responder_quiz; migrações `20261202000700_economia_e_quiz.sql` e `20261202000800_quiz_no_extrato.sql`, cenário `26_quiz.sql`. |
| D164 | **Quem edita o cadastro de pessoas** (02/12/2026). Editar cadastro e foto de outra pessoa é do administrador e do líder do Louvor; líder de outro ministério cadastra no próprio ministério, mas não edita. Só um administrador ativa ou desativa outro administrador, e o último nunca sai. Visual e perfil oculto mudam só pelas funções da própria pessoa (migração `20261203000100`). |
| D165 | **Sair vale só para o aparelho e funciona sem internet** (02/12/2026). Antes, sair derrubava todos os aparelhos da pessoa e, sem rede, mantinha a sessão salva sem avisar. Todo botão "Sair" desliga o push do aparelho (esperando no máximo 4 s) e encerra só a sessão dele. |
| D166 | **Apuração de pontos mais leve** (02/12/2026). As leituras de conquistas e ranking olham a semana seguida só nas últimas 6 semanas; o agendamento da madrugada continua olhando o histórico todo. O histórico dos agendamentos no banco passa a guardar 7 dias. Nenhuma regra de ponto muda (migração `20261204000100`). |
| D167 | **Ranking opcional e jogo sem burocracia** (02/12/2026). Dá para sair do ranking sem ocultar o perfil e sem perder pontos (migração `20261204000200`). O ponto por servir continua valendo pela escala publicada, e o app diz isso; não há registro de presença. O gabarito do quiz fica no repositório público: vale 1 ponto e é aceito como brincadeira. |
| D168 | **Caderno do Louvor, terceira edição: a ficha da música, o ano em músicas, o carimbo do evento e a página dupla** (04/12/2026, pedido do Kaique: "arquitete e construa" os próximos passos do `CADERNO-DO-LOUVOR.md`). **Ficha da música:** tocar numa música do caderno abre uma ficha de arquivo antes do Ouvir, com quantas vezes foi tocada e há quantos dias foi a última, os tons em que costuma ir (do mais usado ao menos, o principal circulado mais forte), os doze meses do ano com um ponto por vez e as datas (tocar numa data abre o caderno nela). O Ouvir fica no botão de baixo; na busca do caderno o nome da música também abre a ficha. "Tocada" segue a regra do caderno (culto ativo que já começou, com repertório) e conta uma vez por culto. **Divisória:** ganha a régua do mês (um tracinho por dia, um ponto de caneta nos dias de culto; números só no 1, 10, 20 e 30, porque sábado e domingo colados se encostariam) e "Mais cantadas no mês" (até 3, só as que voltaram duas vezes ou mais). **O ano em músicas:** a última página do ano, com cultos, músicas diferentes e quantas vezes cantamos, as 5 mais cantadas com risquinhos de contagem, o tom do ano e os dias especiais; no ano corrente diz "até aqui". O sumário ganha o link. **Carimbo do evento:** culto no mesmo dia e hora de um evento do site, na igreja (regra da D77), ganha um carimbo redondo com a categoria e o nome do evento, e o índice do mês e a busca usam o nome do evento. Como quem não é admin só lê evento que ainda não passou, a migração `20261205000100_eventos_no_caderno.sql` cria `eventos_do_caderno()`: só os publicados, na igreja, que já começaram, só título, categoria, data e hora, só para conta ativa (cenário `31_eventos_no_caderno.sql`). Se a função falhar ou não existir, o caderno abre sem carimbo. **Página dupla:** com 900 px ou mais de largura, 560 px de altura e a tela deitada, o caderno abre como livro: páginas pares à direita, ímpares à esquerda, a guarda (papel colado na capa) ao lado do sumário, sombra na lombada. Cada folha que vira leva uma página na frente e a seguinte no verso, fatiada nas mesmas tiras (o verso da tira i mostra a fatia que fica a (i+1) fatias da lombada); voltar é puxar a página da esquerda. Setas, botões e fita andam de duas em duas; página da esquerda abre a dupla dela; número par de páginas ganha uma folha em branco no fim. Girar o tablet refaz o caderno na mesma página. Corrigido junto: depois de arrastar a folha o navegador às vezes não manda o clique, e o próximo toque na fita era engolido. |
| D169 | **Caderno do Louvor: a folha vira como papel** (05/12/2026, pedido do Kaique: "não parece um caderno de verdade", com análise medida). **Diagnóstico** (Chromium, CPU 4x mais lenta, quadros gravados): com a folha em movimento já rodava a 60 fps; o engasgo era o primeiro quadro de cada virada (90 a 115 ms copiando a página nas tiras na hora do toque). A forma também entregava: a curva era igual da costura à ponta (cartolina), no celular a folha só se espremia contra a lombada (perspectiva fraca, cortada na costura), soltar seguia uma curva de tempo fixa e a sombra era a página de baixo inteira escurecendo. **Three.js não:** as páginas são HTML (botões, rolagem, leitor de tela); em WebGL cada página teria de virar imagem e o navegador não faz isso de forma confiável (Safari), por ~150 KB a mais numa tela só. **O que mudou** (`caderno-folha.js`): a folha tem dois ângulos, o da costura e o da ponta; a dobra é a diferença e fica nas tiras perto da ponta. Puxando, a ponta segue o dedo e a costura vem atrás, sempre um pouco enrolada; solta, a costura cai com aceleração e ar, a ponta vem atrasada, e na mesa a folha quica de leve (física em passo fixo de 1/240 s, igual a 60 ou 120 Hz). Pelo botão a ponta sai na frente com um empurrão. No celular a folha passa da costura e sai da tela levantando na direção de quem lê (perspectiva 1150 px; dupla 2100 px). A luz de cada tira vem em duas metades, cada uma entre o tom dela e o da vizinha (as listras quase somem, sem gradiente), com brilho quando a tira passa pelo ângulo da luz; a sombra na página de baixo cobre da costura até a ponta e anda com ela. **Folhas prontas:** depois de cada parada a folha da frente e a de trás ficam montadas e escondidas, uma por vez em momento ocioso. Indo longe, viram no máximo 3 folhas, as de depois com 6 tiras. Só se escreve estilo que mudou. A pilha de folhas na borda afina à direita e engrossa à esquerda conforme o ano passa. Um reflexo fraco no papel anda com a inclinação do celular (usa a permissão já dada no caderno fechado) ou com o mouse. O giroscópio passa a ser suavizado (18% do caminho por quadro) no caderno e na carteirinha: o sensor treme e a peça tremia junto. Pousar vibra 8 ms no Android. **Medido** (só quadros com folha em movimento, CPU 4x, mesma máquina; % acima de 33 ms): botão 7% → 0%, arrasto 2% → 2% (p90 25 → 22 ms), várias folhas 24% → 16%; primeiro quadro do arrasto ~100 → 11 ms. **Testado e descartado:** torção pela altura do dedo (girar as tiras no eixo horizontal abre fresta entre elas). **Em aberto:** luz contínua de verdade pede gradiente dentro de cada tira, o que a regra do projeto proíbe; fica para o Kaique decidir. |
| D170 | **No caderno, o que é clicável se mostra sem poluir** (05/12/2026, pedido do Kaique). Três ideias foram mostradas (setinha com marca-texto, tecla de papel, anotação à caneta) e ele escolheu a tecla de papel; aplicada, cada linha virou um cartão, a pauta sumiu e a página ficou poluída, e ele pediu para refazer bem. **Regra que ficou: quieto em repouso, físico ao tocar.** Em repouso, um sinal só: dois traços de caneta (›) numa coluna na margem direita de tudo que abre algo (música do culto, índice do mês, meses do sumário, mais cantadas, dias especiais); no índice, a página (p. 3) em tinta azul. Ao tocar, a linha afunda 1 px e o papel embaixo escurece de leve (no computador, o mouse por cima já mostra). Sem cartão, sem fundo, sem marca-texto em repouso. Os links à mão do sumário afundam ao tocar; "quem serviu" já tinha a seta de abrir. Com "reduzir movimento", nada se mexe. |
| D171 | **Menos cara de template e de site: o app troca de tela como app** (06/12/2026, pedido do Kaique: "bagunça e poluição visual", "cliques que recarregam a página", "tudo no app é card", inspiração em iOS e Instagram). **Trocas de tela** (medido em câmera lenta com rede lenta simulada): a tela nova entrava vazia e o conteúdo pulava depois; agora `mostrar()` espera até 350 ms pelos pedidos ao banco que a própria tela começou (`esperarRede`, contador no `fetch` do cliente em `supabase.js`) e só então empurra a tela pronta; o toque já respondeu na hora. Abas trocam sem esmaecer (o esmaecer mostrava a tela velha por baixo da nova), e os cartões com `view-transition-name` (`compromisso`, `quadradinho`) não atravessam troca de aba (ficavam como fantasma). `preconnect` ao Supabase no `index.html`. **Menos texto:** saem subtítulo da Agenda, explicações de Aparência e Tamanho do texto, descrições redundantes nas listas, a etiqueta "Culto da igreja" e o tipo do post no mural ("Aviso", "Palavra"); a linha embaixo do autor fica só para o culto da foto, como o "local" do Instagram. Ajuda de formulário fica. **Menos cartões:** cartão dentro de cartão (semana da Escala), pilha de cartões (níveis de Conquistas, semanas da Agenda), widget solto em caixa (Primeiros passos vira linha aberta), estado vazio em caixa tracejada e controle embrulhado (Aparência e Tamanho do texto viram seletor segmentado). Ficam a lista agrupada do iOS nas telas de ajustes, o cartão vermelho do destaque e as capas. **Rótulos:** títulos de seção em frase e negrito (antes caixa alta pequena com filete em cima); rótulos dentro de cartões também em frase; "Ministério de" e "Pedidos de" na mesma serifa do título. Abreviações de data seguem em caixa alta. **Nomes:** Você ganha "Editar perfil" e "Ver perfil" abaixo da carteirinha (saem as linhas "Seu perfil" e "Ver meu perfil"); a área de liderança "Pessoas" vira "Cadastro e acessos", para não confundir com "Pessoas da igreja". **Cabeçalho:** o nome pequeno da área só aparece ao rolar, como no iOS. **Outros:** ícones das listas sem o quadradinho rosa; faixa de avisos da Escala numa linha; esqueleto com tom próprio (`--cor-esqueleto`), antes quase invisível no creme; anel dos destaques numa cor só; dica da carteirinha não cobre mais o texto; Oração não quebra se a lista de pastores vier vazia. **Pergunta do dia** (pedido do Kaique: "receio de passar despercebida"): sai do meio do Início e vira a primeira bolinha dos destaques, como um story; anel vermelho até responder e cinza depois (o "visto" é a resposta, que vem do banco), tocar abre a pergunta numa folha. **Barra de escrever no mural** (o "Publicar" era discreto): como no Facebook, a foto da pessoa e um campo "Escreva um aviso para a igreja" no topo do mural, que abre o formulário de sempre; para o membro, "Foi no <culto>?" nas 48h depois do culto ou "Compartilhe uma foto ou palavra", só enquanto pode compartilhar na semana. Substitui os botões Publicar/Compartilhar e o convite de depois do culto. **Descartado:** montar a tela no toque (antes do clique): várias telas leem o endereço atual, o risco não compensa ~100 ms. |
| D172 | **Barra de abas com o comportamento da barra do Instagram no iOS 26** (06/12/2026, pedido do Kaique com uma gravação de tela: "seja rigoroso", "não falo dos botões, falo de clique, animações"). Estudada quadro a quadro (60 fps) e replicada em `util/barra-liquida.js`, que substitui a gota elástica em SVG. **Apertar:** o ícone tocado acende na hora e a barra inteira cresce 2,5%; a pílula ainda não sai. **Soltar:** a pílula viaja até a aba com mola (amortecimento 0,78, resposta 0,36 s, curva `linear()` gerada pela física), esticando no sentido do movimento e afinando na altura; a aba de antes apaga quando a pílula parte; a barra volta com mola. **Arrastar:** a pílula vira uma lente maior e clara que segue o dedo 1:1; os ícones não mudam enquanto o dedo corre; nas pontas a lente resiste (rubber band do iOS), achata um pouco e a cápsula estufa para o lado do dedo (muda a borda, não a escala, para as pontas continuarem redondas). **Largar:** a aba é escolhida pelo ponto para onde o dedo ia (projeção de velocidade do iOS) e a lente encolhe em pílula sobre ela. **Tocar na aba da tela atual** volta ao topo, como no iOS. **Independente da troca de tela:** a pílula anda no instante do toque (antes dependia da View Transition, que desde a D171 pode esperar os dados); a barra é recriada a cada tela e a nova continua o mesmo voo no mesmo relógio (`startTime`), sem salto. A pílula passa a ser uma camada da barra posicionada pelo índice (`--i`), e não um filho da aba; mantém a classe `.aba-gota`, então as gotas da loja seguem valendo. Tela fora das abas (Conquistas, perfil) fica sem pílula até tocar numa aba, e ela surge no lugar. Links das abas sem arrastar nativo nem prévia do iOS (cancelavam o gesto). Sem movimento reduzido: sem crescer, esticar nem estufar; a pílula só aparece na aba nova. O afundar antigo do ícone no aperto (D78) sai da barra. |
| D173 | **Sai a categoria "gota da barra" dos itens visuais** (06/12/2026, decisão do Kaique). A barra de abas fica em todas as telas e é o lugar que mais pede neutralidade; quatro gotas tinham animação em loop (Coluna de Fogo, Glória, Maná, Mar de Vidro) e todas brigavam com a pílula da D172, que é o que diz "você está aqui". A "Cor do app" já tinge a pílula. Só o Kaique tinha gota, então nada a devolver (os pontos nunca são gastos, os itens se liberam pelo total, D158). Migração `20261206000100_sem_gota_da_barra`: tira a escolha guardada na pessoa, os presentes de gota e os 8 itens, e o banco passa a recusar a categoria. No app saem o catálogo, o atributo `data-gota` e o CSS das gotas (as variáveis `--gota-*` viram os tokens da marca). A coleção fica com 29 itens em 3 categorias: carteirinha, cor do app e enfeite do Início. |
| D174 | **Coleção nova: selos com fases e carteirinhas desenhadas, no lugar dos itens por pontos** (06/12/2026, decisões do Kaique no documento "IEJB Hub: nova coleção de selos e carteirinhas"). Os itens da D158/D160 eram amostras de cor, ninguém via e chegavam sozinhos. Saem cor do app (a identidade da IEJB é de todos), enfeite do Início e as carteirinhas em degradê. Entram, calculados sozinhos pelo extrato de pontos e pela conta, sem manutenção: 6 selos com 4 fases (Faísca, Brasa, Chama, Fogo = Comum, Incomum, Rara, Lendária): Servir (cultos 1/10/50/100), Constância (maior sequência de semanas entrando 4/12/26/52), Palavra (acertos 10/50/150/250), Mural (semanas publicando 1/10/25/52), Ministério (meses 3/12/24/48), Casa (meses de conta 1/12/24/36); edição limitada que não volta: Fundador (conta criada até a data de corte em `privado.colecao_config`, ainda nula) e o selo de cada ano servido; 3 secretos cuja regra nunca sai do banco para quem não tem (três ministérios diferentes, 30 dias seguidos acertando, primeiro culto do ano); 8 carteirinhas (IEJB para todos, uma por selo em Fogo e a do Fundador). "Quantos têm" só aparece em Chama, Fogo e no que é raro por natureza; em Faísca e Brasa cada um vê só o próprio progresso. No mural, ao lado do nome, o selo mais alto da pessoa. O admin dá qualquer selo, fase ou carteirinha para qualquer pessoa, igual ao conquistado e contando em "quantos têm" (decisão do Kaique, contra a minha sugestão de marcar o presente). Revelação em tela cheia ao ganhar ou subir de fase (até 3 de uma vez; na primeira vez, uma só "Sua coleção chegou"). Direção de arte "Fogo do Altar" (carvão, brasa, vermelho IEJB, ouro). Migração `20261206000200_colecao_de_selos`; o app funciona antes dela (sem a função, a coleção só não aparece). |
| D175 | **Início sem capa antes e depois do culto** (06/12/2026, pedido do Kaique). A capa vermelha do dia/véspera (ordem do louvor, quem toca, botões) e o cartão "Obrigado por tocar hoje" com o repertório ocupavam a tela inteira e empurravam o mural. Agora o compromisso fica sempre no cartão compacto "Seu compromisso" (que leva à Escala, onde estão repertório e equipe) e, depois que o culto acaba, o Início mostra direto o próximo. |
| D176 | **Troca de aba instantânea e inclinação mais sensível** (06/12/2026, pedido do Kaique). Trocar de aba não espera mais a rede (até 350 ms): entra na hora com o esqueleto, como no iOS; a espera ficou só ao entrar numa tela. Inclinação (D131/D169): 14° já leva ao máximo (antes 25°), o repouso acompanha a mão bem mais devagar, a suavização responde mais rápido; carteirinha gira até ±13°/±10° (antes ±5°/±4°) com transição de 0,12 s; Caderno até ±22°/±16°. |
| D177 | **Mídia consolidada: uma escala por ministério em todo o app** (11/12/2026, pedido do Kaique: "o banco pode estar inseguro", "o front tem que ser padronizado como o do Louvor"). A Mídia (09/12) mantém as regras que o Kaique definiu: duas funções fixas (Foto e vídeo, Redes sociais) com pessoas diferentes, só em culto com louvor, só a liderança da Mídia monta. A revisão achou o que ficou para trás porque o resto do app supunha uma escala por culto. **Banco** (migração `20261211230000_consolidar_escala_de_midia`): saem 3 policies duplicadas de `escala_item` e a RPC `definir_pessoas_escala`, que o app não usava; a Mídia não pode mais ser renomeada (as regras dependem do nome, como no Louvor); o lembrete de ensaio é só do Louvor; repertório só pode ser gravado para o Louvor (antes, o líder de qualquer ministério gravava pela API para o próprio ministério); os avisos levam " · Mídia" no texto; a fila de push e o link da agenda passam a devolver o ministério; `validar_escala` e as duas validações adiadas viram uma regra só (`privado.midia_completa`). **Funções:** o push da Mídia chega como "Escala de Mídia" e abre a escala dela; o .ics junta Louvor e Mídia num evento por culto. **App:** as telas do Louvor (Escala, Montar, repertório, Mudar quem toca, Caderno) escolhem a escala do Louvor por ministério (`escalaDoMinisterio`), não mais `escala[0]` (para o admin ou para quem serve nos dois ministérios, podia aparecer a escala da Mídia, e o "Publicar" do Montar podia publicar a errada); quem só foi escalado na Mídia não ganha a aba Escala do Louvor; o Início e a Agenda mostram a função da Mídia e levam para a escala dela. **Telas da Mídia:** a Escala usa a mesma peça de semanas do Louvor (`util/semanas.js`), com "Sua próxima escala", "Não vou poder ir" e cultos cancelados; o Montar é o calendário do Louvor sem a coluna do grupo: tocar no dia abre a folha com as duas funções, um toque em cada salva, e "Publicar N cultos" embaixo. **Ficou de fora (regra a decidir):** qualquer líder de ministério pode criar e editar cultos pela API (policy de `culto` de antes da Mídia). |
| D178 | **Ministérios começa por onde você serve** (11/12/2026, pedido do Kaique: entrar na Mídia era card branco, depois a lista de quem serve, depois outra capa; "não tá igual no do Louvor"). Foram mostradas duas opções num mockup e ele escolheu a A. **Lista:** em cima, "Onde você serve", uma capa para cada ministério em que a pessoa está, com o próximo compromisso dela ("Ter 24 · 19h30" e a função, como "Foto e vídeo" ou "Violão"); o Louvor em vermelho e os outros em vinho (`--cor-capa-vinho`). Os demais viram uma lista simples (sem os cartões brancos). **O Louvor segue a mesma regra** (decisão do Kaique): só é capa para quem serve nele; para os outros fica na lista e leva aos Repertórios (ou à Escala de quem já foi escalado, D90). Quem não serve em nenhum vê uma linha dizendo que o ministério aparece ali quando entrar. O vínculo vem do banco, não da cópia da sessão. **Dentro:** a capa da Mídia entra direto na Escala; "quem serve" vira a aba Equipe (`#/midia/equipe`), como no Louvor; quem não é da Mídia entra pela Equipe e não vê Escala nem Montar; a página antiga `#/ministerio/<Mídia>` leva para a Equipe. Ministérios sem escala (Kids, Recepção) continuam com a página da equipe. A barra de abas passa a acender "Ministérios" nas telas da Mídia. **Ficou de fora:** o admin não tem mais o botão de remover a Mídia da lista pela tela (a página antiga tinha); pelo banco continua possível. |
| D179 | **Uma fonte só: Plus Jakarta Sans** (13/12/2026, pedido do Kaique: tirar a serifa pela acessibilidade, pela leitura e pela proximidade com apps consolidados). Ele comparou três candidatas nas telas reais (fonte do sistema, Figtree e Plus Jakarta Sans) e escolheu a Jakarta. A Playfair Display era uma fonte de display de alto contraste usada em 15 a 22px em vários lugares, onde os traços finos somem. **Como ficou:** `--fonte-texto` e `--fonte-titulo` são a Plus Jakarta Sans (variável, pesos 200 a 800, subconjunto latino, 27 KB, servida pelo próprio app, com algarismos tabulares); os títulos perdem o itálico e ganham peso e espaçamento negativo (nome do ministério 800, -0.035em); a imagem da escala para o WhatsApp também troca. **A Playfair fica só** no logo "IEJB Hub" e no Caderno do Louvor, que imita um livro, pelo token novo `--fonte-marca`. De quebra, a regra `.capa-nome` do Caderno, que não tinha escopo e encolhia a capa dos ministérios, passou a valer só na capa do caderno. **Ficou de fora:** a mesma colisão com `.musica-titulo`/`.musica-artista` do Caderno sobre a tela de Repertório; e o tamanho de letra do celular (Dynamic Type), que o app ainda não segue porque usa px fixos. |
| D179 | **Abertura com a logo oficial e acesso em uma pergunta por tela** (13/12/2026, pedido do Kaique: a abertura é a porta de entrada e tinha que impressionar; o acesso, sem texto sobrando; aprovado num protótipo clicável). **Abertura (substitui a animação da D51):** uma faísca, a cruz se desenha do centro para fora, I, E, J e B chegam de quatro cantos, a chama acende e o símbolo abre espaço para "UMA IGREJA FAMÍLIA · Atos 2:42", como na logo do @iejbrasil (~4s; um toque pula; com "reduzir movimento", só a logo). A frase usa a Oswald (licença livre, servida pelo app). Para quem não está logado, a mesma logo sobe e as boas-vindas entram por baixo. **Acesso:** primeira tela com "Sou novo aqui" e "Já tenho conta"; cadastro em passos (como entrar, nome, e-mail, senha, onde serve), o nome pedido uma vez só e "Pular por agora" nas áreas; a espera mostra a etapa do pedido. |
| D181 | **Direção "Luz do altar"** (16/12/2026, pedido do Kaique: "contemporâneo, cinematográfico e acolhedor", sério e premium, inspirado em redes sociais). O dia a dia fica claro e calmo (fundo linho `#F7F5F2`, tinta, sombras macias no lugar de bordas, feed do mural de ponta a ponta no celular, como Instagram e Facebook); o que importa na semana vira **cena**: o vermelho da IEJB escurecendo até quase preto, com uma luz quente vinda do alto e grão de filme (compromisso, capas dos ministérios, carteirinha padrão, nível das Conquistas, saldo do Financeiro). A luz acende uma vez ao entrar; nada em loop; com "reduzir movimento", fica parada. Botão secundário vira neutro (tinta sobre branco): o vermelho fica para a ação principal. Títulos 800 com espaçamento negativo; anel dos destaques em degradê de brasa. Tudo num arquivo só, `estilo/altar.css`, carregado por último: nenhuma tela, regra ou permissão mudou, e tirar o import volta ao visual anterior. O escuro mantém a paleta da D96, só ganha a cena. As carteirinhas da coleção (D174) ficam com a arte própria. |
| D182 | **Financeiro: o fechamento do mês para o pastor e a tesouraria** (16/12/2026, pedido do Kaique: "o que eles precisam saber no fim do mês"). No Resumo entra o bloco **Fechamento** (ou "Saldo no mês", com o mês correndo): quanto a igreja tinha no dia 1 e no último dia (ou hoje), a diferença, e o mesmo por conta, com onde conferir (só para a tesouraria). Calculado no app, sem migração: saldo de hoje menos o que andou depois do mês, menos o que andou no mês, com as regras do saldo do banco (cancelado e lançamento antes do saldo inicial não contam). Embaixo, **Antes de fechar / Tudo conferido**: contagem do mês esperando conferência ou recusada, contagem que entrou sem conferência, culto que já passou sem contagem lançada (só a tesouraria vê) e lançamentos cancelados, mais "N contagens conferidas por duas pessoas". A prestação de contas (PDF) ganha a tabela de saldo no começo e no fim do mês por conta e a frase de conferência. **Outros:** o pastor (só leitura) abre direto no Resumo; a tesouraria continua na lista; a lista do mês mostra só Entrou/Saiu/Sobrou (as categorias com comparação ficam no Resumo, sem repetir); o saldo diz "hoje" (antes parecia ser do mês escolhido); corrigido o Resumo que dizia "Nada fora do normal" com as saídas bem acima da média (agora é ponto de atenção); títulos do Financeiro em frase (D171). O simulador dos testes passa a aplicar filtro de data em `lancamento` e `contagem`; 4 testes novos. |
| D183 | **Em espécie e Digital no lugar de Caixa e PagBank** (16/12/2026, pedido do Kaique: "fica confuso"). Para quem usa, o que importa é a natureza do dinheiro: o saldo mostra "Em espécie" e "Digital" (somando as contas de cada tipo, então outro banco no futuro entra em Digital sem mudar a tela), e as fichas de lançar, a lista e as transferências ("Em espécie → Digital") falam assim. **O banco de dados não muda**: as contas continuam sendo contas (`conta_financeira.tipo` dinheiro/banco), porque a conferência é por conta (o extrato de cada banco, o dinheiro guardado); por isso o nome da conta aparece onde a conferência precisa dele: no fechamento ("Confira com o extrato do PagBank"), no detalhe do lançamento, nos ajustes e na prestação de contas ("Digital · PagBank"). A planilha (CSV) mantém o nome da conta. Helpers em `financeiro/util.js` (`NATUREZA`, `nomeConta`, `nomeContaCompleto`). |
| D184 | **Agenda sem folhinha: a data vira tipografia** (17/12/2026, pedido do Kaique: "o que mais incomoda é o iconezinho do dia"). O ícone de calendário com argolas sai; cada linha tem uma coluna com o dia da semana pequeno e o número grande, como na lista do Apple Calendar. Hoje ganha o número num círculo da cor da marca; o 2º compromisso do mesmo dia deixa a coluna em branco; o mês só aparece nas semanas que viram de mês (nos grupos por mês o título já diz). Os títulos de grupo ficam presos sob o cabeçalho ao rolar (no computador em duas colunas ficam soltos). "Você serve" deixa de ser etiqueta e vira texto com um ponto da marca (D171: menos caixas). A coluna é muda para leitor de tela; o texto da linha traz a data inteira em `sr-only`. Peça compartilhada: `blocoData` em `telas/inicio-eventos.js` (só a Agenda a usa). **Revisada no mesmo dia (pedido do Kaique: ele gostava da folhinha, só o estilo incomodava):** a folhinha volta, sem argolas: faixa do mês em degradê vinho com brilho de vidro, dia grande no papel e dia da semana embaixo; hoje pinta a folha inteira de vinho; o mês aparece sempre (faixa da folha) e o 2º compromisso do mesmo dia deixa o espaço em branco. O resto da D184 vale. |
| D185 | **Caderno do Louvor e Repertórios: revisão de acabamento** (17/12/2026, pedido do Kaique: "tudo o que trabalhamos até aqui, porém lá no caderno"). **Correções:** caderno sem nenhum culto ficava preso na capa vermelha (erro de JS no Sumário); Esc com a ficha ou a busca aberta fechava o caderno junto; no escuro a capa e a borda do livro ficavam cor de salmão, porque as primitivas `--vermelho-*` mudam no tema escuro: a capa agora usa o vermelho institucional fixo (`#8F0D0B`/`#500403`), que é o que a D130 já prometia; erro ao abrir o caderno ganha "tentar de novo"; "Ver mais antigos" que falha não apaga a lista (avisa); vazio e erro dos Repertórios usam `estado()`. **Acabamento:** a fita aberta sai por cima, como as abas, e não cobre mais a primeira letra do Sumário e da divisória; a dica "Arraste a ponta da folha" fica dentro do livro, presa ao canto da orelha (antes cobria a borda do caderno no computador); o caderno fechado ficou um pouco menor no celular e se afastou da busca, e a fita não cruza mais o "Toque para abrir"; com texto grande, os nomes de quem serviu descem para baixo dos rostos. **Computador (≥1280):** Repertórios em duas colunas, a lista à esquerda e o caderno fechado de pé à direita, preso ao rolar. **Cartões dos Repertórios:** a data vira a mesma folhinha da Agenda (`blocoData`, de `telas/inicio-eventos.js`; a D184 dizia "só a Agenda a usa", agora os Repertórios também), a data por extenso fica só para o leitor de tela e as ações ficam à direita do tablet em diante (no celular, embaixo do título; a grade tinha 2 colunas para 3 peças). **Acessibilidade:** o nome do caderno fechado vem do conteúdo (sem `aria-label`), e a auditoria perdeu essa exceção do axe; as cópias da página na folha que vira são `inert`; quando a página que tinha o foco sai da mesa, o foco vai para a página nova. As abas dos meses continuam abaixo de 44 px (12 abas em 390 px; área de toque de ~26×33 px, acima dos 24 px da WCAG 2.5.8, e o Sumário tem o mesmo destino em botões largos). **Testes:** a CSP do `vite preview` calculava o hash dos scripts inline com CRLF (checkout no Windows) e bloqueava o que tira a abertura da tela; a abertura cobria a página nos primeiros segundos, e era isso que derrubava os testes da D130 (giro do caderno) e do "Muito grande". O hash agora troca CRLF por LF, como o navegador. 2 testes novos. |
| D186 | **Travas do administrador e do caixa** (21/12/2026, depois da auditoria completa; regra decidida pelo Kaique). Ninguém dá a si mesmo cargo financeiro (tesouraria, "vê o caixa") nem título de pastor ou pastora: se o admin precisar de um deles, outro admin dá. Ganhar ou perder cargo financeiro avisa na hora os pastores, quem cuida do caixa e a própria pessoa (transparência em vez de aprovação, para não travar a tesouraria). O admin continua redefinindo a senha de qualquer pessoa (o Hub não manda e-mail, RN-10), mas a dona da conta e os pastores recebem aviso. A contagem feita por uma pessoa só passa a avisar também os pastores. A conferência por QR continua sem login, por decisão do Kaique, que confia no tesoureiro; o celular logado na conta de quem contou não confere a própria contagem, e quando a testemunha está logada a conta dela fica registrada junto do nome. **Não descartado:** exigir login da testemunha, caso a igreja queira um registro que prove quem conferiu. |
| D187 | **Sistema de movimento** (21/12/2026, pedido do Kaique: "botão líquido que estica, carregamento que vira conteúdo, menu que nasce de botão, ícone que desenha sozinho, card que se expande"). Tudo em `util/movimento.js` e `estilo/movimento.css`, só com transform, opacity, filter e clip-path, interrompível e desligado com "reduzir movimento". Botões esticam ao serem puxados (o principal deforma o contorno em gota); o esqueleto se dissolve no conteúdo por um observador global de `aria-busy` (rede boa não vê nada, D121); folhas nascem do botão que as abriu e voltam para ele; o traço do ícone se desenha só em momentos-chave; cartões expandem até a tela (capa de ministério, dia da Escala, foto do mural). A mola mora em movimento.js. Os efeitos seguintes (puxar para atualizar com gota, arrastar para responder, elástico nas bordas, prévia ao segurar, botão que vira confirmação, aviso no topo, odômetro, título que encolhe, indicador que escorre, equipe em leque, brilho na capa, conferência que bate, vibração) entram sob esta mesma decisão. |
| D188 | **Mídia na barra lateral** (21/12/2026). No computador, a lateral mostra um grupo por ministério com escala, montado por `gruposDeMinisterio(conta)`: Louvor e Mídia com Escala, Montar escala e Equipe, conforme a pessoa pode. A Mídia aparece para quem serve nela e para o admin; o Montar só para o líder da Mídia e o admin. A lateral é atalho: a tela confere o vínculo no banco (D177). Rótulos dos grupos em frase (D171). |
| D189 | **Topo dos ministérios e papel de cada controle** (21/12/2026). O topo mostra só o nome do ministério, como título grande do iOS, sem "Ministério de": 34 px na Escala, 28 px nas outras partes. "Próximos cultos" fica só para leitor de tela. Barra de baixo = áreas do app; abas com traço = partes de um ministério; segmentado = jeitos de ver a mesma lista. |
| D190 | **Lista e detalhe lado a lado no computador** (21/12/2026, revê a D52; aprovado pelo Kaique). A partir de 1180 px, a Escala (Louvor e Mídia) e o Cadastro mostram lista e detalhe lado a lado, com o detalhe numa coluna à direita parada enquanto a lista rola. O cartão do culto e a ficha da pessoa são os mesmos do celular, só mudam de lugar. As outras telas continuam na coluna de 760 px; até 1179 px nada muda. |
| D191 | **Financeiro continua como capa em Ministérios** (21/12/2026, decisão do Kaique). Capa vinho padrão, igual às dos ministérios; não existe seção "Áreas" no celular. Eventos e Cadastro continuam em "Administração" e o voltar dessas telas diz "Ministérios". **Não descartado:** separar áreas que não são ministério se surgirem outras. |
| D192 | **Rede fraca e código em pedaços** (21/12/2026). O service worker espera a rede por 3 s ao abrir; depois abre a cópia guardada e atualiza por trás, e nunca limpa o cache numa abertura pela cópia. As telas pesadas e raras (financeiro, equipe, montar, eventos, caderno aberto, conquistas, pessoa, documentos, testemunha, Mídia) são pedaços com `import()`; as da barra de baixo, a Escala e os Repertórios ficam no JS de entrada (de 200 KB para 139 KB comprimido). O SW guarda todos os pedaços do build a partir de `/build.json`. Pedaço que falta depois de um deploy recarrega o app no máximo uma vez por minuto; sem internet e sem o pedaço, a tela explica. O caderno aberto tem CSS próprio (`caderno-aberto.css`); a coleção fica no CSS global por causa da cascata. O título da música no repertório da Escala volta a ser negrito (uma regra do caderno anulava). |
| D193 | **Tempo-limite e um só aviso de erro** (21/12/2026). Pedidos a /rest/v1/ (tabelas e RPCs) são cancelados em 12 s (como AbortError, para o supabase-js não repetir); fotos e login ficam de fora. Tela que não carregou usa sempre `estado({ erro })`, que diz se foi sem conexão, lentidão ou o servidor; `.estado-vazio` fica só para lista vazia. No Financeiro, os dados guardam o próprio mês, resposta de pedido antigo é descartada, e enquanto o mês novo não chega Lançar, Baixar e Contas ficam desligados; no erro só ficam o aviso e Tentar de novo. |
| D194 | **Auditoria que enxerga** (21/12/2026). Os dados de demonstração vêm de `testes/fixtures.js`, compartilhado com os testes de fumaça; o simulador respeita `order` e `limit`. A auditoria reprova tela em erro ou presa no esqueleto e grava as capturas em `app/auditoria-saida/` (fora do git). Calendário do Montar com alvos de 44 px (desenho menor no `::before`; coluna do grupo de 52 para 48 px). |
| D195 | **O que denunciava "site"** (22/12/2026). Medido quadro a quadro em 11 rotas. (1) Abas de baixo ficam vivas (`util/telas-vivas.js`): voltar recoloca a mesma tela, na rolagem em que estava; o banco confirma por trás e só troca se algo mudou, nunca debaixo do dedo. (2) Trocar de aba não usa mais View Transition (congelava a tela e engolia toques); o traço das abas escorre por FLIP. (3) Um só título grande, 34 px na mesma altura em todas as telas (**revê a D189**, que usava 28 px fora da Escala). (4) Cabeçalho e barra de abas opacos (revê D120 e D124): o desfoque não pegava o fundo e sobrava texto fantasma. (5) Esqueleto dissolve por cima do conteúdo já aceso, sem desfoque nem vão; cada área lembra a altura que teve neste aparelho. (6) Avançar e voltar no mesmo relógio (0,4 s). (7) Voltar arrastando mostra a tela anterior de verdade por baixo, com topo e barra parados. (8) Montar já visto aparece na hora, travado até o banco confirmar. Testes em `testes/cara-de-app.spec.js`. |
| D39 | **Histórico de repertórios.** Depois que o culto começa, o repertório dele é de todo o ministério (antes, só de quem é do culto, D36). Tela "Repertórios" no Louvor: por mês, busca por música ("tocada 3 vezes · última em ..."), filtro por grupo. Culto cancelado não entra. |
| D40 | **Início e módulos.** O app abre no Início: saudação, próximo compromisso, pedidos de acesso (admin) e a grade de módulos. Cada módulo declara quem vê e para onde vai; Pregações, Kids e Financeiro aparecem como "Em breve" (decisão de Kaique: mostrar para onde o Hub vai). Dentro do Louvor ficam as abas Escala, Montar, Repertórios e Equipe; Eventos do site é módulo próprio do admin. O cabeçalho dos módulos tem "‹ Início". |
| D38 | ~~Cifras integradas~~ **Revogada em 15/11/2026.** Foi feita (colar do Cifra Club, ChordPro, transpor para o tom do culto, offline), mas o Cifra Club não tem API e bloqueia leitura automática por servidor (403, testado), e colar a cifra pelo celular ficou trabalhoso para líderes leigos. Pela diretriz principal, saiu. O código está no git (commit bb2f9d6). |
| D34 | **Eventos do site pelo Hub.** O administrador cadastra, edita, apaga e publica os eventos de `iejb.com.br` na aba Eventos do Hub (com prévia do cartão do site). Um GitHub Action do repositório do site lê a cada 15 minutos os eventos publicados por uma função pública só de leitura (`eventos_do_site`) e reescreve o bloco de eventos do `index.html` no mesmo HTML de antes, fazendo commit só quando algo mudou. Motivos: o site continua estático (o Google lê sem JS) e independente do Hub (D3); o site não guarda nenhuma chave secreta. Evento que passou sai sozinho. Por enquanto só o administrador publica. Risco aceito: atraso de até ~15 min (o GitHub às vezes atrasa mais). |
| D32 | (Q23) O líder de grupo ajusta sozinho pessoas e instrumentos nos cultos publicados do grupo dele; o líder de louvor é avisado de cada ajuste, com o nome de quem mudou. Mesa, grupo do culto, cancelar e publicar seguem com o líder de louvor. O pedido de alteração (RN-37 a 39 antigas) saiu do app. **Inverte a Q2 e a RN-44; precisa ser confirmado com o líder de louvor (A12).** |
| D31 | Push implementado sem ninguém manusear a chave privada: a função de servidor gera as chaves VAPID na primeira vez e as guarda numa tabela que só o servidor lê. Envio a cada minuto pelo agendador do banco, só quando há aviso pendente. Um agendamento diário no GitHub mantém o Supabase acordado (D21). |
| D30 | Fotos de perfil comprimidas no próprio aparelho (~25 KB) e guardadas no Storage do Supabase com limite de 200 KB por arquivo, cache de um ano e nome novo a cada troca. Com cerca de 13 pessoas o uso fica muito abaixo do plano gratuito. |

### 💡 Proposto

| # | Item |
|---|---|
| P7 | Implantação gratuita, 2 meses de teste e mensalidade a definir. |

### ❓ Em aberto

| # | Item |
|---|---|
| A2 | Design final. |
| A3 | Lista definitiva de módulos. |
| A4 | Quais pessoas terão contas. |
| A5 | Quando e com que conteúdo a comunidade inteira passa a ter acesso (a v1 é só Louvor, ver D14). |
| A6 | Estrutura definitiva de cargos e permissões. |
| A7 | Regras específicas de cada ministério. |
| A8 | Funcionalidades prioritárias. |
| A9 | Modelo financeiro e mensalidade. |
| A10 | Aprovação institucional. |
| A11 | Cronograma de desenvolvimento. |
| A12 | Confirmação das regras do piloto Louvor com o líder de louvor (documento de regras de negócio). |

---

## 12. Diretriz principal do projeto

> **O IEJB Hub deve ser uma ferramenta que facilite o trabalho das pessoas que servem na igreja, e não crie mais uma obrigação para elas.**

A prioridade é desenvolver uma solução **útil, acessível, confiável e realmente alinhada à rotina da IEJB**.

---

## 13. Escopo do MVP: piloto Louvor

### 13.1. Decisão

✅ **Definido:** o MVP começa por **um único ministério, o Louvor**, usado de verdade de ponta a ponta antes de expandir.

Os itens de prioridade da seção 10 (autenticação, pessoas, ministérios, cultos, escalas e repertórios) continuam valendo, mas **apenas no recorte do Louvor**. Os outros ministérios e a comunidade entram em etapas seguintes.

✅ **Definido:** na primeira versão, só os integrantes do Louvor têm conta. O modelo de cadastro e de permissões já deve ser pensado para a comunidade inteira, para que a expansão não exija refazer a base.

**Motivo:** abrir para toda a comunidade com conteúdo só do Louvor faria a maioria das pessoas encontrar um app vazio, além de aumentar cadastro, suporte e responsabilidade com dados pessoais antes de qualquer validação.

### 13.2. Como funciona hoje (processo atual)

| Etapa | Como é feito hoje |
|---|---|
| Estrutura | O Louvor tem **3 grupos: G1, G2 e G3**. |
| Montagem da escala | Feita **exclusivamente pelo líder de louvor**, em uma planilha. |
| Divulgação da escala | O líder envia um **PDF da planilha pelo WhatsApp**. |
| Substituição | Quem não pode tocar **combina pessoalmente** com outra pessoa para substituí-la. |
| Repertório | Escolhido pelo **líder de cada grupo**. |
| Cifras | **Não há** cifra compartilhada. |
| Tamanho | Cerca de **13 integrantes**. |

### 13.3. Dores observadas no processo atual

- A escala é um PDF: não dá para cada pessoa ver só os seus compromissos, e qualquer mudança exige gerar e reenviar o arquivo.
- As substituições são combinadas em conversa e não ficam registradas, então a escala oficial pode não refletir quem realmente vai tocar. (Aceito no MVP, ver 13.6.)
- O repertório e as cifras não têm um lugar comum.
- Todo o conhecimento da escala depende do líder de louvor.

### 13.4. Perguntas em aberto sobre o Louvor

Precisam ser respondidas, de preferência com o líder de louvor, antes de definir as regras de negócio. As primeiras respostas estão na [seção 13.7](#137-respostas-do-levantamento).

1. Como os grupos G1, G2 e G3 se revezam (rodízio fixo, por culto, por semana)?
2. Cada integrante pertence a um único grupo ou pode tocar em mais de um?
3. Quais cultos têm louvor escalado?
4. Quem são os líderes de grupo e o que cada um pode editar, em relação ao líder de louvor?
5. Como o repertório é definido e quando chega aos músicos? O tom muda por culto?
6. Quantas pessoas fazem parte do Louvor?
7. O líder de louvor topa usar o Hub no lugar da planilha?

### 13.5. Critério de sucesso do piloto

💡 **Proposto:** o piloto funciona se o líder de louvor conseguir montar e publicar a escala no Hub **com menos esforço do que na planilha atual**, e os integrantes passarem a consultar a escala por lá. Se o Hub der mais trabalho que a planilha, ele contraria a diretriz principal da seção 12.

### 13.6. Fora do escopo do MVP

✅ **Definido:** **substituições** não terão fluxo próprio no MVP (sem pedido nem aceite do substituto no Hub). Elas continuam sendo combinadas pessoalmente entre os integrantes, como hoje.

**Motivo:** manter o piloto simples.

✅ **Definido:** quando o líder de louvor souber de uma troca, ele **atualiza a escala no Hub** (ver 13.12).

**Risco conhecido:** se a troca não chegar ao líder de louvor, a escala mostra quem não vai tocar.

### 13.7. Respostas do levantamento

> **Fonte:** respostas de Kaique em 13/11/2026, como integrante do Louvor. **Ainda precisam ser confirmadas com o líder de louvor.**

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Revezamento dos grupos | Geralmente **um grupo por culto**. |
| 2 | Integrante em mais de um grupo | **Sim.** O G2 e o G3 têm integrantes em comum. |
| 3 | Cultos com louvor escalado | **Todos.** |
| 4 | Poder dos líderes de grupo | Podem mudar praticamente tudo. (A parte sobre avisos foi esclarecida na seção 13.10.) |
| 5 | Repertório | Os líderes de grupo escolhem e enviam no **grupo do WhatsApp**. Resposta sobre o tom mudar por culto ficou ambígua. |
| 6 | Quantidade de integrantes | Cerca de 13 (respondido depois, ver 13.10). |
| 7 | Líder de louvor usaria o Hub? | **Sim** (ver 13.10). |

**Cultos semanais publicados no site institucional** (referência, em 13/11/2026):

| Dia | Horário | Nome |
|---|---|---|
| Domingo | 09:00 | EBD |
| Domingo | 18:00 | Culto da Família |
| Terça | 19:30 | Culto de Oração |

### 13.8. Segunda rodada de respostas

> **Fonte:** Kaique, 13/11/2026. A confirmar com o líder de louvor.

| # | Pergunta | Resposta |
|---|---|---|
| 1 | A EBD tem louvor? | **Não.** Os cultos com louvor são o Culto da Família e o Culto de Oração, além de cultos especiais. |
| 2 | Grupo fixo ou rodízio? | **Flexível:** o líder de louvor decide a cada culto. Não há rodízio automático. |
| 3 | Exceções ao "um grupo por culto" | Em **cultos especiais** os grupos podem se **mesclar**. O líder decide. |
| 4 | Como os líderes de grupo avisam mudanças? | **Não avisam.** |
| 5 | O tom muda por culto? | **Pode mudar.** |

✅ **Esclarecido (ver 13.10):** não havia contradição. "Tudo é avisado" se refere às mudanças do **líder de louvor**, que são comunicadas aos líderes e integrantes. "Não avisam" se refere aos líderes de grupo, que não reportam mudanças ao líder de louvor.

### 13.9. O que as respostas indicam para o modelo

💡 **Proposto** (a validar nas regras de negócio):

- **Pessoa x grupo é muitos para muitos:** uma pessoa pode estar em vários grupos (caso do G2 e G3).
- **A escala é de pessoas, e o grupo é um atalho:** o líder escolhe um grupo para preencher a escala de um culto rapidamente, mas o que fica registrado são as pessoas escaladas. Assim cabem os cultos normais (um grupo), os especiais (grupos mesclados) e ajustes individuais, sem regras separadas para cada caso.
- **Sem rodízio automático:** a escolha do grupo é manual, culto a culto, como o líder já faz hoje.
- **Cultos com louvor:** apenas os cultos marcados como tendo louvor entram na escala (a EBD fica de fora).
- **O tom pertence ao repertório do culto, não à música:** a mesma música pode ter tons diferentes em cultos diferentes.
- **Dois níveis de liderança:** líder de louvor e líderes de grupo.
- **Mudanças do líder de louvor precisam chegar às pessoas afetadas.** Mudanças dos líderes de grupo não precisam ser reportadas para cima.
- **Volume pequeno:** cerca de 13 integrantes, bem dentro dos limites dos planos gratuitos considerados.

### 13.10. Terceira rodada de respostas

> **Fonte:** Kaique, 13/11/2026.

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Avisos de mudança | Tudo que o **líder de louvor** muda é avisado aos líderes e integrantes. Os líderes de grupo não reportam mudanças ao líder de louvor. |
| 2 | O líder de louvor usaria o Hub no lugar da planilha? | **Sim.** |
| 3 | Quantidade de integrantes | Cerca de **13 pessoas**. |

### 13.11. PWA e notificações

✅ **Definido:**

- **Celular:** o Hub precisa estar **instalado como PWA**. Se for aberto pelo navegador do celular, mostra uma tela com o passo a passo de instalação (iPhone e Android).
- **Computador:** funciona **no navegador**, sem exigir instalação.
- **Avisos de mudança do líder de louvor:** **notificação push** como canal principal, e o Hub gera uma **mensagem pronta para o WhatsApp** como reserva.

**Motivo da instalação obrigatória no celular:** no iPhone, notificações push só funcionam em web apps adicionados à tela de início. Com cerca de 13 integrantes, a instalação pode ser feita com cada pessoa, por exemplo em um ensaio.

**Motivo da reserva no WhatsApp:** a pessoa pode negar a permissão de notificação, desativá-la no sistema ou trocar de aparelho. Sem um canal de reserva, o aviso não chegaria e ninguém saberia.

**Impacto no escopo do MVP:** o push adiciona uma frente própria ao MVP: tratamento de push no service worker, chaves VAPID, registro das inscrições de cada aparelho e uma função no backend para disparar as notificações.

### 13.12. Quarta rodada de respostas

> **Fonte:** Kaique, 13/11/2026. As regras derivadas estão no [documento de regras de negócio](REGRAS-DE-NEGOCIO-PILOTO-LOUVOR.md).

| # | Pergunta | Resposta |
|---|---|---|
| Q4 | Algum grupo tem mais de um líder? | Não. |
| Q5 | A escala mostra o instrumento de cada pessoa? | Sim. |
| Q6 | O integrante vê só a própria escala ou todas? | Todas. |
| Q7 | O aviso de mudança vai para quem? | Para os afetados. |
| Q8 | Em culto com grupos mesclados, quem escolhe o repertório? | Os líderes dos grupos, em conjunto. |
| Q9 | A ordem das músicas importa? | Sim. |
| Q10 | Mudança no repertório avisa? | Sim. |
| Q11 | Em troca combinada, o líder atualiza a escala no Hub? | Sim. |

### 13.13. Quinta rodada de respostas

> **Fonte:** Kaique, 13/11/2026. As regras derivadas estão no [documento de regras de negócio](REGRAS-DE-NEGOCIO-PILOTO-LOUVOR.md).

| # | Pergunta | Resposta |
|---|---|---|
| Q12 | Como a pessoa recebe acesso e recupera a senha sem e-mail? | O administrador cria a conta com senha temporária, ou a pessoa solicita com nome e senha e o administrador aprova. |
| Q13 | Quem edita o repertório de culto só com avulsos? | Líder de louvor e administrador. |
| Q14 | Quem são os "afetados" no aviso? | Quem entrou, saiu ou continua escalado. |
| Q15 | O líder de grupo mexe nos membros do próprio grupo? | "Os dois": líder de grupo (só o próprio grupo) e líder de louvor/admin. Leitura confirmada. |
| Q16 | Uma pessoa pode ter mais de um instrumento? | Sim; na escala aparece o que o líder do grupo definir (por vínculo pessoa + grupo). Leitura confirmada. |
| Q17 | Como o líder de louvor fica sabendo de uma troca? | Aviso simples e informal, sem regra. |

### 13.14. Sexta rodada de respostas

> **Fonte:** Kaique, 13/11/2026. Surgiram durante o [modelo de dados](MODELO-DE-DADOS-E-PERMISSOES-PILOTO-LOUVOR.md) (etapa 3).

| # | Pergunta | Resposta |
|---|---|---|
| Q19 | Quem tem mais de um instrumento aparece com todos, ou varia por culto? | Varia por culto: padrão por grupo (ex.: bateria no G2, violão e canto no G3), ajustável em cada culto. |
| Q20 | O líder de grupo pede alteração em qual culto? | Só nos cultos do próprio grupo. |
| Q21 | Quando o líder de grupo edita o repertório? | Depois da escala, quando ele quiser. |
| Q22 | Integrantes veem o contato uns dos outros? | Sim, entre quem serve. Membros sem ministério nem cargo não veem (D68). |

---

## Histórico de alterações

| Versão | Data | Descrição |
|---|---|---|
| 0.1 | 13/11/2026 | Registro inicial da visão do IEJB Hub. |
| 0.2 | 13/11/2026 | Piloto Louvor como MVP, acesso inicial restrito ao Louvor, repositório privado e levantamento do processo atual. |
| 0.3 | 13/11/2026 | Substituições fora do MVP; repositório `iejb-hub` criado. |
| 0.4 | 13/11/2026 | Primeiras respostas do levantamento do Louvor, implicações para o modelo e novas perguntas. |
| 0.5 | 13/11/2026 | Segunda rodada: EBD sem louvor, escala flexível, grupos mesclados em cultos especiais, tom por culto e contradição sobre avisos. |
| 0.6 | 13/11/2026 | Terceira rodada: avisos esclarecidos, líder de louvor usaria o Hub, cerca de 13 integrantes. Levantamento inicial do Louvor concluído. |
| 0.7 | 13/11/2026 | PWA obrigatório no celular (não no computador), push como canal principal e WhatsApp como reserva. |
| 0.8 | 13/11/2026 | Quarta rodada: líder de louvor atualiza a escala em trocas, aviso só aos afetados, escala visível a todos e repertório pelos líderes dos grupos. |
| 0.9 | 13/11/2026 | Quinta rodada: acesso sem e-mail com aprovação do administrador (D19), repertório em culto só com avulsos, afetados, membros do grupo e instrumento por vínculo. |
| 1.0 | 13/11/2026 | Q15 e Q16 confirmadas. Regras do piloto Louvor sem questões em aberto, a confirmar com o líder de louvor. |
| 1.1 | 13/11/2026 | Sexta rodada (Q19 a Q22), vinda do modelo de dados da etapa 3. |
| 1.2 | 13/11/2026 | Decisões técnicas: Supabase, planos gratuitos e front-end com Vite e JavaScript puro (D20 a D22). Registro de decisões técnicas criado. |
| 1.3 | 13/11/2026 | Aprovadas as recomendações de login, hospedagem e push (D23 a D25). Stack do piloto fechada. |
| 3.25 | 28/11/2026 | Monitor de erros e CSP valendo (D89). |
| 3.26 | 28/11/2026 | Louvor para quem não serve nele (D90). |
| 3.27 | 28/11/2026 | Caderno do Louvor (D91). |
| 3.28 | 28/11/2026 | Caderno com folha que vira de verdade e busca (D92). |
| 3.29 | 29/11/2026 | Enfeites da época pelo app, sem frase (D93). |
| 3.30 | 29/11/2026 | Desenhos de todas as épocas e o Dia das Crianças (D94). |
| 3.31 | 30/11/2026 | Home com cara de rede social: post de feed, feed de ponta a ponta, destaques em círculo, rolagem contínua e títulos de app (D95, D110–D113). Escuro mais calmo (D96). |
| 3.32 | 30/11/2026 | UX premium: telas que lembram (D97), barra de abas flutuante (D120), esqueletos com a forma da tela (D121), folha que fecha arrastando (D122), ícone que reage nas confirmações (D123) e revisão tela a tela, parte 1 (D124). |
| 3.33 | 01/12/2026 | Fim dos enfeites de data: removidos do app e do banco (D152). |
| 3.34 | 01/12/2026 | Card "Seu compromisso" ao lado do próximo culto no Início (D153). |
| 3.35 | 01/12/2026 | Folha única "Nova publicação" no mural, sem escolher o tipo (D154). |
| 3.36 | 01/12/2026 | Agenda com "Esta semana / Semana que vem / mês", folhinha maior e filtro Tudo \| Meus (D155). |
| 3.37 | 02/12/2026 | Pontos, níveis, extrato, ranking do mês e a tela Conquistas (D156). |
| 3.38 | 02/12/2026 | Perfil de cada pessoa, ao tocar no nome ou na foto, e "Ocultar meu perfil" no Você (D157). |
| 3.39 | 02/12/2026 | Os 12 itens desbloqueáveis: carteirinha, cor do app, gota da barra e enfeite do Início (D158). |
| 3.40 | 02/12/2026 | O administrador dá itens de presente pelo perfil da pessoa (D159). |
| 3.41 | 02/12/2026 | Coleção bíblica de 24 itens com níveis e folha de cada item, Pessoas da igreja e ajustes no perfil (D160). |
| 3.42 | 02/12/2026 | Pontos de longo prazo (ministério 10), 8 níveis, 13 itens novos com animação e a pergunta do dia (D161). |
| 3.43 | 02/12/2026 | Cadastro de pessoas fechado e administrador protegido (D164). |
| 3.44 | 02/12/2026 | Apuração de pontos mais leve e limpeza do histórico dos agendamentos (D166). |
| 3.45 | 02/12/2026 | Sair do ranking sem ocultar o perfil (D167). |
| 3.46 | 03/12/2026 | Registro do Sair (D165) e backup movido para repositório privado. |
| 3.47 | 04/12/2026 | Caderno do Louvor: ficha da música, régua do mês, O ano em músicas, carimbo do evento do site e página dupla no computador (D168). |
| 3.48 | 05/12/2026 | Caderno do Louvor: a folha vira como papel, folhas prontas antes do toque, luz e giroscópio suavizado (D169). |
| 3.49 | 05/12/2026 | Caderno do Louvor: o que é clicável se mostra sem poluir (D170). |
| 3.24 | 28/11/2026 | Acabamentos de app (D88). |
| 3.23 | 28/11/2026 | Tamanho do texto (D87). |
| 3.22 | 28/11/2026 | Voz do app (D85); tutorial por papel e Primeiros passos (D86). |
| 3.21 | 28/11/2026 | Telas abrem prontas (D84). |
| 3.20 | 28/11/2026 | Seu perfil (D83). |
| 3.19 | 28/11/2026 | Calendário do Montar sem piscar, folha curta (D82). |
| 3.18 | 28/11/2026 | Montar escala em calendário (D81). |
| 3.17 | 28/11/2026 | Datas especiais por temporada (D80). |
| 3.16 | 28/11/2026 | Datas especiais (D79). |
| 3.15 | 28/11/2026 | Movimento de app (D78). |
| 3.14 | 27/11/2026 | Escuro com a cor da IEJB (D76); evento no horário do culto vira um cartão só (D77). |
| 3.12 | 25/11/2026 | Aparência clara, escura ou do sistema, salva no aparelho (D74). |
| 3.13 | 25/11/2026 | Símbolo compacto somente com o fogo em pontos da interface (D75). |
| 3.11 | 25/11/2026 | Próximo culto no Início para todos (D73); busca de avisos fixados independente do limite das publicações recentes. |
| 3.10 | 23/11/2026 | Membro compartilha foto ou palavra, uma por semana (D72). |
| 3.9 | 23/11/2026 | Cadastro da igreja toda: título, ministérios, permissões e convite pelo Gmail (D71). |
| 3.8 | 23/11/2026 | Foto de membro do último culto e quem reagiu (D70). |
| 3.7 | 23/11/2026 | Oração, aniversários, lembrete de ensaio, QR de convite, boas-vindas e tour, testes do front (D69). |
| 3.6 | 22/11/2026 | Mural da igreja, Hub para a igreja toda e contato só para quem serve (D68). |
| 3.5 | 20/11/2026 | Redesign v2, identidade (D67). |
| 3.4 | 17/11/2026 | Redesign e design system (D66). |
| 3.3 | 16/11/2026 | Primeiro acesso com pedido de função (D62), área Pessoas e grupos novos (D63), telas com menos texto (D64).; código do app revogado (D57); recomeço do zero (D65). |
| 3.2 | 16/11/2026 | Código do app autenticador no financeiro e nos cargos (D57); cabeçalhos de segurança, CSP em teste e fonte própria (D58).; ícones que reagem ao toque (D59).; comemoração (D60).; testemunha da contagem (D61). |
| 3.1 | 16/11/2026 | Resumo do mês no Financeiro (D55) e cultos na agenda do celular (D56). |
| 3.0 | 16/11/2026 | Computador (D52), privacidade e termos (D53), senha vazada (D54). Atenção: as Actions do repositório privado pararam por cobrança da conta do GitHub, então o backup semanal não está rodando até isso ser resolvido. |
| 2.9 | 16/11/2026 | Cargos (D45) e Financeiro (D46 a D49). |
| 2.8 | 15/11/2026 | Culto de Jovens (D41), escala acompanha o grupo (D42), cartão da semana (D43), repetir repertório (D44). |
| 2.7 | 15/11/2026 | Início com módulos (D40) e histórico de repertórios (D39). |
| 2.6 | 15/11/2026 | Cifras revogadas (D38): sem fonte automática viável. |
| 2.5 | 15/11/2026 | Cifras integradas em ChordPro (D38). |
| 2.4 | 14/11/2026 | Não vou poder ir (D35), repertório só de quem é do culto (D36), links diretos nos streamings (D37), recorte da foto de perfil. |
| 2.3 | 14/11/2026 | Eventos do site cadastrados no Hub e levados ao `iejb.com.br` por GitHub Action (D34). |
| 2.2 | 14/11/2026 | Login com Google em teste (D33). |
| 2.1 | 14/11/2026 | Backup semanal criptografado no GitHub Actions, com restauração testada (fecha a mitigação da D21). |
| 2.0 | 14/11/2026 | D32: o líder de grupo ajusta a escala com autonomia e o líder de louvor é avisado; o pedido de alteração saiu. |
| 1.9 | 14/11/2026 | Pedido de alteração do líder de grupo e decisão do líder de louvor (RN-37 a 39); mensagem de WhatsApp de uma mudança (RN-43). Todas as regras do piloto Louvor têm tela. |
| 1.8 | 14/11/2026 | Avisos por push (D31) e o "mantenha acordado" diário. |
| 1.7 | 14/11/2026 | Repertório implementado como na D26: ouvir nas plataformas, tocar no YouTube em sequência, editor para líderes de grupo. |
| 1.6 | 14/11/2026 | Tela de montar escala (D29), com mesa de som e ceia vindas da planilha do líder, e fotos de perfil (D30). |
| 1.5 | 14/11/2026 | App publicado em `app.iejb.com.br` (Cloudflare Workers, D24 atualizada). Tela Equipe com gestão completa de pessoas e acessos (D28). |
| 1.4 | 13/11/2026 | Desenvolvimento começou. Músicas nas plataformas de streaming por botões e fila do YouTube, sem playlist (D26). PWA antes do login e escala offline (D27). |
