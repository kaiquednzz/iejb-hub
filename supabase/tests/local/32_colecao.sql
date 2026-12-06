-- =============================================================================
-- A coleção de selos e carteirinhas (D174)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
select pessoa_id as p_g2 from public.conta where login = 'g2@teste' \gset
delete from public.ponto where pessoa_id in (:'p_g3', :'p_g2');
delete from public.colecao_presente;
update public.pessoa set visual = '{}'::jsonb, perfil_oculto = false where id in (:'p_g3', :'p_g2');

select teste.ok(not exists (select 1 from information_schema.tables where table_name in ('item_visual', 'item_presente')),
  'D174: os itens antigos saíram');

-- g3: 12 cultos servidos, 30 acertos seguidos, entrou em 5 semanas seguidas
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
select :'p_g3', 'servir', 'teste-' || i, current_date - i, 10, 'teste' from generate_series(1, 12) i;
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
select :'p_g3', 'quiz', (current_date - i)::text, current_date - i, 1, 'teste' from generate_series(0, 29) i;
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
select :'p_g3', 'acesso', (current_date - i * 7)::text, current_date - i * 7, 1, 'teste' from generate_series(0, 4) i;

set role authenticated;
select teste.entrar('g3@teste');
select public.colecao_da_pessoa() as c \gset
reset role;
select teste.ok((select (s ->> 'fase')::int = 2 and (s ->> 'valor')::int = 12
                 from jsonb_array_elements(:'c'::jsonb -> 'selos') s where s ->> 'id' = 'servir'), 'D174: 12 cultos = Servir em Brasa');
select teste.ok((select (s ->> 'fase')::int = 1 from jsonb_array_elements(:'c'::jsonb -> 'selos') s where s ->> 'id' = 'palavra'),
  'D174: 30 acertos = Palavra em Faísca');
select teste.ok((select (s ->> 'fase')::int = 1 and (s ->> 'valor')::int = 5
                 from jsonb_array_elements(:'c'::jsonb -> 'selos') s where s ->> 'id' = 'constancia'), 'D174: 5 semanas seguidas = Constância em Faísca');
select teste.ok((select (s ->> 'fase')::int = 0 from jsonb_array_elements(:'c'::jsonb -> 'selos') s where s ->> 'id' = 'mural'),
  'D174: quem não postou não tem Mural');
select teste.ok(exists (select 1 from jsonb_array_elements(:'c'::jsonb -> 'secretos') s where s ->> 'id' = 'trinta-dias'),
  'D174: 30 dias seguidos acertando libera o secreto');
select teste.ok(exists (select 1 from jsonb_array_elements(:'c'::jsonb -> 'secretos') s
                        where (s ->> 'n')::int = 1 and not (s ->> 'tem')::boolean and not s ? 'id'),
  'D174: o secreto que a pessoa não tem não diz o nome');
select teste.ok(exists (select 1 from jsonb_array_elements(:'c'::jsonb -> 'anos') a
                        where a ->> 'id' = 'ano-' || extract(year from current_date - 1)::int), 'D174: serviu no ano, ganha o selo do ano');
select teste.ok(:'c'::jsonb -> 'cards' = '["iejb"]'::jsonb, 'D174: sem Fogo, só a carteirinha da IEJB');
select teste.ok(not (:'c'::jsonb ->> 'fundador_aberto')::boolean, 'D174: Fundador fechado até ter data de corte');

-- Escolher carteirinha e destaques
set role authenticated;
select teste.entrar('g3@teste');
select teste.deve_falhar($$select public.escolher_colecao('altar', '{}')$$, 'D174: carteirinha que não tem fica travada');
select teste.deve_falhar($$select public.escolher_colecao('iejb', '{mural}')$$, 'D174: não destaca selo que não tem');
select teste.deve_falhar($$select public.escolher_colecao('iejb', '{servir,servir}')$$, 'D174: destaque repetido');
select public.escolher_colecao('iejb', '{servir,trinta-dias}');
reset role;
select teste.ok((select visual = '{"card":"iejb","destaque":["servir","trinta-dias"]}'::jsonb from public.pessoa where id = :'p_g3'),
  'D174: a escolha fica na pessoa');

-- Outra pessoa vê as fases, não os números
set role authenticated;
select teste.entrar('g2@teste');
select teste.ok((select s -> 'valor' = 'null'::jsonb from jsonb_array_elements(public.colecao_da_pessoa(:'p_g3') -> 'selos') s
                 where s ->> 'id' = 'servir'), 'D174: o progresso é só da própria pessoa');
select teste.deve_falhar(format('select public.presentear_colecao(%L, %L, 4::smallint, true)', :'p_g3', 'servir'), 'D174: só admin dá presente');
reset role;

-- O admin dá Servir em Fogo: libera a Altar e conta em "quantos têm"
set role authenticated;
select teste.entrar('lider@teste');
select public.presentear_colecao(:'p_g3', 'servir', 4::smallint, true);
select teste.deve_falhar(format('select public.presentear_colecao(%L, %L, 1::smallint, true)', :'p_g3', 'chapeu'), 'D174: selo que não existe');
select teste.deve_falhar(format('select public.presentear_colecao(%L, %L, 1::smallint, true)', :'p_g3', 'card:xadrez'), 'D174: carteirinha que não existe');
select teste.deve_falhar(format('select public.presentear_colecao(%L, %L, 5::smallint, true)', :'p_g3', 'palavra'), 'D174: fase vai até 4');
select public.colecao_da_pessoa(:'p_g3') as c \gset
reset role;
select teste.ok(:'c'::jsonb -> 'cards' ? 'altar', 'D174: Servir em Fogo libera a Altar');
select teste.ok((select (s ->> 'presente')::boolean and (s ->> 'fase')::int = 4
                 from jsonb_array_elements(:'c'::jsonb -> 'selos') s where s ->> 'id' = 'servir'), 'D174: o presente aparece com a fase dada');
select teste.ok((:'c'::jsonb -> 'quantos' ->> 'servir:4')::int >= 1, 'D174: o presente conta em quantos têm');
select teste.ok(exists (select 1 from jsonb_array_elements(:'c'::jsonb -> 'quem' -> 'servir') q where q ->> 'id' = :'p_g3'),
  'D174: quem tem Fogo aparece nos rostos');
select teste.ok(exists (select 1 from public.registro_auditoria where acao = 'colecao_presenteada' and alvo ->> 'pessoa_id' = :'p_g3'),
  'D174: o presente fica na auditoria');

set role authenticated;
select teste.entrar('g3@teste');
select public.escolher_colecao('altar', '{servir}');
reset role;

-- Tirar o presente desfaz a carteirinha, mas mantém o destaque que ela ainda tem
set role authenticated;
select teste.entrar('lider@teste');
select public.presentear_colecao(:'p_g3', 'servir', null, false);
reset role;
select teste.ok((select visual = '{"card":"iejb","destaque":["servir"]}'::jsonb from public.pessoa where id = :'p_g3'),
  'D174: sem o presente, volta para a carteirinha da IEJB');

-- Carteirinha e selo do ano de presente
set role authenticated;
select teste.entrar('lider@teste');
select public.presentear_colecao(:'p_g2', 'card:fundador', null, true);
select public.presentear_colecao(:'p_g2', 'ano-2025', null, true);
reset role;
set role authenticated;
select teste.entrar('g2@teste');
select public.escolher_colecao('fundador', '{ano-2025}');
reset role;
select teste.ok((select visual ->> 'card' = 'fundador' from public.pessoa where id = :'p_g2'), 'D174: veste a carteirinha de presente');

-- O selo mais alto, para o mural
set role authenticated;
select teste.entrar('g2@teste');
select teste.ok((select selo = 'trinta-dias' from public.selo_mais_alto(array[:'p_g3'::uuid])), 'D174: secreto vale mais que Brasa');
reset role;

-- Fundador: com a data de corte, quem criou a conta até ela ganha, e vira o mais alto
update privado.colecao_config set fundador_ate = current_date + 1;
set role authenticated;
select teste.entrar('g2@teste');
select teste.ok((select selo = 'fundador' from public.selo_mais_alto(array[:'p_g3'::uuid])), 'D174: Fundador é o mais alto');
select teste.ok(public.colecao_da_pessoa(:'p_g3') -> 'cards' ? 'fundador', 'D174: Fundador libera a carteirinha');
reset role;
update privado.colecao_config set fundador_ate = null;

-- Perfil oculto continua oculto
update public.pessoa set perfil_oculto = true where id = :'p_g3';
set role authenticated;
select teste.entrar('g2@teste');
select teste.ok((public.colecao_da_pessoa(:'p_g3') ->> 'oculto')::boolean, 'D174: perfil oculto não mostra a coleção');
select teste.ok(not exists (select 1 from public.selo_mais_alto(array[:'p_g3'::uuid])), 'D174: nem o selo no mural');
reset role;
update public.pessoa set perfil_oculto = false where id = :'p_g3';

set role anon;
select teste.deve_falhar('select public.colecao_da_pessoa()', 'D174: sem login não há coleção');
reset role;
delete from public.ponto where pessoa_id = :'p_g3';
delete from public.colecao_presente;
