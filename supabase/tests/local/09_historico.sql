-- =============================================================================
-- Migração 22 (D39): repertório de culto que já passou é de todo o Louvor.
-- Um culto especial criado aqui, sem escala: o avulso não é "do culto".
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select id as louvor from public.ministerio where nome = 'Louvor' \gset
select id as g3 from public.grupo where nome = 'G3' \gset
select id as musica from public.musica order by criado_em limit 1 \gset
-- Culto especial só para este teste (sem escala: ninguém é "do culto"), no futuro
insert into public.culto (nome, data, horario) values ('Culto do teste D39', current_date + 30, '19:00')
returning id as culto \gset
insert into public.repertorio_item (culto_id, ministerio_id, musica_id, posicao)
values (:'culto', :'louvor', :'musica', 1);

set role authenticated;
select teste.entrar('avulso@teste');
select teste.ok((select count(*) = 0 from public.repertorio_item where culto_id = :'culto'),
  'D39: antes do culto, quem não é dele continua sem ver (D36)');

reset role;
update public.culto set data = date '2000-01-09' where id = :'culto';
set role authenticated;
select teste.entrar('avulso@teste');
select teste.ok((select count(*) = 1 from public.repertorio_item where culto_id = :'culto'),
  'D39: depois do culto, todo o Louvor consulta');

-- D90: quem não serve em nenhum ministério também vê o repertório que passou
reset role;
insert into public.pessoa (nome) values ('Dona Cida do teste D90') returning id as p_cida \gset
insert into auth.users (email) values ('cida@teste');
update public.conta set estado = 'ativa', pessoa_id = :'p_cida' where login = 'cida@teste';
set role authenticated;
select teste.entrar('cida@teste');
select teste.ok((select count(*) = 1 from public.repertorio_item where culto_id = :'culto'),
  'D90: depois do culto, a igreja toda consulta o repertório');

reset role;
update public.culto set estado = 'cancelado' where id = :'culto';
set role authenticated;
select teste.entrar('avulso@teste');
select teste.ok((select count(*) = 0 from public.repertorio_item where culto_id = :'culto'),
  'D39: culto cancelado não entra no histórico');
select teste.entrar('cida@teste');
select teste.ok((select count(*) = 0 from public.repertorio_item where culto_id = :'culto'),
  'D90: culto cancelado também some para quem não é do Louvor');
reset role;
\warn 'TESTES DO HISTÓRICO PASSARAM'
