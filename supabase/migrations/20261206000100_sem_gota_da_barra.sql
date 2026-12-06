-- =============================================================================
-- Migração: sai a categoria "gota da barra" dos itens visuais (D173)
-- =============================================================================
-- A barra de abas é o elemento que fica em todas as telas; quatro gotas tinham
-- animação em loop e todas brigavam com a pílula nova (D172). A "Cor do app"
-- já muda a cor da pílula. Só uma pessoa tinha gota (confirmado pelo Kaique),
-- então não há pontos a devolver: os pontos nunca são gastos, os itens se
-- liberam pelo total (D158).
-- Ordem: a escolha guardada na pessoa, os presentes (apontam para o item) e o
-- item; por fim o banco passa a recusar a categoria.
-- =============================================================================

update public.pessoa set visual = visual - 'gota' where visual ? 'gota';

delete from public.item_presente
 where item_id in (select id from privado.item_visual where categoria = 'gota');

delete from privado.item_visual where categoria = 'gota';

alter table privado.item_visual drop constraint item_visual_categoria_check;
alter table privado.item_visual add constraint item_visual_categoria_check
  check (categoria in ('card', 'cor', 'enfeite'));

comment on column public.pessoa.visual is 'D158/D173: itens escolhidos, {card, cor, enfeite}. Só muda por escolher_visual.';
