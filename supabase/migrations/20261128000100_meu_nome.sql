-- =============================================================================
-- Migração: a pessoa muda o próprio nome e apelido (D83)
-- =============================================================================
-- Até aqui só o admin/líder mudava o nome (Pessoas) e o membro só escolhia o
-- nome no primeiro acesso. A foto o membro já podia trocar (definir_foto).
-- Agora, em Você → "Seu perfil", ele corrige o próprio nome e diz como gosta de
-- ser chamado. Só o dele (security definer + minha_pessoa_id).
-- Título, ministérios e permissões continuam só com o admin.
-- =============================================================================

create function public.atualizar_meu_nome(p_nome text, p_apelido text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu      uuid := privado.minha_pessoa_id();
  v_nome    text := regexp_replace(btrim(coalesce(p_nome, '')), '\s+', ' ', 'g');
  v_apelido text := nullif(regexp_replace(btrim(coalesce(p_apelido, '')), '\s+', ' ', 'g'), '');
begin
  if v_eu is null then
    raise exception 'Conta não aprovada.' using errcode = '42501';
  end if;
  if char_length(v_nome) < 3 then
    raise exception 'Escreva seu nome completo.' using errcode = '22023';
  end if;
  if char_length(v_nome) > 60 then
    raise exception 'O nome vai até 60 letras.' using errcode = '22023';
  end if;
  if char_length(coalesce(v_apelido, '')) > 20 then
    raise exception 'Como te chamam vai até 20 letras.' using errcode = '22023';
  end if;
  update public.pessoa set nome = v_nome, apelido = v_apelido where id = v_eu;
end;
$$;
revoke execute on function public.atualizar_meu_nome(text, text) from public, anon;
grant execute on function public.atualizar_meu_nome(text, text) to authenticated;
