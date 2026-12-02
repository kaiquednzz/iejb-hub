-- =============================================================================
-- Migração: sair do ranking sem ocultar o perfil (D167)
-- =============================================================================
-- Antes, a única saída do ranking era ocultar o perfil inteiro. Agora há uma
-- escolha só para o ranking. Pontos, nível e conquistas não mudam. Quem ocultou
-- o perfil continua fora do ranking, como antes. Ninguém sai sem escolher.
--
-- Aplicar ANTES de publicar o app que mostra o interruptor.
-- =============================================================================

alter table public.pessoa add column fora_do_ranking boolean not null default false;
comment on column public.pessoa.fora_do_ranking is 'D167: a pessoa escolheu não aparecer no ranking. Só definir_fora_do_ranking muda.';
-- pessoa tem leitura por coluna (D68): coluna nova precisa do grant
grant select (fora_do_ranking) on public.pessoa to authenticated;

create function public.definir_fora_do_ranking(p_fora boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privado.tem_conta_ativa(privado.minha_pessoa_id()) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  update public.pessoa set fora_do_ranking = coalesce(p_fora, false) where id = privado.minha_pessoa_id();
end;
$$;
revoke execute on function public.definir_fora_do_ranking(boolean) from public, anon;
grant execute on function public.definir_fora_do_ranking(boolean) to authenticated;

create or replace function privado.pessoa_protegida()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not privado.e_sistema() then
    if tg_op = 'INSERT' then
      if new.perfil_oculto or new.fora_do_ranking or new.visual <> '{}'::jsonb then
        raise exception 'Visual e privacidade são escolhidos pela própria pessoa.' using errcode = '42501';
      end if;
    elsif new.visual is distinct from old.visual or new.perfil_oculto is distinct from old.perfil_oculto
          or new.fora_do_ranking is distinct from old.fora_do_ranking then
      raise exception 'Visual e privacidade são escolhidos pela própria pessoa.' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.ativa is distinct from old.ativa then
    if privado.e_admin_ativo(old.id) then
      if not privado.e_sistema() and not privado.e_admin() then
        raise exception 'Só um administrador ativa ou desativa outro administrador.' using errcode = '42501';
      end if;
      if not new.ativa and not privado.existe_outro_admin(old.id) then
        raise exception 'Não é possível desativar o último administrador.' using errcode = '23514';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.ranking_do_mes()
returns table (posicao integer, pessoa_id uuid, nome text, apelido text, foto text, pontos integer, eu boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu  uuid := privado.minha_pessoa_id();
  v_mes date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  perform privado.apurar_pontos();
  return query
  with soma as (
    select p.pessoa_id, sum(p.pontos)::integer as pontos
    from public.ponto p
    join public.pessoa pe on pe.id = p.pessoa_id and not pe.perfil_oculto and not pe.fora_do_ranking
    where p.dia >= v_mes and privado.tem_conta_ativa(p.pessoa_id)
    group by p.pessoa_id
    having sum(p.pontos) > 0
  ), lugar as (
    select s.*, (rank() over (order by s.pontos desc))::integer as posicao from soma s
  )
  select l.posicao, l.pessoa_id, pe.nome, pe.apelido, pe.foto, l.pontos, l.pessoa_id = v_eu
  from lugar l join public.pessoa pe on pe.id = l.pessoa_id
  where l.posicao <= 10 or l.pessoa_id = v_eu
  order by l.posicao, pe.nome;
end;
$$;
