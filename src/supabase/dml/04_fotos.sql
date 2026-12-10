-- Exemplos DML das fotos de publicacoes e da foto de perfil (#297, #343).
-- Mostram o modelo fisico (metadados, filas de limpeza e restricoes); nao afirmam
-- que os arquivos existam no Supabase Storage nem que toda a API esteja pronta.
BEGIN;

DO $$
BEGIN
  IF current_database() <> 'bemproximo_ci' THEN
    RAISE EXCEPTION 'DML de demonstracao permitido somente em bemproximo_ci';
  END IF;
END $$;

INSERT INTO auth.users (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d401', 'dml.foto.dono@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d402', 'dml.foto.interessado@example.org');

INSERT INTO public.usuario (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d401', 'dml.foto.dono@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d402', 'dml.foto.interessado@example.org');

INSERT INTO public.usuario_cpf (usuario_id, nome_completo, cpf) VALUES
  ('550e8400-e29b-41d4-a716-44665544d401', 'Dono Foto Exemplo', '52998224725'),
  ('550e8400-e29b-41d4-a716-44665544d402', 'Interessado Foto Exemplo', '12345678909');

INSERT INTO public.publicacao (id, usuario_id, titulo, descricao)
VALUES ('550e8400-e29b-41d4-a716-44665544d410',
        '550e8400-e29b-41d4-a716-44665544d401',
        'Oferta com fotos', 'Publicacao ficticia para testar fotos');
INSERT INTO public.oferta (publicacao_id)
VALUES ('550e8400-e29b-41d4-a716-44665544d410');

-- Fotos da publicacao: apenas metadados; o arquivo fica no bucket privado.
INSERT INTO public.publicacao_foto
  (id, publicacao_id, caminho_storage, tipo_mime, tamanho_bytes, ordem)
VALUES
  ('550e8400-e29b-41d4-a716-44665544d411', '550e8400-e29b-41d4-a716-44665544d410',
   '550e8400-e29b-41d4-a716-44665544d410/d411.jpg', 'image/jpeg', 120000, 1),
  ('550e8400-e29b-41d4-a716-44665544d412', '550e8400-e29b-41d4-a716-44665544d410',
   '550e8400-e29b-41d4-a716-44665544d410/d412.png', 'image/png', 250000, 2),
  ('550e8400-e29b-41d4-a716-44665544d413', '550e8400-e29b-41d4-a716-44665544d410',
   '550e8400-e29b-41d4-a716-44665544d410/d413.webp', 'image/webp', 90000, 3);

SELECT ordem, tipo_mime, tamanho_bytes
FROM public.publicacao_foto
WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d410'
ORDER BY ordem;

-- Restricoes: ordem 1 a 5 unica, tipos permitidos, tamanho ate 5 MiB.
DO $$
BEGIN
  BEGIN
    INSERT INTO public.publicacao_foto (publicacao_id, caminho_storage, tipo_mime, tamanho_bytes, ordem)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410', 'dml/ordem-repetida.jpg', 'image/jpeg', 1000, 1);
    RAISE EXCEPTION 'Ordem repetida aceita';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.publicacao_foto (publicacao_id, caminho_storage, tipo_mime, tamanho_bytes, ordem)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410', 'dml/ordem-6.jpg', 'image/jpeg', 1000, 6);
    RAISE EXCEPTION 'Ordem fora de 1 a 5 aceita';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.publicacao_foto (publicacao_id, caminho_storage, tipo_mime, tamanho_bytes, ordem)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410', 'dml/gif.gif', 'image/gif', 1000, 4);
    RAISE EXCEPTION 'Tipo de arquivo nao permitido aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.publicacao_foto (publicacao_id, caminho_storage, tipo_mime, tamanho_bytes, ordem)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410', 'dml/grande.jpg', 'image/jpeg', 5242881, 4);
    RAISE EXCEPTION 'Arquivo acima de 5 MiB aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- Trocar o arquivo de uma foto e remover outra enfileira os caminhos antigos
-- na fila de limpeza do Storage.
UPDATE public.publicacao_foto
SET caminho_storage = '550e8400-e29b-41d4-a716-44665544d410/d411-novo.jpg'
WHERE id = '550e8400-e29b-41d4-a716-44665544d411';
DELETE FROM public.publicacao_foto
WHERE id = '550e8400-e29b-41d4-a716-44665544d413';

SELECT caminho_storage FROM public.publicacao_foto_limpeza ORDER BY caminho_storage;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.publicacao_foto_limpeza
      WHERE caminho_storage IN (
        '550e8400-e29b-41d4-a716-44665544d410/d411.jpg',
        '550e8400-e29b-41d4-a716-44665544d410/d413.webp')) <> 2 THEN
    RAISE EXCEPTION 'Fila de limpeza de fotos de publicacao incorreta';
  END IF;
END $$;

-- Idempotencia do envio e registro de operacoes para reconciliacao.
INSERT INTO public.publicacao_foto_envio (publicacao_id, solicitacao_id, foto_id, hash_sha256)
VALUES ('550e8400-e29b-41d4-a716-44665544d410',
        '550e8400-e29b-41d4-a716-44665544d420',
        '550e8400-e29b-41d4-a716-44665544d411',
        repeat('a', 64));

INSERT INTO public.publicacao_foto_operacao
  (publicacao_id, chave, operacao, alvo, estado, foto, hash_sha256)
VALUES ('550e8400-e29b-41d4-a716-44665544d410',
        '550e8400-e29b-41d4-a716-44665544d421',
        'adicionar', '', 'CONFIRMADA',
        '{"id":"550e8400-e29b-41d4-a716-44665544d411","ordem":1}'::jsonb,
        repeat('b', 64));

DO $$
BEGIN
  BEGIN
    INSERT INTO public.publicacao_foto_envio (publicacao_id, solicitacao_id, foto_id, hash_sha256)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410',
            '550e8400-e29b-41d4-a716-44665544d420',
            '550e8400-e29b-41d4-a716-44665544d411', repeat('c', 64));
    RAISE EXCEPTION 'Solicitacao de envio repetida aceita';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.publicacao_foto_envio (publicacao_id, solicitacao_id, foto_id, hash_sha256)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410',
            '550e8400-e29b-41d4-a716-44665544d422',
            '550e8400-e29b-41d4-a716-44665544d411', 'hash-invalido');
    RAISE EXCEPTION 'Hash invalido aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.publicacao_foto_operacao (publicacao_id, chave, operacao, alvo, estado)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410',
            '550e8400-e29b-41d4-a716-44665544d423', 'girar', '', 'CONFIRMADA');
    RAISE EXCEPTION 'Operacao desconhecida aceita';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- Envio inicial pendente: o banco impede iniciar doacao ate a finalizacao.
UPDATE public.publicacao
SET fotos_pendentes = TRUE, fotos_versao = fotos_versao + 1
WHERE id = '550e8400-e29b-41d4-a716-44665544d410';

DO $$
BEGIN
  BEGIN
    INSERT INTO public.doacao (publicacao_id, doador_id, donatario_id)
    VALUES ('550e8400-e29b-41d4-a716-44665544d410',
            '550e8400-e29b-41d4-a716-44665544d401',
            '550e8400-e29b-41d4-a716-44665544d402');
    RAISE EXCEPTION 'Doacao aceita com fotos pendentes';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

UPDATE public.publicacao SET fotos_pendentes = FALSE
WHERE id = '550e8400-e29b-41d4-a716-44665544d410';
INSERT INTO public.doacao (publicacao_id, doador_id, donatario_id)
VALUES ('550e8400-e29b-41d4-a716-44665544d410',
        '550e8400-e29b-41d4-a716-44665544d401',
        '550e8400-e29b-41d4-a716-44665544d402');

-- Foto de perfil: uma por usuario; o caminho precisa comecar pelo id do titular.
INSERT INTO public.perfil_foto (usuario_id, caminho)
VALUES ('550e8400-e29b-41d4-a716-44665544d401',
        '550e8400-e29b-41d4-a716-44665544d401/550e8400-e29b-41d4-a716-44665544d430.jpg');

DO $$
BEGIN
  BEGIN
    INSERT INTO public.perfil_foto (usuario_id, caminho)
    VALUES ('550e8400-e29b-41d4-a716-44665544d402',
            '550e8400-e29b-41d4-a716-44665544d401/550e8400-e29b-41d4-a716-44665544d431.jpg');
    RAISE EXCEPTION 'Caminho de outro usuario aceito';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.perfil_foto (usuario_id, caminho)
    VALUES ('550e8400-e29b-41d4-a716-44665544d402',
            '550e8400-e29b-41d4-a716-44665544d402/arquivo.gif');
    RAISE EXCEPTION 'Extensao nao permitida aceita';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- Trocar a foto enfileira o arquivo anterior para limpeza.
UPDATE public.perfil_foto
SET caminho = '550e8400-e29b-41d4-a716-44665544d401/550e8400-e29b-41d4-a716-44665544d432.png'
WHERE usuario_id = '550e8400-e29b-41d4-a716-44665544d401';

-- Excluir a conta (exclusao logica) remove a foto e enfileira o arquivo atual.
UPDATE public.usuario SET status = 'EXCLUIDA'
WHERE id = '550e8400-e29b-41d4-a716-44665544d401';

SELECT caminho FROM public.perfil_foto_limpeza ORDER BY caminho;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.perfil_foto
             WHERE usuario_id = '550e8400-e29b-41d4-a716-44665544d401') THEN
    RAISE EXCEPTION 'Foto de conta excluida nao foi removida';
  END IF;
  IF (SELECT count(*) FROM public.perfil_foto_limpeza
      WHERE caminho LIKE '550e8400-e29b-41d4-a716-44665544d401/%') <> 2 THEN
    RAISE EXCEPTION 'Fila de limpeza de fotos de perfil incorreta';
  END IF;
END $$;

-- Excluir fisicamente a publicacao remove fotos, envios e operacoes em cascata
-- (a doacao criada acima impede o DELETE; ela e removida antes).
DELETE FROM public.doacao WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d410';
DELETE FROM public.publicacao WHERE id = '550e8400-e29b-41d4-a716-44665544d410';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.publicacao_foto
             WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d410')
     OR EXISTS (SELECT 1 FROM public.publicacao_foto_envio
                WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d410')
     OR EXISTS (SELECT 1 FROM public.publicacao_foto_operacao
                WHERE publicacao_id = '550e8400-e29b-41d4-a716-44665544d410') THEN
    RAISE EXCEPTION 'DELETE de publicacao nao removeu fotos em cascata';
  END IF;
END $$;

ROLLBACK;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.publicacao
             WHERE id = '550e8400-e29b-41d4-a716-44665544d410')
     OR EXISTS (SELECT 1 FROM public.perfil_foto_limpeza) THEN
    RAISE EXCEPTION 'ROLLBACK nao reverteu as fotos';
  END IF;
END $$;
SELECT 'OK: fotos de publicacoes e de perfil testadas com ROLLBACK' AS resultado;
