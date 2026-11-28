-- =============================================================================
-- A pessoa muda o próprio nome, apelido e foto (D83)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_cida from public.conta where login = 'so-membro@teste' \gset
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
select nome as nome_g3 from public.pessoa where id = :'p_g3' \gset

set role authenticated;
select teste.entrar('so-membro@teste');
select public.atualizar_meu_nome('  Maria   Aparecida  Souza ', ' Cida ');
reset role;
select teste.ok((select nome = 'Maria Aparecida Souza' and apelido = 'Cida' from public.pessoa where id = :'p_cida'),
  'D83: a pessoa corrige o próprio nome e apelido (espaços arrumados)');
set role authenticated;
select teste.entrar('so-membro@teste');
select public.atualizar_meu_nome('Maria Aparecida Souza', '');
reset role;
select teste.ok((select apelido is null from public.pessoa where id = :'p_cida'), 'D83: apelido em branco volta a usar o nome');
set role authenticated;
select teste.entrar('so-membro@teste');
select teste.deve_falhar($$select public.atualizar_meu_nome('Al')$$, 'D83: nome muito curto');
select teste.deve_falhar(format('select public.atualizar_meu_nome(%L)', repeat('a', 61)), 'D83: nome até 60');
select teste.deve_falhar(format('select public.atualizar_meu_nome(%L, %L)', 'Maria Souza', repeat('a', 21)), 'D83: apelido até 20');
select teste.deve_falhar(format('select public.definir_foto(%L, %L)', :'p_g3', :'p_g3' || '/22222222-2222-2222-2222-222222222222.webp'), 'D83: membro não troca a foto de outro');
select public.definir_foto(:'p_cida', :'p_cida' || '/22222222-2222-2222-2222-222222222222.webp');
reset role;
select teste.ok((select foto like :'p_cida' || '/%' from public.pessoa where id = :'p_cida'), 'D83: membro troca a própria foto');
select teste.ok((select nome = :'nome_g3' from public.pessoa where id = :'p_g3'), 'D83: não mexe no nome de ninguém mais');
set role anon;
select teste.deve_falhar($$select public.atualizar_meu_nome('Fulano de Tal')$$, 'D83: sem login não muda nada');
reset role;
