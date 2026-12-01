-- =============================================================================
-- O administrador dá itens de presente (D159)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
delete from public.ponto where pessoa_id = :'p_g3';
delete from public.item_presente where pessoa_id = :'p_g3';
update public.pessoa set visual = '{}'::jsonb where id = :'p_g3';

-- Quem não é admin não dá nada
set role authenticated;
select teste.entrar('g2@teste');
select teste.deve_falhar(format('select public.presentear_itens(%L, null, true)', :'p_g3'), 'D159: só admin dá presente');
reset role;

-- O admin dá o Ouro (nível Labareda) para quem não tem ponto nenhum
set role authenticated;
select teste.entrar('lider@teste');
select public.presentear_itens(:'p_g3', array['ouro'], true);
select teste.deve_falhar(format('select public.presentear_itens(%L, array[''chapeu''], true)', :'p_g3'), 'D159: item que não existe');
reset role;
select teste.ok(exists (select 1 from public.registro_auditoria where acao = 'item_presenteado' and alvo ->> 'pessoa_id' = :'p_g3'),
  'D159: o presente fica na auditoria');

set role authenticated;
select teste.entrar('g3@teste');
select public.escolher_visual('card', 'ouro');
select teste.deve_falhar($$select public.escolher_visual('cor', 'ametista')$$, 'D159: o que não ganhou continua travado');
select teste.ok((select count(*) from public.item_presente) = 1, 'D159: a pessoa vê só os presentes dela');
reset role;
select teste.ok((select visual ->> 'card' = 'ouro' from public.pessoa where id = :'p_g3'), 'D159: veste o item de presente');

-- Todos de uma vez, e depois tirar todos: o que vestia volta ao padrão
set role authenticated;
select teste.entrar('lider@teste');
select public.presentear_itens(:'p_g3', null, true);
reset role;
select teste.ok((select count(*) from public.item_presente where pessoa_id = :'p_g3') = 24, 'D159: "dar todos" dá os 24');
set role authenticated;
select teste.entrar('lider@teste');
select public.presentear_itens(:'p_g3', null, false);
reset role;
select teste.ok((select count(*) from public.item_presente where pessoa_id = :'p_g3') = 0, 'D159: tirar todos');
select teste.ok((select visual = '{}'::jsonb from public.pessoa where id = :'p_g3'), 'D159: tirou o que vestia, volta ao padrão');

set role anon;
select teste.deve_falhar(format('select public.presentear_itens(%L, null, true)', :'p_g3'), 'D159: sem login não dá nada');
reset role;
