-- A comparação com NULL precisa ser explícita: "NULL NOT IN (...)" não é TRUE no PL/pgSQL.
-- Assim nenhuma linha de Mídia consegue ser gravada sem um dos dois papéis.
create or replace function privado.preparar_escala_item()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_ministerio uuid; v_nome_ministerio text;
begin
  if tg_op = 'UPDATE' and (new.escala_id <> old.escala_id or new.pessoa_id <> old.pessoa_id) then
    raise exception 'Para trocar a pessoa, tire uma e inclua a outra.';
  end if;
  select e.ministerio_id, m.nome into v_ministerio, v_nome_ministerio
  from public.escala e join public.ministerio m on m.id = e.ministerio_id where e.id = new.escala_id;
  if not exists (
    select 1 from public.membro_ministerio m join public.pessoa p on p.id = m.pessoa_id
    where m.pessoa_id = new.pessoa_id and m.ministerio_id = v_ministerio and m.ativo and p.ativa
  ) then
    raise exception 'A pessoa precisa ser integrante ativa do ministério.' using errcode = 'check_violation';
  end if;
  if v_nome_ministerio = 'Mídia' then
    if new.funcao_midia is null or new.funcao_midia not in ('foto_video', 'redes_sociais') then
      raise exception 'Toda pessoa da escala de Mídia precisa ocupar Foto e vídeo ou Redes sociais.'
        using errcode = 'check_violation';
    end if;
  elsif new.funcao_midia is not null then
    raise exception 'A função específica de Mídia não pode ser usada em outro ministério.'
      using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' and cardinality(new.instrumento_exibido) = 0 and new.origem_grupo_id is not null then
    select gm.instrumentos into new.instrumento_exibido from public.grupo_membro gm
    where gm.grupo_id = new.origem_grupo_id and gm.pessoa_id = new.pessoa_id;
    new.instrumento_exibido := coalesce(new.instrumento_exibido, '{}');
  end if;
  return new;
end;
$$;
