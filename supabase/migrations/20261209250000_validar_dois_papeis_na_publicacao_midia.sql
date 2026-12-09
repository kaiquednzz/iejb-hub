-- A publicação de Mídia exige as duas funções distintas. O controle existe
-- tanto no caminho normal (RPC) quanto em atualizações diretas pela API.
create or replace function privado.validar_escala()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome_ministerio text;
  v_total integer;
  v_funcoes integer;
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1
      from public.culto c
      join public.ministerio m on m.id = new.ministerio_id
      where c.id = new.culto_id
        and c.estado = 'ativo'
        and m.ativo
        and m.nome in ('Louvor', 'Mídia')
    ) then
      raise exception 'Este ministério não possui escala habilitada ou o culto não está ativo.'
        using errcode = 'check_violation';
    end if;
    if new.estado = 'publicada' then
      raise exception 'Inclua as pessoas antes de publicar a escala.'
        using errcode = 'check_violation';
    end if;
  else
    if new.culto_id <> old.culto_id or new.ministerio_id <> old.ministerio_id then
      raise exception 'Não é possível mover uma escala para outro culto ou ministério.';
    end if;
    if old.estado = 'publicada' and new.estado = 'rascunho' then
      raise exception 'Uma escala publicada não volta a ser rascunho.';
    end if;
  end if;

  select nome into v_nome_ministerio
  from public.ministerio where id = new.ministerio_id;

  if new.estado = 'publicada' then
    if v_nome_ministerio = 'Mídia' then
      select count(*), count(distinct funcao_midia)
        into v_total, v_funcoes
      from public.escala_item
      where escala_id = new.id
        and funcao_midia in ('foto_video', 'redes_sociais');

      if v_total <> 2 or v_funcoes <> 2 then
        raise exception 'Para publicar a escala de Mídia, preencha Foto e vídeo e Redes sociais com pessoas diferentes.'
          using errcode = 'check_violation';
      end if;
    elsif old.estado = 'rascunho'
       and not exists (select 1 from public.escala_item i where i.escala_id = new.id) then
      raise exception 'Uma escala precisa ter ao menos uma pessoa antes de ser publicada.'
        using errcode = 'check_violation';
    end if;
  end if;

  if new.estado = 'publicada' and new.publicada_em is null then
    new.publicada_em := now();
  end if;

  new.alterada_por := privado.minha_pessoa_id();
  new.alterada_em := now();
  return new;
end;
$$;

create or replace function public.definir_pessoas_escala(
  p_escala uuid,
  p_pessoas uuid[],
  p_publicar boolean default false
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_estado text;
  v_pessoas uuid[] := coalesce(p_pessoas, '{}');
begin
  select e.estado into v_estado
  from public.escala e
  where e.id = p_escala
    and exists (
      select 1 from public.ministerio m
      where m.id = e.ministerio_id and m.nome <> 'Mídia'
    )
  for update;

  if not found then
    raise exception 'Escala não encontrada, sem permissão ou pertence à Mídia. Use a montagem específica de Mídia.'
      using errcode = 'insufficient_privilege';
  end if;

  if coalesce(cardinality(v_pessoas), 0) <> (
    select count(distinct x) from unnest(v_pessoas) x where x is not null
  ) then
    raise exception 'A lista de pessoas contém duplicatas ou valores inválidos.'
      using errcode = 'invalid_parameter_value';
  end if;

  if (p_publicar or v_estado = 'publicada') and cardinality(v_pessoas) = 0 then
    raise exception 'Uma escala publicada precisa ter pelo menos uma pessoa.'
      using errcode = 'check_violation';
  end if;

  delete from public.escala_item
  where escala_id = p_escala
    and not (pessoa_id = any(v_pessoas));

  insert into public.escala_item (escala_id, pessoa_id, instrumento_exibido)
  select p_escala, x, '{}'
  from unnest(v_pessoas) x
  on conflict (escala_id, pessoa_id) do nothing;

  if p_publicar then
    update public.escala
    set estado = 'publicada'
    where id = p_escala and estado = 'rascunho';
  end if;

  return p_escala;
end;
$$;

revoke execute on function public.definir_pessoas_escala(uuid, uuid[], boolean) from public, anon;
grant execute on function public.definir_pessoas_escala(uuid, uuid[], boolean) to authenticated;
