-- =============================================================================
-- A pergunta do dia (D161)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
delete from public.quiz_resposta;
delete from public.ponto where motivo = 'quiz';

select teste.ok((select count(*) >= 200 from privado.quiz_pergunta), 'D161: tem pergunta para muitos dias');
select teste.ok((select bool_and(cardinality(opcoes) = 4 and (select count(distinct o) from unnest(opcoes) o) = 4) from privado.quiz_pergunta),
  'D161: toda pergunta tem 4 opções diferentes');

-- Antes de responder: a pergunta vem sem a certa, e é a mesma o dia todo
set role authenticated;
select teste.entrar('g3@teste');
select public.quiz_do_dia() as q1 \gset
select public.quiz_do_dia() as q2 \gset
reset role;
select teste.ok((:'q1')::jsonb ->> 'pergunta' = (:'q2')::jsonb ->> 'pergunta' and (:'q1')::jsonb -> 'opcoes' = (:'q2')::jsonb -> 'opcoes',
  'D161: a pergunta e a ordem das opções não mudam no mesmo dia');
select teste.ok((:'q1')::jsonb -> 'correta' = 'null'::jsonb and (:'q1')::jsonb -> 'referencia' = 'null'::jsonb
  and not ((:'q1')::jsonb ->> 'respondida')::boolean, 'D161: a certa só aparece depois de responder');
select teste.ok(jsonb_array_length((:'q1')::jsonb -> 'opcoes') = 4, 'D161: quatro opções');

-- A certa, vista de fora (o teste olha no banco)
select q.opcoes[1] as certa, q.opcoes[2] as errada from privado.quiz_pergunta q
where q.pergunta = (:'q1')::jsonb ->> 'pergunta' \gset

set role authenticated;
select teste.entrar('g3@teste');
select teste.deve_falhar($$select public.responder_quiz('Uma resposta que não existe')$$, 'D161: só aceita uma das opções');
select public.responder_quiz(:'certa') as r \gset
select teste.deve_falhar(format('select public.responder_quiz(%L)', :'errada'), 'D161: uma resposta por dia');
select teste.deve_falhar($$insert into public.quiz_resposta (pessoa_id, dia, pergunta_id, resposta, acertou) values (privado.minha_pessoa_id(), current_date - 1, 1, 'x', true)$$,
  'D161: ninguém escreve a resposta direto');
reset role;
select teste.ok(((:'r')::jsonb ->> 'acertou')::boolean and (:'r')::jsonb ->> 'correta' = :'certa'
  and (:'r')::jsonb ->> 'referencia' is not null and ((:'r')::jsonb ->> 'acertos')::int = 1,
  'D161: acertou, e agora vê a certa e a passagem');
select teste.ok((select count(*) = 1 and sum(pontos) = 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'quiz'),
  'D161: acertar vale 1 ponto');

-- Errar: sem ponto. Simula ontem respondido e o dia virando (a resposta de hoje passa para ontem)
update public.quiz_resposta set dia = dia - 1 where pessoa_id = :'p_g3';
set role authenticated;
select teste.entrar('g3@teste');
select public.quiz_do_dia() as q3 \gset
reset role;
select teste.ok((:'q3')::jsonb ->> 'pergunta' <> (:'q1')::jsonb ->> 'pergunta', 'D161: no outro dia vem uma pergunta que ainda não viu');
select q.opcoes[2] as errada2 from privado.quiz_pergunta q where q.pergunta = (:'q3')::jsonb ->> 'pergunta' \gset
set role authenticated;
select teste.entrar('g3@teste');
select public.responder_quiz(:'errada2') as r2 \gset
reset role;
select teste.ok(not ((:'r2')::jsonb ->> 'acertou')::boolean and (:'r2')::jsonb ->> 'correta' is not null,
  'D161: errou, vê qual era a certa');
select teste.ok((select count(*) = 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'quiz'), 'D161: errar não dá ponto');

set role anon;
select teste.deve_falhar($$select public.responder_quiz('x')$$, 'D161: sem login não responde');
reset role;
delete from public.quiz_resposta;
delete from public.ponto where motivo = 'quiz';
