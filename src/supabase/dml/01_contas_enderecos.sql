-- DOC-BD01 (#120): demonstracao de cadastro, consulta, alteracao e exclusao.
-- Executar somente no banco descartavel bemproximo_ci, apos as migrations.
-- Cada identidade Auth e criada ficticiamente dentro da transacao.
BEGIN;

DO $$
BEGIN
  IF current_database() <> 'bemproximo_ci' THEN
    RAISE EXCEPTION 'DML de demonstracao permitido somente em bemproximo_ci';
  END IF;
END $$;

INSERT INTO auth.users (id, email) VALUES
  ('550e8400-e29b-41d4-a716-44665544d101', 'dml.pessoa@example.org'),
  ('550e8400-e29b-41d4-a716-44665544d102', 'dml.instituicao@example.org');

INSERT INTO public.usuario (id, email, telefone) VALUES
  ('550e8400-e29b-41d4-a716-44665544d101', 'dml.pessoa@example.org', NULL),
  ('550e8400-e29b-41d4-a716-44665544d102', 'dml.instituicao@example.org', '31999990000');

INSERT INTO public.usuario_cpf (usuario_id, nome_completo, cpf)
VALUES ('550e8400-e29b-41d4-a716-44665544d101', 'Pessoa de Exemplo', '52998224725');

INSERT INTO public.usuario_cnpj (usuario_id, cnpj, razao_social, nome_fantasia)
VALUES ('550e8400-e29b-41d4-a716-44665544d102', '11444777000161',
        'Instituicao Ficticia Ltda', 'Instituicao Exemplo');

INSERT INTO public.instituicao (usuario_cnpj_id, tipo_instituicao, nome_responsavel)
VALUES ('550e8400-e29b-41d4-a716-44665544d102', 'ONG', 'Responsavel Exemplo');

INSERT INTO public.endereco (id, usuario_id, cep, logradouro, numero, bairro, cidade, estado)
VALUES
  ('550e8400-e29b-41d4-a716-44665544d110',
   '550e8400-e29b-41d4-a716-44665544d101',
   '30130009', 'Rua de Exemplo', '100', 'Centro', 'Belo Horizonte', 'MG'),
  ('550e8400-e29b-41d4-a716-44665544d111',
   '550e8400-e29b-41d4-a716-44665544d102',
   NULL, NULL, NULL, 'Savassi', 'Belo Horizonte', 'MG');

-- SELECT: consulta dos perfis sem senha, com especializacoes.
SELECT u.id, u.email, u.telefone, pf.nome_completo, pj.nome_fantasia,
       ins.nome_responsavel, e.bairro, e.cidade
FROM public.usuario AS u
LEFT JOIN public.usuario_cpf AS pf ON pf.usuario_id = u.id
LEFT JOIN public.usuario_cnpj AS pj ON pj.usuario_id = u.id
LEFT JOIN public.instituicao AS ins ON ins.usuario_cnpj_id = pj.usuario_id
LEFT JOIN public.endereco AS e ON e.usuario_id = u.id
WHERE u.id IN ('550e8400-e29b-41d4-a716-44665544d101',
               '550e8400-e29b-41d4-a716-44665544d102')
ORDER BY u.email;

-- UPDATE: edicao de perfil e endereco, respeitando os limites do esquema.
UPDATE public.usuario SET telefone = '31999991111'
WHERE id = '550e8400-e29b-41d4-a716-44665544d101';
UPDATE public.usuario_cpf SET nome_completo = 'Pessoa Ficticia Atualizada'
WHERE usuario_id = '550e8400-e29b-41d4-a716-44665544d101';
UPDATE public.endereco SET bairro = 'Funcionarios'
WHERE id = '550e8400-e29b-41d4-a716-44665544d110';

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.usuario
      WHERE id IN ('550e8400-e29b-41d4-a716-44665544d101',
                   '550e8400-e29b-41d4-a716-44665544d102')) <> 2 THEN
    RAISE EXCEPTION 'Falha na insercao das contas';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.usuario AS u
    JOIN public.usuario_cpf AS pf ON pf.usuario_id = u.id
    JOIN public.endereco AS e ON e.usuario_id = u.id
    WHERE u.id = '550e8400-e29b-41d4-a716-44665544d101'
      AND u.telefone = '31999991111'
      AND pf.nome_completo = 'Pessoa Ficticia Atualizada'
      AND e.bairro = 'Funcionarios'
  ) THEN
    RAISE EXCEPTION 'Falha na atualizacao do perfil/endereco';
  END IF;
END $$;

-- Endereco principal: troca atomica e restricao de unicidade.
UPDATE public.endereco SET principal = TRUE
WHERE id = '550e8400-e29b-41d4-a716-44665544d110';
INSERT INTO public.endereco (id, usuario_id, bairro, cidade, estado)
VALUES ('550e8400-e29b-41d4-a716-44665544d112',
        '550e8400-e29b-41d4-a716-44665544d101', 'Centro', 'Belo Horizonte', 'MG');
DO $$
BEGIN
  BEGIN
    UPDATE public.endereco SET principal = TRUE
    WHERE id = '550e8400-e29b-41d4-a716-44665544d112';
    RAISE EXCEPTION 'Dois enderecos principais foram aceitos';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
END $$;
UPDATE public.endereco SET principal = FALSE
WHERE id = '550e8400-e29b-41d4-a716-44665544d110';
UPDATE public.endereco SET principal = TRUE
WHERE id = '550e8400-e29b-41d4-a716-44665544d112';

-- Preferencias independentes e exclusao logica preservando o cadastro.
INSERT INTO public.preferencia_localizacao (usuario_id, usar_localizacao, aparecer_mapa)
VALUES ('550e8400-e29b-41d4-a716-44665544d101', TRUE, FALSE);
UPDATE public.preferencia_localizacao SET usar_localizacao = FALSE, atualizado_em = NOW()
WHERE usuario_id = '550e8400-e29b-41d4-a716-44665544d101';
UPDATE public.usuario SET status = 'EXCLUIDA', excluido_em = NOW()
WHERE id = '550e8400-e29b-41d4-a716-44665544d102';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.endereco
      WHERE id = '550e8400-e29b-41d4-a716-44665544d112' AND principal AND criado_em IS NOT NULL)
     OR EXISTS (SELECT 1 FROM public.endereco
      WHERE id = '550e8400-e29b-41d4-a716-44665544d110' AND principal)
     OR NOT EXISTS (SELECT 1 FROM public.preferencia_localizacao
      WHERE usuario_id = '550e8400-e29b-41d4-a716-44665544d101'
        AND NOT usar_localizacao AND NOT aparecer_mapa)
     OR NOT EXISTS (SELECT 1 FROM public.usuario
      WHERE id = '550e8400-e29b-41d4-a716-44665544d102'
        AND status = 'EXCLUIDA' AND excluido_em IS NOT NULL) THEN
    RAISE EXCEPTION 'Falha em endereco principal, preferencias ou exclusao logica';
  END IF;
END $$;

-- DELETE: remocao de um endereco de demonstracao.
DELETE FROM public.endereco WHERE id = '550e8400-e29b-41d4-a716-44665544d111';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.endereco
             WHERE id = '550e8400-e29b-41d4-a716-44665544d111') THEN
    RAISE EXCEPTION 'DELETE de endereco nao funcionou';
  END IF;
END $$;

ROLLBACK;

-- Evidencia de que nenhum dado ficticio foi mantido.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users
             WHERE id = '550e8400-e29b-41d4-a716-44665544d101') THEN
    RAISE EXCEPTION 'ROLLBACK nao reverteu o cadastro de teste';
  END IF;
END $$;

SELECT 'OK: cadastro/perfil/endereco testados com ROLLBACK' AS resultado;
