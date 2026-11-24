-- INT-04 (#222): catálogo para a criação de publicações.
--
-- Categorias são fixas (decisão da equipe): ficam na tabela categoria com ids
-- fixos, iguais em todo banco, para o app e os testes poderem referenciá-las.
-- Itens são livres: a pessoa digita o nome na publicação e o backend reaproveita
-- o item da mesma categoria com o mesmo nome (sem diferenciar maiúsculas) ou
-- cria um novo. Os índices únicos abaixo garantem isso mesmo com duas
-- publicações chegando ao mesmo tempo.
BEGIN;

INSERT INTO public.categoria (id, nome, descricao) VALUES
  ('c0a7e0a1-0000-4000-8000-000000000001', 'Alimentos', 'Alimentos não perecíveis, cestas básicas, leite e similares.'),
  ('c0a7e0a1-0000-4000-8000-000000000002', 'Roupas', 'Roupas, agasalhos, calçados e cobertores.'),
  ('c0a7e0a1-0000-4000-8000-000000000003', 'Higiene', 'Produtos de higiene pessoal, fraldas e absorventes.'),
  ('c0a7e0a1-0000-4000-8000-000000000004', 'Educação', 'Material escolar, livros e mochilas.'),
  ('c0a7e0a1-0000-4000-8000-000000000005', 'Brinquedos', 'Brinquedos e jogos.'),
  ('c0a7e0a1-0000-4000-8000-000000000006', 'Móveis', 'Móveis e eletrodomésticos.'),
  ('c0a7e0a1-0000-4000-8000-000000000007', 'Outros', 'Itens que não se encaixam nas demais categorias.')
ON CONFLICT (id) DO NOTHING;

-- Um nome de categoria aparece uma vez só (sem diferenciar maiúsculas).
CREATE UNIQUE INDEX IF NOT EXISTS uq_categoria_nome
  ON public.categoria (LOWER(nome));

-- Dentro de uma categoria, cada nome de item existe uma vez só. O backend grava
-- o nome já sem espaços sobrando, então LOWER(nome) basta para comparar.
CREATE UNIQUE INDEX IF NOT EXISTS uq_item_categoria_nome
  ON public.item (categoria_id, LOWER(nome));

COMMIT;
