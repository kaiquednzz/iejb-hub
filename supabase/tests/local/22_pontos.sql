-- =============================================================================
-- Pontos, extrato e ranking do mês (D156)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_g3  from public.conta where login = 'g3@teste' \gset
select pessoa_id as p_g2  from public.conta where login = 'g2@teste' \gset
select pessoa_id as p_kai from public.conta where login = 'avulso@teste' \gset  -- Comunicação: publica
select id as louvor from public.ministerio where nome = 'Louvor' \gset
select (date_trunc('month', now() at time zone 'America/Sao_Paulo') - interval '1 month')::date as mes_passado \gset

-- Cenário montado direto (sem gatilhos: a escala não deixa mexer em culto que já passou).
-- Mês passado: 6 cultos com G3 e G2 escalados; no 6º o G3 avisou que não ia.
-- Mais um culto cancelado e um no futuro: nenhum dos dois dá ponto.
set session_replication_role = replica;
create temp table culto_teste as
select gen_random_uuid() as id, (:'mes_passado'::date + n) as data, n from generate_series(0, 5) n;
insert into public.culto (id, nome, data, horario) select id, 'Culto Teste ' || n, data, '10:00' from culto_teste;
insert into public.escala (culto_id, ministerio_id, estado) select id, :'louvor', 'publicada' from culto_teste;
insert into public.escala_item (escala_id, pessoa_id, saiu_em)
select e.id, p.pessoa, case when ct.n = 5 and p.pessoa = :'p_g3'::uuid then now() end
from culto_teste ct join public.escala e on e.culto_id = ct.id
cross join (values (:'p_g3'::uuid), (:'p_g2'::uuid)) p(pessoa);

insert into public.culto (id, nome, data, horario, estado) values
  ('c0000000-0000-0000-0000-00000000000c', 'Culto Cancelado', :'mes_passado'::date + 10, '10:00', 'cancelado'),
  ('c0000000-0000-0000-0000-00000000000f', 'Culto Futuro', current_date + 20, '10:00', 'ativo');
insert into public.escala (culto_id, ministerio_id, estado) values
  ('c0000000-0000-0000-0000-00000000000c', :'louvor', 'publicada'),
  ('c0000000-0000-0000-0000-00000000000f', :'louvor', 'publicada');
insert into public.escala_item (escala_id, pessoa_id)
select e.id, :'p_g3' from public.escala e
where e.culto_id in ('c0000000-0000-0000-0000-00000000000c', 'c0000000-0000-0000-0000-00000000000f');

-- O G3 recebeu os 40 do ministério no mês passado; o G2, não
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
values (:'p_g3', 'ministerio', to_char(:'mes_passado'::date, 'YYYY-MM'), :'mes_passado', 40, 'Ativo em ministério neste mês');
set session_replication_role = origin;

-- O G3 abre as Conquistas: apura tudo
set role authenticated;
select teste.entrar('g3@teste');
select public.minhas_conquistas() as conq \gset
reset role;

select teste.ok((select count(*) = 5 from public.ponto p join culto_teste ct on p.chave = ct.id::text
                 where p.pessoa_id = :'p_g3' and p.motivo = 'servir'),
  'D156: servir conta os 5 cultos em que foi (o do "não vou" fica de fora)');
select teste.ok((select count(*) filter (where pontos = 0) = 4 and sum(pontos) = 10
                 from public.ponto p join culto_teste ct on p.chave = ct.id::text
                 where p.pessoa_id = :'p_g3' and p.motivo = 'servir'),
  'D156: com os 40 do mês, os 4 primeiros cultos já contam nos 40 e o 5º vale 10 (o maior, sem somar)');
select teste.ok((select descricao like '%já conta nos 40%' from public.ponto p join culto_teste ct on p.chave = ct.id::text
                 where p.pessoa_id = :'p_g3' and p.motivo = 'servir' and ct.n = 0),
  'D156: o extrato diz por que o culto ficou com 0');
select teste.ok((select count(*) = 6 and sum(pontos) = 60 from public.ponto p join culto_teste ct on p.chave = ct.id::text
                 where p.pessoa_id = :'p_g2' and p.motivo = 'servir'),
  'D156: sem os 40 do mês, cada culto vale 10');
select teste.ok((select count(*) = 0 from public.ponto where chave in ('c0000000-0000-0000-0000-00000000000c', 'c0000000-0000-0000-0000-00000000000f')),
  'D156: culto cancelado e culto que ainda não aconteceu não dão ponto');
select teste.ok((select count(*) = 1 from public.ponto
                 where pessoa_id = :'p_g3' and motivo = 'ministerio' and dia = date_trunc('month', now() at time zone 'America/Sao_Paulo')::date and pontos = 40),
  'D156: quem está ativo no Louvor ganha os 40 deste mês');
select teste.ok(((:'conq')::jsonb ->> 'em_ministerio')::boolean, 'D156: as conquistas dizem que a pessoa está num ministério');
select teste.ok(((:'conq')::jsonb ->> 'total')::int = (select sum(pontos) from public.ponto where pessoa_id = :'p_g3'),
  'D156: o total é a soma do extrato');

-- Rodar de novo não duplica nada
select count(*) as antes from public.ponto \gset
set role authenticated;
select teste.entrar('g3@teste');
select public.minhas_conquistas();
reset role;
select teste.ok((select count(*) = :antes from public.ponto), 'D156: apurar de novo não duplica pontos');

-- Entrar no app: 1 por dia
set role authenticated;
select teste.entrar('g3@teste');
select public.registrar_acesso();
select public.registrar_acesso();
reset role;
select teste.ok((select count(*) = 1 and sum(pontos) = 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'acesso'),
  'D156: entrar no app vale 1 por dia, por mais vezes que abra');

-- Postar: um ponto por semana, mesmo publicando duas vezes
set role authenticated;
select teste.entrar('avulso@teste');
select public.publicar_no_mural('aviso', 'Aviso um');
select public.publicar_no_mural('aviso', 'Aviso dois');
select public.minhas_conquistas();
reset role;
select teste.ok((select count(*) = 1 from public.ponto
                 where pessoa_id = :'p_kai' and motivo = 'postar' and chave = privado.domingo_da_semana(now())::text),
  'D156: postar dá ponto uma vez por semana');

-- Só vejo o meu extrato, e ninguém escreve nele pelo app
set role authenticated;
select teste.entrar('g3@teste');
select teste.ok((select count(*) = 0 from public.ponto where pessoa_id <> :'p_g3'), 'D156: cada um vê só o próprio extrato');
select teste.deve_falhar(format($$insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao) values (%L, 'acesso', 'x', current_date, 100, 'roubo')$$, :'p_g3'),
  'D156: ninguém se dá pontos pelo app');
select teste.deve_falhar(format($$update public.ponto set pontos = 100 where pessoa_id = %L$$, :'p_g3'), 'D156: ninguém muda os próprios pontos');

-- Ranking do mês: quem ocultou o perfil fica de fora
select teste.ok((select count(*) >= 1 from public.ranking_do_mes() where pessoa_id = :'p_g2'), 'D156: o ranking mostra os outros');
select teste.ok((select eu from public.ranking_do_mes() where pessoa_id = :'p_g3'), 'D156: no ranking, a minha linha vem marcada');
reset role;
update public.pessoa set perfil_oculto = true where id = :'p_g2';
set role authenticated;
select teste.entrar('g3@teste');
select teste.ok((select count(*) = 0 from public.ranking_do_mes() where pessoa_id = :'p_g2'), 'D156: perfil oculto fica fora do ranking');
reset role;
update public.pessoa set perfil_oculto = false where id = :'p_g2';

set role anon;
select teste.deve_falhar($$select public.minhas_conquistas()$$, 'D156: sem login não há conquistas');
select teste.deve_falhar($$select public.ranking_do_mes()$$, 'D156: sem login não há ranking');
reset role;

-- Q31: sair de um ministério fica registrado, com quem fez
-- (a mudança em si é do admin ou do líder; aqui só importa que o registro guarda quem fez)
select teste.entrar('avulso@teste');
update public.membro_ministerio set ativo = false where pessoa_id = :'p_g2' and ministerio_id = :'louvor';
select teste.ok((select count(*) = 1 from public.registro_auditoria
                 where acao = 'ministerio_saiu' and alvo ->> 'pessoa_id' = :'p_g2'
                   and ator_conta_id = (select id from public.conta where login = 'avulso@teste')),
  'D156: a saída do ministério fica registrada com quem fez');
update public.membro_ministerio set ativo = true where pessoa_id = :'p_g2' and ministerio_id = :'louvor';
