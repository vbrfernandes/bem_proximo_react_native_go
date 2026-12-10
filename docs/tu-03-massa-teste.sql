-- Massa de teste do TU-03 (ambiente local: Supabase CLI + migrações do repositório).
-- Cria 1 item por categoria (com a conta de teste da ONG como publicadora das necessidades).
-- Executar com: docker exec -i supabase_db_src psql -U postgres -d postgres < docs/tu-03-massa-teste.sql

INSERT INTO public.item (id, categoria_id, nome, descricao)
SELECT gen_random_uuid(), c.id, v.nome, 'Item fictício para o teste TU-03'
FROM public.categoria c
JOIN (VALUES
  ('Alimentos', 'Feijão TU03'), ('Brinquedos', 'Bola TU03'), ('Educação', 'Caderno TU03'),
  ('Higiene', 'Sabonete TU03'), ('Móveis', 'Cadeira TU03'), ('Outros', 'Cobertor TU03'),
  ('Roupas', 'Camiseta TU03')
) AS v(cat, nome) ON v.cat = c.nome
WHERE NOT EXISTS (SELECT 1 FROM public.item i WHERE i.nome = v.nome);

DO $$
DECLARE
  u uuid := (SELECT id FROM auth.users WHERE email = 'ct22.ong@example.com');
  e uuid;
  p uuid;
  it record;
BEGIN
  SELECT id INTO e FROM public.endereco WHERE usuario_id = u AND principal LIMIT 1;
  FOR it IN
    SELECT i.id, c.nome AS cat, i.nome AS item
    FROM public.item i JOIN public.categoria c ON c.id = i.categoria_id
    WHERE (i.nome LIKE '%TU03' OR i.nome = 'Arroz')
      AND NOT EXISTS (SELECT 1 FROM public.publicacao x WHERE x.titulo = 'TU03 ' || c.nome || ': ' || i.nome)
    ORDER BY c.nome, i.nome
  LOOP
    INSERT INTO public.publicacao (id, usuario_id, endereco_id, titulo, descricao, status, criado_em, atualizado_em, fotos_pendentes, fotos_versao)
    VALUES (gen_random_uuid(), u, e, 'TU03 ' || it.cat || ': ' || it.item, 'Necessidade fictícia para o teste TU-03.', 'ATIVA', now(), now(), false, 0)
    RETURNING id INTO p;
    INSERT INTO public.necessidade (publicacao_id, recorrente) VALUES (p, false);
    INSERT INTO public.item_publicacao (id, publicacao_id, item_id, quantidade, unidade, prioridade)
    VALUES (gen_random_uuid(), p, it.id, 5, 'un', 'ALTA');
  END LOOP;
END $$;
