-- =============================================================================
-- Migração: remover os enfeites de data (D152)
-- =============================================================================
-- Os enfeites que vestiam o app para Natal, Páscoa e as outras datas (D79,
-- D93, D150) e a escolha do administrador (D151) saíram do app. A tabela e a
-- função que guardavam essa escolha não têm mais uso.
--
-- Ordem segura: publicar o app novo ANTES de aplicar esta migração. Um app
-- antigo ainda aberto num celular tenta ler a tabela, mas trata o erro e
-- segue sem enfeite (carregarEscolhaDaIgreja devolvia false).
-- =============================================================================

drop function if exists public.definir_enfeite(text, text, date, date);
drop table if exists public.enfeite_da_igreja;
