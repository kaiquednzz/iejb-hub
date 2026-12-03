-- =============================================================================
-- Migração: apurar pontos sem reler o histórico inteiro, e limpar o histórico
-- dos agendamentos (D166)
-- =============================================================================
-- 1) minhas_conquistas() e ranking_do_mes() chamam apurar_pontos() a cada
--    leitura. Quase todo o tempo ia na "semana seguida", que cruzava o extrato
--    inteiro consigo mesmo. As leituras passam a olhar só as últimas 6 semanas;
--    o agendamento da madrugada continua olhando tudo. Nenhuma regra de ponto
--    muda.
-- 2) O pg_cron não apaga o próprio histórico (cron.job_run_details), que já era
--    cerca de metade do banco. Passa a guardar 7 dias.
-- =============================================================================

drop function privado.apurar_pontos();

create function privado.apurar_pontos(p_tudo boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoje       date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes        date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
  v_lancamento date := (select dia from privado.pontos_lancamento limit 1);
  v_desde      date;   -- primeiro domingo olhado na semana seguida
begin
  v_desde := privado.domingo_do_dia(v_lancamento);
  if not p_tudo then
    v_desde := greatest(v_desde, privado.domingo_do_dia(v_hoje) - 42);   -- 6 semanas
  end if;

  -- 1) Os 10 do mês para quem está ativo em algum ministério ativo
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct mm.pessoa_id, 'ministerio', to_char(v_mes, 'YYYY-MM'), v_mes, 10, 'Ativo em ministério neste mês'
  from public.membro_ministerio mm
  join public.ministerio m on m.id = mm.ministerio_id and m.ativo
  where mm.ativo and privado.tem_conta_ativa(mm.pessoa_id)
  on conflict do nothing;

  -- 2) Servir: 10 por culto que já começou (uma vez, mesmo em dois ministérios)
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct on (ei.pessoa_id, c.id) ei.pessoa_id, 'servir', c.id::text, c.data, 10,
         'Serviu no ' || c.nome || ', ' || to_char(c.data, 'DD/MM')
  from public.escala_item ei
  join public.escala e on e.id = ei.escala_id and e.estado = 'publicada'
  join public.culto c on c.id = e.culto_id and c.estado = 'ativo'
  where ei.saiu_em is null
    and ((c.data + c.horario) at time zone 'America/Sao_Paulo') <= now()
    and privado.tem_conta_ativa(ei.pessoa_id)
  on conflict do nothing;

  -- 3) Postar: o primeiro post de cada semana
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct on (m.criado_por, privado.domingo_da_semana(m.criado_em))
         m.criado_por, 'postar', privado.domingo_da_semana(m.criado_em)::text,
         (m.criado_em at time zone 'America/Sao_Paulo')::date, 5, 'Postou no mural'
  from public.mural_publicacao m
  where m.criado_por is not null and privado.tem_conta_ativa(m.criado_por)
  order by m.criado_por, privado.domingo_da_semana(m.criado_em), m.criado_em
  on conflict do nothing;

  -- 4) Semana seguida: semana já fechada, desde o lançamento, com ponto nela e na anterior.
  --    Nas leituras olha só as últimas 6 semanas; a rodada da madrugada olha tudo.
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select s.pessoa_id, 'sequencia', s.domingo::text, s.domingo + 6, 5, 'Semana seguida participando'
  from (select distinct pessoa_id, privado.domingo_do_dia(dia) as domingo
        from public.ponto where motivo <> 'sequencia' and dia >= v_desde) s
  join (select distinct pessoa_id, privado.domingo_do_dia(dia) as domingo
        from public.ponto where motivo <> 'sequencia' and dia >= v_desde - 7) a
    on a.pessoa_id = s.pessoa_id and a.domingo = s.domingo - 7
  where s.domingo >= v_desde
    and s.domingo < privado.domingo_do_dia(v_hoje)
  on conflict do nothing;
end;
$$;
revoke execute on function privado.apurar_pontos(boolean) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    -- mesmo nome: troca o comando do agendamento que já existe
    perform cron.schedule('apurar-pontos', '15 3 * * *', 'select privado.apurar_pontos(true)');
    perform cron.schedule('limpar-historico-agendamentos', '40 3 * * *',
      $cron$ delete from cron.job_run_details where start_time < now() - interval '7 days' $cron$);
  end if;
end;
$$;
