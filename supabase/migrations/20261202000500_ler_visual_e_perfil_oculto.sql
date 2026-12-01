-- =============================================================================
-- Correção: o app volta a abrir (D158/D157)
-- =============================================================================
-- public.pessoa tem leitura por coluna (D68: o telefone só para quem serve).
-- As colunas novas visual (D158) e perfil_oculto (D156) ficaram sem o grant;
-- o app passou a pedir pessoa.visual ao carregar a conta e o PostgREST negou a
-- consulta inteira (403): ninguém conseguia abrir o app.
-- Coluna nova em public.pessoa precisa entrar aqui também.
-- =============================================================================

grant select (visual, perfil_oculto) on public.pessoa to authenticated;
