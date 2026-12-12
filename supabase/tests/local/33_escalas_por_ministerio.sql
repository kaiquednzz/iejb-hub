-- =============================================================================
-- Escalas por ministério e papéis fixos de Mídia.
-- Testa RLS, cultos sem louvor, publicação, integridade e notificações.
-- =============================================================================
\set ON_ERROR_STOP 1

reset role;
insert into public.ministerio (nome) values ('Mídia'), ('Recepção') on conflict do nothing;
select id as recepcao from public.ministerio where nome = 'Recepção' \gset
select id as midia from public.ministerio where nome = 'Mídia' \gset
select id as louvor from public.ministerio where nome = 'Louvor' \gset
select id as p_mem from public.pessoa where apelido = 'Mem' \gset
select id as p_avu from public.pessoa where apelido = 'Avu' \gset
select id as p_gabi from public.pessoa where apelido = 'Gabi' \gset
select id as p_gui from public.pessoa where apelido = 'Gui' \gset
select id as culto_midia from public.culto
where estado = 'ativo' and tem_louvor order by data, horario limit 1 \gset
select id as culto_sem_louvor from public.culto
where estado = 'ativo' and not tem_louvor order by data, horario limit 1 \gset
select id as culto_rascunho from public.culto
where estado = 'ativo' and tem_louvor and id <> :'culto_midia'
order by data, horario limit 1 \gset
select id as culto_com_louvor from public.culto c
where c.estado = 'ativo' and c.tem_louvor
  and not exists (select 1 from public.escala e where e.culto_id = c.id and e.ministerio_id = :'louvor')
order by c.data, c.horario limit 1 \gset

-- EBD e outros cultos sem louvor não recebem escala de Mídia nem de Louvor.
select teste.deve_falhar(format(
  'insert into public.escala (culto_id, ministerio_id) values (%L, %L)',
  :'culto_sem_louvor', :'midia'),
  'Mídia continua restrita a cultos marcados com louvor');

-- Um ministério que não foi habilitado não ganha escala por acidente.
select teste.deve_falhar(format(
  'insert into public.escala (culto_id, ministerio_id) values (%L, %L)',
  :'culto_midia', :'recepcao'),
  'Recepção não recebe escala');
select teste.deve_falhar(format(
  'insert into public.escala (culto_id, ministerio_id) values (%L, %L)',
  :'culto_sem_louvor', :'louvor'),
  'Louvor continua restrito a cultos marcados com louvor');

-- Fixture de liderança/equipe criada pelo papel de sistema do teste.
reset role;
insert into public.membro_ministerio (pessoa_id, ministerio_id, e_lider)
values (:'p_mem', :'midia', true), (:'p_avu', :'midia', false), (:'p_gabi', :'midia', false);

-- A liderança de Mídia pode escalar em culto com louvor.
set role authenticated;
select teste.entrar('membro@teste');
select public.definir_funcoes_midia_culto(:'culto_midia', :'p_mem', :'p_avu', true) as escala_midia \gset
select teste.ok((select estado = 'publicada' from public.escala where id = :'escala_midia'),
  'liderança de Mídia publica a escala');
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'escala publicada contém exatamente duas pessoas');
select teste.ok((select count(*) = 1 from public.escala_item
  where escala_id = :'escala_midia' and funcao_midia = 'foto_video'),
  'há exatamente uma pessoa em Foto e vídeo');
select teste.ok((select count(*) = 1 from public.escala_item
  where escala_id = :'escala_midia' and funcao_midia = 'redes_sociais'),
  'há exatamente uma pessoa em Redes sociais');

-- A troca simultânea dos papéis é atômica e registrada para notificação.
select public.definir_funcoes_midia_culto(:'culto_midia', :'p_avu', :'p_mem', true);
select teste.ok((select pessoa_id = :'p_avu' from public.escala_item
  where escala_id = :'escala_midia' and funcao_midia = 'foto_video'),
  'a troca de papéis foi persistida corretamente');
select teste.ok((select count(*) = 2 from public.escala_alteracao
  where escala_id = :'escala_midia' and tipo = 'funcao_midia_mudou'),
  'as duas mudanças de função geram eventos');

select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, true)',
  :'culto_midia', :'p_mem', :'p_mem'),
  'a mesma pessoa não pode ocupar as duas funções');
-- Substituir uma pessoa em escala publicada precisa funcionar na mesma transação.
select public.definir_funcoes_midia_culto(:'culto_midia', :'p_gabi', :'p_mem', true);
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'substituição em escala publicada mantém exatamente duas pessoas');
select teste.ok((select pessoa_id = :'p_gabi' from public.escala_item
  where escala_id = :'escala_midia' and funcao_midia = 'foto_video'),
  'a nova pessoa assume Foto e vídeo sem despublicar a escala');

select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, true)',
  :'culto_midia', :'p_gui', :'p_mem'),
  'pessoa que não integra Mídia não pode ser escalada');
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'falha de validação não deixa exclusão parcial');
select teste.ok((select pessoa_id = :'p_gabi' from public.escala_item
  where escala_id = :'escala_midia' and funcao_midia = 'foto_video'),
  'falha ao escalar pessoa externa preserva a pessoa anterior');

-- Um integrante comum não monta a escala.
select teste.entrar('avulso@teste');
select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, true)',
  :'culto_midia', :'p_mem', :'p_avu'),
  'integrante comum não monta escala de Mídia');

-- Criar uma escala de Louvor independente, para testar isolamento.
reset role;
insert into public.escala (culto_id, ministerio_id)
values (:'culto_com_louvor', :'louvor')
returning id as escala_louvor \gset
set role authenticated;
select teste.entrar('membro@teste');
select teste.deve_falhar(format(
  'insert into public.escala_item (escala_id, pessoa_id, instrumento_exibido) values (%L, %L, %L)',
  :'escala_louvor', :'p_mem', '{}'),
  'liderança de Mídia não pode incluir pessoas na escala de Louvor');

-- A liderança salva rascunho; integrante comum vê publicada, mas não o rascunho.
select public.definir_funcoes_midia_culto(:'culto_rascunho', :'p_mem', :'p_avu', false) as escala_rascunho \gset
select teste.ok((select count(*) = 1 from public.escala where id = :'escala_rascunho'),
  'liderança de Mídia vê seu próprio rascunho');
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_rascunho'),
  'rascunho começa com as duas funções preenchidas');

select teste.entrar('avulso@teste');
select teste.ok((select count(*) = 1 from public.escala where id = :'escala_midia'),
  'integrante de Mídia vê escala publicada');
select teste.ok((select count(*) = 0 from public.escala where id = :'escala_rascunho'),
  'integrante de Mídia não vê rascunho');
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'integrante vê as duas pessoas da escala');
select teste.deve_falhar(format(
  'select public.definir_funcoes_midia_culto(%L, %L, %L, false)',
  :'culto_midia', :'p_mem', :'p_avu'),
  'integrante comum não altera escala publicada');

-- O banco impede remover a função de uma pessoa ou deixar a escala publicada incompleta.
select teste.entrar('membro@teste');
select teste.deve_falhar(format(
  'update public.escala_item set funcao_midia = null where escala_id = %L and pessoa_id = %L',
  :'escala_midia', :'p_mem'),
  'integrante de Mídia não pode ficar sem função');

select set_config('test.escala_midia', :'escala_midia', false);
select set_config('test.p_mem', :'p_mem', false);
do $test$
begin
  begin
    update public.escala_item
    set funcao_midia = 'foto_video'
    where escala_id = current_setting('test.escala_midia')::uuid
      and funcao_midia = 'redes_sociais';
    set constraints escala_item_escala_funcao_midia_key immediate;
    raise exception 'FALHOU: duas pessoas ocuparam a mesma função';
  exception when unique_violation then
    raise notice 'ok: a chave única impede duas pessoas na mesma função';
  end;
end;
$test$;
do $test$
begin
  begin
    delete from public.escala_item
    where escala_id = current_setting('test.escala_midia')::uuid
      and pessoa_id = current_setting('test.p_mem')::uuid;
    set constraints escala_midia_dois_papeis immediate;
    raise exception 'FALHOU: escala publicada aceitou ficar com uma pessoa';
  exception when check_violation then
    raise notice 'ok: escala publicada não pode perder uma das duas funções';
  end;
end;
$test$;
select teste.ok((select count(*) = 2 from public.escala_item where escala_id = :'escala_midia'),
  'tentativa de remoção inválida foi revertida');

-- Mesmo a edição direta de um rascunho não permite publicar com uma vaga vazia.
delete from public.escala_item
where escala_id = :'escala_rascunho' and funcao_midia = 'redes_sociais';
select teste.deve_falhar(format(
  'update public.escala set estado = %L where id = %L',
  'publicada', :'escala_rascunho'),
  'rascunho incompleto não pode ser publicado');

reset role;
select public.processar_avisos_pendentes(interval '0 seconds');
select teste.ok((
  select count(*) = 1
  from public.aviso_destinatario d
  join public.aviso a on a.id = d.aviso_id
  where a.escala_id = :'escala_midia' and d.pessoa_id = :'p_avu'
), 'publicação e mudanças geram aviso para integrante escalado');



-- =============================================================================
-- D177: o que a Mídia deixou para trás no resto do banco
-- =============================================================================
reset role;
select teste.ok((select count(*) = 3 from pg_policies where tablename = 'escala_item' and cmd <> 'SELECT'),
  'D177: escala_item fica com uma policy por ação (sem as antigas duplicadas)');
select teste.ok(not exists (select 1 from pg_proc where proname = 'definir_pessoas_escala'),
  'D177: a RPC genérica que o app não usa saiu');

-- O aviso diz de qual ministério é a escala
select teste.ok((
  select bool_and(a.resumo like '%· Mídia%')
  from public.aviso a where a.escala_id = :'escala_midia'
), 'D177: aviso da Mídia diz que é da Mídia');
select teste.ok((select privado.descrever_culto(:'escala_louvor') not like '%·%'),
  'D177: aviso do Louvor continua sem sufixo');

-- O push sabe o ministério (título e destino no enviar-push)
insert into public.dispositivo_push (conta_id, endpoint, chave_p256dh, chave_auth)
select c.id, 'https://push.teste/midia', 'p', 'a' from public.conta c where c.pessoa_id = :'p_avu';
select teste.ok((select bool_and(ministerio = case when escala_id = :'escala_midia' then 'Mídia' else 'Louvor' end)
  from public.reservar_pushes(100000) where endpoint = 'https://push.teste/midia'),
  'D177: a fila de push devolve o ministério da escala');

-- Agenda (.ics): a linha da Mídia vem com o ministério e a função
insert into public.culto (nome, data, horario, tem_louvor)
values ('Culto D177', (now() at time zone 'America/Sao_Paulo')::date + 10, '19:00', true)
returning id as culto_futuro \gset
set role authenticated;
select teste.entrar('membro@teste');
select public.definir_funcoes_midia_culto(:'culto_futuro', :'p_gabi', :'p_mem', true);
reset role;
insert into public.agenda_link (pessoa_id, token) values (:'p_gabi', repeat('d', 64))
  on conflict (pessoa_id) do update set token = excluded.token;
select teste.ok((select count(*) = 1 from public.agenda_do_link(repeat('d', 64))
  where ministerio = 'Mídia' and funcao_midia is not null),
  'D177: a agenda da pessoa da Mídia traz o ministério e a função');

-- Lembrete de ensaio só para o Louvor
select c.data - 3 as tres_dias_antes from public.culto c
join public.escala e on e.culto_id = c.id where e.id = :'escala_midia' \gset
select privado.lembrar_ensaio(:'tres_dias_antes');
select teste.ok(not exists (select 1 from public.aviso where tipo = 'lembrete_ensaio' and escala_id = :'escala_midia'),
  'D177: a Mídia não recebe "Bora ensaiar"');

-- A Mídia não muda de nome (as regras dependem dele); pode sair da lista
select teste.deve_falhar(format(
  'update public.ministerio set nome = %L where id = %L', 'Comunicação', :'midia'),
  'D177: a Mídia não muda de nome');

-- Repertório é só do Louvor
select id as musica from public.musica limit 1 \gset
set role authenticated;
select teste.entrar('membro@teste');
select teste.deve_falhar(format(
  'insert into public.repertorio_item (culto_id, ministerio_id, musica_id, posicao) values (%L, %L, %L, 1)',
  :'culto_midia', :'midia', :'musica'),
  'D177: líder da Mídia não grava repertório pela Mídia');
reset role;

\warn 'TESTES DE ESCALAS POR MINISTÉRIO E MÍDIA PASSARAM'
