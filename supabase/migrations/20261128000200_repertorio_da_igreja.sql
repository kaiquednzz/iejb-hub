-- =============================================================================
-- Migração: repertório de culto que já passou é da igreja toda (D90)
-- =============================================================================
-- Desde a D90 quem não serve no Louvor entra no Louvor pelos Repertórios, mas
-- a regra da D39 só abria o repertório passado para os integrantes do Louvor:
-- a tela ficava vazia para eles. Agora, depois que o culto começa, qualquer
-- conta ativa vê. Antes do culto nada muda (D36: só quem é do culto).
-- =============================================================================

create or replace function privado.pode_ver_repertorio(p_culto uuid, p_ministerio uuid)
returns boolean
language sql stable security definer set search_path to ''
as $$
  select privado.pode_editar_repertorio(p_culto, p_ministerio)
      or exists (
        select 1 from public.escala e
        join public.escala_item i on i.escala_id = e.id
        where e.culto_id = p_culto and e.ministerio_id = p_ministerio
          and e.estado = 'publicada'
          and i.pessoa_id = privado.minha_pessoa_id())
      or exists (
        select 1 from public.escala e
        join public.escala_grupo eg on eg.escala_id = e.id
        join public.grupo_membro gm on gm.grupo_id = eg.grupo_id
        where e.culto_id = p_culto and e.ministerio_id = p_ministerio
          and e.estado = 'publicada'
          and gm.pessoa_id = privado.minha_pessoa_id())
      or (
        privado.tem_conta_ativa(privado.minha_pessoa_id())
        and exists (
          select 1 from public.culto c
          where c.id = p_culto and c.estado = 'ativo'
            and (c.data + c.horario) <= (now() at time zone 'America/Sao_Paulo')));
$$;
