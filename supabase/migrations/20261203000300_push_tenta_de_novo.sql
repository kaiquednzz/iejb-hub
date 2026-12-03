-- =============================================================================
-- Push que falha por problema passageiro é tentado de novo (auditoria 02/12/2026)
--
-- Problema: reservar_pushes marca o destinatário como enviado ANTES do envio.
-- Se o serviço de push respondesse erro (rede, 429, 5xx), o aviso só ganhava um
-- texto em push_erro e nunca mais era enviado.
--
-- Agora a função de servidor devolve esse destinatário à fila com devolver_push:
--   * até 5 tentativas, esperando 1, 5, 25 e 125 minutos entre elas;
--   * continua valendo o limite de 24 h do aviso;
--   * só quando NENHUM aparelho da pessoa recebeu (quem já recebeu em um
--     aparelho não recebe de novo).
--
-- O que NÃO muda: se a função cair no meio do envio, o aviso não é reenviado.
-- Preferimos perder um push (ele continua na central do app) a mandar repetido.
--
-- Compatível com a função publicada hoje, que não chama devolver_push.
-- Como voltar atrás: recriar reservar_pushes e tem_push_pendente como na
-- migração 20261114000400; as colunas novas podem ficar.
-- =============================================================================

alter table public.aviso_destinatario
  add column push_tentativas smallint not null default 0,
  add column push_proxima_em timestamptz;

create or replace function public.reservar_pushes(p_limite integer default 200)
returns table (
  destinatario_id uuid, tipo text, resumo text, escala_id uuid,
  dispositivo_id uuid, endpoint text, chave_p256dh text, chave_auth text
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
  select r.id, a.tipo, a.resumo, a.escala_id, dp.id, dp.endpoint, dp.chave_p256dh, dp.chave_auth
  from reservados r
  join public.aviso a on a.id = r.aviso_id
  join public.conta c on c.pessoa_id = r.pessoa_id and c.estado = 'ativa'
  join public.dispositivo_push dp on dp.conta_id = c.id and dp.ativo;
$$;

create or replace function privado.tem_push_pendente()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.aviso_destinatario
    where push_enviado_em is null and criado_em > now() - interval '1 day'
      and (push_proxima_em is null or push_proxima_em <= now())
  );
$$;

-- Devolve à fila um destinatário reservado cujo envio falhou. Responde true
-- se ele ainda vai ser tentado de novo.
create function public.devolver_push(p_destinatario uuid, p_erro text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  update public.aviso_destinatario
  set push_erro = left(p_erro, 300),
      push_enviado_em = case when push_tentativas < 5 then null else push_enviado_em end,
      push_proxima_em = case when push_tentativas < 5
        then now() + interval '1 minute' * power(5, greatest(push_tentativas - 1, 0)) end
  where id = p_destinatario and push_enviado_em is not null
  returning push_enviado_em is null;
$$;

revoke execute on function public.devolver_push(uuid, text) from public, anon, authenticated;
grant execute on function public.devolver_push(uuid, text) to service_role;
