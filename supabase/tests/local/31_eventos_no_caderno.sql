-- D168: o caderno lê os eventos que já aconteceram na igreja, só os publicados
-- e só o que o carimbo usa.
reset role;
insert into public.evento (titulo, categoria, descricao, data, horario, publicado)
values ('Cantata de Natal T31', 'Especial', 'Descrição longa o bastante.', privado.hoje_em_brasilia() - 20, '18:00', true),
       ('Rascunho T31', 'Especial', 'Descrição longa o bastante.', privado.hoje_em_brasilia() - 19, '18:00', false),
       ('Futuro T31', 'Especial', 'Descrição longa o bastante.', privado.hoje_em_brasilia() + 9, '18:00', true);
insert into public.evento (titulo, categoria, descricao, data, horario, publicado, local_nome, local_cidade)
values ('Retiro T31', 'Especial', 'Descrição longa o bastante.', privado.hoje_em_brasilia() - 18, '08:00', true, 'Chácara', 'Araçariguama');

select teste.entrar('g3@teste');
set role authenticated;
select teste.ok(exists (select 1 from public.eventos_do_caderno() where titulo = 'Cantata de Natal T31'), 'D168: o evento que passou aparece');
select teste.ok(not exists (select 1 from public.eventos_do_caderno() where titulo = 'Rascunho T31'), 'D168: rascunho não aparece');
select teste.ok(not exists (select 1 from public.eventos_do_caderno() where titulo = 'Futuro T31'), 'D168: o que ainda não aconteceu não aparece');
select teste.ok(not exists (select 1 from public.eventos_do_caderno() where titulo = 'Retiro T31'), 'D168: evento fora da igreja não carimba culto');
select teste.ok((select count(*) = 0 from public.evento), 'D168: a tabela continua fechada para quem não é admin');
reset role;

-- Conta que não está ativa não vê nada
update public.conta set estado = 'desativada' where login = 'g3@teste';
select teste.entrar('g3@teste');
set role authenticated;
select teste.ok(not exists (select 1 from public.eventos_do_caderno()), 'D168: conta desligada não lê');
reset role;
update public.conta set estado = 'ativa' where login = 'g3@teste';

set role anon;
select teste.deve_falhar('select * from public.eventos_do_caderno()', 'D168: deslogado não chama');
reset role;
delete from public.evento where titulo like '% T31';
