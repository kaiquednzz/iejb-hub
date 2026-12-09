-- Papéis fixos da escala de Mídia: uma pessoa para foto/vídeo e outra para redes sociais.
-- A coluna fica nula nas escalas dos demais ministérios.
alter table public.escala_item add column funcao_midia text;
alter table public.escala_item
  add constraint escala_item_funcao_midia_check
  check (funcao_midia is null or funcao_midia in ('foto_video', 'redes_sociais'));
alter table public.escala_item
  add constraint escala_item_escala_funcao_midia_key
  unique (escala_id, funcao_midia)
  deferrable initially deferred;
comment on column public.escala_item.funcao_midia is
  'Papel da pessoa na escala do ministério Mídia: foto_video ou redes_sociais. Nulo nos demais ministérios.';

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
    if new.funcao_midia not in ('foto_video', 'redes_sociais') then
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

create or replace function privado.validar_escala()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_nome_ministerio text; v_total integer; v_funcoes integer;
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.culto c join public.ministerio m on m.id = new.ministerio_id
      where c.id = new.culto_id and c.estado = 'ativo' and m.ativo
    ) then
      raise exception 'O culto precisa estar ativo e o ministério disponível para receber uma escala.'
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

create or replace function privado.validar_papeis_midia_publicada()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_escala uuid := coalesce(new.escala_id, old.escala_id);
  v_ministerio text; v_estado text; v_total integer; v_funcoes integer;
begin
  select m.nome, e.estado into v_ministerio, v_estado
  from public.escala e join public.ministerio m on m.id = e.ministerio_id where e.id = v_escala;
  if v_ministerio = 'Mídia' and v_estado = 'publicada' then
    select count(*), count(distinct funcao_midia) into v_total, v_funcoes
    from public.escala_item where escala_id = v_escala
      and funcao_midia in ('foto_video', 'redes_sociais');
    if v_total <> 2 or v_funcoes <> 2 then
      raise exception 'Uma escala publicada de Mídia precisa manter exatamente uma pessoa em cada função.'
        using errcode = 'check_violation';
    end if;
  end if;
  return null;
end;
$$;

create constraint trigger escala_midia_dois_papeis
after insert or update or delete on public.escala_item
deferrable initially deferred
for each row execute function privado.validar_papeis_midia_publicada();

alter table public.escala_alteracao drop constraint escala_alteracao_tipo_check,
  add constraint escala_alteracao_tipo_check check (tipo = any (array[
    'publicada', 'entrou', 'saiu', 'instrumento_mudou', 'funcao_midia_mudou',
    'culto_cancelado', 'repertorio_alterado'
  ]));

create or replace function privado.registrar_mudanca_item()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_escala uuid := coalesce(new.escala_id, old.escala_id); v_estado text;
begin
  select estado into v_estado from public.escala where id = v_escala;
  if v_estado is distinct from 'publicada' then return null; end if;
  if tg_op = 'INSERT' then
    perform privado.registrar_alteracao(v_escala, 'entrou', new.pessoa_id);
  elsif tg_op = 'DELETE' then
    perform privado.registrar_alteracao(v_escala, 'saiu', old.pessoa_id);
  elsif new.funcao_midia is distinct from old.funcao_midia then
    perform privado.registrar_alteracao(v_escala, 'funcao_midia_mudou', new.pessoa_id);
  elsif new.instrumento_exibido is distinct from old.instrumento_exibido then
    perform privado.registrar_alteracao(v_escala, 'instrumento_mudou', new.pessoa_id);
  else return null;
  end if;
  update public.escala set alterada_por = privado.minha_pessoa_id(), alterada_em = now() where id = v_escala;
  return null;
end;
$$;

create or replace function public.definir_funcoes_midia_culto(
  p_culto uuid, p_foto_video uuid, p_redes_sociais uuid, p_publicar boolean default false
)
returns uuid language plpgsql set search_path = ''
as $$
declare v_ministerio uuid; v_escala uuid;
begin
  if p_foto_video is null or p_redes_sociais is null or p_foto_video = p_redes_sociais then
    raise exception 'Escolha duas pessoas diferentes: uma para Foto e vídeo e outra para Redes sociais.'
      using errcode = 'invalid_parameter_value';
  end if;
  select id into v_ministerio from public.ministerio where nome = 'Mídia' and ativo;
  if v_ministerio is null or not privado.e_lider_ministerio(v_ministerio) then
    raise exception 'Somente a liderança de Mídia pode montar esta escala.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.culto where id = p_culto and estado = 'ativo') then
    raise exception 'Só é possível montar escala para um culto ativo.' using errcode = 'check_violation';
  end if;
  insert into public.escala (culto_id, ministerio_id) values (p_culto, v_ministerio)
  on conflict (culto_id, ministerio_id) do nothing returning id into v_escala;
  if v_escala is null then
    select id into v_escala from public.escala where culto_id = p_culto and ministerio_id = v_ministerio;
  end if;
  if v_escala is null or not privado.pode_editar_escala(v_escala) then
    raise exception 'Você não tem permissão para editar esta escala.' using errcode = 'insufficient_privilege';
  end if;
  delete from public.escala_item where escala_id = v_escala and pessoa_id not in (p_foto_video, p_redes_sociais);
  update public.escala_item set funcao_midia = case
    when pessoa_id = p_foto_video then 'foto_video' else 'redes_sociais' end
  where escala_id = v_escala and pessoa_id in (p_foto_video, p_redes_sociais);
  insert into public.escala_item (escala_id, pessoa_id, instrumento_exibido, funcao_midia)
  select v_escala, s.pessoa_id, '{}', s.funcao_midia
  from (values (p_foto_video, 'foto_video'::text), (p_redes_sociais, 'redes_sociais'::text)) s(pessoa_id, funcao_midia)
  where not exists (select 1 from public.escala_item i where i.escala_id = v_escala and i.pessoa_id = s.pessoa_id);
  if coalesce(p_publicar, false) then
    update public.escala set estado = 'publicada' where id = v_escala and estado = 'rascunho';
  end if;
  return v_escala;
end;
$$;
revoke execute on function public.definir_funcoes_midia_culto(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.definir_funcoes_midia_culto(uuid, uuid, uuid, boolean) to authenticated;

create or replace function public.processar_avisos_pendentes(p_janela interval default interval '5 minutes')
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_escala record; v_atuais uuid[]; v_sairam uuid[]; v_entraram uuid[]; v_tipos text[];
  v_autores uuid[]; v_lideres uuid[]; v_aviso uuid; v_aviso_rep uuid;
  v_descricao text; v_resumo text; v_total integer := 0;
begin
  for v_escala in
    select a.escala_id from public.escala_alteracao a where a.processada_em is null
    group by a.escala_id having max(a.feita_em) <= now() - p_janela
  loop
    v_aviso := null; v_aviso_rep := null;
    v_descricao := privado.descrever_culto(v_escala.escala_id);
    select array_agg(distinct tipo) into v_tipos
    from (select tipo from public.escala_alteracao
      where escala_id = v_escala.escala_id and processada_em is null for update) t;
    select array_agg(pessoa_id) into v_atuais from public.escala_item where escala_id = v_escala.escala_id;
    select array_agg(distinct pessoa_id) into v_sairam from public.escala_alteracao
    where escala_id = v_escala.escala_id and processada_em is null and tipo = 'saiu'
      and pessoa_id is not null and not (pessoa_id = any (coalesce(v_atuais, '{}')));
    select array_agg(distinct pessoa_id) into v_entraram from public.escala_alteracao
    where escala_id = v_escala.escala_id and processada_em is null and tipo = 'entrou'
      and pessoa_id = any (coalesce(v_atuais, '{}'));
    select array_agg(m.pessoa_id) into v_lideres from public.membro_ministerio m
    where m.ministerio_id = privado.ministerio_da_escala(v_escala.escala_id) and m.e_lider and m.ativo;
    select array_agg(distinct a.feita_por) into v_autores from public.escala_alteracao a
    where a.escala_id = v_escala.escala_id and a.processada_em is null
      and a.tipo in ('entrou', 'saiu', 'instrumento_mudou', 'funcao_midia_mudou')
      and a.feita_por is not null and not (a.feita_por = any (coalesce(v_lideres, '{}')));
    if 'culto_cancelado' = any (v_tipos) then
      v_aviso := privado.criar_aviso('culto_cancelado', v_escala.escala_id, null,
        'Culto cancelado: ' || v_descricao, coalesce(v_atuais, '{}') || coalesce(v_sairam, '{}'));
    else
      if v_tipos && array['publicada', 'entrou', 'saiu', 'instrumento_mudou', 'funcao_midia_mudou'] then
        if 'publicada' = any (v_tipos) then
          v_resumo := 'Escala publicada: ' || v_descricao;
        else
          v_resumo := 'Escala atualizada' ||
            coalesce(' por ' || (select string_agg(privado.nome_curto(x), ', ') from unnest(v_autores) x), '') ||
            ': ' || v_descricao;
          if v_entraram is not null then
            v_resumo := v_resumo || '. Entrou: ' || (select string_agg(privado.nome_curto(x), ', ') from unnest(v_entraram) x);
          end if;
          if v_sairam is not null then
            v_resumo := v_resumo || '. Saiu: ' || (select string_agg(privado.nome_curto(x), ', ') from unnest(v_sairam) x);
          end if;
          if v_entraram is null and v_sairam is null and 'instrumento_mudou' = any (v_tipos) then
            v_resumo := v_resumo || '. Mudança de instrumento.';
          end if;
          if v_entraram is null and v_sairam is null and 'funcao_midia_mudou' = any (v_tipos) then
            v_resumo := v_resumo || '. Função de atuação atualizada.';
          end if;
        end if;
        v_aviso := privado.criar_aviso('escala_alterada', v_escala.escala_id, null, v_resumo,
          coalesce(v_atuais, '{}') || coalesce(v_sairam, '{}') ||
          case when v_autores is not null then coalesce(v_lideres, '{}') else '{}' end);
      end if;
      if 'repertorio_alterado' = any (v_tipos) then
        v_aviso_rep := privado.criar_aviso('repertorio_alterado', v_escala.escala_id, null,
          'Repertório atualizado: ' || v_descricao, coalesce(v_atuais, '{}'));
      end if;
    end if;
    update public.escala_alteracao
    set processada_em = now(),
        aviso_id = case when tipo = 'repertorio_alterado' then coalesce(v_aviso_rep, v_aviso)
                        else coalesce(v_aviso, v_aviso_rep) end
    where escala_id = v_escala.escala_id and processada_em is null;
    v_total := v_total + (v_aviso is not null)::int + (v_aviso_rep is not null)::int;
  end loop;
  return v_total;
end;
$$;
revoke execute on function public.processar_avisos_pendentes(interval) from public, anon, authenticated;
grant execute on function public.processar_avisos_pendentes(interval) to service_role;
