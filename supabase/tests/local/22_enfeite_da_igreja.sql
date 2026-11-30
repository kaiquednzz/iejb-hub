-- =============================================================================
-- Enfeites da igreja: só o administrador escolhe (D151)
-- =============================================================================
\set ON_ERROR_STOP 1
reset role;
select login as admin_login from public.conta where e_administrador and estado = 'ativa' and not senha_temporaria limit 1 \gset

select teste.ok((select modo = 'automatico' from public.enfeite_da_igreja), 'D151: começa no automático');

-- Membro comum lê, mas não muda
set role authenticated;
select teste.entrar('so-membro@teste');
select teste.ok((select count(*) = 1 from public.enfeite_da_igreja), 'D151: membro lê a escolha da igreja');
select teste.deve_falhar($$select public.definir_enfeite('pausado')$$, 'D151: membro não pausa os enfeites');
select teste.deve_falhar($$update public.enfeite_da_igreja set modo = 'pausado'$$, 'D151: membro não muda a tabela direto');
select teste.deve_falhar($$delete from public.enfeite_da_igreja$$, 'D151: membro não apaga a escolha');
select teste.entrar('g2@teste');
select teste.deve_falhar($$select public.definir_enfeite('epoca', 'natal', current_date, current_date + 7)$$, 'D151: quem não é admin (com ministério) também não muda');
reset role;
select teste.ok((select modo = 'automatico' from public.enfeite_da_igreja), 'D151: nada mudou');

-- Administrador
set role authenticated;
select teste.entrar(:'admin_login');
select public.definir_enfeite('epoca', 'natal', current_date, current_date + 7);
reset role;
select teste.ok((select modo = 'epoca' and epoca = 'natal' and ate = current_date + 7 and atualizado_por is not null from public.enfeite_da_igreja),
  'D151: admin usa o Natal por uma semana');
set role authenticated;
select teste.entrar(:'admin_login');
select teste.deve_falhar($$select public.definir_enfeite('epoca', 'natal')$$, 'D151: época sem período não vale');
select teste.deve_falhar($$select public.definir_enfeite('epoca', 'natal', current_date + 5, current_date)$$, 'D151: fim antes do começo não vale');
select teste.deve_falhar($$select public.definir_enfeite('epoca', 'natal', current_date - 10, current_date - 3)$$, 'D151: período que já passou não vale');
select teste.deve_falhar($$select public.definir_enfeite('epoca', 'carnaval', current_date, current_date + 1)$$, 'D151: só as épocas da igreja');
select public.definir_enfeite('pausado');
reset role;
select teste.ok((select modo = 'pausado' and epoca is null and de is null from public.enfeite_da_igreja), 'D151: admin pausa para todos (sem período)');
set role authenticated;
select teste.entrar(:'admin_login');
select public.definir_enfeite('automatico');
reset role;
select teste.ok((select modo = 'automatico' from public.enfeite_da_igreja), 'D151: admin volta ao automático');
set role anon;
select teste.deve_falhar($$select * from public.enfeite_da_igreja$$, 'D151: sem login não lê');
select teste.deve_falhar($$select public.definir_enfeite('pausado')$$, 'D151: sem login não muda');
reset role;
