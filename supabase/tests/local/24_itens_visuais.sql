-- =============================================================================
-- Os 12 itens que se desbloqueiam com os pontos (D158)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
select pessoa_id as p_g2 from public.conta where login = 'g2@teste' \gset
delete from public.ponto where pessoa_id = :'p_g3';
update public.pessoa set visual = '{}'::jsonb, perfil_oculto = false where id = :'p_g3';

select teste.ok((select count(*) from privado.item_visual) = 37
  and (select bool_and(n = 8) from (select count(*) n from privado.item_visual where categoria <> 'card' group by categoria) x),
  'D161: 37 itens, 8 de cor, gota e enfeite');

-- Sem pontos: nada desbloqueado
set role authenticated;
select teste.entrar('g3@teste');
select teste.deve_falhar($$select public.escolher_visual('cor', 'oliveira')$$, 'D158: não veste o que não desbloqueou');
select teste.deve_falhar($$select public.escolher_visual('cor', 'noite')$$, 'D158: item de outra categoria');
select teste.deve_falhar($$select public.escolher_visual('chapeu', null)$$, 'D158: categoria que não existe');
reset role;

-- Chega na Faísca (80): libera os itens do nível 2, não os de cima
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
values (:'p_g3', 'ministerio', 'teste-24', current_date, 40, 't'), (:'p_g3', 'ministerio', 'teste-24b', current_date, 40, 't');
set role authenticated;
select teste.entrar('g3@teste');
select public.escolher_visual('cor', 'oliveira');
select public.escolher_visual('card', 'vitral');
select teste.deve_falhar($$select public.escolher_visual('cor', 'ceu')$$, 'D158: Céu só na Brasa (250)');
reset role;
select teste.ok((select visual = '{"cor": "oliveira", "card": "vitral"}'::jsonb from public.pessoa where id = :'p_g3'), 'D158: a escolha fica na pessoa');

-- Voltar ao padrão
set role authenticated;
select teste.entrar('g3@teste');
select public.escolher_visual('cor', null);
reset role;
select teste.ok((select visual = '{"card": "vitral"}'::jsonb from public.pessoa where id = :'p_g3'), 'D158: null volta ao padrão');

-- O outro vê a carteirinha e a cor no perfil
set role authenticated;
select teste.entrar('g2@teste');
select public.perfil_da_pessoa(:'p_g3') as perfil \gset
reset role;
select teste.ok((:'perfil')::jsonb -> 'visual' ->> 'card' = 'vitral', 'D158: o perfil mostra a carteirinha escolhida');
select teste.ok((select visual = '{}'::jsonb from public.pessoa where id = :'p_g2'), 'D158: escolher mexe só na própria pessoa');

set role anon;
select teste.deve_falhar($$select public.escolher_visual('cor', null)$$, 'D158: sem login não escolhe');
reset role;
delete from public.ponto where pessoa_id = :'p_g3';
update public.pessoa set visual = '{}'::jsonb where id = :'p_g3';
