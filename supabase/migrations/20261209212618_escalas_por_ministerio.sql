-- A escala é do ministério, não exclusivamente do Louvor.
-- Mantém as permissões isoladas por ministério e preserva a autonomia dos líderes de grupo no Louvor.

create or replace function privado.e_lider_ministerio(p_ministerio uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.membro_ministerio m
    join public.pessoa p on p.id = m.pessoa_id
    where m.pessoa_id = privado.minha_pessoa_id()
      and m.ministerio_id = p_ministerio
      and m.ativo
      and m.e_lider
      and p.ativa
  );
$$;

create or replace function privado.pode_ver_escala(p_escala uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.escala e
    where e.id = p_escala
      and (
        privado.e_lider_ministerio(e.ministerio_id)
        or (
          e.estado = 'publicada'
          and (privado.e_integrante(e.ministerio_id) or privado.e_admin())
        )
      )
  );
$$;

create or replace function privado.pode_editar_escala(p_escala uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.e_lider_ministerio(privado.ministerio_da_escala(p_escala))
      or privado.lidera_grupo_na_escala(p_escala);
$$;

create or replace function privado.validar_escala()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1
      from public.culto c
      join public.ministerio m on m.id = new.ministerio_id
      where c.id = new.culto_id
        and c.estado = 'ativo'
        and m.ativo
    ) then
      raise exception 'O culto precisa estar ativo e o ministério disponível para receber uma escala.'
        using errcode = 'check_violation';
    end if;
  else
    if new.culto_id <> old.culto_id or new.ministerio_id <> old.ministerio_id then
      raise exception 'Não é possível mover uma escala para outro culto ou ministério.';
    end if;
    if old.estado = 'publicada' and new.estado = 'rascunho' then
      raise exception 'Uma escala publicada não volta a ser rascunho.';
    end if;
  end if;

  if new.estado = 'publicada' and new.publicada_em is null then
    new.publicada_em := now();
  end if;

  new.alterada_por := privado.minha_pessoa_id();
  new.alterada_em := now();
  return new;
end;
$$;

-- Substitui as políticas restritas ao Louvor por autorização do líder do
-- ministério da própria escala. O líder de grupo mantém apenas seu escopo.
drop policy if exists "escala: ver conforme o estado" on public.escala;
drop policy if exists "escala: líder de louvor cria" on public.escala;
drop policy if exists "escala: líder de louvor edita" on public.escala;
drop policy if exists "escala: líder de louvor apaga rascunho" on public.escala;

create policy "escala: ver conforme o estado"
on public.escala for select to authenticated
using (
  privado.e_lider_ministerio(ministerio_id)
  or (estado = 'publicada' and (privado.e_integrante(ministerio_id) or privado.e_admin()))
);

create policy "escala: líder do ministério cria"
on public.escala for insert to authenticated
with check (privado.e_lider_ministerio(ministerio_id));

create policy "escala: líder do ministério edita"
on public.escala for update to authenticated
using (privado.e_lider_ministerio(ministerio_id))
with check (privado.e_lider_ministerio(ministerio_id));

create policy "escala: líder do ministério apaga rascunho"
on public.escala for delete to authenticated
using (privado.e_lider_ministerio(ministerio_id) and estado = 'rascunho');

drop policy if exists "escala_item: líder de louvor inclui" on public.escala_item;
drop policy if exists "escala_item: líder de louvor edita" on public.escala_item;
drop policy if exists "escala_item: líder de louvor tira" on public.escala_item;

create policy "escala_item: líder do ministério ou líder do grupo inclui"
on public.escala_item for insert to authenticated
with check (privado.pode_editar_escala(escala_id));

create policy "escala_item: líder do ministério ou líder do grupo edita"
on public.escala_item for update to authenticated
using (privado.pode_editar_escala(escala_id))
with check (privado.pode_editar_escala(escala_id));

create policy "escala_item: líder do ministério ou líder do grupo tira"
on public.escala_item for delete to authenticated
using (privado.pode_editar_escala(escala_id));

drop policy if exists "escala_grupo: líder de louvor inclui" on public.escala_grupo;
drop policy if exists "escala_grupo: líder de louvor tira" on public.escala_grupo;

create policy "escala_grupo: líder do ministério inclui"
on public.escala_grupo for insert to authenticated
with check (privado.e_lider_ministerio(privado.ministerio_da_escala(escala_id)));

create policy "escala_grupo: líder do ministério tira"
on public.escala_grupo for delete to authenticated
using (privado.e_lider_ministerio(privado.ministerio_da_escala(escala_id)));

drop policy if exists "escala_alteracao: admin e líder de louvor veem" on public.escala_alteracao;
create policy "escala_alteracao: admin e líder do ministério veem"
on public.escala_alteracao for select to authenticated
using (privado.e_admin() or privado.e_lider_ministerio(privado.ministerio_da_escala(escala_id)));

revoke execute on function privado.e_lider_ministerio(uuid) from public, anon;
grant execute on function privado.e_lider_ministerio(uuid) to authenticated;
