-- =============================================================================
-- Fechar a tabela pessoa (auditoria de 02/12/2026)
--
-- Problema: a política "pessoa: admin e líder editam" (migração 01) valia para
-- líder de QUALQUER ministério, em todas as colunas. Com um update direto pela
-- API, o líder do Kids conseguia:
--   * desativar o administrador (até o último), travando o Hub;
--   * trocar nome e contato de qualquer pessoa e ligar/desligar o perfil oculto;
--   * dar a si mesmo itens visuais sem ter os pontos.
-- A limitação estava anotada no modelo de dados ("revisar quando entrar o
-- segundo ministério"). Ele já entrou.
--
-- Regra aplicada (a mesma que as telas já seguem):
--   1. editar pessoa e foto de outro: administrador ou líder do Louvor;
--   2. visual e perfil_oculto só mudam pelas funções próprias;
--   3. ativar/desativar um administrador: só outro administrador;
--   4. o último administrador não é desativado por nenhum caminho.
--
-- O cadastro (insert) não muda: líder de outro ministério continua cadastrando
-- gente no próprio ministério (cadastrar_pessoa).
--
-- Como voltar atrás: recriar a política e pode_mudar_foto com
-- privado.e_lider_de_algum_ministerio() e apagar o gatilho pessoa_protegida.
-- =============================================================================

create function privado.e_lider_do_louvor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.e_lider_louvor((select id from public.ministerio where nome = 'Louvor'));
$$;
revoke execute on function privado.e_lider_do_louvor() from public, anon;
grant execute on function privado.e_lider_do_louvor() to authenticated, service_role;

drop policy "pessoa: admin e líder editam" on public.pessoa;
create policy "pessoa: admin e líder do louvor editam"
on public.pessoa for update to authenticated
using (privado.e_admin() or privado.e_lider_do_louvor())
with check (privado.e_admin() or privado.e_lider_do_louvor());

create or replace function privado.pode_mudar_foto(p_pessoa uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_pessoa is not null and (
    p_pessoa = privado.minha_pessoa_id()
    or privado.e_admin()
    or privado.e_lider_do_louvor()
  );
$$;

-- Invoker de propósito: dentro de definer o current_user vira o dono e
-- e_sistema() diria "sim" para todo mundo (lição 3 do supabase/README).
create function privado.pessoa_protegida()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not privado.e_sistema() then
    if tg_op = 'INSERT' then
      if new.perfil_oculto or new.visual <> '{}'::jsonb then
        raise exception 'Visual e privacidade são escolhidos pela própria pessoa.' using errcode = '42501';
      end if;
    elsif new.visual is distinct from old.visual or new.perfil_oculto is distinct from old.perfil_oculto then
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
revoke execute on function privado.pessoa_protegida() from public, anon;

create trigger pessoa_protegida
before insert or update on public.pessoa
for each row execute function privado.pessoa_protegida();
