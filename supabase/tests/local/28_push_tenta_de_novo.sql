-- Auditoria 02/12/2026: falha passageira de push volta para a fila.
-- Tudo dentro de uma transação desfeita no fim.
\set ON_ERROR_STOP on
begin;

-- Zera a fila dos cenários anteriores e prepara um destinatário só
update public.aviso_destinatario set push_enviado_em = coalesce(push_enviado_em, now());
select id as dest from public.aviso_destinatario order by id limit 1 \gset
update public.aviso_destinatario
set push_enviado_em = null, criado_em = now(), push_tentativas = 0, push_proxima_em = null
where id = :'dest';

select teste.ok(privado.tem_push_pendente(), 'push: aviso novo está pendente');
select count(*) from public.reservar_pushes();
select teste.ok((select push_tentativas = 1 and push_enviado_em is not null from public.aviso_destinatario where id = :'dest'),
  'push: reservar conta a tentativa');

select teste.ok(public.devolver_push(:'dest', repeat('x', 500)), 'push: falha devolve à fila');
select teste.ok((select push_enviado_em is null and length(push_erro) = 300
    and push_proxima_em = now() + interval '1 minute' from public.aviso_destinatario where id = :'dest'),
  'push: espera 1 minuto e guarda o erro cortado');
select teste.ok(not privado.tem_push_pendente(), 'push: durante a espera o agendamento não chama a função');
select count(*) from public.reservar_pushes();
select teste.ok((select push_tentativas = 1 from public.aviso_destinatario where id = :'dest'), 'push: nem é reservado antes da hora');
select teste.ok(public.devolver_push(:'dest', 'de novo') is null, 'push: devolver quem já está na fila não faz nada');
select teste.ok((select push_erro like 'xxx%' from public.aviso_destinatario where id = :'dest'), 'push: e não troca o erro');

-- Segunda tentativa: espera cresce
update public.aviso_destinatario set push_proxima_em = now() where id = :'dest';
select count(*) from public.reservar_pushes();
select public.devolver_push(:'dest', 'erro 2');
select teste.ok((select push_tentativas = 2 and push_proxima_em = now() + interval '5 minutes' from public.aviso_destinatario where id = :'dest'),
  'push: a segunda espera é de 5 minutos');

-- Quinta tentativa é a última
update public.aviso_destinatario set push_tentativas = 4, push_proxima_em = now() where id = :'dest';
select count(*) from public.reservar_pushes();
select teste.ok(not public.devolver_push(:'dest', 'erro 5'), 'push: depois de 5 tentativas desiste');
select teste.ok((select push_enviado_em is not null and push_proxima_em is null and push_erro = 'erro 5' from public.aviso_destinatario where id = :'dest'),
  'push: fica fora da fila, com o último erro');

-- Aviso com mais de 24 h não volta
update public.aviso_destinatario
set push_enviado_em = null, push_proxima_em = null, push_tentativas = 1, criado_em = now() - interval '25 hours'
where id = :'dest';
select teste.ok(not privado.tem_push_pendente(), 'push: aviso vencido não é mais enviado');

set local role authenticated;
select teste.deve_falhar(format('select public.devolver_push(%L, ''x'')', :'dest'), 'push: usuário logado não devolve nada à fila');
reset role;
set local role anon;
select teste.deve_falhar(format('select public.devolver_push(%L, ''x'')', :'dest'), 'push: deslogado também não');
reset role;
rollback;
