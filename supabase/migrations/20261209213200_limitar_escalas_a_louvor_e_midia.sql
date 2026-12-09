-- A escala continua habilitada apenas para Louvor e Mídia.
-- Generalizar a autorização por líder não deve habilitar escalas em todo ministério.
create or replace function privado.validar_escala()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_nome_ministerio text;
  v_total integer;
  v_funcoes integer;
begin
  select nome into v_nome_ministerio from public.ministerio where id = new.ministerio_id;
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.culto c
      join public.ministerio m on m.id = new.ministerio_id
      where c.id = new.culto_id and c.estado = 'ativo' and m.ativo
        and m.nome in ('Louvor', 'Mídia')
    ) then
      raise exception 'Só Louvor e Mídia podem receber escalas, e o culto precisa estar ativo.'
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
  if new.estado = 'publicada' and v_nome_ministerio = 'Mídia' then
    select count(*), count(distinct funcao_midia) into v_total, v_funcoes
    from public.escala_item where escala_id = new.id
      and funcao_midia in ('foto_video', 'redes_sociais');
    if v_total <> 2 or v_funcoes <> 2 then
      raise exception 'Para publicar a escala de Mídia, preencha as duas funções com pessoas diferentes.'
        using errcode = 'check_violation';
    end if;
  end if;
  if new.estado = 'publicada' and new.publicada_em is null then new.publicada_em := now(); end if;
  new.alterada_por := privado.minha_pessoa_id();
  new.alterada_em := now();
  return new;
end;
$$;
