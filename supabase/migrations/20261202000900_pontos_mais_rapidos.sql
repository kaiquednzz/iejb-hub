-- D162: o topo em cerca de 1 ano, não 3. Quem participa bem faz uns 125 por
-- mês; os níveis ficam 0 · 40 · 120 · 250 · 450 · 700 · 1.000 · 1.500.
-- O case lê o valor antigo de cada linha, então a troca não encavala.
update privado.item_visual set pontos = case pontos
  when 80 then 40 when 250 then 120 when 600 then 250 when 1200 then 450
  when 2000 then 700 when 3200 then 1000 when 4800 then 1500 else pontos end;
