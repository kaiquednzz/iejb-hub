-- =============================================================================
-- Migração: o administrador dá itens de presente (D159)
-- =============================================================================
-- Além do nível (D158), um item fica liberado quando um administrador dá de
-- presente para a pessoa: carteirinha, cor, gota ou enfeite, um a um ou todos
-- de uma vez. Dar e tirar ficam no registro de auditoria. Tirar um presente
-- que a pessoa estava usando (e que o nível não cobre) volta ao padrão.
-- =============================================================================

create table public.item_presente (
  pessoa_id uuid not null references public.pessoa (id) on delete cascade,
  item_id   text not null references privado.item_visual (id),
  dado_por  uuid references public.conta (id) on delete set null,
  dado_em   timestamptz not null default now(),
  primary key (pessoa_id, item_id)
);
comment on table public.item_presente is 'D159: itens que um administrador deu de presente. Só muda por presentear_itens.';

alter table public.item_presente enable row level security;
revoke insert, update, delete, truncate on public.item_presente from anon, authenticated;
create policy "item_presente: o meu, e o admin vê todos"
on public.item_presente for select to authenticated
using (pessoa_id = privado.minha_pessoa_id() or privado.e_admin());

-- Liberado: pelo nível ou de presente
create function privado.item_liberado(p_pessoa uuid, p_item text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.item_presente where pessoa_id = p_pessoa and item_id = p_item)
      or (select coalesce(sum(pontos), 0) from public.ponto where pessoa_id = p_pessoa)
         >= (select pontos from privado.item_visual where id = p_item);
$$;
revoke execute on function privado.item_liberado(uuid, text) from public, anon, authenticated;

create or replace function public.escolher_visual(p_categoria text, p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu   uuid := privado.minha_pessoa_id();
  v_novo jsonb;
begin
  if not privado.tem_conta_ativa(v_eu) then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  if p_categoria not in ('card', 'cor', 'gota', 'enfeite') then
    raise exception 'Categoria inválida.' using errcode = '22023';
  end if;
  if p_item is not null then
    if not exists (select 1 from privado.item_visual where id = p_item and categoria = p_categoria) then
      raise exception 'Item inválido.' using errcode = '22023';
    end if;
    if not privado.item_liberado(v_eu, p_item) then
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

-- p_itens null = todos os 12
create function public.presentear_itens(p_pessoa uuid, p_itens text[], p_dar boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_itens text[];
  v_cat   text;
begin
  perform privado.exigir_admin();
  if not exists (select 1 from public.pessoa where id = p_pessoa) then
    raise exception 'Pessoa não encontrada.' using errcode = 'P0002';
  end if;
  select array_agg(id) into v_itens from privado.item_visual
  where p_itens is null or id = any (p_itens);
  if v_itens is null or (p_itens is not null and cardinality(v_itens) <> cardinality(p_itens)) then
    raise exception 'Item inválido.' using errcode = '22023';
  end if;

  if p_dar then
    insert into public.item_presente (pessoa_id, item_id, dado_por)
    select p_pessoa, unnest(v_itens), auth.uid()
    on conflict do nothing;
  else
    delete from public.item_presente where pessoa_id = p_pessoa and item_id = any (v_itens);
    -- O que ela vestia e deixou de estar liberado volta ao padrão
    for v_cat in select key from public.pessoa, jsonb_each_text(visual) where id = p_pessoa
                   and value = any (v_itens) and not privado.item_liberado(p_pessoa, value) loop
      update public.pessoa set visual = visual - v_cat where id = p_pessoa;
    end loop;
  end if;
  perform privado.auditar(case when p_dar then 'item_presenteado' else 'item_retirado' end,
                          jsonb_build_object('pessoa_id', p_pessoa, 'itens', to_jsonb(v_itens)));
end;
$$;
revoke execute on function public.presentear_itens(uuid, text[], boolean) from public, anon;
grant execute on function public.presentear_itens(uuid, text[], boolean) to authenticated;
