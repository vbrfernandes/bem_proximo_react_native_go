-- Execute em banco de teste com as migrations aplicadas.
BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
    ('c4500000-0000-4000-8000-000000000001', 'cpf-249@example.test',
     '{"bem_proximo_cadastro":{"tipo":"CPF","documento":"98765432100"},"origem":"teste"}'),
    ('c4500000-0000-4000-8000-000000000002', 'cnpj-249@example.test', '{}');

INSERT INTO auth.identities (provider_id, user_id, identity_data, provider)
VALUES ('c4500000-0000-4000-8000-000000000001', 'c4500000-0000-4000-8000-000000000001',
        '{"sub":"c4500000-0000-4000-8000-000000000001","bem_proximo_cadastro":{"tipo":"CPF","documento":"98765432100"}}',
        'email');

INSERT INTO public.usuario (id, email)
VALUES
    ('c4500000-0000-4000-8000-000000000001', 'cpf-249@example.test'),
    ('c4500000-0000-4000-8000-000000000002', 'cnpj-249@example.test');

INSERT INTO public.usuario_cpf (usuario_id, cpf, nome_completo)
VALUES ('c4500000-0000-4000-8000-000000000001', '98765432100', 'Pessoa Sintética');

INSERT INTO public.usuario_cnpj (usuario_id, cnpj, razao_social, nome_fantasia)
VALUES ('c4500000-0000-4000-8000-000000000002', '12ABC34501DE35', 'Organização Sintética', 'Teste');

DO $$
BEGIN
    IF (SELECT raw_user_meta_data FROM auth.users
        WHERE id = 'c4500000-0000-4000-8000-000000000001')
        IS DISTINCT FROM '{"origem":"teste"}'::jsonb THEN
        RAISE EXCEPTION 'O documento temporário deve sair dos dados do usuário';
    END IF;
    IF (SELECT identity_data FROM auth.identities
        WHERE provider_id = 'c4500000-0000-4000-8000-000000000001' AND provider = 'email')
        IS DISTINCT FROM '{"sub":"c4500000-0000-4000-8000-000000000001"}'::jsonb THEN
        RAISE EXCEPTION 'O documento temporário deve sair dos dados da identidade';
    END IF;
    IF has_function_privilege('anon', 'public.validar_documento_cadastro(jsonb)', 'EXECUTE')
       OR has_function_privilege('authenticated', 'public.validar_documento_cadastro(jsonb)', 'EXECUTE') THEN
        RAISE EXCEPTION 'A verificação de documento deve ser exclusiva do Auth';
    END IF;
END;
$$;

SET LOCAL ROLE supabase_auth_admin;

DO $$
DECLARE
    caso record;
    resultado jsonb;
BEGIN
    FOR caso IN
        SELECT * FROM (VALUES
            ('CPF', '987.654.321-00', 'BP_CADASTRO_DOCUMENTO_EM_USO'),
            ('CNPJ', '12.abc.345/01de-35', 'BP_CADASTRO_DOCUMENTO_EM_USO'),
            ('CPF', '12345678909', NULL),
            ('CNPJ', '98XYZ76501DE24', NULL),
            ('CPF', '987', 'BP_CADASTRO_DOCUMENTO_INVALIDO'),
            (NULL, NULL, 'BP_CADASTRO_DOCUMENTO_INVALIDO')
        ) AS casos(tipo, documento, mensagem)
    LOOP
        resultado := public.validar_documento_cadastro(jsonb_build_object(
            'user', jsonb_build_object('user_metadata', jsonb_build_object(
                'bem_proximo_cadastro', jsonb_build_object('tipo', caso.tipo, 'documento', caso.documento)
            ))
        ));
        IF (resultado #>> '{error,message}') IS DISTINCT FROM caso.mensagem
           OR (caso.mensagem IS NULL AND resultado IS DISTINCT FROM '{}'::jsonb) THEN
            RAISE EXCEPTION 'Resposta inesperada para tipo % e caso %', caso.tipo, caso.mensagem;
        END IF;
    END LOOP;
END;
$$;

ROLLBACK;
