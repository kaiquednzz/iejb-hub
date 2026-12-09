-- Persiste a composição da escala em uma única transação.
-- O trigger de escala_item continua validando a associação ativa de cada pessoa.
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
  select estado into v_estado
  from public.escala
  where id = p_escala;

  if not found then
    raise exception 'Escala não encontrada ou sem permissão.'
      using errcode = 'insufficient_privilege';
  end if;

  if coalesce(cardinality(v_pessoas), 0) <> (
    select count(distinct x) from unnest(v_pessoas) x where x is not null
  ) then
    raise exception 'A lista de pessoas contém duplicatas ou valores inválidos.'
      using errcode = 'invalid_parameter_value';
  end if;

  if p_publicar and cardinality(v_pessoas) = 0 then
    raise exception 'Uma escala precisa ter pelo menos uma pessoa para ser publicada.'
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
