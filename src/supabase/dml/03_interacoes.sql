-- DOC-BD01 (#120): DML de conversas, doacoes, denuncias e avaliacoes.
-- Esses fluxos representam o esquema; nao afirmam que a API esteja pronta.
BEGIN;

DO $$
BEGIN
  IF current_database() <> 'bemproximo_ci' THEN
    RAISE EXCEPTION 'DML de demonstracao permitido somente em bemproximo_ci';
  END IF;
END $$;

INSERT INTO auth.users (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d301', 'dml.remetente@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d302', 'dml.destinatario@example.org');

INSERT INTO public.usuario (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d301', 'dml.remetente@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d302', 'dml.destinatario@example.org');

INSERT INTO public.usuario_cpf (usuario_id, nome_completo, cpf) VALUES
  ('550e8400-e29b-41d4-a716-44665544d301', 'Doador Exemplo', '52998224725'),
  ('550e8400-e29b-41d4-a716-44665544d302', 'Donatario Exemplo', '12345678909');

INSERT INTO public.categoria (id, nome)
VALUES ('550e8400-e29b-41d4-a716-44665544d320', 'Roupas DML');
INSERT INTO public.item (id, categoria_id, nome)
VALUES ('550e8400-e29b-41d4-a716-44665544d321',
        '550e8400-e29b-41d4-a716-44665544d320', 'Agasalho');

INSERT INTO public.publicacao (id, usuario_id, titulo, descricao)
VALUES ('550e8400-e29b-41d4-a716-44665544d330',
        '550e8400-e29b-41d4-a716-44665544d301',
        'Oferta para doacao', 'Agasalhos ficticios para teste');
INSERT INTO public.oferta (publicacao_id)
VALUES ('550e8400-e29b-41d4-a716-44665544d330');
INSERT INTO public.item_publicacao
  (id, publicacao_id, item_id, quantidade, unidade, condicao)
VALUES ('550e8400-e29b-41d4-a716-44665544d331',
        '550e8400-e29b-41d4-a716-44665544d330',
        '550e8400-e29b-41d4-a716-44665544d321', 3, 'unidades', 'SEMINOVO');

INSERT INTO public.conversa (id, publicacao_id)
VALUES ('550e8400-e29b-41d4-a716-44665544d340',
        '550e8400-e29b-41d4-a716-44665544d330');
INSERT INTO public.conversa_participante (conversa_id, usuario_id) VALUES
  ('550e8400-e29b-41d4-a716-44665544d340',
   '550e8400-e29b-41d4-a716-44665544d301'),
  ('550e8400-e29b-41d4-a716-44665544d340',
   '550e8400-e29b-41d4-a716-44665544d302');

INSERT INTO public.mensagem (id, conversa_id, usuario_remetente_id, conteudo)
VALUES ('550e8400-e29b-41d4-a716-44665544d341',
        '550e8400-e29b-41d4-a716-44665544d340',
        '550e8400-e29b-41d4-a716-44665544d302',
        'Gostaria de receber o agasalho de exemplo.');

INSERT INTO public.doacao (id, publicacao_id, doador_id, donatario_id, conversa_id)
VALUES ('550e8400-e29b-41d4-a716-44665544d350',
        '550e8400-e29b-41d4-a716-44665544d330',
        '550e8400-e29b-41d4-a716-44665544d301',
        '550e8400-e29b-41d4-a716-44665544d302',
        '550e8400-e29b-41d4-a716-44665544d340');
INSERT INTO public.item_doacao (id, doacao_id, item_publicacao_id, quantidade)
VALUES ('550e8400-e29b-41d4-a716-44665544d351',
        '550e8400-e29b-41d4-a716-44665544d350',
        '550e8400-e29b-41d4-a716-44665544d331', 1);

INSERT INTO public.denuncia (id, usuario_id, publicacao_id, motivo, descricao)
VALUES ('550e8400-e29b-41d4-a716-44665544d360',
        '550e8400-e29b-41d4-a716-44665544d302',
        '550e8400-e29b-41d4-a716-44665544d330',
        'Teste ilustrativo', 'Denuncia completamente ficticia');
-- UPDATE: confirmacao, leitura e tratamento de denuncia.
UPDATE public.mensagem SET lida = TRUE
WHERE id = '550e8400-e29b-41d4-a716-44665544d341';
-- SQL demonstra persistencia; participantes, saldo e transicoes sao validados pela API.
UPDATE public.doacao
SET status = 'AGUARDANDO_ENTREGA', forma_entrega = 'Retirada combinada',
    data_combinada = CURRENT_DATE, observacao = 'Retirada de exemplo', versao = versao + 1
WHERE id = '550e8400-e29b-41d4-a716-44665544d350';
UPDATE public.doacao
SET status = 'AGUARDANDO_CONFIRMACAO', confirmada_em = NOW(), versao = versao + 1
WHERE id = '550e8400-e29b-41d4-a716-44665544d350';
UPDATE public.doacao
SET status = 'CONCLUIDA', concluida_em = NOW(), versao = versao + 1
WHERE id = '550e8400-e29b-41d4-a716-44665544d350';
UPDATE public.denuncia SET status = 'EM_ANALISE'
WHERE id = '550e8400-e29b-41d4-a716-44665544d360';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.doacao AS d
    JOIN public.mensagem AS m ON m.conversa_id = d.conversa_id
    JOIN public.denuncia AS den ON den.publicacao_id = d.publicacao_id
    WHERE d.id = '550e8400-e29b-41d4-a716-44665544d350'
      AND d.status = 'CONCLUIDA'
      AND d.concluida_em IS NOT NULL
      AND m.lida
      AND den.status = 'EM_ANALISE'
  ) THEN
    RAISE EXCEPTION 'UPDATE de doacao, mensagem ou denuncia falhou';
  END IF;
END $$;

-- Avaliacao da doacao concluida e avaliacao institucional sem comentario.
INSERT INTO public.avaliacao (id, avaliador_id, avaliado_id, doacao_id, nota, comentario, feedback)
VALUES ('550e8400-e29b-41d4-a716-44665544d370',
        '550e8400-e29b-41d4-a716-44665544d302',
        '550e8400-e29b-41d4-a716-44665544d301',
        '550e8400-e29b-41d4-a716-44665544d350', 5, 'Avaliacao ficticia', ARRAY['Pontual','Cordial']);

INSERT INTO auth.users (id, email)
VALUES ('550e8400-e29b-41d4-a716-44665544d303', 'dml.ong@example.org');
INSERT INTO public.usuario (id, email)
VALUES ('550e8400-e29b-41d4-a716-44665544d303', 'dml.ong@example.org');
INSERT INTO public.usuario_cnpj (usuario_id, cnpj, razao_social, nome_fantasia)
VALUES ('550e8400-e29b-41d4-a716-44665544d303', '11444777000161', 'ONG Exemplo', 'ONG DML');
INSERT INTO public.instituicao (usuario_cnpj_id, tipo_instituicao, nome_responsavel)
VALUES ('550e8400-e29b-41d4-a716-44665544d303', 'ONG', 'Responsavel Exemplo');
INSERT INTO public.avaliacao (id, avaliador_id, avaliado_id, nota, feedback)
VALUES ('550e8400-e29b-41d4-a716-44665544d371',
        '550e8400-e29b-41d4-a716-44665544d302',
        '550e8400-e29b-41d4-a716-44665544d303', 4, ARRAY['Boa organização']);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.avaliacao (avaliador_id, avaliado_id, doacao_id, nota)
    SELECT avaliador_id, avaliado_id, doacao_id, nota FROM public.avaliacao
    WHERE id = '550e8400-e29b-41d4-a716-44665544d370';
    RAISE EXCEPTION 'Avaliacao duplicada de doacao aceita';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.avaliacao (avaliador_id, avaliado_id, nota)
    SELECT avaliador_id, avaliado_id, nota FROM public.avaliacao
    WHERE id = '550e8400-e29b-41d4-a716-44665544d371';
    RAISE EXCEPTION 'Avaliacao institucional duplicada aceita';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF NOT EXISTS (SELECT 1 FROM public.avaliacao
      WHERE id = '550e8400-e29b-41d4-a716-44665544d370'
        AND feedback = ARRAY['Pontual','Cordial'])
     OR NOT EXISTS (SELECT 1 FROM public.avaliacao
      WHERE id = '550e8400-e29b-41d4-a716-44665544d371'
        AND doacao_id IS NULL AND comentario IS NULL AND feedback = ARRAY['Boa organização'])
     OR NOT EXISTS (SELECT 1 FROM public.doacao
      WHERE id = '550e8400-e29b-41d4-a716-44665544d350'
        AND versao = 4 AND data_combinada = CURRENT_DATE AND forma_entrega = 'Retirada combinada') THEN
    RAISE EXCEPTION 'Avaliacao ou dados da negociacao divergentes';
  END IF;
END $$;

-- Nova negociacao na mesma conversa apos encerrar a anterior.
INSERT INTO public.doacao (id, publicacao_id, doador_id, donatario_id, conversa_id)
SELECT '550e8400-e29b-41d4-a716-44665544d352', publicacao_id, doador_id, donatario_id, conversa_id
FROM public.doacao WHERE id = '550e8400-e29b-41d4-a716-44665544d350';
INSERT INTO public.inicio_doacao (id, usuario_id, conversa_id, doacao_id, itens)
VALUES ('550e8400-e29b-41d4-a716-44665544d353',
        '550e8400-e29b-41d4-a716-44665544d302',
        '550e8400-e29b-41d4-a716-44665544d340',
        '550e8400-e29b-41d4-a716-44665544d352',
        '[{"itemPublicacaoId":"550e8400-e29b-41d4-a716-44665544d331","quantidade":1}]'::jsonb);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.doacao (publicacao_id, doador_id, donatario_id, conversa_id)
    SELECT publicacao_id, doador_id, donatario_id, conversa_id FROM public.doacao
    WHERE id = '550e8400-e29b-41d4-a716-44665544d352';
    RAISE EXCEPTION 'Duas doacoes em andamento na mesma conversa foram aceitas';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF NOT EXISTS (SELECT 1 FROM public.inicio_doacao
      WHERE id = '550e8400-e29b-41d4-a716-44665544d353'
        AND doacao_id = '550e8400-e29b-41d4-a716-44665544d352') THEN
    RAISE EXCEPTION 'Solicitacao de inicio nao registrada';
  END IF;
END $$;

-- SELECT: consultar conversa e doacao; listar denuncia e avaliacao.
SELECT d.status, p.titulo, m.conteudo, id.quantidade AS quantidade_doada,
       a.nota, den.status AS status_denuncia
FROM public.doacao AS d
JOIN public.publicacao AS p ON p.id = d.publicacao_id
JOIN public.item_doacao AS id ON id.doacao_id = d.id
JOIN public.conversa AS c ON c.id = d.conversa_id
JOIN public.mensagem AS m ON m.conversa_id = c.id
LEFT JOIN public.avaliacao AS a ON a.doacao_id = d.id
LEFT JOIN public.denuncia AS den ON den.publicacao_id = p.id
WHERE d.id = '550e8400-e29b-41d4-a716-44665544d350';

-- DELETE: apagar uma mensagem demonstrativa, sem remover a conversa.
DELETE FROM public.mensagem
WHERE id = '550e8400-e29b-41d4-a716-44665544d341';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.mensagem
             WHERE id = '550e8400-e29b-41d4-a716-44665544d341') THEN
    RAISE EXCEPTION 'DELETE de mensagem falhou';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.conversa
                 WHERE id = '550e8400-e29b-41d4-a716-44665544d340') THEN
    RAISE EXCEPTION 'DELETE removeu conversa indevidamente';
  END IF;
END $$;

ROLLBACK;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.doacao
             WHERE id = '550e8400-e29b-41d4-a716-44665544d350') THEN
    RAISE EXCEPTION 'ROLLBACK nao reverteu a doacao';
  END IF;
END $$;
SELECT 'OK: interacoes testadas com ROLLBACK' AS resultado;
