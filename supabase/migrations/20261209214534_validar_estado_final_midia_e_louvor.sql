-- Combina as regras de domínio do Louvor com a validação diferida de Mídia.
-- Louvor só recebe escalas em cultos com tem_louvor=true; Mídia pode atuar
-- em qualquer culto ativo. Substituições em escalas publicadas são verificadas
-- no estado final da transação, depois de todos os itens terem sido atualizados.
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
        and ((m.nome = 'Louvor' and c.tem_louvor) or m.nome = 'Mídia')
    ) then
      raise exception 'Este ministério não possui escala habilitada para este culto ou o culto não está ativo.'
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

  select nome into v_nome_ministerio from public.ministerio where id = new.ministerio_id;

  if new.estado = 'publicada' and v_nome_ministerio = 'Mídia' then
    if tg_op = 'INSERT' then
      select count(*), count(distinct funcao_midia) into v_total, v_funcoes
      from public.escala_item where escala_id = new.id
        and funcao_midia in ('foto_video', 'redes_sociais');
      if v_total <> 2 or v_funcoes <> 2 then
        raise exception 'Para publicar a escala de Mídia, preencha Foto e vídeo e Redes sociais com pessoas diferentes.'
          using errcode = 'check_violation';
      end if;
    elsif old.estado <> 'publicada' then
      select count(*), count(distinct funcao_midia) into v_total, v_funcoes
      from public.escala_item where escala_id = new.id
        and funcao_midia in ('foto_video', 'redes_sociais');
      if v_total <> 2 or v_funcoes <> 2 then
        raise exception 'Para publicar a escala de Mídia, preencha Foto e vídeo e Redes sociais com pessoas diferentes.'
          using errcode = 'check_violation';
      end if;
    end if;
  elsif new.estado = 'publicada' and tg_op = 'UPDATE' and old.estado = 'rascunho'
     and not exists (select 1 from public.escala_item i where i.escala_id = new.id) then
    raise exception 'Uma escala precisa ter ao menos uma pessoa antes de ser publicada.'
      using errcode = 'check_violation';
  end if;

  if new.estado = 'publicada' and new.publicada_em is null then new.publicada_em := now(); end if;
  new.alterada_por := privado.minha_pessoa_id();
  new.alterada_em := now();
  return new;
end;
$$;

create or replace function privado.validar_papeis_midia_publicada_escala()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ministerio text;
  v_estado text;
  v_total integer;
  v_funcoes integer;
begin
  select m.nome, e.estado into v_ministerio, v_estado
  from public.escala e join public.ministerio m on m.id = e.ministerio_id
  where e.id = new.id;
  if v_ministerio = 'Mídia' and v_estado = 'publicada' then
    select count(*), count(distinct funcao_midia) into v_total, v_funcoes
    from public.escala_item where escala_id = new.id
      and funcao_midia in ('foto_video', 'redes_sociais');
    if v_total <> 2 or v_funcoes <> 2 then
      raise exception 'Uma escala publicada de Mídia precisa manter exatamente uma pessoa em cada função.'
        using errcode = 'check_violation';
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists escala_midia_dois_papeis_parent on public.escala;
create constraint trigger escala_midia_dois_papeis_parent
after insert or update on public.escala
deferrable initially deferred
for each row execute function privado.validar_papeis_midia_publicada_escala();
