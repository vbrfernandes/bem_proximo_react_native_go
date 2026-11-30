-- DOC-BD01 (#120): exemplos de catalogo, necessidades, ofertas e campanhas.
-- Demonstracao sobre o modelo fisico; nao representa API ou tela finalizada.
BEGIN;

DO $$
BEGIN
  IF current_database() <> 'bemproximo_ci' THEN
    RAISE EXCEPTION 'DML de demonstracao permitido somente em bemproximo_ci';
  END IF;
END $$;

INSERT INTO auth.users (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d201', 'dml.solicitante@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d202', 'dml.doador@example.org');

INSERT INTO public.usuario (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d201', 'dml.solicitante@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d202', 'dml.doador@example.org');

INSERT INTO public.usuario_cpf (usuario_id, nome_completo, cpf)
VALUES ('550e8400-e29b-41d4-a716-44665544d201', 'Solicitante Ficticio', '52998224725');
INSERT INTO public.usuario_cnpj (usuario_id, cnpj, razao_social, nome_fantasia)
VALUES ('550e8400-e29b-41d4-a716-44665544d202', '11444777000161',
        'Doador Ficticio Ltda', 'Doador Exemplo');

INSERT INTO public.endereco (id, usuario_id, bairro, cidade, estado) VALUES
  ('550e8400-e29b-41d4-a716-44665544d210',
   '550e8400-e29b-41d4-a716-44665544d201', 'Centro', 'Belo Horizonte', 'MG'),
  ('550e8400-e29b-41d4-a716-44665544d211',
   '550e8400-e29b-41d4-a716-44665544d202', 'Pampulha', 'Belo Horizonte', 'MG');

INSERT INTO public.categoria (id, nome, descricao)
VALUES ('550e8400-e29b-41d4-a716-44665544d220', 'Alimentos DML',
        'Categoria exclusiva de demonstracao');

INSERT INTO public.item (id, categoria_id, nome, descricao)
VALUES ('550e8400-e29b-41d4-a716-44665544d221',
        '550e8400-e29b-41d4-a716-44665544d220', 'Arroz', 'Pacote de exemplo');

INSERT INTO public.publicacao (id, usuario_id, endereco_id, titulo, descricao) VALUES
  ('550e8400-e29b-41d4-a716-44665544d230',
   '550e8400-e29b-41d4-a716-44665544d201',
   '550e8400-e29b-41d4-a716-44665544d210',
   'Necessidade demonstrativa', 'Familia ficticia busca alimentos'),
  ('550e8400-e29b-41d4-a716-44665544d231',
   '550e8400-e29b-41d4-a716-44665544d202',
   '550e8400-e29b-41d4-a716-44665544d211',
   'Oferta demonstrativa', 'Disponibiliza alimentos em bom estado'),
  ('550e8400-e29b-41d4-a716-44665544d232',
   '550e8400-e29b-41d4-a716-44665544d202',
   '550e8400-e29b-41d4-a716-44665544d211',
   'Campanha demonstrativa', 'Campanha de exemplo');

INSERT INTO public.necessidade (publicacao_id, recorrente)
VALUES ('550e8400-e29b-41d4-a716-44665544d230', TRUE);
INSERT INTO public.oferta (publicacao_id, validade)
VALUES ('550e8400-e29b-41d4-a716-44665544d231', NOW() + INTERVAL '15 days');
INSERT INTO public.campanha (publicacao_id, inicio, fim, forma_entrega)
VALUES ('550e8400-e29b-41d4-a716-44665544d232', CURRENT_DATE,
        CURRENT_DATE + 15, 'Retirada agendada');

INSERT INTO public.item_publicacao
  (id, publicacao_id, item_id, quantidade, unidade, prioridade, condicao)
VALUES
  ('550e8400-e29b-41d4-a716-44665544d240',
   '550e8400-e29b-41d4-a716-44665544d230',
   '550e8400-e29b-41d4-a716-44665544d221', 3, 'pacotes', 'ALTA', NULL),
  ('550e8400-e29b-41d4-a716-44665544d241',
   '550e8400-e29b-41d4-a716-44665544d231',
   '550e8400-e29b-41d4-a716-44665544d221', 8, 'pacotes', NULL, 'NOVO');

-- SELECT: listar publicacoes com detalhes, categoria e item.
SELECT p.titulo, p.status, e.bairro, cat.nome AS categoria, i.nome AS item,
       ip.quantidade, ip.unidade, n.recorrente, o.validade, c.fim
FROM public.publicacao AS p
LEFT JOIN public.endereco AS e ON e.id = p.endereco_id
LEFT JOIN public.item_publicacao AS ip ON ip.publicacao_id = p.id
LEFT JOIN public.item AS i ON i.id = ip.item_id
LEFT JOIN public.categoria AS cat ON cat.id = i.categoria_id
LEFT JOIN public.necessidade AS n ON n.publicacao_id = p.id
LEFT JOIN public.oferta AS o ON o.publicacao_id = p.id
LEFT JOIN public.campanha AS c ON c.publicacao_id = p.id
WHERE p.id IN ('550e8400-e29b-41d4-a716-44665544d230',
               '550e8400-e29b-41d4-a716-44665544d231',
               '550e8400-e29b-41d4-a716-44665544d232')
ORDER BY p.titulo;

-- UPDATE: ajustar quantidade solicitada e pausar uma oferta.
UPDATE public.item_publicacao SET quantidade = 5
WHERE id = '550e8400-e29b-41d4-a716-44665544d240';
UPDATE public.publicacao SET status = 'PAUSADA'
WHERE id = '550e8400-e29b-41d4-a716-44665544d231';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.item_publicacao
                 WHERE id = '550e8400-e29b-41d4-a716-44665544d240'
                   AND quantidade = 5) THEN
    RAISE EXCEPTION 'UPDATE da necessidade nao funcionou';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.publicacao
                 WHERE id = '550e8400-e29b-41d4-a716-44665544d231'
                   AND status = 'PAUSADA') THEN
    RAISE EXCEPTION 'UPDATE do status nao funcionou';
  END IF;
END $$;

-- Cancelamento logico: preserva a publicacao e registra o motivo no historico.
UPDATE public.publicacao
SET status = 'CANCELADA', motivo_cancelamento = 'Item indisponivel'
WHERE id = '550e8400-e29b-41d4-a716-44665544d230';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.publicacao p
      JOIN public.publicacao_evento e ON e.publicacao_id = p.id
      WHERE p.id = '550e8400-e29b-41d4-a716-44665544d230'
        AND p.status = 'CANCELADA' AND p.motivo_cancelamento = 'Item indisponivel'
        AND e.tipo = 'STATUS' AND e.status_anterior = 'ATIVA'
        AND e.status_novo = 'CANCELADA' AND e.motivo = p.motivo_cancelamento)
     OR NOT EXISTS (SELECT 1 FROM public.publicacao_evento
      WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d230' AND tipo = 'CRIACAO') THEN
    RAISE EXCEPTION 'Cancelamento ou historico da publicacao nao registrado';
  END IF;
END $$;

-- DELETE fisico: demonstracao de integridade e cascata, nao fluxo de cancelamento.
DELETE FROM public.publicacao WHERE id = '550e8400-e29b-41d4-a716-44665544d231';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.oferta
             WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d231')
     OR EXISTS (SELECT 1 FROM public.item_publicacao
                WHERE id = '550e8400-e29b-41d4-a716-44665544d241') THEN
    RAISE EXCEPTION 'DELETE da oferta nao respeitou ON DELETE CASCADE';
  END IF;
  IF (SELECT COUNT(*) FROM public.publicacao
      WHERE id IN ('550e8400-e29b-41d4-a716-44665544d230',
                   '550e8400-e29b-41d4-a716-44665544d232')) <> 2 THEN
    RAISE EXCEPTION 'DELETE removeu publicacoes nao relacionadas';
  END IF;
END $$;

ROLLBACK;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.categoria
             WHERE id = '550e8400-e29b-41d4-a716-44665544d220') THEN
    RAISE EXCEPTION 'ROLLBACK nao reverteu os dados de publicacao';
  END IF;
END $$;
SELECT 'OK: catalogo e publicacoes testados com ROLLBACK' AS resultado;
