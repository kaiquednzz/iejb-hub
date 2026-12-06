-- =============================================================================
-- Migração: a coleção nova, de selos e carteirinhas (D174)
-- =============================================================================
-- Troca os itens que se liberavam por pontos (D158, D160) por uma coleção
-- fixa, calculada sozinha a partir do que o banco já registra. Ninguém
-- cadastra nada a cada evento.
--
--   * 6 selos com 4 fases (Faísca, Brasa, Chama, Fogo = Comum, Incomum, Rara,
--     Lendária). O valor de cada um sai do extrato de pontos e da conta:
--       servir      cultos servidos (linhas 'servir')        1 / 10 / 50 / 100
--       constancia  maior sequência de semanas entrando       4 / 12 / 26 / 52
--       palavra     acertos da Pergunta do dia               10 / 50 / 150 / 250
--       mural       semanas em que publicou                   1 / 10 / 25 / 52
--       ministerio  meses ativo em ministério                 3 / 12 / 24 / 48
--       casa        meses de conta                            1 / 12 / 24 / 36
--   * Edição limitada, que não volta: Fundador (conta criada até a data de
--     corte, que ainda não foi definida: enquanto for nula, ninguém tem) e o
--     selo de cada ano em que a pessoa serviu (ano-2026, ano-2027...).
--   * 3 secretos: a regra nunca sai do banco para quem não tem.
--   * 8 carteirinhas: IEJB (todo mundo), uma por selo em Fogo e a do Fundador.
--   * O admin dá qualquer selo, fase ou carteirinha para qualquer pessoa. O
--     presente fica igual ao conquistado e conta em "quantos têm".
--   * Cor do app e enfeite do Início saem de vez (a identidade da IEJB é de
--     todos). Os pontos nunca foram gastos, então ninguém perde nada.
--
-- Depende da 20261206000100_sem_gota_da_barra.
-- =============================================================================

-- --- Saem os itens antigos ---------------------------------------------------
drop function public.presentear_itens(uuid, text[], boolean);
drop function public.escolher_visual(text, text);
drop function privado.item_liberado(uuid, text);
drop table public.item_presente;
drop table privado.item_visual;

-- Todo mundo volta para a carteirinha da IEJB (a escolha antiga não existe mais)
update public.pessoa set visual = '{}'::jsonb where visual <> '{}'::jsonb;
comment on column public.pessoa.visual is 'D174: {card, destaque: [até 3 selos]}. Só muda por escolher_colecao.';

-- --- O catálogo --------------------------------------------------------------
create table privado.colecao_config (fundador_ate date);
insert into privado.colecao_config values (null);
comment on table privado.colecao_config is 'D174: data de corte do Fundador. Nula = ninguém tem ainda.';

create table privado.selo (
  id    text primary key,
  tipo  text not null check (tipo in ('fases', 'unico', 'secreto')),
  pisos integer[] not null,          -- fases: 4 pisos; unico e secreto: 1
  card  text,                        -- carteirinha que o Fogo (ou o selo único) libera
  ordem smallint not null
);
insert into privado.selo (id, tipo, pisos, card, ordem) values
  ('servir',          'fases',   '{1,10,50,100}',  'altar',      1),
  ('constancia',      'fases',   '{4,12,26,52}',   'lamparina',  2),
  ('palavra',         'fases',   '{10,50,150,250}','pergaminho', 3),
  ('mural',           'fases',   '{1,10,25,52}',   'testemunho', 4),
  ('ministerio',      'fases',   '{3,12,24,48}',   'corpo',      5),
  ('casa',            'fases',   '{1,12,24,36}',   'casa',       6),
  ('fundador',        'unico',   '{1}',            'fundador',   7),
  ('tres-ministerios','secreto', '{3}',            null,         8),
  ('trinta-dias',     'secreto', '{30}',           null,         9),
  ('primeiro-culto',  'secreto', '{1}',            null,         10);

create table public.colecao_presente (
  pessoa_id uuid not null references public.pessoa (id) on delete cascade,
  item      text not null,           -- um selo, 'ano-2026' ou 'card:altar'
  fase      smallint not null default 1 check (fase between 1 and 4),
  dado_por  uuid references public.conta (id) on delete set null,
  dado_em   timestamptz not null default now(),
  primary key (pessoa_id, item)
);
comment on table public.colecao_presente is 'D174: o que um administrador deu. Só muda por presentear_colecao.';
alter table public.colecao_presente enable row level security;
revoke insert, update, delete, truncate on public.colecao_presente from anon, authenticated;
create policy "colecao_presente: o meu, e o admin vê todos"
on public.colecao_presente for select to authenticated
using (pessoa_id = privado.minha_pessoa_id() or privado.e_admin());

-- --- O cálculo ---------------------------------------------------------------
-- Valor bruto de cada selo (e de cada ano servido) para as pessoas pedidas,
-- ou para todas as contas ativas quando p_pessoas é nulo.
create function privado.valores_da_colecao(p_pessoas uuid[] default null)
returns table (pessoa_id uuid, selo text, valor integer)
language sql
stable
security definer
set search_path = ''
as $$
  with gente as (
    select p.id from public.pessoa p
    where p.ativa and (p_pessoas is null or p.id = any (p_pessoas)) and privado.tem_conta_ativa(p.id)
  ),
  pt as (select x.* from public.ponto x join gente g on g.id = x.pessoa_id),
  contas as (
    select x.motivo, x.pessoa_id, count(*)::int as n from pt x
    where x.motivo in ('servir', 'quiz', 'postar', 'ministerio') group by 1, 2
  ),
  semanas as (                         -- semanas distintas com acesso, em ilhas
    select s.pessoa_id, s.domingo,
           s.domingo - (row_number() over (partition by s.pessoa_id order by s.domingo))::int * 7 as ilha
    from (select distinct x.pessoa_id, privado.domingo_do_dia(x.dia) as domingo from pt x where x.motivo = 'acesso') s
  ),
  dias_quiz as (
    select q.pessoa_id, q.dia - (row_number() over (partition by q.pessoa_id order by q.dia))::int as ilha
    from (select distinct x.pessoa_id, x.dia from pt x where x.motivo = 'quiz') q
  ),
  servidos as (                        -- cultos servidos, com o ministério
    select distinct ei.pessoa_id, e.ministerio_id, c.id as culto_id
    from public.escala_item ei
    join gente g on g.id = ei.pessoa_id
    join public.escala e on e.id = ei.escala_id and e.estado = 'publicada'
    join public.culto c on c.id = e.culto_id and c.estado = 'ativo'
    where ei.saiu_em is null
      and ((c.data + c.horario) at time zone 'America/Sao_Paulo') <= now()
  ),
  primeiros as (                       -- o primeiro culto ativo de cada ano
    select distinct on (extract(year from c.data)) c.id
    from public.culto c where c.estado = 'ativo'
    order by extract(year from c.data), c.data, c.horario
  )
  select c.pessoa_id, case c.motivo when 'servir' then 'servir' when 'quiz' then 'palavra'
                                    when 'postar' then 'mural' else 'ministerio' end, c.n
  from contas c
  union all
  select s.pessoa_id, 'constancia', max(s.n)::int
  from (select pessoa_id, count(*) as n from semanas group by pessoa_id, ilha) s group by s.pessoa_id
  union all
  select g.id, 'casa',
         (extract(year from age(now(), c.criado_em)) * 12 + extract(month from age(now(), c.criado_em)))::int
  from gente g join public.conta c on c.pessoa_id = g.id
  union all
  select g.id, 'fundador', 1
  from gente g join public.conta c on c.pessoa_id = g.id
  where (c.criado_em at time zone 'America/Sao_Paulo')::date <= (select fundador_ate from privado.colecao_config limit 1)
  union all
  select s.pessoa_id, 'tres-ministerios', count(distinct s.ministerio_id)::int from servidos s group by s.pessoa_id
  union all
  select d.pessoa_id, 'trinta-dias', max(d.n)::int
  from (select pessoa_id, count(*) as n from dias_quiz group by pessoa_id, ilha) d group by d.pessoa_id
  union all
  select distinct s.pessoa_id, 'primeiro-culto', 1 from servidos s join primeiros p on p.id = s.culto_id
  union all
  select distinct x.pessoa_id, 'ano-' || extract(year from x.dia)::int, 1 from pt x where x.motivo = 'servir';
$$;
revoke execute on function privado.valores_da_colecao(uuid[]) from public, anon, authenticated;

-- A fase de cada selo que a pessoa tem (0 não aparece), já com os presentes
create function privado.fases_da_colecao(p_pessoas uuid[] default null)
returns table (pessoa_id uuid, selo text, fase smallint, valor integer, presente boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with calc as (
    select v.pessoa_id, v.selo, v.valor,
           case when v.selo like 'ano-%' then 1
                else (select count(*) from unnest(s.pisos) p where v.valor >= p) end::smallint as fase
    from privado.valores_da_colecao(p_pessoas) v
    left join privado.selo s on s.id = v.selo
  ),
  dado as (
    select cp.pessoa_id, cp.item as selo, cp.fase
    from public.colecao_presente cp
    join public.pessoa p on p.id = cp.pessoa_id and p.ativa
    where cp.item not like 'card:%' and (p_pessoas is null or cp.pessoa_id = any (p_pessoas))
      and privado.tem_conta_ativa(cp.pessoa_id)
  )
  select coalesce(c.pessoa_id, d.pessoa_id), coalesce(c.selo, d.selo),
         greatest(coalesce(c.fase, 0), coalesce(d.fase, 0))::smallint,
         coalesce(c.valor, 0), coalesce(d.fase, 0) > coalesce(c.fase, 0)
  from calc c full join dado d on d.pessoa_id = c.pessoa_id and d.selo = c.selo
  where greatest(coalesce(c.fase, 0), coalesce(d.fase, 0)) > 0;
$$;
revoke execute on function privado.fases_da_colecao(uuid[]) from public, anon, authenticated;

-- Carteirinhas liberadas: a da IEJB, a de cada selo em Fogo (ou o único) e as de presente
create function privado.cards_da_pessoa(p_pessoa uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array['iejb'] || coalesce(array_agg(distinct x.card order by x.card), '{}')
  from (
    select s.card from privado.fases_da_colecao(array[p_pessoa]) f
    join privado.selo s on s.id = f.selo and s.card is not null
    where (s.tipo = 'fases' and f.fase = 4) or s.tipo = 'unico'
    union
    select substr(cp.item, 6) from public.colecao_presente cp
    where cp.pessoa_id = p_pessoa and cp.item like 'card:%'
  ) x;
$$;
revoke execute on function privado.cards_da_pessoa(uuid) from public, anon, authenticated;

-- --- O que o app lê ----------------------------------------------------------
-- A coleção de uma pessoa (nula = a minha): fases, edições, secretos,
-- carteirinhas liberadas, a escolha e quantas pessoas têm cada coisa rara.
create function public.colecao_da_pessoa(p_pessoa uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_eu     uuid := privado.minha_pessoa_id();
  v_alvo   uuid := coalesce(p_pessoa, v_eu);
  v_pessoa public.pessoa;
  v_eu_mesmo boolean;
  v_todos  jsonb;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  select * into v_pessoa from public.pessoa where id = v_alvo and ativa;
  if v_pessoa.id is null then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;
  v_eu_mesmo := v_alvo = v_eu;
  if v_pessoa.perfil_oculto and not v_eu_mesmo then
    return jsonb_build_object('oculto', true);
  end if;

  -- quem tem o quê, na igreja toda (para "quantos têm" e os rostos do Fogo)
  with f as (select * from privado.fases_da_colecao(null)),
  raros as (
    select f.selo, f.fase, count(*) as n from f
    left join privado.selo s on s.id = f.selo
    where s.tipo is distinct from 'fases' or f.fase >= 3
    group by 1, 2
  ),
  rostos as (
    select f.selo, jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'apelido', p.apelido, 'foto', p.foto)
                             order by p.nome) filter (where rn <= 5) as quem
    from (select f.*, row_number() over (partition by f.selo order by random()) as rn
          from f join privado.selo s on s.id = f.selo and s.tipo = 'fases' and f.fase = 4) f
    join public.pessoa p on p.id = f.pessoa_id and not p.perfil_oculto
    group by f.selo
  )
  select jsonb_build_object(
    'quantos', coalesce((select jsonb_object_agg(r.selo || ':' || r.fase, r.n) from raros r), '{}'::jsonb),
    'quem', coalesce((select jsonb_object_agg(r.selo, r.quem) from rostos r where r.quem is not null), '{}'::jsonb))
  into v_todos;

  return jsonb_build_object(
    'oculto', false,
    'eu', v_eu_mesmo,
    'escolha', jsonb_build_object('card', coalesce(v_pessoa.visual ->> 'card', 'iejb'),
                                  'destaque', coalesce(v_pessoa.visual -> 'destaque', '[]'::jsonb)),
    'cards', to_jsonb(privado.cards_da_pessoa(v_alvo)),
    'selos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'tipo', s.tipo, 'pisos', to_jsonb(s.pisos),
               'fase', coalesce(f.fase, 0),
               'valor', case when v_eu_mesmo and s.tipo = 'fases' then coalesce(v.valor, 0) end,
               'presente', coalesce(f.presente, false)) order by s.ordem)
      from privado.selo s
      left join privado.fases_da_colecao(array[v_alvo]) f on f.selo = s.id
      left join privado.valores_da_colecao(array[v_alvo]) v on v.selo = s.id
      where s.tipo <> 'secreto'), '[]'::jsonb),
    -- secretos: para quem não tem, só a posição e quantos têm, nunca o nome
    'secretos', coalesce((
      select jsonb_agg(case when f.fase > 0 then jsonb_build_object('id', s.id, 'tem', true, 'presente', f.presente)
                            else jsonb_build_object('n', s.ordem - 7, 'tem', false) end
                       || jsonb_build_object('quantos', coalesce((v_todos -> 'quantos' ->> (s.id || ':1'))::int, 0))
                       order by s.ordem)
      from privado.selo s
      left join privado.fases_da_colecao(array[v_alvo]) f on f.selo = s.id
      where s.tipo = 'secreto'), '[]'::jsonb),
    'anos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.selo, 'presente', f.presente,
                                          'quantos', coalesce((v_todos -> 'quantos' ->> (f.selo || ':1'))::int, 0))
                       order by f.selo desc)
      from privado.fases_da_colecao(array[v_alvo]) f where f.selo like 'ano-%'), '[]'::jsonb),
    'quantos', v_todos -> 'quantos',
    'quem', v_todos -> 'quem',
    'fundador_aberto', (select fundador_ate is not null from privado.colecao_config limit 1));
end;
$$;
revoke execute on function public.colecao_da_pessoa(uuid) from public, anon;
grant execute on function public.colecao_da_pessoa(uuid) to authenticated;

-- O selo mais alto de cada pessoa, para o mural (perfil oculto fica de fora).
-- Ordem: Fundador, Fogo, secreto, Chama, Brasa, Faísca, selo do ano.
create function public.selo_mais_alto(p_pessoas uuid[])
returns table (pessoa_id uuid, selo text, fase smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (f.pessoa_id) f.pessoa_id, f.selo, f.fase
  from privado.fases_da_colecao(p_pessoas) f
  join public.pessoa p on p.id = f.pessoa_id and not p.perfil_oculto
  left join privado.selo s on s.id = f.selo
  where privado.tem_conta_ativa(privado.minha_pessoa_id()) and cardinality(p_pessoas) <= 200
  order by f.pessoa_id,
           case when s.tipo = 'unico' then 6 when s.tipo = 'secreto' then 3.5 when s.tipo = 'fases' then f.fase else 0.5 end desc,
           s.ordem nulls last, f.selo desc;
$$;
revoke execute on function public.selo_mais_alto(uuid[]) from public, anon;
grant execute on function public.selo_mais_alto(uuid[]) to authenticated;

-- --- O que a pessoa escolhe --------------------------------------------------
create function public.escolher_colecao(p_card text, p_destaque text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu   uuid := privado.minha_pessoa_id();
  v_card text := coalesce(p_card, 'iejb');
  v_dest text[] := coalesce(p_destaque, '{}');
  v_novo jsonb;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  if not v_card = any (privado.cards_da_pessoa(v_eu)) then
    raise exception 'Você ainda não tem esta carteirinha.' using errcode = '42501';
  end if;
  if cardinality(v_dest) > 3 or cardinality(v_dest) <> (select count(distinct d) from unnest(v_dest) d) then
    raise exception 'Escolha até três selos diferentes.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_dest) d
             where not exists (select 1 from privado.fases_da_colecao(array[v_eu]) f where f.selo = d)) then
    raise exception 'Você ainda não tem este selo.' using errcode = '42501';
  end if;
  update public.pessoa
     set visual = jsonb_build_object('card', v_card, 'destaque', to_jsonb(v_dest))
   where id = v_eu
  returning visual into v_novo;
  return v_novo;
end;
$$;
revoke execute on function public.escolher_colecao(text, text[]) from public, anon;
grant execute on function public.escolher_colecao(text, text[]) to authenticated;

-- --- Presentes do admin ------------------------------------------------------
-- p_item: um selo, 'ano-AAAA' ou 'card:<carteirinha>'. p_fase só vale para
-- selos com fases (1 a 4). Tirar o presente desfaz a escolha que dependia dele.
create function public.presentear_colecao(p_pessoa uuid, p_item text, p_fase smallint, p_dar boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_selo  privado.selo;
  v_fase  smallint := 1;
  v_visual jsonb;
begin
  perform privado.exigir_admin();
  if not exists (select 1 from public.pessoa where id = p_pessoa) then
    raise exception 'Pessoa não encontrada.' using errcode = 'P0002';
  end if;
  if p_item like 'card:%' then
    if substr(p_item, 6) not in (select card from privado.selo where card is not null) then
      raise exception 'Item inválido.' using errcode = '22023';
    end if;
  elsif p_item !~ '^ano-20[0-9]{2}$' then
    select * into v_selo from privado.selo where id = p_item;
    if v_selo.id is null then
      raise exception 'Item inválido.' using errcode = '22023';
    end if;
    if v_selo.tipo = 'fases' then
      v_fase := coalesce(p_fase, 4);
      if v_fase not between 1 and 4 then
        raise exception 'Fase inválida.' using errcode = '22023';
      end if;
    end if;
  end if;

  if p_dar then
    insert into public.colecao_presente (pessoa_id, item, fase, dado_por)
    values (p_pessoa, p_item, v_fase, auth.uid())
    on conflict (pessoa_id, item) do update set fase = excluded.fase, dado_por = excluded.dado_por, dado_em = now();
  else
    delete from public.colecao_presente where pessoa_id = p_pessoa and item = p_item;
    -- o que dependia do presente volta ao padrão
    select visual into v_visual from public.pessoa where id = p_pessoa;
    if coalesce(v_visual ->> 'card', 'iejb') <> all (privado.cards_da_pessoa(p_pessoa))
       or exists (select 1 from jsonb_array_elements_text(coalesce(v_visual -> 'destaque', '[]')) d
                  where not exists (select 1 from privado.fases_da_colecao(array[p_pessoa]) f where f.selo = d)) then
      update public.pessoa set visual = jsonb_build_object(
        'card', case when coalesce(v_visual ->> 'card', 'iejb') = any (privado.cards_da_pessoa(p_pessoa))
                     then coalesce(v_visual ->> 'card', 'iejb') else 'iejb' end,
        'destaque', coalesce((select jsonb_agg(d) from jsonb_array_elements_text(coalesce(v_visual -> 'destaque', '[]')) d
                              where exists (select 1 from privado.fases_da_colecao(array[p_pessoa]) f where f.selo = d)), '[]'))
      where id = p_pessoa;
    end if;
  end if;
  perform privado.auditar(case when p_dar then 'colecao_presenteada' else 'colecao_retirada' end,
                          jsonb_build_object('pessoa_id', p_pessoa, 'item', p_item, 'fase', v_fase));
end;
$$;
revoke execute on function public.presentear_colecao(uuid, text, smallint, boolean) from public, anon;
grant execute on function public.presentear_colecao(uuid, text, smallint, boolean) to authenticated;
