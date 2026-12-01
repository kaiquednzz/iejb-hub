-- =============================================================================
-- Migração: pontos, níveis, extrato e ranking do mês (D156)
-- =============================================================================
-- Quanto vale cada coisa (decidido com o Kaique em 01/12/2026):
--   * servir num culto que já aconteceu (escala publicada, sem "não vou"): 10,
--     uma vez por culto, mesmo servindo em dois ministérios;
--   * estar ativo em algum ministério: 40 por mês, creditados no dia 1º, uma
--     vez por mês, mesmo estando em vários. Para quem também serve por culto,
--     o mês vale o MAIOR entre os 40 e a soma dos cultos, sem somar os dois:
--     os 4 primeiros cultos do mês aparecem no extrato "já contados nos 40"
--     (0 ponto) e do 5º em diante valem 10;
--   * postar no mural: 5, no máximo uma vez por semana (a equipe publica
--     quanto quiser, mas o ponto é um só);
--   * entrar no app: 1 por dia;
--   * semana seguida participando (ganhou algum ponto nesta semana e na
--     anterior): +5.
-- Servir e postar contam para trás (o histórico que já existe); entrar no app,
-- a semana seguida e os 40 do ministério começam no dia em que isto vai ao ar.
--
-- O extrato é a própria tabela `ponto`: uma linha por ponto, com o motivo.
-- Quem não aparece no ranking: quem escolheu ocultar o perfil (D156/Q18).
-- Níveis (pelo total, nunca cai), calculados no app: Centelha 0, Faísca 80,
-- Brasa 250, Chama 600, Fogueira 1.200, Labareda 2.400.
-- =============================================================================

-- Perfil oculto (a escolha aparece no Você junto com o perfil; já vale aqui)
alter table public.pessoa add column perfil_oculto boolean not null default false;
comment on column public.pessoa.perfil_oculto is 'D156: a pessoa escolheu ocultar o perfil. Continua ganhando pontos, mas fica fora do ranking.';

-- Dia em que os pontos foram ao ar: daí em diante contam acesso, semana seguida e ministério
create table privado.pontos_lancamento (dia date not null);
insert into privado.pontos_lancamento values ((now() at time zone 'America/Sao_Paulo')::date);

create table public.ponto (
  id         uuid primary key default gen_random_uuid(),
  pessoa_id  uuid not null references public.pessoa (id) on delete cascade,
  motivo     text not null check (motivo in ('servir', 'ministerio', 'postar', 'acesso', 'sequencia')),
  chave      text not null,        -- o que gerou: o culto, o mês, a semana ou o dia
  dia        date not null,        -- quando conta (decide o mês do ranking)
  pontos     integer not null check (pontos between 0 and 100),
  descricao  text not null,
  criado_em  timestamptz not null default now(),
  unique (pessoa_id, motivo, chave)
);
create index ponto_por_dia on public.ponto (dia);
create index ponto_da_pessoa on public.ponto (pessoa_id, dia desc);
comment on table public.ponto is 'D156: o extrato de pontos. Só o banco escreve (apurar_pontos e registrar_acesso).';

alter table public.ponto enable row level security;
revoke insert, update, delete, truncate on public.ponto from anon, authenticated;
create policy "ponto: cada um vê o seu"
on public.ponto for select to authenticated
using (pessoa_id = privado.minha_pessoa_id());

-- Domingo da semana de um dia (a semana da igreja começa no domingo)
create function privado.domingo_do_dia(p_dia date)
returns date language sql immutable set search_path = ''
as $$ select p_dia - extract(dow from p_dia)::int; $$;
revoke execute on function privado.domingo_do_dia(date) from public, anon, authenticated;

-- --- Apurar: põe no extrato o que ainda não está (pode rodar quantas vezes quiser)
create function privado.apurar_pontos()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoje       date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes        date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
  v_lancamento date := (select dia from privado.pontos_lancamento limit 1);
  v_item       record;
  v_ja         integer;
  v_credito    boolean;
begin
  -- 1) Os 40 do mês para quem está ativo em algum ministério ativo (antes de
  --    servir: o crédito decide se os 4 primeiros cultos do mês contam 0)
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct mm.pessoa_id, 'ministerio', to_char(v_mes, 'YYYY-MM'), v_mes, 40, 'Ativo em ministério neste mês'
  from public.membro_ministerio mm
  join public.ministerio m on m.id = mm.ministerio_id and m.ativo
  where mm.ativo and privado.tem_conta_ativa(mm.pessoa_id)
  on conflict do nothing;

  -- 2) Servir: um por culto que já começou, na ordem em que aconteceram
  for v_item in
    select * from (
      select distinct on (ei.pessoa_id, c.id) ei.pessoa_id, c.id as culto_id, c.data, c.nome, c.horario
      from public.escala_item ei
      join public.escala e on e.id = ei.escala_id and e.estado = 'publicada'
      join public.culto c on c.id = e.culto_id and c.estado = 'ativo'
      where ei.saiu_em is null
        and ((c.data + c.horario) at time zone 'America/Sao_Paulo') <= now()
        and privado.tem_conta_ativa(ei.pessoa_id)
        and not exists (select 1 from public.ponto p
                        where p.pessoa_id = ei.pessoa_id and p.motivo = 'servir' and p.chave = c.id::text)
    ) x order by x.data, x.horario   -- na ordem do calendário: "os 4 primeiros do mês"
  loop
    select count(*) into v_ja from public.ponto p
    where p.pessoa_id = v_item.pessoa_id and p.motivo = 'servir'
      and date_trunc('month', p.dia) = date_trunc('month', v_item.data);
    select exists (select 1 from public.ponto p
                   where p.pessoa_id = v_item.pessoa_id and p.motivo = 'ministerio'
                     and p.chave = to_char(v_item.data, 'YYYY-MM')) into v_credito;
    insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
    values (v_item.pessoa_id, 'servir', v_item.culto_id::text, v_item.data,
            case when v_credito and v_ja < 4 then 0 else 10 end,
            'Serviu no ' || v_item.nome || ', ' || to_char(v_item.data, 'DD/MM')
              || case when v_credito and v_ja < 4 then ' (já conta nos 40 do mês)' else '' end)
    on conflict do nothing;
  end loop;

  -- 3) Postar: o primeiro post de cada semana
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct on (m.criado_por, privado.domingo_da_semana(m.criado_em))
         m.criado_por, 'postar', privado.domingo_da_semana(m.criado_em)::text,
         (m.criado_em at time zone 'America/Sao_Paulo')::date, 5, 'Postou no mural'
  from public.mural_publicacao m
  where m.criado_por is not null and privado.tem_conta_ativa(m.criado_por)
  order by m.criado_por, privado.domingo_da_semana(m.criado_em), m.criado_em
  on conflict do nothing;

  -- 4) Semana seguida: semana já fechada, desde o lançamento, com ponto nela e na anterior
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select s.pessoa_id, 'sequencia', s.domingo::text, s.domingo + 6, 5, 'Semana seguida participando'
  from (select distinct pessoa_id, privado.domingo_do_dia(dia) as domingo
        from public.ponto where motivo <> 'sequencia') s
  join (select distinct pessoa_id, privado.domingo_do_dia(dia) as domingo
        from public.ponto where motivo <> 'sequencia') a
    on a.pessoa_id = s.pessoa_id and a.domingo = s.domingo - 7
  where s.domingo >= privado.domingo_do_dia(v_lancamento)
    and s.domingo < privado.domingo_do_dia(v_hoje)
  on conflict do nothing;
end;
$$;
revoke execute on function privado.apurar_pontos() from public, anon, authenticated;

-- --- Entrar no app: 1 por dia ------------------------------------------------
create function public.registrar_acesso()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select privado.minha_pessoa_id(), 'acesso', privado.hoje_em_brasilia()::text, privado.hoje_em_brasilia(), 1, 'Entrou no app'
  where privado.tem_conta_ativa(privado.minha_pessoa_id())
  on conflict do nothing;
$$;
revoke execute on function public.registrar_acesso() from public, anon;
grant execute on function public.registrar_acesso() to authenticated;

-- --- As minhas conquistas: total, mês, se está em ministério e o extrato -----
create function public.minhas_conquistas()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu  uuid := privado.minha_pessoa_id();
  v_mes date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  perform privado.apurar_pontos();
  return jsonb_build_object(
    'total', (select coalesce(sum(pontos), 0) from public.ponto where pessoa_id = v_eu),
    'mes',   (select coalesce(sum(pontos), 0) from public.ponto where pessoa_id = v_eu and dia >= v_mes),
    'em_ministerio', exists (select 1 from public.membro_ministerio mm
                             join public.ministerio m on m.id = mm.ministerio_id and m.ativo
                             where mm.pessoa_id = v_eu and mm.ativo),
    'extrato', coalesce((select jsonb_agg(x order by x.dia desc, x.criado_em desc) from (
        select motivo, dia, pontos, descricao, criado_em from public.ponto
        where pessoa_id = v_eu order by dia desc, criado_em desc limit 60) x), '[]'::jsonb));
end;
$$;
revoke execute on function public.minhas_conquistas() from public, anon;
grant execute on function public.minhas_conquistas() to authenticated;

-- --- Ranking do mês: os 10 primeiros e a minha posição ------------------------
-- Fica de fora quem ocultou o perfil. Empate: mesma posição.
create function public.ranking_do_mes()
returns table (posicao integer, pessoa_id uuid, nome text, apelido text, foto text, pontos integer, eu boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu  uuid := privado.minha_pessoa_id();
  v_mes date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  perform privado.apurar_pontos();
  return query
  with soma as (
    select p.pessoa_id, sum(p.pontos)::integer as pontos
    from public.ponto p
    join public.pessoa pe on pe.id = p.pessoa_id and not pe.perfil_oculto
    where p.dia >= v_mes and privado.tem_conta_ativa(p.pessoa_id)
    group by p.pessoa_id
    having sum(p.pontos) > 0
  ), lugar as (
    select s.*, (rank() over (order by s.pontos desc))::integer as posicao from soma s
  )
  select l.posicao, l.pessoa_id, pe.nome, pe.apelido, pe.foto, l.pontos, l.pessoa_id = v_eu
  from lugar l join public.pessoa pe on pe.id = l.pessoa_id
  where l.posicao <= 10 or l.pessoa_id = v_eu
  order by l.posicao, pe.nome;
end;
$$;
revoke execute on function public.ranking_do_mes() from public, anon;
grant execute on function public.ranking_do_mes() to authenticated;

-- --- Q31: toda entrada e saída de ministério fica registrada -------------------
create function privado.auditar_membro_ministerio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.ativo then
    perform privado.auditar('ministerio_entrou', jsonb_build_object('pessoa_id', new.pessoa_id, 'ministerio_id', new.ministerio_id));
  elsif tg_op = 'UPDATE' and new.ativo is distinct from old.ativo then
    perform privado.auditar(case when new.ativo then 'ministerio_entrou' else 'ministerio_saiu' end,
                            jsonb_build_object('pessoa_id', new.pessoa_id, 'ministerio_id', new.ministerio_id));
  elsif tg_op = 'DELETE' and old.ativo then
    perform privado.auditar('ministerio_saiu', jsonb_build_object('pessoa_id', old.pessoa_id, 'ministerio_id', old.ministerio_id));
  end if;
  return coalesce(new, old);
end;
$$;
revoke execute on function privado.auditar_membro_ministerio() from public, anon;

create trigger auditar after insert or update or delete on public.membro_ministerio
for each row execute function privado.auditar_membro_ministerio();

-- --- Todo dia: o crédito do mês e a semana seguida chegam mesmo sem ninguém abrir
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('apurar-pontos', '15 3 * * *', 'select privado.apurar_pontos()');
  end if;
end;
$$;
