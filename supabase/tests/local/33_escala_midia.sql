-- =============================================================================
-- Escala de Mídia: duas funções obrigatórias e isoladas por ministério.
-- Roda depois de todas as migrações, com o cenário-piloto já preparado.
-- =============================================================================
\set ON_ERROR_STOP 1

reset role;
insert into public.ministerio (nome) values ('Mídia') on conflict do nothing;
select id as midia from public.ministerio where nome = 'Mídia' \gset
select id as p_mem from public.pessoa where apelido = 'Mem' \gset
select id as p_avu from public.pessoa where apelido = 'Avu' \gset
select id as p_gabi from public.pessoa where apelido = 'Gabi' \gset
select id as culto_midia from public.culto
where estado = 'ativo' and not tem_louvor
order by data, horario limit 1 \gset
select id as culto_rascunho from public.culto
where estado = 'ativo' and not tem_louvor and id <> :'culto_midia'
order by data, horario limit 1 \gset

-- Admin cadastra a liderança e a equipe de Mídia.
set role authenticated;
select teste.entrar('kaique@teste');
insert into public.membro_ministerio (pessoa_id, ministerio_id, e_lider)
values (:'p_mem', :'midia', true), (:'p_avu', :'midia', false);

-- A liderança de Mídia cria e publica escala em culto sem louvor.
select teste.entrar('membro@teste');
select public.definir_funcoes_midia_culto(:'culto_midia', :'p_mem', :'p_avu', true) as escala_midia \gset
select teste.ok((select estado = 'publicada' from public.escala where id = :'escala_midia'),
  'liderança de Mídia publica a escala');
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'escala publicada tem exatamente duas pessoas');
select teste.ok((select count(distinct funcao_midia) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'as duas pessoas ocupam funções distintas');
select teste.ok((select count(*) = 1 from public.escala_item where escala_id = :'escala_midia' and funcao_midia = 'foto_video'),
  'existe exatamente uma pessoa em Foto e vídeo');
select teste.ok((select count(*) = 1 from public.escala_item where escala_id = :'escala_midia' and funcao_midia = 'redes_sociais'),
  'existe exatamente uma pessoa em Redes sociais');

-- Trocar os dois papéis numa operação única não viola a unicidade diferível.
select public.definir_funcoes_midia_culto(:'culto_midia', :'p_avu', :'p_mem', true);
select teste.ok((select pessoa_id = :'p_avu' from public.escala_item
  where escala_id = :'escala_midia' and funcao_midia = 'foto_video'),
  'a troca simultânea de papéis é persistida corretamente');
select teste.ok((select count(*) = 1 from public.escala_alteracao
  where escala_id = :'escala_midia' and tipo = 'funcao_midia_mudou'),
  'mudança de função gera evento para notificação');

select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, true)',
  :'culto_midia', :'p_mem', :'p_mem'),
  'a mesma pessoa não pode ocupar as duas funções');
select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, true)',
  :'culto_midia', :'p_gabi', :'p_mem'),
  'pessoa que não integra Mídia não pode ser escalada');

-- Membro comum não monta; liderança de Mídia não ganha acesso ao Louvor.
select teste.entrar('avulso@teste');
select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, true)',
  :'culto_midia', :'p_mem', :'p_avu'),
  'integrante que não é líder não monta escala de Mídia');

select teste.entrar('membro@teste');
select id as escala_louvor from public.escala e
join public.ministerio m on m.id = e.ministerio_id
where m.nome = 'Louvor' and e.estado = 'publicada'
order by e.alterada_em desc limit 1 \gset
select id as item_louvor from public.escala_item
where escala_id = :'escala_louvor' limit 1 \gset
select teste.deve_falhar(format(
  'insert into public.escala_item (escala_id, pessoa_id, instrumento_exibido) values (%L, %L, %L)',
  :'escala_louvor', :'p_mem', '{}'),
  'liderança de Mídia não pode incluir pessoas na escala de Louvor');

-- O banco barra papel nulo mesmo que alguém tente ignorar a interface.
select teste.entrar('membro@teste');
select teste.deve_falhar(format(
  'update public.escala_item set funcao_midia = null where escala_id = %L and pessoa_id = %L',
  :'escala_midia', :'p_mem'),
  'integrante de Mídia não pode ficar sem função');

-- Escala publicada não pode perder uma das duas vagas por DML direto.
do $$
begin
  begin
    delete from public.escala_item
    where escala_id = :'escala_midia'::uuid
      and pessoa_id = :'p_mem'::uuid;
    set constraints escala_midia_dois_papeis immediate;
    raise exception 'FALHOU: escala publicada aceitou ficar com uma pessoa';
  exception when check_violation then
    raise notice 'ok: escala publicada não pode perder uma das duas funções';
  end;
end;
$$;
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'a tentativa de remoção inválida foi revertida');

-- A liderança pode salvar um rascunho, mas não publicá-lo com uma vaga vazia.
select public.definir_funcoes_midia_culto(:'culto_rascunho', :'p_mem', :'p_avu', false) as escala_rascunho \gset
delete from public.escala_item
where escala_id = :'escala_rascunho' and funcao_midia = 'redes_sociais';
select teste.deve_falhar(format(
  'update public.escala set estado = %L where id = %L',
  'publicada', :'escala_rascunho'),
  'rascunho incompleto não pode ser publicado');

reset role;
\warn 'TESTES DE ESCALA DE MÍDIA PASSARAM'
