-- Auditoria 02/12/2026: quem pode mexer na tabela pessoa.
-- Tudo dentro de uma transação desfeita no fim.
\set ON_ERROR_STOP on
begin;
select pessoa_id as adm  from public.conta where login = 'lider@teste' \gset
select pessoa_id as bia  from public.conta where login = 'bia@teste' \gset
select pessoa_id as alvo from public.conta where login = 'cida@teste' \gset

-- Líder de outro ministério (Kids)
select teste.entrar('bia@teste');
set local role authenticated;
update public.pessoa set ativa = false where id = :'adm';
update public.pessoa set nome = 'Nome Trocado' where id = :'alvo';
update public.pessoa set visual = '{"card":"x"}' where id = :'bia';
reset role;
select teste.ok((select visual = '{}'::jsonb from public.pessoa where id = :'bia'), 'pessoa: líder do Kids não se dá item visual');
select teste.ok((select ativa from public.pessoa where id = :'adm'), 'pessoa: líder do Kids não desativa o admin');
select teste.ok((select nome <> 'Nome Trocado' from public.pessoa where id = :'alvo'), 'pessoa: líder do Kids não troca nome dos outros');
select teste.entrar('bia@teste');
select teste.ok(not privado.pode_mudar_foto(:'alvo'), 'foto: líder do Kids não troca a foto dos outros');
select teste.ok(privado.pode_mudar_foto(:'bia'), 'foto: cada um troca a própria');

-- Líder do Louvor que não é admin: continua editando, mas não derruba admin
select teste.entrar('novo@teste');
select teste.ok(privado.e_lider_do_louvor() and not privado.e_admin(), 'cenário: novo@teste lidera o Louvor sem ser admin');
set local role authenticated;
update public.pessoa set apelido = 'Cidinha' where id = :'alvo';
select teste.deve_falhar(format('update public.pessoa set visual = ''{"card":"x"}'' where id = %L', :'alvo'),
  'pessoa: nem o líder do Louvor escreve visual direto');
select teste.deve_falhar(format('update public.pessoa set perfil_oculto = true where id = %L', :'alvo'),
  'pessoa: líder do Louvor não mexe na privacidade dos outros');
select teste.deve_falhar(format('update public.pessoa set ativa = false where id = %L', :'adm'),
  'pessoa: líder do Louvor não desativa administrador');
select teste.deve_falhar(format('select public.definir_pessoa_ativa(%L, false)', :'adm'),
  'pessoa: nem pela função');
reset role;
select teste.ok((select apelido = 'Cidinha' from public.pessoa where id = :'alvo'), 'pessoa: líder do Louvor continua editando cadastro');

-- O próprio admin, por update direto, não derruba o último administrador
select teste.entrar('lider@teste');
set local role authenticated;
select teste.deve_falhar(format('update public.pessoa set ativa = false where id = %L', :'adm'),
  'pessoa: último administrador não sai nem por update direto');

-- A privacidade continua funcionando pela função própria
select public.definir_perfil_oculto(true);
reset role;
select teste.ok((select perfil_oculto from public.pessoa where id = :'adm'), 'pessoa: definir_perfil_oculto continua valendo');
rollback;
