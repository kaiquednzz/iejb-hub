-- =============================================================================
-- Migração: catálogo ampliado de itens, um por nível em cada categoria (D160)
-- =============================================================================
-- Uma escada por categoria, do mais simples (Centelha, de graça) ao mais
-- caprichado (Labareda). Os 12 itens que já existiam mantêm o id; três mudam
-- de nível para caber na escada (Mel/âmbar, Orvalho e Brasa Viva descem).
-- =============================================================================

insert into privado.item_visual (id, categoria, pontos) values
  ('linho',  'card',      0), ('mar',    'card',    250), ('sarca', 'card',    1200),
  ('areia',  'cor',       0), ('jordao', 'cor',     600), ('ofir',  'cor',     2400),
  ('barro',  'gota',      0), ('coluna', 'gota',   1200), ('gloria', 'gota',   2400),
  ('trigo',  'enfeite',   0), ('pomba',  'enfeite', 250), ('arco',  'enfeite', 1200);

update privado.item_visual set pontos = 80  where id = 'ambar';
update privado.item_visual set pontos = 250 where id = 'orvalho';
update privado.item_visual set pontos = 600 where id = 'brasa';
