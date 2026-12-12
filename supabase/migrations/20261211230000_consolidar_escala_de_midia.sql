-- Consolida a escala de Mídia (D177).
--
-- As migrações de 09/12 (escalas_por_ministerio até restringir_escala_midia_a_
-- cultos_com_louvor) reescreveram privado.validar_escala nove vezes. O estado
-- final estava certo, mas as partes do banco que já existiam continuaram
-- achando que todo culto tem uma escala só, a do Louvor. Esta migração não
-- muda regra de negócio da Mídia (duas funções, só cultos com louvor); ela
-- fecha o que ficou para trás:
--
--   1. Três policies antigas de escala_item sobraram (o drop usou outro nome).
--   2. A Mídia podia ser renomeada pelo admin e todas as regras dela sumiam
--      sem erro (dependem do nome). O Louvor já tinha essa trava.
--   3. O lembrete de ensaio ia para quem está na escala da Mídia.
--   4. Líder de qualquer ministério criava repertório "do ministério dele"
--      pela API (pode_editar_repertorio só olhava se a pessoa lidera).
--   5. Os avisos diziam "Escala publicada: Culto..." sem dizer de qual
--      ministério; o push chegava como "Escala do Louvor" e abria o Louvor.
--   6. O link da agenda (.ics) chamava a Mídia de "escala do Louvor".
--   7. definir_pessoas_escala (criada na mesma leva) não é usada pelo app.
--   8. validar_escala e as duas validações adiadas viram uma regra só, legível,
--      com a conta das duas funções num lugar só.

-- 1 ---------------------------------------------------------------------------
drop policy if exists "escala_item: líder de louvor e líder do grupo incluem" on public.escala_item;
drop policy if exists "escala_item: líder de louvor e líder do grupo editam" on public.escala_item;
drop policy if exists "escala_item: líder de louvor e líder do grupo tiram" on public.escala_item;

-- 2 ---------------------------------------------------------------------------
-- A Mídia pode sair da lista (ativo = false: as escalas param de aceitar
-- mudanças pelo próprio validar_escala), mas não muda de nome.
create or replace function privado.louvor_fica()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.nome = 'Louvor' and (new.nome <> 'Louvor' or not new.ativo) then
    raise exception 'O Louvor não muda de nome nem sai (ele tem a escala).' using errcode = '22023';
  end if;
  if old.nome = 'Mídia' and new.nome <> 'Mídia' then
    raise exception 'A Mídia não muda de nome (a escala dela depende dele).' using errcode = '22023';
  end if;
  return new;
end;
$$;

-- 8 ---------------------------------------------------------------------------
-- As duas funções de Mídia preenchidas por duas pessoas diferentes
create or replace function privado.midia_completa(p_escala uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) = 2 and count(distinct funcao_midia) = 2
  from public.escala_item
  where escala_id = p_escala
    and funcao_midia in ('foto_video', 'redes_sociais');
$$;
revoke execute on function privado.midia_completa(uuid) from public, anon, authenticated;

create or replace function privado.validar_escala()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ministerio text;
  v_publicando boolean;
begin
  select nome into v_ministerio from public.ministerio where id = new.ministerio_id;

  if tg_op = 'INSERT' then
    -- Só Louvor e Mídia têm escala, e só em culto ativo com louvor
    if not exists (
      select 1
      from public.culto c
      join public.ministerio m on m.id = new.ministerio_id
      where c.id = new.culto_id
        and c.estado = 'ativo'
        and c.tem_louvor
        and m.ativo
        and m.nome in ('Louvor', 'Mídia')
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

  v_publicando := new.estado = 'publicada' and (tg_op = 'INSERT' or old.estado = 'rascunho');

  if v_publicando and v_ministerio = 'Mídia' and not privado.midia_completa(new.id) then
    raise exception 'Para publicar a escala de Mídia, preencha Foto e vídeo e Redes sociais com pessoas diferentes.'
      using errcode = 'check_violation';
  end if;
  -- Louvor: o fluxo antigo cria a escala já publicada e preenche depois
  -- (gerar_cultos); só a passagem de rascunho para publicada exige gente.
  if v_publicando and v_ministerio = 'Louvor' and tg_op = 'UPDATE'
     and not exists (select 1 from public.escala_item i where i.escala_id = new.id) then
    raise exception 'Uma escala precisa ter ao menos uma pessoa antes de ser publicada.'
      using errcode = 'check_violation';
  end if;

  if new.estado = 'publicada' and new.publicada_em is null then
    new.publicada_em := now();
  end if;
  new.alterada_por := privado.minha_pessoa_id();
  new.alterada_em := now();
  return new;
end;
$$;

-- No fim da transação (constraint triggers adiados): a escala publicada de
-- Mídia continua com as duas funções depois de trocas, saídas e entradas.
create or replace function privado.validar_papeis_midia_publicada()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_escala uuid := coalesce(new.escala_id, old.escala_id);
begin
  if exists (
    select 1 from public.escala e join public.ministerio m on m.id = e.ministerio_id
    where e.id = v_escala and e.estado = 'publicada' and m.nome = 'Mídia'
  ) and not privado.midia_completa(v_escala) then
    raise exception 'Uma escala publicada de Mídia precisa manter exatamente uma pessoa em cada função.'
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

create or replace function privado.validar_papeis_midia_publicada_escala()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.escala e join public.ministerio m on m.id = e.ministerio_id
    where e.id = new.id and e.estado = 'publicada' and m.nome = 'Mídia'
  ) and not privado.midia_completa(new.id) then
    raise exception 'Uma escala publicada de Mídia precisa manter exatamente uma pessoa em cada função.'
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

revoke execute on function privado.validar_papeis_midia_publicada() from public, anon, authenticated;
revoke execute on function privado.validar_papeis_midia_publicada_escala() from public, anon, authenticated;
revoke execute on function privado.louvor_fica() from public, anon, authenticated;

-- 3 ---------------------------------------------------------------------------
create or replace function privado.lembrar_ensaio(p_hoje date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dia   date := coalesce(p_hoje, privado.hoje_em_brasilia()) + 3;
  v_semana text[] := array['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  r       record;
  v_n     integer := 0;
  v_musicas integer;
begin
  for r in
    select e.id as escala_id, c.id as culto_id, c.nome, c.data
    from public.escala e
    join public.culto c on c.id = e.culto_id
    join public.ministerio m on m.id = e.ministerio_id and m.nome = 'Louvor'
    where e.estado = 'publicada' and c.estado = 'ativo' and c.tem_louvor and c.data = v_dia
      and not exists (select 1 from public.aviso a where a.tipo = 'lembrete_ensaio' and a.escala_id = e.id)
  loop
    select count(*) into v_musicas from public.repertorio_item ri where ri.culto_id = r.culto_id;
    perform privado.criar_aviso('lembrete_ensaio', r.escala_id, null,
      v_semana[extract(dow from r.data)::int + 1] || ' tem ' || r.nome || '. Bora ensaiar'
        || case when v_musicas > 0 then ': ' || v_musicas || case when v_musicas = 1 then ' música' else ' músicas' end || ' no repertório.' else '!' end,
      array(select ei.pessoa_id from public.escala_item ei where ei.escala_id = r.escala_id and ei.saiu_em is null));
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

-- 4 ---------------------------------------------------------------------------
-- Repertório é do Louvor. Antes, o líder da Mídia (ou do Kids) passava em
-- e_lider_louvor(<o ministério dele>) e conseguia gravar repertório para ele.
create or replace function privado.pode_editar_repertorio(p_culto uuid, p_ministerio uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.ministerio m where m.id = p_ministerio and m.nome = 'Louvor')
     and (
       privado.e_admin()
       or privado.e_lider_louvor(p_ministerio)
       or exists (
         select 1
         from public.escala e
         join public.escala_grupo eg on eg.escala_id = e.id
         join public.grupo g on g.id = eg.grupo_id
         where e.culto_id = p_culto
           and e.ministerio_id = p_ministerio
           and e.estado = 'publicada'
           and g.ativo
           and g.lider_pessoa_id = privado.minha_pessoa_id()
       )
     );
$$;

-- 5 ---------------------------------------------------------------------------
-- O texto de todos os avisos de escala (publicada, mudou, não vou, cancelado)
-- vem daqui: fora do Louvor, o nome do ministério vai junto.
create or replace function privado.descrever_culto(p_escala uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select c.nome || ', ' || to_char(c.data, 'DD/MM') || ' às ' || to_char(c.horario, 'HH24"h"MI')
         || case when m.nome <> 'Louvor' then ' · ' || m.nome else '' end
  from public.escala e
  join public.culto c on c.id = e.culto_id
  join public.ministerio m on m.id = e.ministerio_id
  where e.id = p_escala;
$$;

-- O push precisa do ministério para o título e para onde o toque leva
drop function public.reservar_pushes(integer);
create function public.reservar_pushes(p_limite integer default 200)
returns table (
  destinatario_id uuid, tipo text, resumo text, escala_id uuid,
  dispositivo_id uuid, endpoint text, chave_p256dh text, chave_auth text,
  ministerio text
)
language sql
security definer
set search_path = ''
as $$
  with reservados as (
    update public.aviso_destinatario d
    set push_enviado_em = now(), push_tentativas = d.push_tentativas + 1
    where d.id in (
      select id from public.aviso_destinatario
      where push_enviado_em is null and criado_em > now() - interval '1 day'
        and (push_proxima_em is null or push_proxima_em <= now())
      order by criado_em
      limit p_limite
      for update skip locked
    )
    returning d.id, d.aviso_id, d.pessoa_id
  )
  select r.id, a.tipo, a.resumo, a.escala_id, dp.id, dp.endpoint, dp.chave_p256dh, dp.chave_auth, m.nome
  from reservados r
  join public.aviso a on a.id = r.aviso_id
  join public.conta c on c.pessoa_id = r.pessoa_id and c.estado = 'ativa'
  join public.dispositivo_push dp on dp.conta_id = c.id and dp.ativo
  left join public.escala e on e.id = a.escala_id
  left join public.ministerio m on m.id = e.ministerio_id;
$$;
revoke execute on function public.reservar_pushes(integer) from public, anon, authenticated;
grant execute on function public.reservar_pushes(integer) to service_role;

-- 6 ---------------------------------------------------------------------------
drop function public.agenda_do_link(text);
create function public.agenda_do_link(p_token text)
returns table (
  culto_id uuid, nome text, rotulo text, data date, horario time without time zone,
  instrumentos text[], grupos text, ministerio text, funcao_midia text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.nome, c.rotulo, c.data, c.horario, ei.instrumento_exibido,
         (select string_agg(g.nome, ' + ' order by g.nome)
            from public.escala_grupo eg join public.grupo g on g.id = eg.grupo_id
           where eg.escala_id = e.id),
         m.nome, ei.funcao_midia
  from public.agenda_link al
  join public.pessoa p on p.id = al.pessoa_id and p.ativa
  join public.conta ct on ct.pessoa_id = p.id and ct.estado = 'ativa'
  join public.escala_item ei on ei.pessoa_id = p.id and ei.saiu_em is null
  join public.escala e on e.id = ei.escala_id and e.estado = 'publicada'
  join public.ministerio m on m.id = e.ministerio_id
  join public.culto c on c.id = e.culto_id and c.estado = 'ativo'
  where al.token = p_token
    and c.data >= (now() at time zone 'America/Sao_Paulo')::date - 60
  order by c.data, c.horario;
$$;
revoke execute on function public.agenda_do_link(text) from public, anon, authenticated;
grant execute on function public.agenda_do_link(text) to service_role;

-- 7 ---------------------------------------------------------------------------
-- O app monta o Louvor por grupos/mesa/itens e a Mídia por
-- definir_funcoes_midia_culto. Menos uma porta aberta na API.
drop function if exists public.definir_pessoas_escala(uuid, uuid[], boolean);
