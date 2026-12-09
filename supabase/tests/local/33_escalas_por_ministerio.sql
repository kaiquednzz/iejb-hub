-- =============================================================================
-- Escalas por ministério (Mídia): isolamento de permissões, cultos sem louvor,
-- visibilidade de rascunho, publicação, notificações e persistência atômica.
-- Dados de base: cenário 02 (Kaique admin, Líder Louvor, Mem e Avu).
-- =============================================================================
\set ON_ERROR_STOP 1

reset role;
insert into public.ministerio (nome) values ('Mídia'), ('Recepção');
select id as recepcao from public.ministerio where nome = 'Recepção' \gset
select id as midia from public.ministerio where nome = 'Mídia' \gset
select id as louvor from public.ministerio where nome = 'Louvor' \gset
select id as p_mem from public.pessoa where apelido = 'Mem' \gset
select id as p_avu from public.pessoa where apelido = 'Avu' \gset
select id as p_gabi from public.pessoa where apelido = 'Gabi' \gset
insert into public.membro_ministerio (pessoa_id, ministerio_id, e_lider)
values (:'p_mem', :'midia', true), (:'p_avu', :'midia', false);

-- Mídia pode receber escala mesmo em culto sem louvor (ex.: EBD).
select id as culto_sem_louvor from public.culto
where estado = 'ativo' and not tem_louvor
order by data limit 1 \gset
select teste.deve_falhar(
  format('insert into public.escala (culto_id, ministerio_id) values (%L, %L)', :'culto_sem_louvor', :'recepcao'),
  'ministério sem escala habilitada não recebe escala');

-- Um culto com louvor sem escala de Mídia, para testar isolamento entre ministérios.
select id as culto_com_louvor from public.culto c
where c.estado = 'ativo' and c.tem_louvor
  and not exists (select 1 from public.escala e where e.culto_id = c.id and e.ministerio_id in (:'midia', :'louvor'))
order by c.data limit 1 \gset

set role authenticated;
select teste.entrar('membro@teste'); -- Mem: líder de Mídia, integrante comum do Louvor.

insert into public.escala (culto_id, ministerio_id)
values (:'culto_sem_louvor', :'midia')
returning id as escala_midia \gset
insert into public.escala_item (escala_id, pessoa_id, instrumento_exibido)
values (:'escala_midia', :'p_avu', '{}');
select teste.ok((select count(*) = 1 from public.escala_item where escala_id = :'escala_midia'),
  'líder de Mídia cria escala em culto sem louvor e inclui integrante ativo');

select teste.deve_falhar(
  format('insert into public.escala_item (escala_id, pessoa_id) values (%L, %L)', :'escala_midia', :'p_avu'),
  'não duplica pessoa na mesma escala');

-- O líder de Mídia não herda permissão sobre o Louvor.
reset role;
insert into public.escala (culto_id, ministerio_id)
values (:'culto_com_louvor', :'louvor')
returning id as escala_louvor \gset
set role authenticated;
select teste.entrar('membro@teste');
select teste.deve_falhar(
  format('insert into public.escala_item (escala_id, pessoa_id) values (%L, %L)', :'escala_louvor', :'p_mem'),
  'líder de Mídia não pode editar escala do Louvor');

select teste.deve_falhar(
  format('select public.definir_pessoas_escala(%L, array[]::uuid[], false)', :'escala_midia'),
  'escala publicada não pode ficar vazia');

-- A função transacional publica e mantém as pessoas selecionadas.
select public.definir_pessoas_escala(:'escala_midia', array[:'p_avu']::uuid[], true);
select teste.ok((select estado = 'publicada' and publicada_em is not null
                 from public.escala where id = :'escala_midia'),
  'publicação registra estado e data');

-- Pessoa fora do ministério provoca rollback integral: a pessoa anterior continua.
select teste.deve_falhar(
  format('select public.definir_pessoas_escala(%L, array[%L,%L]::uuid[], false)',
    :'escala_midia', :'p_avu', :'p_gabi'),
  'a função recusa pessoas que não pertencem ao ministério');
select teste.ok((select count(*) = 1 from public.escala_item
                 where escala_id = :'escala_midia' and pessoa_id = :'p_avu'),
  'falha de validação não deixa exclusão parcial');

-- Cria um rascunho de Mídia: integrante comum não o enxerga.
insert into public.escala (culto_id, ministerio_id)
values (:'culto_com_louvor', :'midia')
returning id as escala_rascunho \gset
select teste.ok((select count(*) = 1 from public.escala where id = :'escala_rascunho'),
  'líder de Mídia vê seu próprio rascunho');
select teste.deve_falhar(
  format('update public.escala set estado = %L where id = %L', 'publicada', :'escala_rascunho'),
  'o banco impede publicar escala vazia');

select teste.entrar('avulso@teste'); -- Avu: integrante de Mídia, não líder.
select teste.ok((select count(*) = 1 from public.escala where id = :'escala_midia'),
  'integrante de Mídia vê escala publicada');
select teste.ok((select count(*) = 0 from public.escala where id = :'escala_rascunho'),
  'integrante de Mídia não vê rascunho');
select teste.ok((select count(*) = 1 from public.escala_item where escala_id = :'escala_midia'),
  'integrante vê os nomes da escala publicada');
select teste.deve_falhar(
  format('insert into public.escala_item (escala_id, pessoa_id) values (%L, %L)', :'escala_midia', :'p_mem'),
  'integrante comum não altera escala publicada');

reset role;
select public.processar_avisos_pendentes(interval '0 seconds');
select teste.ok((
  select count(*) = 1
  from public.aviso_destinatario d
  join public.aviso a on a.id = d.aviso_id
  where a.escala_id = :'escala_midia' and d.pessoa_id = :'p_avu'
), 'publicação da escala de Mídia gera aviso para quem foi escalado');

\warn 'TESTES DE ESCALA POR MINISTÉRIO PASSARAM'
