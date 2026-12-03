-- D167: sair do ranking sem ocultar o perfil e sem perder pontos.
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
select pessoa_id as p_g2 from public.conta where login = 'g2@teste' \gset
update public.pessoa set perfil_oculto = false where id = :'p_g3';
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
values (:'p_g3', 'quiz', 't30', privado.hoje_em_brasilia(), 100, 'teste');

select teste.entrar('g3@teste');
set role authenticated;
select teste.ok(exists (select 1 from public.ranking_do_mes() where eu), 'D167: começa dentro do ranking');
select (public.minhas_conquistas() ->> 'total') as antes \gset
select public.definir_fora_do_ranking(true);
select teste.ok(not exists (select 1 from public.ranking_do_mes() where eu), 'D167: quem escolheu sai do ranking');
select teste.ok((public.minhas_conquistas() ->> 'total') = :'antes', 'D167: os pontos continuam');
select teste.ok(public.perfil_da_pessoa(:'p_g3') ->> 'oculto' = 'false', 'D167: o perfil não fica oculto');
select public.definir_fora_do_ranking(false);
select teste.ok(exists (select 1 from public.ranking_do_mes() where eu), 'D167: pode voltar');
reset role;

-- ninguém decide por outra pessoa, nem o líder do Louvor ou o administrador
select teste.entrar('g2@teste');
set role authenticated;
select teste.deve_falhar(format('do $x$ declare n int; begin update public.pessoa set fora_do_ranking = true where id = %L; get diagnostics n = row_count; if n = 0 then raise exception ''nenhuma linha''; end if; end $x$', :'p_g3'), 'D167: outra pessoa não muda a escolha');
reset role;
select teste.entrar('lider@teste');
set role authenticated;
select teste.deve_falhar(format('update public.pessoa set fora_do_ranking = true where id = %L', :'p_g3'),
  'D167: nem quem edita cadastro muda a escolha de outro');
reset role;
set role anon;
select teste.deve_falhar('select public.definir_fora_do_ranking(true)', 'D167: deslogado não chama');
reset role;
