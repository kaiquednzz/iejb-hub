-- =============================================================================
-- Carimbo de evento especial no Caderno do Louvor (D168).
--
-- O caderno liga o culto ao evento do site marcado no mesmo dia e hora, na
-- igreja (a mesma regra da D77: "um culto, um cartão"). Só que quem não é
-- admin lê eventos pela eventos_do_site, que devolve só o que ainda não
-- passou, e o caderno é feito de cultos que já passaram.
--
-- Esta função devolve o mínimo para o carimbo: título, categoria, data e
-- hora dos eventos PUBLICADOS, na igreja (sem local próprio), que já
-- começaram. Nada de rascunho, descrição, imagem ou link: o que já foi
-- público no site e só o que o carimbo usa. Só para conta ativa (a
-- minha_pessoa_id já devolve nulo para conta pendente, desligada ou com
-- senha temporária); deslogado não chama.
-- =============================================================================

create function public.eventos_do_caderno()
returns table (titulo text, categoria text, data date, horario time)
language sql
stable
security definer
set search_path = ''
as $$
  select e.titulo, e.categoria, e.data, e.horario
  from public.evento e
  where privado.minha_pessoa_id() is not null
    and e.publicado
    and e.local_nome is null
    and e.data <= privado.hoje_em_brasilia()
  order by e.data, e.horario;
$$;

revoke execute on function public.eventos_do_caderno() from public, anon;
grant execute on function public.eventos_do_caderno() to authenticated;
