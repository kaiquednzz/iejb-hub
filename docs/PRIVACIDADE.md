# Privacidade e LGPD: inventário e pendências

Levantamento técnico de 02/12/2026, feito sobre o código, as migrações e
contagens (sem ler conteúdo) no banco de produção. **Não é parecer jurídico.**

## Inventário

Salvo indicação, tudo fica no Supabase e entra no backup do banco. Fotos só
entram no backup com a chave secreta cadastrada. Pedido de acesso, correção ou
exclusão: liderança ou o e-mail da política de privacidade.

| Dado | Para quê | Quem vê | Quem altera | Prazo |
|---|---|---|---|---|
| E-mail de login e conta | entrar | a própria pessoa e admin | admin (situação), a pessoa (senha) | sem exclusão automática |
| Nome, apelido, instrumentos, título | escalas | toda conta aprovada | admin e líder do Louvor; a pessoa em parte | sem exclusão automática |
| Telefone | combinar o serviço | quem serve em algum ministério ou cargo, e admin | a pessoa, admin, líder do Louvor | sem exclusão automática |
| Foto de perfil (bucket `fotos`, **público**) | reconhecer | quem tiver o link | a pessoa, admin, líder do Louvor | até trocar ou remover |
| Aniversário (dia e mês) | aviso na véspera | toda conta aprovada | a pessoa | até remover |
| Ministérios, cargos, escalas | organização | toda conta aprovada (cargos: conferir) | admin e líderes | histórico mantido |
| Publicações, fotos do mural (bucket privado) e reações | comunicação | toda conta aprovada | Comunicação, pastor, autor | foto de membro: 90 dias se não guardada; demais: sem prazo |
| Pedido de oração | oração | autor e pastores escolhidos | autor apaga; pastor marca "orei" | 30 dias no app, até 90 a mais nos backups |
| Financeiro | prestação de contas | Tesouraria e Pastor | Tesouraria | a definir pela igreja |
| Registro de auditoria | rastrear mudanças | admin | ninguém pelo app | **sem prazo** |
| Avisos | central de notificações | destinatário | sistema | **sem prazo** (inclui "chegou um pedido de oração de Fulano") |
| Inscrição de push | notificar | a própria conta | a própria conta | até sair ou o endereço expirar |
| Pontos, quiz, presentes, acesso diário | gamificação | a própria pessoa; ranking visível a todos | sistema; admin dá presentes | **sem prazo** |
| Link da agenda | calendário do celular | quem tiver o link | a pessoa troca | até trocar; para de responder se a conta for desativada |
| No aparelho: sessão, cópia da conta e da escala, preferências | abrir offline | quem usa o aparelho | app | conta e escala saem no logout |
| Relatório de erro (log de função) | corrigir falhas | quem acessa o painel | ninguém | retenção do plano do Supabase (conferir) |

## Decisões que são da igreja (precisam de orientação especializada)

1. **Base legal.** A política cita legítimo interesse e consentimento. Dado que
   revela convicção religiosa ou filiação a organização religiosa é sensível
   (art. 5º, II), e o art. 11 não lista legítimo interesse. Validar e reescrever.
2. **Crianças e adolescentes.** Não há idade no cadastro, autorização de
   responsável nem regra para fotos. Definir: menor pode ter conta? Quem
   autoriza foto no mural? Como retirar a autorização? (art. 14 da LGPD)
3. **Foto de perfil pública por link.** Manter ou tornar o bucket privado
   (mudança técnica, com links temporários).
4. **Telefone** visível para quem serve em qualquer área: manter, limitar ao
   mesmo ministério ou deixar cada pessoa escolher.
5. **Prazos** de avisos, auditoria, pontos, publicações oficiais e financeiro.
6. **Nome na notificação de oração** (aparece na tela bloqueada do pastor).
7. **Responsável pelo atendimento** aos pedidos dos titulares e prazo.

## Pendências técnicas

- Não há tela nem função para atender um pedido de exclusão: a política promete
  apagar foto, contato e e-mail, e hoje isso é manual. Escrever o procedimento.
- A política e os termos falam em backup semanal. **Só passa a ser verdade
  depois que o backup no repositório privado rodar e for conferido.**
- Autorização e moderação de imagens: depende das decisões 2 e 3.
