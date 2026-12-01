-- =============================================================================
-- Migração: os 12 itens que se desbloqueiam com os pontos (D158)
-- =============================================================================
-- 4 categorias (Q20): skin da carteirinha, cor do app, gota da barra de abas e
-- enfeite do Início; 3 itens cada, espalhados entre os níveis 2 e 6 (Q29).
-- Desbloqueia pelo total de pontos (nunca cai). A escolha fica na pessoa e o
-- banco confere o nível: não dá para vestir o que ainda não desbloqueou.
-- Os outros veem a carteirinha e a cor no seu perfil (perfil_da_pessoa).
-- Depende da 20261202000100_pontos e da 20261202000200_perfil_da_pessoa.
-- =============================================================================

alter table public.pessoa add column visual jsonb not null default '{}'::jsonb;
comment on column public.pessoa.visual is 'D158: itens escolhidos, {card, cor, gota, enfeite}. Só muda por escolher_visual.';

create table privado.item_visual (
  id        text primary key,
  categoria text not null check (categoria in ('card', 'cor', 'gota', 'enfeite')),
  pontos    integer not null   -- total mínimo (o piso do nível)
);
insert into privado.item_visual (id, categoria, pontos) values
  ('vitral',   'card',      80), ('noite',    'card',     600), ('ouro',      'card',    2400),
  ('oliveira', 'cor',       80), ('ceu',      'cor',      250), ('ametista',  'cor',     1200),
  ('ambar',    'gota',     250), ('orvalho',  'gota',     600), ('brasa',     'gota',    1200),
  ('estrelas', 'enfeite',   80), ('ramos',    'enfeite',  600), ('labareda',  'enfeite', 2400);

-- p_item null volta ao padrão da categoria
create function public.escolher_visual(p_categoria text, p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu    uuid := privado.minha_pessoa_id();
  v_item  privado.item_visual;
  v_total integer;
  v_novo  jsonb;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  if p_categoria not in ('card', 'cor', 'gota', 'enfeite') then
    raise exception 'Categoria inválida.' using errcode = '22023';
  end if;
  if p_item is not null then
    select * into v_item from privado.item_visual where id = p_item and categoria = p_categoria;
    if v_item.id is null then
      raise exception 'Item inválido.' using errcode = '22023';
    end if;
    select coalesce(sum(pontos), 0) into v_total from public.ponto where pessoa_id = v_eu;
    if v_total < v_item.pontos then
      raise exception 'Você ainda não desbloqueou este item.' using errcode = '42501';
    end if;
  end if;
  update public.pessoa
     set visual = case when p_item is null then visual - p_categoria
                       else visual || jsonb_build_object(p_categoria, p_item) end
   where id = v_eu
  returning visual into v_novo;
  return v_novo;
end;
$$;
revoke execute on function public.escolher_visual(text, text) from public, anon;
grant execute on function public.escolher_visual(text, text) to authenticated;

-- O perfil passa a levar a carteirinha e a cor (só do perfil aberto)
create or replace function public.perfil_da_pessoa(p_pessoa uuid)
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
    'visual', jsonb_build_object('card', v_pessoa.visual -> 'card', 'cor', v_pessoa.visual -> 'cor'),
    'membro_desde', coalesce(v_desde, (v_pessoa.criado_em at time zone 'America/Sao_Paulo')::date),
    'total', (select coalesce(sum(pontos), 0) from public.ponto where pessoa_id = v_pessoa.id),
    'ministerios', coalesce((
      select jsonb_agg(jsonb_build_object('nome', m.nome, 'e_lider', mm.e_lider) order by m.nome <> 'Louvor', m.nome)
      from public.membro_ministerio mm join public.ministerio m on m.id = mm.ministerio_id and m.ativo
      where mm.pessoa_id = v_pessoa.id and mm.ativo), '[]'::jsonb));
end;
$$;
