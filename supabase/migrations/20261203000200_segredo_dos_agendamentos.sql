-- =============================================================================
-- Agendamentos passam a se identificar (auditoria de 02/12/2026)
--
-- enviar-push e limpar-mural aceitavam chamada de qualquer um. Agora o pg_cron
-- manda o cabeçalho x-segredo-interno, lido do Vault na hora de cada execução.
-- O comando guardado no agendamento só tem a consulta, nunca o valor.
--
-- ANTES de aplicar (SQL Editor, com um valor aleatório de 32+ caracteres):
--   select vault.create_secret('COLE_O_VALOR', 'segredo_interno');
-- e cadastre o mesmo valor em SEGREDO_INTERNO nas funções.
-- DEPOIS de aplicar, publique as funções novas. Nessa ordem nada para: a função
-- antiga ignora o cabeçalho.
--
-- Como voltar atrás: publicar a versão anterior das funções (o cabeçalho a mais
-- não atrapalha).
-- =============================================================================
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron')
     or not exists (select 1 from pg_extension where extname = 'pg_net') then
    return; -- testes locais
  end if;
  if not exists (select 1 from vault.decrypted_secrets
                 where name = 'segredo_interno' and length(decrypted_secret) >= 32) then
    raise exception 'Crie o segredo "segredo_interno" no Vault antes desta migração.';
  end if;

  -- Mesmo nome: cron.schedule substitui o agendamento anterior
  perform cron.schedule('enviar-push', '* * * * *', $cron$
    select net.http_post(
      url := 'https://hqalztygktkabwybmdyl.supabase.co/functions/v1/enviar-push',
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo-interno',
        (select decrypted_secret from vault.decrypted_secrets where name = 'segredo_interno')),
      timeout_milliseconds := 20000
    )
    where privado.tem_push_pendente()
  $cron$);

  perform cron.schedule('limpar-mural', '0 7 * * *', $cron$
    select net.http_post(
      url := 'https://hqalztygktkabwybmdyl.supabase.co/functions/v1/limpar-mural',
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo-interno',
        (select decrypted_secret from vault.decrypted_secrets where name = 'segredo_interno')),
      timeout_milliseconds := 30000
    )
  $cron$);
end;
$$;
