-- Serializa duas montagens simultâneas do mesmo culto.
-- A escala é criada/recuperada e bloqueada antes de substituir seus dois papéis.
create or replace function public.definir_funcoes_midia_culto(
  p_culto uuid,
  p_foto_video uuid,
  p_redes_sociais uuid,
  p_publicar boolean default false
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_ministerio uuid;
  v_escala uuid;
begin
  if p_foto_video is null or p_redes_sociais is null or p_foto_video = p_redes_sociais then
    raise exception 'Escolha duas pessoas diferentes: uma para Foto e vídeo e outra para Redes sociais.'
      using errcode = 'invalid_parameter_value';
  end if;

  select id into v_ministerio
  from public.ministerio
  where nome = 'Mídia' and ativo;

  if v_ministerio is null or not privado.e_lider_ministerio(v_ministerio) then
    raise exception 'Somente a liderança de Mídia pode montar esta escala.'
      using errcode = 'insufficient_privilege';
  end if;

  perform 1 from public.culto
  where id = p_culto and estado = 'ativo'
  for share;

  if not found then
    raise exception 'Só é possível montar escala para um culto ativo.'
      using errcode = 'check_violation';
  end if;

  insert into public.escala (culto_id, ministerio_id)
  values (p_culto, v_ministerio)
  on conflict (culto_id, ministerio_id) do nothing
  returning id into v_escala;

  if v_escala is null then
    select id into v_escala
    from public.escala
    where culto_id = p_culto and ministerio_id = v_ministerio
    for update;
  end if;

  if v_escala is null or not privado.pode_editar_escala(v_escala) then
    raise exception 'Você não tem permissão para editar esta escala.'
      using errcode = 'insufficient_privilege';
  end if;

  delete from public.escala_item
  where escala_id = v_escala
    and pessoa_id not in (p_foto_video, p_redes_sociais);

  update public.escala_item
  set funcao_midia = case
    when pessoa_id = p_foto_video then 'foto_video'
    else 'redes_sociais'
  end
  where escala_id = v_escala
    and pessoa_id in (p_foto_video, p_redes_sociais);

  insert into public.escala_item (escala_id, pessoa_id, instrumento_exibido, funcao_midia)
  select v_escala, selecionada.pessoa_id, '{}', selecionada.funcao_midia
  from (values
    (p_foto_video, 'foto_video'::text),
    (p_redes_sociais, 'redes_sociais'::text)
  ) as selecionada(pessoa_id, funcao_midia)
  where not exists (
    select 1 from public.escala_item existente
    where existente.escala_id = v_escala
      and existente.pessoa_id = selecionada.pessoa_id
  );

  if coalesce(p_publicar, false) then
    update public.escala
    set estado = 'publicada'
    where id = v_escala and estado = 'rascunho';
  end if;

  return v_escala;
end;
$$;

revoke execute on function public.definir_funcoes_midia_culto(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.definir_funcoes_midia_culto(uuid, uuid, uuid, boolean) to authenticated;
