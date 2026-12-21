-- =============================================================================
-- Travas do administrador e do caixa (D186)
-- =============================================================================
-- Estado depois do 33: lider@teste é o admin; Gabi (g2) é pastor e tesouraria;
-- Lúcia é pastora e vê o caixa; Mem é pastor; segundo@teste é tesouraria.
\set ON_ERROR_STOP 1
reset role;
select id as caixa from public.conta_financeira where ativa order by tipo = 'dinheiro' desc limit 1 \gset
select pessoa_id as p_lider, id as c_lider from public.conta where login = 'lider@teste' \gset
select pessoa_id as p_gui, id as c_gui from public.conta where login = 'g3@teste' \gset
select pessoa_id as p_gabi from public.conta where login = 'g2@teste' \gset
select pessoa_id as p_mem from public.conta where login = 'membro@teste' \gset
select pessoa_id as p_lucia from public.conta where login = 'lucia@teste' \gset
select pessoa_id as p_seg from public.conta where login = 'segundo@teste' \gset

-- Quem recebeu o último aviso de um tipo
create temp view ultimo_aviso as
select distinct on (a.tipo) a.tipo, a.resumo, array(select d.pessoa_id from public.aviso_destinatario d where d.aviso_id = a.id) as para
from public.aviso a order by a.tipo, a.criado_em desc, a.id desc;
grant select on ultimo_aviso to authenticated, anon;
select count(*) as n_cargo from public.aviso where tipo = 'cargo_financeiro' \gset

-- 1. Ninguém dá a si mesmo acesso ao caixa ----------------------------------------
set role authenticated;
select teste.entrar('lider@teste');
select teste.deve_falhar(format('insert into public.cargo_pessoa (pessoa_id, cargo) values (%L, ''tesouraria'')', :'p_lider'),
  'D186: o admin não se dá tesouraria');
select teste.deve_falhar(format('insert into public.cargo_pessoa (pessoa_id, cargo) values (%L, ''ve_financeiro'')', :'p_lider'),
  'D186: o admin não se dá "vê o caixa"');
insert into public.cargo_pessoa (pessoa_id, cargo) values (:'p_lider', 'comunicacao');
reset role;
select teste.ok(exists (select 1 from public.cargo_pessoa where pessoa_id = :'p_lider' and cargo = 'comunicacao'),
  'D186: cargo que não é do caixa o admin pode se dar');
select teste.ok((select count(*) = :n_cargo from public.aviso where tipo = 'cargo_financeiro'),
  'D186: cargo de comunicação não gera aviso de caixa');

-- 2. Dar e tirar cargo financeiro avisa todo mundo que importa ---------------------
set role authenticated;
select teste.entrar('lider@teste');
insert into public.cargo_pessoa (pessoa_id, cargo) values (:'p_gui', 'tesouraria');
reset role;
select teste.ok((select resumo like '%deu o acesso "Tesouraria" para%' from ultimo_aviso where tipo = 'cargo_financeiro'),
  'D186: dar tesouraria gera aviso');
select teste.ok((select para @> array[:'p_gabi', :'p_mem', :'p_lucia', :'p_seg', :'p_gui']::uuid[] from ultimo_aviso where tipo = 'cargo_financeiro'),
  'D186: avisa pastores, quem cuida do caixa e a própria pessoa');
select teste.ok((select not (:'p_lider' = any (para)) from ultimo_aviso where tipo = 'cargo_financeiro'),
  'D186: quem deu o cargo não recebe o próprio aviso');

set role authenticated;
select teste.entrar('lider@teste');
delete from public.cargo_pessoa where pessoa_id = :'p_gui' and cargo = 'tesouraria';
reset role;
select teste.ok((select resumo like '%tirou o acesso "Tesouraria" de%' and :'p_gui' = any (para) from ultimo_aviso where tipo = 'cargo_financeiro'),
  'D186: tirar tesouraria também avisa, inclusive quem perdeu');

-- Migração e painel (sem login) continuam livres
select teste.sair();
insert into public.cargo_pessoa (pessoa_id, cargo) values (:'p_lider', 've_financeiro');
delete from public.cargo_pessoa where pessoa_id = :'p_lider' and cargo in ('ve_financeiro', 'comunicacao');
select teste.ok(true, 'D186: sem login (migração, painel) o cargo pode ser dado');

-- 1. Ninguém dá a si mesmo o título de pastor -------------------------------------
set role authenticated;
select teste.entrar('lider@teste');
select teste.deve_falhar(format('update public.pessoa set titulo = ''pastor'' where id = %L', :'p_lider'),
  'D186: o admin não se faz pastor');
select teste.deve_falhar(format('update public.pessoa set titulo = ''pastora'' where id = %L', :'p_lider'),
  'D186: nem pastora');
update public.pessoa set titulo = 'presbitero' where id = :'p_lider';
update public.pessoa set titulo = 'pastor' where id = :'p_gui';
reset role;
select teste.ok((select titulo = 'presbitero' from public.pessoa where id = :'p_lider'), 'D186: outros títulos o admin pode se dar');
select teste.ok((select titulo = 'pastor' from public.pessoa where id = :'p_gui'), 'D186: o admin faz outra pessoa pastor');
select teste.sair();
update public.pessoa set titulo = 'membro' where id in (:'p_lider', :'p_gui');

-- Quem já é pastor continua podendo editar o próprio cadastro
update public.pessoa set titulo = 'pastor' where id = :'p_lider';
set role authenticated;
select teste.entrar('lider@teste');
update public.pessoa set apelido = 'Líder' where id = :'p_lider';
reset role;
select teste.ok(true, 'D186: pastor que já é pastor edita o próprio cadastro');
select teste.sair();
update public.pessoa set titulo = 'membro' where id = :'p_lider';

-- 3. Senha redefinida avisa a dona da conta e os pastores --------------------------
set role authenticated;
select teste.entrar('lider@teste');
select public.marcar_senha_temporaria(:'c_gui');
reset role;
select teste.ok((select resumo like '%redefiniu a senha de%' from ultimo_aviso where tipo = 'senha_redefinida'),
  'D186: redefinir senha gera aviso');
select teste.ok((select para @> array[:'p_gui', :'p_gabi', :'p_mem', :'p_lucia']::uuid[] and not (:'p_lider' = any (para))
                 from ultimo_aviso where tipo = 'senha_redefinida'),
  'D186: avisa a dona da conta e os pastores, não quem redefiniu');
update public.conta set senha_temporaria = false where id = :'c_gui';

-- 4. Contagem sozinha avisa os pastores --------------------------------------------
set role authenticated;
select teste.entrar('segundo@teste');
select public.contar_sozinha(current_date, null, :'caixa', 1000, 500);
reset role;
select teste.ok((select para @> array[:'p_gabi', :'p_mem', :'p_lucia']::uuid[] and not (:'p_seg' = any (para))
                 from ultimo_aviso where tipo = 'contagem_sem_conferencia'),
  'D186: contagem sozinha avisa os pastores e quem vê o caixa');

-- 5. Testemunha pelo QR ------------------------------------------------------------
set role authenticated;
select teste.entrar('segundo@teste');
select r->>'token' as tok, r->>'contagem' as cid from (select public.pedir_testemunha(current_date, null, :'caixa', 2000, 300) r) x \gset
select teste.ok((public.testemunha_abrir(:'tok') ->> 'situacao') = 'mesma_pessoa',
  'D186: quem contou, logado, não abre o próprio QR');
select teste.ok((public.testemunha_conferir(:'tok', 'Eu mesmo', 2000, 300) ->> 'situacao') = 'mesma_pessoa',
  'D186: nem confere a própria contagem');
reset role;
select teste.ok((select estado = 'aguardando' and tentativas = 0 from public.contagem where id = :'cid'),
  'D186: a tentativa recusada não lança nem gasta tentativa');

set role authenticated;
select teste.entrar('g3@teste');
select teste.ok((public.testemunha_abrir(:'tok') ->> 'situacao') = 'ok', 'D186: outra pessoa logada abre o QR');
select teste.ok((public.testemunha_conferir(:'tok', 'Gui', 2000, 300) ->> 'situacao') = 'bateu', 'D186: outra pessoa logada confere');
reset role;
select teste.ok((select testemunha_pessoa_id = :'p_gui' and testemunha_nome = 'Gui' from public.contagem where id = :'cid'),
  'D186: testemunha logada fica registrada com a conta');

set role authenticated;
select teste.entrar('segundo@teste');
select r->>'token' as tok2, r->>'contagem' as cid2 from (select public.pedir_testemunha(current_date, null, :'caixa', 700, 0) r) x \gset
set role anon;
select teste.sair();
select teste.ok((public.testemunha_conferir(:'tok2', 'Dona Cida', 700, 0) ->> 'situacao') = 'bateu', 'D186: sem login a conferência continua valendo');
reset role;
select teste.ok((select testemunha_pessoa_id is null and testemunha_nome = 'Dona Cida' from public.contagem where id = :'cid2'),
  'D186: sem login fica só o nome');

drop view ultimo_aviso;
\warn 'TESTES DAS TRAVAS DO ADMIN E DO CAIXA PASSARAM'
