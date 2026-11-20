BEGIN;

-- Executado pelo Auth apenas ao criar uma identidade. A unicidade do perfil
-- continua definitiva, inclusive quando duas confirmações concorrem.
CREATE FUNCTION public.validar_documento_cadastro(evento jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    entrada jsonb := evento #> '{user,user_metadata,bem_proximo_cadastro}';
    tipo text := entrada ->> 'tipo';
    documento text := entrada ->> 'documento';
    ocupado boolean;
BEGIN
    IF tipo = 'CPF' THEN
        documento := regexp_replace(documento, '[^0-9]', '', 'g');
        IF documento ~ '^[0-9]{11}$' THEN
            SELECT EXISTS (
                SELECT 1 FROM public.usuario_cpf WHERE cpf = documento
            ) INTO ocupado;
        END IF;
    ELSIF tipo = 'CNPJ' THEN
        documento := upper(regexp_replace(documento, '[^A-Za-z0-9]', '', 'g') COLLATE "C");
        IF documento ~ '^[A-Z0-9]{12}[0-9]{2}$' THEN
            SELECT EXISTS (
                SELECT 1 FROM public.usuario_cnpj WHERE cnpj = documento
            ) INTO ocupado;
        END IF;
    END IF;

    IF ocupado IS NULL THEN
        RETURN '{"error":{"http_code":400,"message":"BP_CADASTRO_DOCUMENTO_INVALIDO"}}'::jsonb;
    END IF;
    IF ocupado THEN
        RETURN '{"error":{"http_code":409,"message":"BP_CADASTRO_DOCUMENTO_EM_USO"}}'::jsonb;
    END IF;
    RETURN '{}'::jsonb;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.validar_documento_cadastro(jsonb)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validar_documento_cadastro(jsonb)
    TO supabase_auth_admin;

-- O Auth copia os dados da requisição para ambos os registros. O documento
-- serve só à checagem e deve sair antes da gravação, inclusive com o hook desligado.
CREATE FUNCTION public.remover_documento_temporario_cadastro()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF TG_TABLE_NAME = 'users' THEN
        NEW.raw_user_meta_data := NEW.raw_user_meta_data - 'bem_proximo_cadastro';
    ELSE
        NEW.identity_data := NEW.identity_data - 'bem_proximo_cadastro';
    END IF;
    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.remover_documento_temporario_cadastro()
    FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER trg_remover_documento_temporario_usuario
BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.remover_documento_temporario_cadastro();

CREATE TRIGGER trg_remover_documento_temporario_identidade
BEFORE INSERT ON auth.identities
FOR EACH ROW EXECUTE FUNCTION public.remover_documento_temporario_cadastro();

COMMIT;
