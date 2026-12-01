-- =============================================================================
-- Migração: pontos de longo prazo, itens do topo e a pergunta do dia (D161)
-- =============================================================================
-- 1) Ministério vale 10 por mês (era 40) e SOMA com os cultos, que valem 10
--    cada, sempre. Os 40 já creditados viram 10 e os cultos que tinham ficado
--    em 0 ("já conta nos 40") passam a valer 10.
-- 2) Níveis (no app): Centelha 0, Faísca 80, Brasa 250, Chama 600,
--    Fogueira 1.200, Labareda 2.000, Fornalha 3.200, Fogo Consumidor 4.800.
--    Quem serve toda semana, entra todo dia e acerta a pergunta do dia faz uns
--    125 por mês: o topo leva uns 3 anos.
-- 3) A pergunta do dia: uma por dia, vale 1 ponto se acertar; errou, só
--    amanhã. A resposta certa fica no banco (privado) até a pessoa responder;
--    as opções saem embaralhadas por pessoa e por dia. Não repete enquanto
--    houver pergunta que a pessoa ainda não viu.
-- =============================================================================

-- --- 1) Pontos ----------------------------------------------------------------
update public.ponto set pontos = 10 where motivo = 'ministerio' and pontos = 40;
update public.ponto set pontos = 10, descricao = replace(descricao, ' (já conta nos 40 do mês)', '')
where motivo = 'servir' and pontos = 0;

create or replace function privado.apurar_pontos()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoje       date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes        date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
  v_lancamento date := (select dia from privado.pontos_lancamento limit 1);
begin
  -- 1) Os 10 do mês para quem está ativo em algum ministério ativo
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct mm.pessoa_id, 'ministerio', to_char(v_mes, 'YYYY-MM'), v_mes, 10, 'Ativo em ministério neste mês'
  from public.membro_ministerio mm
  join public.ministerio m on m.id = mm.ministerio_id and m.ativo
  where mm.ativo and privado.tem_conta_ativa(mm.pessoa_id)
  on conflict do nothing;

  -- 2) Servir: 10 por culto que já começou (uma vez, mesmo em dois ministérios)
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct on (ei.pessoa_id, c.id) ei.pessoa_id, 'servir', c.id::text, c.data, 10,
         'Serviu no ' || c.nome || ', ' || to_char(c.data, 'DD/MM')
  from public.escala_item ei
  join public.escala e on e.id = ei.escala_id and e.estado = 'publicada'
  join public.culto c on c.id = e.culto_id and c.estado = 'ativo'
  where ei.saiu_em is null
    and ((c.data + c.horario) at time zone 'America/Sao_Paulo') <= now()
    and privado.tem_conta_ativa(ei.pessoa_id)
  on conflict do nothing;

  -- 3) Postar: o primeiro post de cada semana
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select distinct on (m.criado_por, privado.domingo_da_semana(m.criado_em))
         m.criado_por, 'postar', privado.domingo_da_semana(m.criado_em)::text,
         (m.criado_em at time zone 'America/Sao_Paulo')::date, 5, 'Postou no mural'
  from public.mural_publicacao m
  where m.criado_por is not null and privado.tem_conta_ativa(m.criado_por)
  order by m.criado_por, privado.domingo_da_semana(m.criado_em), m.criado_em
  on conflict do nothing;

  -- 4) Semana seguida: semana já fechada, desde o lançamento, com ponto nela e na anterior
  insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
  select s.pessoa_id, 'sequencia', s.domingo::text, s.domingo + 6, 5, 'Semana seguida participando'
  from (select distinct pessoa_id, privado.domingo_do_dia(dia) as domingo
        from public.ponto where motivo <> 'sequencia') s
  join (select distinct pessoa_id, privado.domingo_do_dia(dia) as domingo
        from public.ponto where motivo <> 'sequencia') a
    on a.pessoa_id = s.pessoa_id and a.domingo = s.domingo - 7
  where s.domingo >= privado.domingo_do_dia(v_lancamento)
    and s.domingo < privado.domingo_do_dia(v_hoje)
  on conflict do nothing;
end;
$$;
revoke execute on function privado.apurar_pontos() from public, anon, authenticated;

-- --- 2) Itens: dois níveis novos no topo e mais carteirinhas ------------------
update privado.item_visual set pontos = 2000 where pontos = 2400;
insert into privado.item_visual (id, categoria, pontos) values
  ('pergaminho', 'card', 80), ('eden', 'card', 250), ('tabuas', 'card', 600),
  ('fornalha', 'card', 3200), ('escada', 'card', 3200),
  ('trono', 'card', 4800), ('transfiguracao', 'card', 4800),
  ('safira', 'cor', 3200), ('esmeralda', 'cor', 4800),
  ('mana', 'gota', 3200), ('cristal', 'gota', 4800),
  ('coroa', 'enfeite', 3200), ('coro', 'enfeite', 4800);

-- --- 3) A pergunta do dia -----------------------------------------------------
-- opcoes[1] é sempre a certa; quem vê a pergunta recebe as opções embaralhadas
create table privado.quiz_pergunta (
  id         integer generated always as identity primary key,
  pergunta   text not null,
  opcoes     text[] not null check (cardinality(opcoes) = 4),
  referencia text not null
);

create table public.quiz_resposta (
  pessoa_id   uuid not null references public.pessoa (id) on delete cascade,
  dia         date not null,
  pergunta_id integer not null references privado.quiz_pergunta (id),
  resposta    text not null,
  acertou     boolean not null,
  criado_em   timestamptz not null default now(),
  primary key (pessoa_id, dia)
);
comment on table public.quiz_resposta is 'D161: a pergunta do dia que cada um respondeu. Só responder_quiz escreve.';
alter table public.quiz_resposta enable row level security;
revoke insert, update, delete, truncate on public.quiz_resposta from anon, authenticated;
create policy "quiz_resposta: cada um vê a sua"
on public.quiz_resposta for select to authenticated
using (pessoa_id = privado.minha_pessoa_id());

-- A pergunta de hoje desta pessoa: primeiro as que ela nunca viu (depois as
-- menos vistas), numa ordem própria dela. Fica a mesma o dia todo: só muda
-- quando ela responde, e aí vale a que ficou guardada na resposta.
create function privado.quiz_pergunta_de_hoje(p_pessoa uuid)
returns integer
language sql stable security definer set search_path = ''
as $$
  select q.id from privado.quiz_pergunta q
  order by (select count(*) from public.quiz_resposta r where r.pessoa_id = p_pessoa and r.pergunta_id = q.id),
           md5(p_pessoa::text || ':' || q.id || ':' || privado.hoje_em_brasilia())
  limit 1;
$$;
revoke execute on function privado.quiz_pergunta_de_hoje(uuid) from public, anon, authenticated;

create function public.quiz_do_dia()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_pessoa uuid := privado.minha_pessoa_id();
  v_hoje   date := privado.hoje_em_brasilia();
  v_resp   public.quiz_resposta;
  v_q      privado.quiz_pergunta;
begin
  if v_pessoa is null or not privado.tem_conta_ativa(v_pessoa) then return null; end if;
  select * into v_resp from public.quiz_resposta where pessoa_id = v_pessoa and dia = v_hoje;
  select * into v_q from privado.quiz_pergunta
  where id = coalesce(v_resp.pergunta_id, privado.quiz_pergunta_de_hoje(v_pessoa));
  if v_q.id is null then return null; end if;
  return jsonb_build_object(
    'pergunta', v_q.pergunta,
    'opcoes', (select jsonb_agg(o order by md5(v_pessoa::text || o || v_hoje)) from unnest(v_q.opcoes) o),
    'respondida', v_resp.pessoa_id is not null,
    'resposta', v_resp.resposta,
    'acertou', v_resp.acertou,
    -- a certa e a passagem só depois de responder
    'correta', case when v_resp.pessoa_id is not null then v_q.opcoes[1] end,
    'referencia', case when v_resp.pessoa_id is not null then v_q.referencia end,
    'acertos', (select count(*) from public.quiz_resposta where pessoa_id = v_pessoa and acertou));
end;
$$;
revoke execute on function public.quiz_do_dia() from public, anon;
grant execute on function public.quiz_do_dia() to authenticated;

create function public.responder_quiz(p_resposta text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_pessoa uuid := privado.minha_pessoa_id();
  v_hoje   date := privado.hoje_em_brasilia();
  v_q      privado.quiz_pergunta;
  v_certo  boolean;
begin
  if v_pessoa is null or not privado.tem_conta_ativa(v_pessoa) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  if exists (select 1 from public.quiz_resposta where pessoa_id = v_pessoa and dia = v_hoje) then
    raise exception 'Você já respondeu hoje. Amanhã tem outra!' using errcode = 'P0001';
  end if;
  select * into v_q from privado.quiz_pergunta where id = privado.quiz_pergunta_de_hoje(v_pessoa);
  if v_q.id is null or p_resposta is null or not (p_resposta = any (v_q.opcoes)) then
    raise exception 'Resposta inválida.' using errcode = '22023';
  end if;
  v_certo := p_resposta = v_q.opcoes[1];
  insert into public.quiz_resposta (pessoa_id, dia, pergunta_id, resposta, acertou)
  values (v_pessoa, v_hoje, v_q.id, p_resposta, v_certo);
  if v_certo then
    insert into public.ponto (pessoa_id, motivo, chave, dia, pontos, descricao)
    values (v_pessoa, 'quiz', v_hoje::text, v_hoje, 1, 'Acertou a pergunta do dia')
    on conflict do nothing;
  end if;
  return public.quiz_do_dia();
end;
$$;
revoke execute on function public.responder_quiz(text) from public, anon;
grant execute on function public.responder_quiz(text) to authenticated;

-- As perguntas (a primeira opção é a certa)
insert into privado.quiz_pergunta (pergunta, opcoes, referencia) values
('Quem construiu a arca antes do dilúvio?', array['Noé','Moisés','Abraão','Davi'], 'Gn 6:14'),
('Quantos dias e noites choveu no dilúvio?', array['40','7','12','100'], 'Gn 7:12'),
('Qual é o primeiro livro da Bíblia?', array['Gênesis','Êxodo','Mateus','Salmos'], 'Gn 1:1'),
('Em quantos dias Deus fez a criação, antes de descansar?', array['Seis','Sete','Três','Dez'], 'Gn 1:31 e 2:2'),
('Quem foi o primeiro homem?', array['Adão','Abel','Sete','Enoque'], 'Gn 2:7'),
('Quem matou Abel?', array['Caim','Sete','Lameque','Esaú'], 'Gn 4:8'),
('Quem era o pai de Isaque?', array['Abraão','Jacó','Ló','Labão'], 'Gn 21:3'),
('Qual era o nome da esposa de Abraão?', array['Sara','Rebeca','Raquel','Lia'], 'Gn 17:15'),
('Quantos anos Abraão tinha quando Isaque nasceu?', array['100','75','90','120'], 'Gn 21:5'),
('Quem vendeu o direito de primogenitura por um prato de comida?', array['Esaú','Jacó','Rúben','Ismael'], 'Gn 25:33'),
('Quantos filhos homens Jacó teve?', array['12','10','7','13'], 'Gn 35:22'),
('Qual filho de Jacó ganhou do pai uma túnica especial?', array['José','Benjamim','Judá','Levi'], 'Gn 37:3'),
('Para onde José foi levado depois de vendido pelos irmãos?', array['Egito','Babilônia','Assíria','Nínive'], 'Gn 37:28'),
('Por quantas moedas de prata José foi vendido?', array['20','30','10','50'], 'Gn 37:28'),
('No que se transformou a mulher de Ló quando olhou para trás?', array['Numa estátua de sal','Numa pedra','Em pó','Numa árvore'], 'Gn 19:26'),
('Que nome Deus deu a Jacó depois que ele lutou até o amanhecer?', array['Israel','Abraão','Judá','Efraim'], 'Gn 32:28'),
('Quem interpretou os sonhos do faraó sobre as vacas gordas e magras?', array['José','Daniel','Moisés','Arão'], 'Gn 41:25'),
('Qual foi o sinal da aliança de Deus com Noé?', array['O arco-íris','Uma pomba','Uma estrela','Uma nuvem'], 'Gn 9:13'),
('Em qual rio o bebê Moisés foi colocado num cesto?', array['Nilo','Jordão','Eufrates','Tigre'], 'Êx 2:3'),
('Quem encontrou o bebê Moisés no cesto?', array['A filha do faraó','Miriã','A esposa do faraó','Zípora'], 'Êx 2:5'),
('Qual irmão falava por Moisés diante do faraó?', array['Arão','Josué','Calebe','Hur'], 'Êx 4:14'),
('Quantas pragas Deus mandou sobre o Egito?', array['10','7','12','3'], 'Êx 7 a 12'),
('Qual foi a primeira praga do Egito?', array['A água virou sangue','As rãs','Os gafanhotos','As trevas'], 'Êx 7:20'),
('Qual foi a última praga do Egito?', array['A morte dos primogênitos','As trevas','O granizo','As úlceras'], 'Êx 12:29'),
('Que festa lembra a saída de Israel do Egito?', array['Páscoa','Pentecostes','Tabernáculos','Purim'], 'Êx 12:27'),
('Que alimento Deus mandou do céu para o povo no deserto?', array['Maná','Pão de cevada','Figos','Tâmaras'], 'Êx 16:15'),
('Em qual monte Moisés recebeu as tábuas da Lei?', array['Sinai','Carmelo','Monte das Oliveiras','Nebo'], 'Êx 31:18'),
('Quantos mandamentos Deus escreveu nas tábuas?', array['10','12','7','5'], 'Êx 34:28'),
('O que o povo fez enquanto Moisés estava no monte?', array['Um bezerro de ouro','Uma torre','Um altar de pedra','Uma serpente de bronze'], 'Êx 32:4'),
('Quantos anos Israel andou pelo deserto?', array['40','7','12','70'], 'Nm 14:33'),
('Que animal falou com o profeta Balaão?', array['Uma jumenta','Uma serpente','Um corvo','Um camelo'], 'Nm 22:28'),
('O que Moisés levantou para curar quem foi picado pelas serpentes?', array['Uma serpente de bronze','Um cajado de ouro','A arca','Uma tábua'], 'Nm 21:9'),
('Quem liderou Israel depois de Moisés?', array['Josué','Calebe','Arão','Gideão'], 'Dt 34:9'),
('Qual foi a primeira cidade conquistada em Canaã?', array['Jericó','Ai','Hebrom','Jerusalém'], 'Js 6:20'),
('Quantas voltas deram em Jericó no sétimo dia?', array['7','1','3','12'], 'Js 6:15'),
('Qual mulher de Jericó escondeu os espias de Israel?', array['Raabe','Rute','Débora','Ester'], 'Js 2:1'),
('Que rio Israel atravessou a pé enxuto para entrar em Canaã?', array['Jordão','Nilo','Eufrates','Quebar'], 'Js 3:17'),
('Qual juíza de Israel também era profetisa?', array['Débora','Ana','Jael','Miriã'], 'Jz 4:4'),
('Com quantos homens Gideão venceu os midianitas?', array['300','3.000','12','700'], 'Jz 7:7'),
('A força de Sansão estava ligada a quê?', array['Ao cabelo, nunca cortado','À espada','Ao cinto','À comida'], 'Jz 16:17'),
('Quem traiu Sansão contando o segredo da força dele?', array['Dalila','Jezabel','Mical','Orfa'], 'Jz 16:18'),
('Com o que Sansão derrotou mil homens?', array['Uma queixada de jumento','Uma espada','Uma lança','Uma pedra'], 'Jz 15:15'),
('De qual povo era Rute?', array['Moabita','Filisteia','Egípcia','Amonita'], 'Rt 1:4'),
('Quem era a sogra de Rute?', array['Noemi','Orfa','Ana','Isabel'], 'Rt 1:4'),
('Com quem Rute se casou em Belém?', array['Boaz','Obede','Elimeleque','Quiliom'], 'Rt 4:13'),
('Qual rei de Israel era bisneto de Rute?', array['Davi','Salomão','Saul','Josias'], 'Rt 4:17'),
('Qual mãe orou no templo pedindo um filho e recebeu Samuel?', array['Ana','Penina','Sara','Isabel'], '1Sm 1:20'),
('Com qual sacerdote o menino Samuel servia quando Deus o chamou?', array['Eli','Arão','Zadoque','Abiatar'], '1Sm 3:8'),
('Quem foi o primeiro rei de Israel?', array['Saul','Davi','Salomão','Samuel'], '1Sm 10:1'),
('Quem era o pai de Davi?', array['Jessé','Obede','Boaz','Saul'], '1Sm 16:18'),
('Com o que Davi derrubou o gigante Golias?', array['Uma funda e uma pedra','Uma espada','Uma lança','Um arco'], '1Sm 17:49'),
('Quantas pedras lisas Davi pegou no riacho?', array['5','1','3','7'], '1Sm 17:40'),
('De qual povo era o gigante Golias?', array['Filisteu','Amalequita','Moabita','Egípcio'], '1Sm 17:4'),
('Qual filho de Saul era o melhor amigo de Davi?', array['Jônatas','Absalão','Abner','Mefibosete'], '1Sm 18:1'),
('Que instrumento Davi tocava para acalmar Saul?', array['Harpa','Flauta','Trombeta','Címbalo'], '1Sm 16:23'),
('Qual filho de Davi construiu o templo?', array['Salomão','Absalão','Natã','Roboão'], '1Rs 6:14'),
('O que Salomão pediu a Deus?', array['Sabedoria','Riquezas','Vitória sobre os inimigos','Vida longa'], '1Rs 3:9'),
('Que rainha visitou Salomão para conhecer a sabedoria dele?', array['A rainha de Sabá','Jezabel','Ester','Vasti'], '1Rs 10:1'),
('Qual profeta foi alimentado por corvos?', array['Elias','Eliseu','Jonas','Amós'], '1Rs 17:6'),
('Em qual monte Elias desafiou os profetas de Baal?', array['Carmelo','Sinai','Sião','Hermom'], '1Rs 18:19'),
('Como Elias foi levado ao céu?', array['Num redemoinho, com um carro de fogo','Numa nuvem','Por uma escada','Dormindo'], '2Rs 2:11'),
('Quem pediu porção dobrada do espírito de Elias?', array['Eliseu','Geazi','Jeú','Obadias'], '2Rs 2:9'),
('Qual general sírio foi curado da lepra no rio Jordão?', array['Naamã','Hazael','Ben-Hadade','Rezim'], '2Rs 5:14'),
('Quantas vezes Naamã mergulhou no Jordão?', array['7','3','1','10'], '2Rs 5:14'),
('Qual rainha, esposa de Acabe, perseguiu os profetas?', array['Jezabel','Atalia','Dalila','Vasti'], '1Rs 18:4'),
('Qual rei começou a reinar com 8 anos e reencontrou o livro da Lei?', array['Josias','Ezequias','Uzias','Acaz'], '2Rs 22:1'),
('Quantos anos de vida Deus acrescentou ao rei Ezequias?', array['15','10','5','40'], '2Rs 20:6'),
('Quem liderou a reconstrução dos muros de Jerusalém?', array['Neemias','Esdras','Zorobabel','Ageu'], 'Ne 2:17'),
('Em quantos dias os muros de Jerusalém foram reconstruídos?', array['52','40','7','100'], 'Ne 6:15'),
('Qual rainha arriscou a vida para salvar o seu povo?', array['Ester','Vasti','Rute','Débora'], 'Et 4:16'),
('Quem criou Ester como filha?', array['Mardoqueu, o primo dela','Hamã','O rei Assuero','Neemias'], 'Et 2:7'),
('Quem tramou destruir os judeus no livro de Ester?', array['Hamã','Mardoqueu','Assuero','Sambalate'], 'Et 3:6'),
('Qual homem perdeu tudo e mesmo assim não pecou contra Deus?', array['Jó','Ló','Jonas','Elias'], 'Jó 1:22'),
('Em qual salmo está "O Senhor é o meu pastor, nada me faltará"?', array['23','1','91','150'], 'Sl 23:1'),
('Quem escreveu a maior parte dos Salmos?', array['Davi','Salomão','Moisés','Asafe'], 'Sl 3 a 41'),
('Qual é o livro da Bíblia com mais capítulos?', array['Salmos','Isaías','Gênesis','Jeremias'], 'Salmos (150 capítulos)'),
('Qual é o salmo mais curto?', array['117','23','1','150'], 'Sl 117'),
('Qual é o salmo mais longo?', array['119','150','78','23'], 'Sl 119'),
('Qual salmo termina com "Tudo quanto tem fôlego louve ao Senhor"?', array['150','100','23','1'], 'Sl 150:6'),
('Em qual livro está "O temor do Senhor é o princípio da sabedoria"?', array['Provérbios','Eclesiastes','Cantares','Jó'], 'Pv 9:10'),
('Em qual livro está "Tudo tem o seu tempo determinado"?', array['Eclesiastes','Provérbios','Cantares','Salmos'], 'Ec 3:1'),
('Qual profeta foi engolido por um grande peixe?', array['Jonas','Jeremias','Elias','Naum'], 'Jn 1:17'),
('Para qual cidade Deus mandou Jonas pregar?', array['Nínive','Babilônia','Társis','Jope'], 'Jn 1:2'),
('Quantos dias Jonas ficou dentro do peixe?', array['3','7','1','40'], 'Jn 1:17'),
('Onde Daniel foi jogado por orar a Deus?', array['Na cova dos leões','Numa fornalha','Num poço','Numa prisão'], 'Dn 6:16'),
('Sadraque, Mesaque e quem foram jogados na fornalha?', array['Abednego','Belsazar','Arioque','Aspenaz'], 'Dn 3:23'),
('Qual rei mandou jogar os três jovens na fornalha?', array['Nabucodonosor','Dario','Ciro','Belsazar'], 'Dn 3:20'),
('No banquete de qual rei uma mão escreveu na parede?', array['Belsazar','Nabucodonosor','Dario','Ciro'], 'Dn 5:5'),
('Qual profeta viu um vale de ossos secos voltar à vida?', array['Ezequiel','Isaías','Jeremias','Oseias'], 'Ez 37:1'),
('Qual profeta escreveu "Eis que a virgem conceberá"?', array['Isaías','Jeremias','Miqueias','Malaquias'], 'Is 7:14'),
('Qual profeta anunciou que o Messias nasceria em Belém?', array['Miqueias','Isaías','Ageu','Joel'], 'Mq 5:2'),
('Qual profeta ficou conhecido como "o profeta chorão"?', array['Jeremias','Ezequiel','Jonas','Amós'], 'Jr 9:1'),
('Qual é o último livro do Antigo Testamento?', array['Malaquias','Zacarias','Ageu','Neemias'], 'Ml 1:1'),
('Quantos livros tem a Bíblia?', array['66','73','39','27'], '39 no Antigo e 27 no Novo Testamento'),
('Quantos livros tem o Novo Testamento?', array['27','39','66','22'], 'De Mateus a Apocalipse'),
('Quantos livros tem o Antigo Testamento?', array['39','27','46','66'], 'De Gênesis a Malaquias'),
('De onde Deus falou com Moisés no deserto?', array['De uma sarça em fogo','De uma nuvem','De uma rocha','De uma tenda'], 'Êx 3:2'),
('O que Moisés fez para sair água da rocha em Meribá?', array['Feriu a rocha com a vara','Cavou um poço','Cantou um hino','Ofereceu um cordeiro'], 'Nm 20:11'),
('Quem andou com Deus e foi levado sem passar pela morte?', array['Enoque','Matusalém','Noé','Sete'], 'Gn 5:24'),
('Quem foi o homem que mais viveu na Bíblia?', array['Matusalém','Noé','Adão','Enoque'], 'Gn 5:27'),
('Quantos anos viveu Matusalém?', array['969','930','950','777'], 'Gn 5:27'),
('Onde Deus confundiu a língua dos homens?', array['Na torre de Babel','Em Jericó','Em Sião','Em Siloé'], 'Gn 11:9'),
('Em qual cidade Ló morava antes de ela ser destruída?', array['Sodoma','Nínive','Jericó','Ai'], 'Gn 19:1'),
('Quem lutou com um anjo até o amanhecer?', array['Jacó','Esaú','Isaque','José'], 'Gn 32:24'),
('Qual esposa de Jacó era a mais amada por ele?', array['Raquel','Lia','Bila','Zilpa'], 'Gn 29:30'),
('Quantos anos Jacó combinou trabalhar para se casar com Raquel?', array['7','14','3','20'], 'Gn 29:20'),
('Qual tio enganou Jacó no casamento?', array['Labão','Ló','Naor','Betuel'], 'Gn 29:25'),
('Quem era a mãe de Jacó e Esaú?', array['Rebeca','Sara','Raquel','Lia'], 'Gn 25:21'),
('De qual cidade Abraão saiu com a família?', array['Ur dos caldeus','Nínive','Babilônia','Damasco'], 'Gn 11:31'),
('Qual filho Abraão teve com Agar?', array['Ismael','Isaque','Midiã','Esaú'], 'Gn 16:15'),
('Para qual região Deus mandou Abraão levar Isaque?', array['Moriá','Sinai','Carmelo','Hermom'], 'Gn 22:2'),
('O que Deus providenciou para o sacrifício no lugar de Isaque?', array['Um carneiro','Um bezerro','Uma pomba','Um cabrito'], 'Gn 22:13'),
('Quem foi jogado num poço pelos próprios irmãos?', array['José','Benjamim','Rúben','Davi'], 'Gn 37:24'),
('Qual irmã de Moisés cantou e dançou depois da travessia do mar?', array['Miriã','Zípora','Débora','Ana'], 'Êx 15:20'),
('Com quem Moisés se casou?', array['Zípora','Miriã','Joquebede','Dalila'], 'Êx 2:21'),
('Como se chamava o sogro de Moisés?', array['Jetro','Labão','Arão','Eli'], 'Êx 3:1'),
('O que guiava o povo de Israel durante o dia no deserto?', array['Uma coluna de nuvem','Uma estrela','Um anjo visível','O vento'], 'Êx 13:21'),
('Quantos espias Moisés mandou a Canaã?', array['12','2','7','40'], 'Nm 13:2'),
('Quais dois espias confiaram que Deus daria a terra?', array['Josué e Calebe','Arão e Hur','Eleazar e Itamar','Nadabe e Abiú'], 'Nm 14:6'),
('Quem segurou os braços de Moisés durante a batalha?', array['Arão e Hur','Josué e Calebe','Eleazar e Itamar','Nadabe e Abiú'], 'Êx 17:12'),
('De qual monte Moisés viu a terra prometida antes de morrer?', array['Nebo','Sinai','Carmelo','Tabor'], 'Dt 34:1'),
('Quem orou e o sol parou no meio do céu?', array['Josué','Moisés','Elias','Gideão'], 'Js 10:13'),
('Que sinal Gideão pediu a Deus?', array['Uma lã molhada de orvalho','Fogo do céu','Uma estrela','Um terremoto'], 'Jz 6:37'),
('Qual mulher matou o general Sísera com uma estaca de tenda?', array['Jael','Débora','Dalila','Raabe'], 'Jz 4:21'),
('O que Davi fazia quando foi chamado para ser ungido rei?', array['Cuidava das ovelhas','Lutava no exército','Tocava para o rei','Trabalhava como ferreiro'], '1Sm 16:11'),
('O que Davi cortou de Saul na caverna, poupando a vida dele?', array['A ponta do manto','O cabelo','O cinto','A lança'], '1Sm 24:4'),
('Qual filho de Davi se rebelou e ficou preso pela cabeça numa árvore?', array['Absalão','Amnom','Adonias','Salomão'], '2Sm 18:9'),
('Qual profeta contou a Davi a parábola da ovelhinha?', array['Natã','Gade','Samuel','Elias'], '2Sm 12:1'),
('Quem dançou com todas as forças diante da arca do Senhor?', array['Davi','Saul','Salomão','Samuel'], '2Sm 6:14'),
('Duas mulheres disputavam o quê diante de Salomão?', array['Um bebê','Uma casa','Um campo','Uma ovelha'], '1Rs 3:22'),
('Depois de Salomão, como se chamou o reino do norte?', array['Israel','Judá','Moabe','Edom'], '1Rs 12:20'),
('O que não acabou na casa da viúva de Sarepta?', array['A farinha e o azeite','O pão e o vinho','A água e o mel','O trigo e a cevada'], '1Rs 17:16'),
('Como Deus falou com Elias no monte Horebe?', array['Numa voz mansa e suave','Num terremoto','Num vento forte','No fogo'], '1Rs 19:12'),
('O que Eliseu fez flutuar no rio?', array['Um machado','Uma pedra','Um cajado','Uma panela'], '2Rs 6:6'),
('Qual profeta se casou com Gômer?', array['Oseias','Amós','Joel','Habacuque'], 'Os 1:3'),
('Qual profeta anunciou "Derramarei o meu Espírito sobre toda a carne"?', array['Joel','Isaías','Amós','Ezequiel'], 'Jl 2:28'),
('Qual profeta escreveu "O justo viverá pela sua fé"?', array['Habacuque','Isaías','Amós','Malaquias'], 'Hc 2:4'),
('Em Malaquias, o que Deus pede que tragam à casa do tesouro?', array['Todos os dízimos','As armas','Os ídolos','As pedras'], 'Ml 3:10'),
('Que função Neemias tinha na corte do rei Artaxerxes?', array['Copeiro','Escriba','General','Padeiro'], 'Ne 1:11'),
('Qual rei persa deixou os judeus voltarem a Jerusalém?', array['Ciro','Nabucodonosor','Senaqueribe','Faraó Neco'], 'Ed 1:1'),
('Quantas vezes por dia Daniel orava?', array['3','1','7','2'], 'Dn 6:10'),
('Quem fechou a boca dos leões para proteger Daniel?', array['Um anjo de Deus','O rei Dario','Os guardas','O próprio Daniel'], 'Dn 6:22'),
('O que Daniel e os amigos pediram para comer no lugar da comida do rei?', array['Legumes e água','Carne e vinho','Pão e mel','Frutas e leite'], 'Dn 1:12'),
('Qual profeta viu o Senhor num alto trono, cercado de serafins?', array['Isaías','Jeremias','Amós','Jonas'], 'Is 6:1'),
('Quem respondeu a Deus: "Eis-me aqui, envia-me a mim"?', array['Isaías','Moisés','Jonas','Samuel'], 'Is 6:8'),
('A quem Deus disse: "Antes que te formasses no ventre, eu te conheci"?', array['Jeremias','Isaías','Samuel','Davi'], 'Jr 1:5'),
('Qual profeta foi à casa do oleiro para aprender com o barro?', array['Jeremias','Ezequiel','Amós','Oseias'], 'Jr 18:2'),
('O que ficava guardado dentro da arca da aliança?', array['As tábuas da Lei','A coroa de Davi','A espada de Golias','A funda de Davi'], 'Hb 9:4'),
('Quem tocava as trombetas ao redor de Jericó?', array['Os sacerdotes','Os reis','Os pastores','As crianças'], 'Js 6:4'),
('De qual tribo eram os sacerdotes de Israel?', array['Levi','Judá','Rúben','Efraim'], 'Nm 3:6'),
('Em qual cidade Jesus nasceu?', array['Belém','Nazaré','Jerusalém','Cafarnaum'], 'Mt 2:1'),
('Em qual cidade Jesus cresceu?', array['Nazaré','Belém','Betânia','Jericó'], 'Mt 2:23'),
('Qual anjo anunciou a Maria que ela seria mãe de Jesus?', array['Gabriel','Miguel','Um querubim','Um serafim'], 'Lc 1:26'),
('Quem era o pai de João Batista?', array['Zacarias','José','Simeão','Nicodemos'], 'Lc 1:13'),
('Quem era a mãe de João Batista?', array['Isabel','Ana','Marta','Salomé'], 'Lc 1:13'),
('Quais presentes os magos deram a Jesus?', array['Ouro, incenso e mirra','Prata, perfume e linho','Ouro, prata e bronze','Pão, vinho e azeite'], 'Mt 2:11'),
('Qual rei mandou matar os meninos de Belém?', array['Herodes','Pilatos','César Augusto','Agripa'], 'Mt 2:16'),
('Qual imperador mandou fazer o recenseamento quando Jesus nasceu?', array['César Augusto','Tibério','Nero','Cláudio'], 'Lc 2:1'),
('Onde o bebê Jesus foi deitado ao nascer?', array['Numa manjedoura','Num berço','Num cesto','Numa tenda'], 'Lc 2:7'),
('Quem recebeu dos anjos a notícia do nascimento de Jesus, no campo?', array['Os pastores','Os magos','Os sacerdotes','Os soldados'], 'Lc 2:8'),
('Com quantos anos Jesus conversou com os mestres no templo?', array['12','10','15','30'], 'Lc 2:42'),
('Para onde José fugiu com Maria e o menino Jesus?', array['Egito','Nazaré','Babilônia','Síria'], 'Mt 2:14'),
('Qual era a profissão de José, marido de Maria?', array['Carpinteiro','Pescador','Pastor','Ferreiro'], 'Mt 13:55'),
('Qual homem justo pegou o bebê Jesus no colo no templo?', array['Simeão','Zacarias','Nicodemos','José de Arimateia'], 'Lc 2:28'),
('Qual profetisa idosa viu o bebê Jesus no templo?', array['Ana','Isabel','Débora','Hulda'], 'Lc 2:36'),
('Quem disse "Eis aqui a serva do Senhor"?', array['Maria','Isabel','Ana','Marta'], 'Lc 1:38'),
('Quem batizou Jesus?', array['João Batista','Pedro','Nicodemos','Zacarias'], 'Mt 3:13'),
('O que João Batista comia no deserto?', array['Gafanhotos e mel silvestre','Pão e peixe','Figos e tâmaras','Maná e codornizes'], 'Mt 3:4'),
('Quantos dias Jesus jejuou no deserto?', array['40','7','3','12'], 'Mt 4:2'),
('Qual foi o primeiro milagre de Jesus?', array['Transformar água em vinho','Curar um cego','Multiplicar pães','Andar sobre o mar'], 'Jo 2:11'),
('Em qual cidade Jesus transformou água em vinho?', array['Caná da Galileia','Nazaré','Betânia','Jericó'], 'Jo 2:1'),
('Quantos apóstolos Jesus escolheu?', array['12','70','7','10'], 'Mc 3:14'),
('Qual era a profissão de Pedro antes de seguir Jesus?', array['Pescador','Cobrador de impostos','Carpinteiro','Fazedor de tendas'], 'Mt 4:18'),
('Qual discípulo era cobrador de impostos?', array['Mateus','Tomé','Filipe','Bartolomeu'], 'Mt 9:9'),
('Quem era o irmão de Pedro?', array['André','Tiago','João','Filipe'], 'Mt 4:18'),
('Quais discípulos eram filhos de Zebedeu?', array['Tiago e João','Pedro e André','Filipe e Natanael','Judas e Simão'], 'Mt 4:21'),
('Jesus disse aos pescadores: "Farei de vocês pescadores de..."', array['homens','peixes','almas perdidas','nações'], 'Mt 4:19'),
('Quem traiu Jesus?', array['Judas Iscariotes','Pedro','Tomé','Barrabás'], 'Mt 26:14'),
('Por quantas moedas de prata Judas traiu Jesus?', array['30','20','40','100'], 'Mt 26:15'),
('Quantas vezes Pedro negou Jesus?', array['3','1','7','2'], 'Mt 26:75'),
('Que animal cantou depois que Pedro negou Jesus?', array['Um galo','Um pardal','Uma pomba','Um corvo'], 'Mt 26:74'),
('Qual discípulo duvidou da ressurreição até ver as marcas dos cravos?', array['Tomé','Pedro','Filipe','André'], 'Jo 20:25'),
('Qual governador lavou as mãos no julgamento de Jesus?', array['Pôncio Pilatos','Herodes','Félix','Festo'], 'Mt 27:24'),
('Qual preso foi solto no lugar de Jesus?', array['Barrabás','Lázaro','Malco','Simão'], 'Mt 27:26'),
('Quem foi obrigado a ajudar a carregar a cruz de Jesus?', array['Simão de Cirene','Simão Pedro','José de Arimateia','Nicodemos'], 'Mc 15:21'),
('Como se chamava o lugar onde Jesus foi crucificado?', array['Gólgota','Getsêmani','Betânia','Siloé'], 'Jo 19:17'),
('Em qual jardim Jesus orou antes de ser preso?', array['Getsêmani','Éden','Gólgota','Siloé'], 'Mt 26:36'),
('Quem pediu a Pilatos o corpo de Jesus para sepultar?', array['José de Arimateia','Nicodemos','Pedro','João'], 'Mt 27:58'),
('Quem foi a primeira pessoa a ver Jesus ressuscitado?', array['Maria Madalena','Pedro','Marta','João'], 'Mc 16:9'),
('Em que dia Jesus ressuscitou depois de morrer?', array['No terceiro dia','No sétimo dia','No primeiro dia','No quadragésimo dia'], '1Co 15:4'),
('Por quantos dias Jesus apareceu aos discípulos antes de subir ao céu?', array['40','3','7','50'], 'At 1:3'),
('Qual amigo Jesus ressuscitou depois de quatro dias no túmulo?', array['Lázaro','Jairo','Zaqueu','Bartimeu'], 'Jo 11:39'),
('Quem eram as irmãs de Lázaro?', array['Marta e Maria','Rute e Orfa','Lia e Raquel','Priscila e Lídia'], 'Jo 11:1'),
('Em qual evangelho está o versículo "Jesus chorou"?', array['João','Mateus','Lucas','Marcos'], 'Jo 11:35'),
('Qual homem baixinho subiu numa árvore para ver Jesus?', array['Zaqueu','Nicodemos','Bartimeu','Mateus'], 'Lc 19:4'),
('Qual cego de Jericó gritou "Filho de Davi, tem misericórdia de mim"?', array['Bartimeu','Zaqueu','Lázaro','Malco'], 'Mc 10:47'),
('Qual fariseu foi conversar com Jesus de noite?', array['Nicodemos','Gamaliel','Caifás','Simão'], 'Jo 3:2'),
('Qual é a referência de "Porque Deus amou o mundo de tal maneira..."?', array['João 3:16','Romanos 8:28','Salmos 23:1','Filipenses 4:13'], 'Jo 3:16'),
('Onde Jesus conversou com a mulher samaritana?', array['No poço de Jacó','No templo','Na sinagoga','Na praia'], 'Jo 4:6'),
('Na multiplicação, quantos pães e peixes havia?', array['5 pães e 2 peixes','7 pães e 5 peixes','2 pães e 5 peixes','12 pães e 1 peixe'], 'Jo 6:9'),
('Quantos cestos sobraram na multiplicação dos 5 pães?', array['12','7','5','3'], 'Jo 6:13'),
('Quem tinha os 5 pães e os 2 peixes?', array['Um menino','André','Uma viúva','Um fariseu'], 'Jo 6:9'),
('Quantos homens comeram na multiplicação dos 5 pães?', array['Cerca de 5 mil','Cerca de 4 mil','Cerca de 3 mil','Cerca de 10 mil'], 'Jo 6:10'),
('Qual discípulo andou sobre as águas com Jesus?', array['Pedro','João','Tomé','André'], 'Mt 14:29'),
('Em qual mar Jesus andou sobre as águas?', array['Mar da Galileia','Mar Morto','Mar Vermelho','Mar Mediterrâneo'], 'Jo 6:1 e 6:19'),
('Na parábola do filho pródigo, de quais animais o filho foi cuidar?', array['Porcos','Ovelhas','Camelos','Cabras'], 'Lc 15:15'),
('Na parábola, quem ajudou o homem ferido no caminho?', array['Um samaritano','Um sacerdote','Um levita','Um soldado romano'], 'Lc 10:33'),
('Na parábola da ovelha perdida, quantas ovelhas ficaram?', array['99','9','49','11'], 'Lc 15:4'),
('Na parábola do semeador, onde a semente deu fruto?', array['Na boa terra','No meio dos espinhos','Entre as pedras','À beira do caminho'], 'Mt 13:8'),
('Jesus comparou o Reino dos céus a qual pequena semente?', array['Mostarda','Trigo','Cevada','Gergelim'], 'Mt 13:31'),
('Qual oração Jesus ensinou aos discípulos?', array['O Pai Nosso','O Salmo 23','O cântico de Moisés','As bem-aventuranças'], 'Mt 6:9'),
('Em qual sermão estão as bem-aventuranças?', array['Sermão do Monte','Sermão de Pentecostes','Discurso de Estêvão','Sermão do Mar'], 'Mt 5:1'),
('Complete: "Vós sois o sal da terra e a ... do mundo"', array['luz','esperança','alegria','força'], 'Mt 5:14'),
('Qual é o maior mandamento, segundo Jesus?', array['Amar a Deus de todo o coração','Guardar o sábado','Não matar','Dar o dízimo'], 'Mt 22:37'),
('Quais discípulos estavam com Jesus na transfiguração?', array['Pedro, Tiago e João','Pedro, André e Filipe','João, Tomé e Mateus','Tiago, André e Judas'], 'Mt 17:1'),
('Quem apareceu conversando com Jesus na transfiguração?', array['Moisés e Elias','Abraão e Davi','Isaías e Jeremias','Noé e Enoque'], 'Mt 17:3'),
('Em que Jesus entrou montado em Jerusalém?', array['Num jumentinho','Num cavalo branco','Num camelo','Numa carruagem'], 'Jo 12:14'),
('O povo recebeu Jesus em Jerusalém com ramos de qual árvore?', array['Palmeira','Oliveira','Figueira','Cedro'], 'Jo 12:13'),
('De onde Jesus expulsou os vendedores e cambistas?', array['Do templo','Da sinagoga','Do mercado','Do Getsêmani'], 'Jo 2:15'),
('O que Jesus fez com os discípulos durante a última ceia?', array['Lavou os pés deles','Ungiu a cabeça deles','Deu túnicas novas','Pescou com eles'], 'Jo 13:5'),
('Como se chamava o servo cuja orelha Pedro cortou?', array['Malco','Barrabás','Cornélio','Cleopas'], 'Jo 18:10'),
('Qual discípulo, no caminho de Emaús, conversou com Jesus sem reconhecê-lo?', array['Cleopas','Malco','Estêvão','Matias'], 'Lc 24:18'),
('Quem foi escolhido para o lugar de Judas entre os apóstolos?', array['Matias','Paulo','Barnabé','Silas'], 'At 1:26'),
('No Pentecostes, o que pousou sobre cada um dos discípulos?', array['Línguas como de fogo','Uma pomba','Uma nuvem','Um arco-íris'], 'At 2:3'),
('Quantas pessoas se converteram no dia de Pentecostes?', array['Cerca de 3 mil','Cerca de 5 mil','120','500'], 'At 2:41'),
('Quem foi o primeiro mártir da igreja?', array['Estêvão','Tiago','Pedro','Filipe'], 'At 7:59'),
('Qual era o nome do apóstolo Paulo antes?', array['Saulo','Simão','Silas','Sóstenes'], 'At 13:9'),
('No caminho para qual cidade Saulo encontrou Jesus?', array['Damasco','Jerusalém','Antioquia','Roma'], 'At 9:3'),
('Quem Deus mandou orar por Saulo, que tinha ficado cego?', array['Ananias','Barnabé','Pedro','Filipe'], 'At 9:17'),
('De qual cidade o apóstolo Paulo era?', array['Tarso','Éfeso','Corinto','Filipos'], 'At 21:39'),
('Qual era o ofício de Paulo, além de pregar?', array['Fazedor de tendas','Pescador','Médico','Carpinteiro'], 'At 18:3'),
('Qual autor de um evangelho era médico?', array['Lucas','Marcos','Mateus','João'], 'Cl 4:14'),
('Quem acompanhou Paulo na primeira viagem missionária?', array['Barnabé','Timóteo','Lucas','Tito'], 'At 13:2'),
('Em qual cidade Paulo e Silas cantavam louvores na prisão à meia-noite?', array['Filipos','Roma','Éfeso','Corinto'], 'At 16:25'),
('Qual mulher era vendedora de púrpura e abriu sua casa a Paulo?', array['Lídia','Dorcas','Priscila','Febe'], 'At 16:14'),
('Qual mulher, cheia de boas obras, Pedro ressuscitou em Jope?', array['Tabita','Lídia','Safira','Priscila'], 'At 9:40'),
('Qual casal mentiu sobre a oferta e morreu?', array['Ananias e Safira','Áquila e Priscila','Zacarias e Isabel','Acabe e Jezabel'], 'At 5:1'),
('Qual casal fazia tendas e trabalhava com Paulo?', array['Áquila e Priscila','Ananias e Safira','Zacarias e Isabel','Boaz e Rute'], 'At 18:2'),
('Qual centurião romano recebeu Pedro em casa e creu?', array['Cornélio','Júlio','Cláudio','Lísias'], 'At 10:1'),
('Quem tirou Pedro da prisão durante a noite?', array['Um anjo','Os discípulos','Um terremoto','O carcereiro'], 'At 12:7'),
('Quem batizou o eunuco etíope?', array['Filipe','Pedro','Paulo','Estêvão'], 'At 8:38'),
('Qual jovem dormiu e caiu da janela enquanto Paulo pregava?', array['Êutico','Timóteo','Tito','Onésimo'], 'At 20:9'),
('Em qual ilha Paulo naufragou e foi picado por uma víbora?', array['Malta','Chipre','Creta','Patmos'], 'At 28:1'),
('Em qual ilha João recebeu a revelação do Apocalipse?', array['Patmos','Malta','Creta','Chipre'], 'Ap 1:9'),
('Qual é o último livro da Bíblia?', array['Apocalipse','Judas','Malaquias','Atos'], 'Ap 22:21'),
('Em qual carta está "Tudo posso naquele que me fortalece"?', array['Filipenses','Romanos','Efésios','Gálatas'], 'Fp 4:13'),
('Em qual carta está a lista do fruto do Espírito?', array['Gálatas','Romanos','Colossenses','Tiago'], 'Gl 5:22'),
('Em qual carta Paulo fala da armadura de Deus?', array['Efésios','Romanos','Filipenses','Tito'], 'Ef 6:11'),
('Em qual capítulo está "O amor é paciente, o amor é bondoso"?', array['1 Coríntios 13','Romanos 8','João 3','Salmos 91'], '1Co 13:4'),
('Em qual livro está "A fé é o firme fundamento das coisas que se esperam"?', array['Hebreus','Tiago','Romanos','1 Pedro'], 'Hb 11:1'),
('Em qual livro está "A fé sem obras é morta"?', array['Tiago','Hebreus','Romanos','Gálatas'], 'Tg 2:26'),
('Complete: "O salário do pecado é a morte, mas o dom gratuito de Deus é..."', array['a vida eterna','a paz','a sabedoria','a riqueza'], 'Rm 6:23'),
('Qual carta Paulo escreveu pedindo pelo escravo Onésimo?', array['Filemom','Tito','Colossenses','Judas'], 'Fm 1:10'),
('Qual jovem discípulo de Paulo tinha a mãe Eunice?', array['Timóteo','Tito','Silas','Marcos'], '2Tm 1:5'),
('Como se chamava a avó de Timóteo?', array['Lóide','Eunice','Lídia','Febe'], '2Tm 1:5'),
('Quantas igrejas recebem mensagens no começo do Apocalipse?', array['7','12','3','10'], 'Ap 1:11'),
('Jesus diz "Eu sou o Alfa e o Ômega". O que isso quer dizer?', array['O princípio e o fim','O rei e o servo','O pão e o vinho','A luz e o caminho'], 'Ap 22:13'),
('De que é feita a praça da Nova Jerusalém?', array['Ouro puro','Prata','Mármore','Cedro'], 'Ap 21:21'),
('De que são feitas as portas da Nova Jerusalém?', array['Pérolas','Ouro','Cedro','Bronze'], 'Ap 21:21'),
('Em qual evangelho Jesus diz "Eu sou o pão da vida"?', array['João','Mateus','Marcos','Lucas'], 'Jo 6:35'),
('Complete: "Eu sou o caminho, a verdade e..."', array['a vida','a luz','a porta','o pão'], 'Jo 14:6'),
('Complete: "Eu sou o bom..."', array['pastor','mestre','rei','servo'], 'Jo 10:11'),
('O que Jesus acalmou com uma palavra, no barco?', array['A tempestade','A multidão','Os soldados','O fogo'], 'Mc 4:39'),
('Há quantos anos sofria a mulher que tocou no manto de Jesus?', array['12','18','38','7'], 'Mc 5:25'),
('A filha de qual chefe da sinagoga Jesus ressuscitou?', array['Jairo','Nicodemos','Zaqueu','Cornélio'], 'Mc 5:22'),
('Há quantos anos estava doente o paralítico do tanque de Betesda?', array['38','12','40','18'], 'Jo 5:5'),
('Dos dez leprosos curados, quantos voltaram para agradecer?', array['1','10','9','3'], 'Lc 17:15'),
('Quantas moedinhas a viúva pobre deu no templo?', array['2','1','5','10'], 'Mc 12:42'),
('De qual tribo de Israel Jesus descende?', array['Judá','Levi','Benjamim','Dã'], 'Hb 7:14');
