-- =============================================================================
-- Migração: perfil de cada pessoa e "ocultar meu perfil" (D157)
-- =============================================================================
-- Qualquer conta aprovada abre o perfil de qualquer outra (Q10, Q27): o card
-- com o nível, "Serve em" (ministérios e instrumentos), "membro desde" e os
-- posts que ainda estão no mural. Nada novo de sensível: o telefone continua
-- só para quem serve (D68). Quem oculta o perfil (Q11) mostra só nome e foto,
-- e fica fora do ranking (D156), mas continua pontuando.
-- Depende da 20261202000100_pontos (coluna perfil_oculto e tabela ponto).
-- =============================================================================

create function public.perfil_da_pessoa(p_pessoa uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_eu     uuid := privado.minha_pessoa_id();
  v_pessoa public.pessoa;
  v_desde  date;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  select * into v_pessoa from public.pessoa where id = p_pessoa and ativa;
  if v_pessoa.id is null then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  if v_pessoa.perfil_oculto and v_pessoa.id <> v_eu then
    return jsonb_build_object('id', v_pessoa.id, 'nome', v_pessoa.nome, 'apelido', v_pessoa.apelido,
                              'foto', v_pessoa.foto, 'oculto', true, 'eu', false);
  end if;

  select (c.criado_em at time zone 'America/Sao_Paulo')::date into v_desde
  from public.conta c where c.pessoa_id = v_pessoa.id;

  return jsonb_build_object(
    'id', v_pessoa.id, 'nome', v_pessoa.nome, 'apelido', v_pessoa.apelido, 'foto', v_pessoa.foto,
    'titulo', v_pessoa.titulo, 'oculto', false, 'eu', v_pessoa.id = v_eu,
    'perfil_oculto', v_pessoa.perfil_oculto,
    'instrumentos', to_jsonb(v_pessoa.instrumentos),
    'membro_desde', coalesce(v_desde, (v_pessoa.criado_em at time zone 'America/Sao_Paulo')::date),
    'total', (select coalesce(sum(pontos), 0) from public.ponto where pessoa_id = v_pessoa.id),
    'ministerios', coalesce((
      select jsonb_agg(jsonb_build_object('nome', m.nome, 'e_lider', mm.e_lider) order by m.nome <> 'Louvor', m.nome)
      from public.membro_ministerio mm join public.ministerio m on m.id = mm.ministerio_id and m.ativo
      where mm.pessoa_id = v_pessoa.id and mm.ativo), '[]'::jsonb));
end;
$$;
revoke execute on function public.perfil_da_pessoa(uuid) from public, anon;
grant execute on function public.perfil_da_pessoa(uuid) to authenticated;

-- A própria pessoa liga e desliga
create function public.definir_perfil_oculto(p_oculto boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privado.tem_conta_ativa(privado.minha_pessoa_id()) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  update public.pessoa set perfil_oculto = coalesce(p_oculto, false) where id = privado.minha_pessoa_id();
end;
$$;
revoke execute on function public.definir_perfil_oculto(boolean) from public, anon;
grant execute on function public.definir_perfil_oculto(boolean) to authenticated;
