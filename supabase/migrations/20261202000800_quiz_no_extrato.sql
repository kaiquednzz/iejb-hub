-- =============================================================================
-- Migração: o ponto da pergunta do dia entra no extrato (D161)
-- =============================================================================
-- Só troca a lista de motivos aceitos em ponto (separada da 0700 para aplicar
-- sozinha: trocar um check exige tirar o antigo).
-- =============================================================================
alter table public.ponto drop constraint ponto_motivo_check;
alter table public.ponto add constraint ponto_motivo_check
  check (motivo in ('servir', 'ministerio', 'postar', 'acesso', 'sequencia', 'quiz'));
