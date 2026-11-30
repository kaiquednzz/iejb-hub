-- =============================================================================
-- Migração: o administrador escolhe os enfeites da igreja (D151)
-- =============================================================================
-- Até aqui os enfeites das datas (D79/D150) eram só automáticos: cada época
-- valia no seu período, calculado no app. Agora o administrador pode:
--
--   * usar uma época por um período escolhido (ex.: o Natal na semana da
--     cantata, antes do Advento). Pode marcar com antecedência: antes do
--     período vale o automático. Quando o período acaba, volta sozinho ao
--     automático: ninguém precisa lembrar de desligar;
--   * pausar os enfeites para todo mundo, até voltar ao automático.
--
-- Uma linha só (a igreja tem uma escolha). Toda conta logada lê; só o
-- administrador muda, pela função definir_enfeite (que confere e explica o
-- erro). O interruptor pessoal do Você continua valendo por cima: quem
-- desligou no próprio aparelho não vê, mesmo com o administrador ligando.
-- =============================================================================

create table public.enfeite_da_igreja (
  id              boolean primary key default true check (id),  -- só existe uma linha
  modo            text not null default 'automatico'
                  check (modo in ('automatico', 'epoca', 'pausado')),
  epoca           text check (epoca in ('advento', 'natal', 'ano-novo', 'semana-santa', 'sexta-santa',
                                        'pascoa', 'pentecostes', 'maes', 'pais', 'namorados', 'pastor',
                                        'criancas', 'reforma', 'aniversario')),
  de              date,
  ate             date,
  atualizado_em   timestamptz not null default now(),
  atualizado_por  uuid references public.pessoa (id) on delete set null,
  -- "epoca" precisa de qual época e do período; os outros modos não têm
  constraint enfeite_epoca_com_periodo check (
    (modo = 'epoca' and epoca is not null and de is not null and ate is not null and ate >= de)
    or (modo <> 'epoca' and epoca is null and de is null and ate is null)
  )
);
comment on table public.enfeite_da_igreja is 'Enfeites da igreja (D151): automático pela data, uma época escolhida por um período, ou pausado. Só o administrador muda.';

insert into public.enfeite_da_igreja (id) values (true);

alter table public.enfeite_da_igreja enable row level security;
revoke all on public.enfeite_da_igreja from public, anon, authenticated;
grant select on public.enfeite_da_igreja to authenticated;
grant all on public.enfeite_da_igreja to service_role;

create policy "enfeite: toda conta logada vê"
  on public.enfeite_da_igreja for select to authenticated
  using (true);

-- Muda a escolha da igreja. Só o administrador.
create function public.definir_enfeite(p_modo text, p_epoca text default null, p_de date default null, p_ate date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privado.e_admin() then
    raise exception 'Só o administrador escolhe os enfeites da igreja.' using errcode = '42501';
  end if;
  if p_modo not in ('automatico', 'epoca', 'pausado') then
    raise exception 'Escolha automático, uma época ou pausar.' using errcode = '22023';
  end if;
  if p_modo = 'epoca' then
    if p_epoca is null or p_de is null or p_ate is null then
      raise exception 'Escolha a época e de quando até quando.' using errcode = '22023';
    end if;
    if p_ate < p_de then
      raise exception 'A data final precisa ser depois da inicial.' using errcode = '22023';
    end if;
    if p_ate < privado.hoje_em_brasilia() then
      raise exception 'Esse período já passou.' using errcode = '22023';
    end if;
  end if;

  update public.enfeite_da_igreja
     set modo = p_modo,
         epoca = case when p_modo = 'epoca' then p_epoca end,
         de = case when p_modo = 'epoca' then p_de end,
         ate = case when p_modo = 'epoca' then p_ate end,
         atualizado_em = now(),
         atualizado_por = privado.minha_pessoa_id()
   where id;
end;
$$;
comment on function public.definir_enfeite(text, text, date, date) is 'D151: o administrador escolhe automático, uma época por um período ou pausar.';

revoke execute on function public.definir_enfeite(text, text, date, date) from public, anon;
grant execute on function public.definir_enfeite(text, text, date, date) to authenticated;
