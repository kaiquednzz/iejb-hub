-- D166: nas leituras a semana seguida olha só as últimas 6 semanas; a rodada
-- completa (agendamento da madrugada) continua creditando o que for antigo.
reset role;
select pessoa_id as p_g3 from public.conta where login = 'g3@teste' \gset
update privado.pontos_lancamento set dia = privado.hoje_em_brasilia() - 365;
delete from public.ponto where pessoa_id = :'p_g3';
select privado.domingo_do_dia(privado.hoje_em_brasilia()) as dom \gset

-- pares de semanas seguidas: um recente, um na beirada da janela e um antigo
insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
select :'p_g3', 'acesso', 't29-' || s, :'dom'::date - 7 * s, 1, 'teste'
from unnest(array[1, 2, 6, 7, 20, 21]) s;

select privado.apurar_pontos();
select teste.ok(exists (select 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'sequencia'
  and chave = (:'dom'::date - 7)::text), 'D166: semana seguida recente entra na leitura');
select teste.ok(exists (select 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'sequencia'
  and chave = (:'dom'::date - 42)::text), 'D166: a 6ª semana atrás ainda entra, olhando a anterior');
select teste.ok(not exists (select 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'sequencia'
  and chave = (:'dom'::date - 140)::text), 'D166: a leitura não relê semana antiga');

select privado.apurar_pontos(true);
select teste.ok(exists (select 1 from public.ponto where pessoa_id = :'p_g3' and motivo = 'sequencia'
  and chave = (:'dom'::date - 140)::text), 'D166: a rodada completa credita a semana antiga');

select count(*) as antes from public.ponto \gset
select privado.apurar_pontos(true);
select teste.ok((select count(*) from public.ponto) = :antes, 'D166: rodar de novo não duplica nada');

select teste.entrar('g3@teste');
set role authenticated;
select teste.deve_falhar('select privado.apurar_pontos(true)', 'D166: usuário logado não chama a apuração');
reset role;
