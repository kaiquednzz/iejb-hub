# Backup e restauração

O plano gratuito do Supabase **não tem backup**. Desde 03/12/2026 ele roda num repositório **privado**, `kaiquednzz/iejb-hub-backup` (D21 / DT-06). Este repositório é público e não guarda mais o agendamento nem os segredos do backup.

O passo a passo de configurar, rodar e restaurar está no `README.md` do repositório privado.

## Situação em 03/12/2026

| | |
|---|---|
| Quando | Domingo às 3h23 (Brasília), e pelo botão **Run workflow** |
| O quê | Dados do banco (esquemas `public` e `privado`) e contas de login. A **estrutura** está nas migrações deste repositório. |
| Onde | *Artifacts* do repositório privado, por **90 dias**, cifrados com AES-256 |
| Fotos | **Ficam de fora** enquanto o segredo `SUPABASE_SECRET_KEY` não for cadastrado lá |

## Ainda não comprovado

Restauração num projeto Supabase de verdade: o ensaio é em Postgres local, que simula o esquema `auth`. Pode ser que o papel `postgres` não consiga escrever nele.
