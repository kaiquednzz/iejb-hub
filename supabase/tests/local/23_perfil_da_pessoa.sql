-- =============================================================================
-- Perfil de cada pessoa e "ocultar meu perfil" (D157)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
select pessoa_id as p_g2 from public.conta where login = 'g2@teste' \gset
update public.pessoa set perfil_oculto = false where id in (:'p_g2', :'p_g3');

set role authenticated;
select teste.entrar('g2@teste');
select public.perfil_da_pessoa(:'p_g3') as perfil \gset
reset role;
select teste.ok(not ((:'perfil')::jsonb ->> 'oculto')::boolean, 'D157: perfil aberto por padrão');
select teste.ok(jsonb_array_length((:'perfil')::jsonb -> 'ministerios') >= 1, 'D157: o perfil mostra onde a pessoa serve');
select teste.ok((:'perfil')::jsonb ? 'membro_desde' and (:'perfil')::jsonb ? 'total', 'D157: membro desde e o total (para o nível)');
select teste.ok(not ((:'perfil')::jsonb ? 'contato'), 'D157: o telefone não vai no perfil');

-- O G3 oculta o perfil: os outros veem só nome e foto
set role authenticated;
select teste.entrar('g3@teste');
select public.definir_perfil_oculto(true);
select public.perfil_da_pessoa(:'p_g3') as proprio \gset
select teste.entrar('g2@teste');
select public.perfil_da_pessoa(:'p_g3') as oculto \gset
reset role;
select teste.ok(((:'oculto')::jsonb ->> 'oculto')::boolean and not ((:'oculto')::jsonb ? 'ministerios') and not ((:'oculto')::jsonb ? 'total'),
  'D157: perfil oculto mostra só nome e foto');
select teste.ok(not ((:'proprio')::jsonb ->> 'oculto')::boolean and ((:'proprio')::jsonb ->> 'perfil_oculto')::boolean,
  'D157: a própria pessoa continua vendo o perfil inteiro, sabendo que está oculto');
select teste.ok((select not perfil_oculto from public.pessoa where id = :'p_g2'), 'D157: ocultar mexe só no próprio perfil');

set role authenticated;
select teste.entrar('g3@teste');
select public.definir_perfil_oculto(false);
reset role;
select teste.ok((select not perfil_oculto from public.pessoa where id = :'p_g3'), 'D157: dá para mostrar de novo');

set role authenticated;
select teste.entrar('g2@teste');
select teste.deve_falhar($$select public.perfil_da_pessoa('00000000-0000-0000-0000-000000000000')$$, 'D157: pessoa que não existe');
reset role;
set role anon;
select teste.deve_falhar(format('select public.perfil_da_pessoa(%L)', :'p_g3'), 'D157: sem login não abre perfil');
select teste.deve_falhar($$select public.definir_perfil_oculto(true)$$, 'D157: sem login não oculta nada');
reset role;
