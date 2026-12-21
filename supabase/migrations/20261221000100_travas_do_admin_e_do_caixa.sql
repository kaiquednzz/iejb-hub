-- =============================================================================
-- Travas do administrador e do caixa (D186)
-- =============================================================================
-- A auditoria de 21/12/2026 achou que o administrador consegue, pelo banco,
-- fazer o que o README diz que ele não faz: dar a si mesmo o cargo de
-- tesouraria, virar "pastor" (e receber pedidos de oração) e entrar na conta
-- de outra pessoa redefinindo a senha dela. A regra decidida com o Kaique:
--
--   1. Ninguém dá a si mesmo cargo financeiro (tesouraria, ve_financeiro) nem
--      título pastoral. Se o admin precisar de um deles, outro admin dá.
--   2. Ganhar ou perder cargo financeiro avisa na hora os pastores, quem já
--      cuida do caixa e a própria pessoa. Transparência em vez de aprovação:
--      numa igreja pequena, esperar alguém aprovar trava a tesouraria.
--   3. Redefinir senha continua livre para o admin (o Hub não manda e-mail,
--      RN-10), mas avisa a dona da conta e os pastores.
--   4. A contagem feita por uma pessoa só avisa também os pastores (antes só
--      quem tinha ve_financeiro, e em produção ninguém tinha).
--   5. A conferência por QR continua sem login. Mas o celular logado na conta
--      de quem contou não confere a própria contagem, e quando a testemunha
--      está logada, a conta dela fica registrada junto do nome.
-- =============================================================================

-- Tipos novos de aviso ---------------------------------------------------------
alter table public.aviso drop constraint aviso_tipo_check;
alter table public.aviso add constraint aviso_tipo_check check (tipo in (
  'escala_alterada', 'repertorio_alterado', 'culto_cancelado',
  'solicitacao_nova', 'solicitacao_decidida', 'presenca_alterada',
  'contagem_para_conferir', 'contagem_decidida', 'contagem_sem_conferencia',
  'mural_publicacao',
  'oracao_pedido', 'oracao_orada', 'aniversario', 'lembrete_ensaio', 'acesso_pedido',
  'cargo_financeiro', 'senha_redefinida'));

-- Pastores e pastoras com conta ativa (quem recebe os avisos de controle)
create function privado.pastores_ativos()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(p.id), '{}')
  from public.pessoa p
  join public.conta c on c.pessoa_id = p.id and c.estado = 'ativa'
  where p.ativa and p.titulo in ('pastor', 'pastora');
$$;
revoke execute on function privado.pastores_ativos() from public, anon, authenticated;

-- O texto dos avisos usa privado.nome_curto (migração dos avisos)

-- 1. Cargo financeiro: ninguém dá a si mesmo ------------------------------------
create function privado.cargo_nao_e_para_si()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Migração, agendador e chave de serviço não têm "si mesmo". (Não dá para
  -- usar e_sistema() aqui: dentro de security definer o current_user é o dono.)
  if auth.uid() is null then
    return new;
  end if;
  if new.cargo in ('tesouraria', 've_financeiro') and new.pessoa_id = privado.minha_pessoa_id() then
    raise exception 'Ninguém dá a si mesmo acesso ao caixa. Peça para outro administrador.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function privado.cargo_nao_e_para_si() from public, anon, authenticated;

create trigger cargo_nao_e_para_si
before insert on public.cargo_pessoa
for each row execute function privado.cargo_nao_e_para_si();

-- 2. Cargo financeiro: todo mundo que importa fica sabendo -----------------------
create function privado.avisar_cargo_financeiro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_linha public.cargo_pessoa := case when tg_op = 'INSERT' then new else old end;
  v_quem text := coalesce(privado.nome_curto(privado.minha_pessoa_id()), 'O sistema');
  v_alvo text := privado.nome_curto(v_linha.pessoa_id);
  v_cargo text := case v_linha.cargo when 'tesouraria' then 'Tesouraria' else 'Vê o caixa' end;
  v_pessoas uuid[];
begin
  if v_linha.cargo not in ('tesouraria', 've_financeiro') then
    return null;
  end if;

  -- Pastores + quem cuida do caixa + a própria pessoa, menos quem fez
  select array(
    select x from (
      select unnest(privado.pastores_ativos()) as x
      union select cp.pessoa_id from public.cargo_pessoa cp where cp.cargo in ('tesouraria', 've_financeiro')
      union select v_linha.pessoa_id
    ) t
    where x is distinct from privado.minha_pessoa_id()
  ) into v_pessoas;

  perform privado.criar_aviso('cargo_financeiro', null, null,
    case when tg_op = 'INSERT'
      then format('%s deu o acesso "%s" para %s.', v_quem, v_cargo, v_alvo)
      else format('%s tirou o acesso "%s" de %s.', v_quem, v_cargo, v_alvo) end,
    v_pessoas);
  return null;
end;
$$;
revoke execute on function privado.avisar_cargo_financeiro() from public, anon, authenticated;

create trigger avisar_cargo_financeiro
after insert or delete on public.cargo_pessoa
for each row execute function privado.avisar_cargo_financeiro();

-- 1. Título pastoral: ninguém dá a si mesmo -------------------------------------
-- Mesma função da migração do cadastro da igreja, com a trava nova no começo.
create or replace function privado.so_admin_muda_titulo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Pastor recebe pedidos de oração: o título não pode ser auto-atribuído (D186)
  if auth.uid() is not null
     and new.id = privado.minha_pessoa_id()
     and new.titulo in ('pastor', 'pastora')
     and (tg_op = 'INSERT' or old.titulo not in ('pastor', 'pastora')) then
    raise exception 'Ninguém dá a si mesmo o título de pastor. Peça para outro administrador.'
      using errcode = '42501';
  end if;

  -- Sem login (migração, agendador, chave de serviço) passa; pelo app, só o admin
  if auth.uid() is null or privado.e_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' and (new.titulo <> 'membro' or new.email_convite is not null) then
    raise exception 'Só o administrador define o título e o e-mail de convite.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and (new.titulo is distinct from old.titulo or new.email_convite is distinct from old.email_convite) then
    raise exception 'Só o administrador define o título e o e-mail de convite.' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- 3. Senha redefinida pelo admin: a dona da conta e os pastores ficam sabendo ---
create or replace function public.marcar_senha_temporaria(p_conta uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pessoa uuid;
begin
  perform privado.exigir_admin();

  update public.conta set senha_temporaria = true
  where id = p_conta and estado = 'ativa'
  returning pessoa_id into v_pessoa;

  if not found then
    raise exception 'Conta não encontrada ou não está ativa.';
  end if;

  perform privado.auditar('redefinir_senha', jsonb_build_object('conta', p_conta));

  perform privado.criar_aviso('senha_redefinida', null, null,
    format('%s redefiniu a senha de %s.',
      privado.nome_curto(privado.minha_pessoa_id()), privado.nome_curto(v_pessoa)),
    array(select x from unnest(privado.pastores_ativos() || v_pessoa) x
          where x is distinct from privado.minha_pessoa_id()));
end;
$$;

-- 4. Contagem sozinha avisa também os pastores -----------------------------------
create or replace function public.contar_sozinha(p_data date, p_culto uuid, p_conta uuid, p_dizimos bigint, p_ofertas bigint, p_observacao text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_quem_ve uuid[];
begin
  v_id := privado.nova_contagem('sozinha', p_data, p_culto, p_conta, p_dizimos, p_ofertas, p_observacao);
  perform privado.lancar_contagem(v_id);
  select array(
    select x from (
      select cp.pessoa_id as x from public.cargo_pessoa cp where cp.cargo = 've_financeiro'
      union select unnest(privado.pastores_ativos())
    ) t
    where x is distinct from privado.minha_pessoa_id()
  ) into v_quem_ve;
  perform privado.criar_aviso('contagem_sem_conferencia', null, null,
    format('%s contou sozinha a contagem de %s (R$ %s), sem outra pessoa conferindo.',
      (select coalesce(apelido, nome) from public.pessoa where id = privado.minha_pessoa_id()),
      to_char(p_data, 'DD/MM'),
      replace(to_char((coalesce(p_dizimos, 0) + coalesce(p_ofertas, 0)) / 100.0, 'FM999G999G990D00'), ',', '.')),
    v_quem_ve);
end;
$$;

-- 5. Testemunha: não confere a própria contagem; conta registrada se logada -----
alter table public.contagem
  add column testemunha_pessoa_id uuid references public.pessoa (id);
comment on column public.contagem.testemunha_pessoa_id is
  'Conta de quem conferiu pelo QR, quando estava logada (D186). Sem login, fica só o nome.';
create index contagem_testemunha_pessoa_idx on public.contagem (testemunha_pessoa_id);

create or replace function public.testemunha_abrir(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v public.contagem;
begin
  v := privado.contagem_do_token(p_token);
  if v.id is null or v.estado <> 'aguardando' then return jsonb_build_object('situacao', 'invalido'); end if;
  if v.token_expira_em < now() then return jsonb_build_object('situacao', 'vencido'); end if;
  if v.contado_por = privado.minha_pessoa_id() then return jsonb_build_object('situacao', 'mesma_pessoa'); end if;
  return jsonb_build_object(
    'situacao', 'ok',
    'quem', (select coalesce(apelido, split_part(nome, ' ', 1)) from public.pessoa where id = v.contado_por),
    'data', v.data,
    'culto', (select nome from public.culto where id = v.culto_id),
    'restam', 5 - v.tentativas);
end;
$$;

create or replace function public.testemunha_conferir(p_token text, p_nome text, p_dizimos bigint, p_ofertas bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.contagem;
  v_bateu_d boolean;
  v_bateu_o boolean;
  v_eu uuid := privado.minha_pessoa_id();
begin
  v := privado.contagem_do_token(p_token);
  if v.id is null or v.estado <> 'aguardando' then return jsonb_build_object('situacao', 'invalido'); end if;
  select * into v from public.contagem where id = v.id for update; -- uma resposta por vez
  if v.estado <> 'aguardando' or v.token_hash is null then return jsonb_build_object('situacao', 'invalido'); end if;
  if v.token_expira_em < now() then return jsonb_build_object('situacao', 'vencido'); end if;
  -- Quem contou não confere a própria contagem (não gasta tentativa)
  if v.contado_por = v_eu then return jsonb_build_object('situacao', 'mesma_pessoa'); end if;
  if v.tentativas >= 5 then return jsonb_build_object('situacao', 'esgotado'); end if;
  if coalesce(length(trim(p_nome)), 0) not between 2 and 60 then
    raise exception 'Digite seu nome.' using errcode = 'check_violation';
  end if;
  if p_dizimos is null or p_ofertas is null or p_dizimos < 0 or p_ofertas < 0 or p_dizimos + p_ofertas > 100000000000 then
    raise exception 'Valor inválido.' using errcode = 'check_violation';
  end if;

  v_bateu_d := p_dizimos = v.dizimos_centavos;
  v_bateu_o := p_ofertas = v.ofertas_centavos;
  update public.contagem
  set testemunha_nome = trim(p_nome), testemunha_dizimos_centavos = p_dizimos, testemunha_ofertas_centavos = p_ofertas,
      testemunha_pessoa_id = v_eu, tentativas = tentativas + 1
  where id = v.id;

  if v_bateu_d and v_bateu_o then
    perform privado.lancar_contagem(v.id);
    perform privado.criar_aviso('contagem_decidida', null, null,
      format('%s conferiu a contagem de %s: bateu.', trim(p_nome), to_char(v.data, 'DD/MM')), array[v.contado_por]);
    return jsonb_build_object('situacao', 'bateu');
  end if;
  return jsonb_build_object('situacao', 'nao_bateu', 'dizimos', v_bateu_d, 'ofertas', v_bateu_o, 'restam', 4 - v.tentativas);
end;
$$;
