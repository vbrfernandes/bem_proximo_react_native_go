-- Regressao de funcoes e triggers. Executar SOMENTE no banco CI descartavel.
-- Todas as insercoes e alteracoes deste arquivo sao revertidas.
BEGIN;

DO $$
DECLARE
    fixadas INTEGER;
    restritas INTEGER;
BEGIN
    SELECT COUNT(*) INTO fixadas
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
          'atualizar_usuario_timestamp',
          'atualizar_publicacao_timestamp',
          'update_updated_at'
      )
      AND 'search_path=""' = ANY(p.proconfig);

    IF fixadas <> 3 THEN
        RAISE EXCEPTION 'search_path: esperadas 3 funcoes protegidas, encontradas %', fixadas;
    END IF;

    SELECT COUNT(*) INTO restritas
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('sincronizar_email_usuario', 'rls_auto_enable')
      AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
      AND NOT has_function_privilege('authenticated', p.oid, 'EXECUTE')
      AND has_function_privilege('postgres', p.oid, 'EXECUTE');

    IF restritas <> 2 THEN
        RAISE EXCEPTION 'Permissoes: esperadas 2 funcoes privilegiadas restritas, encontradas %', restritas;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger t
        WHERE t.tgname = 'trg_sincronizar_email_usuario'
          AND t.tgrelid = 'auth.users'::regclass
          AND t.tgenabled = 'O'
    ) THEN
        RAISE EXCEPTION 'Trigger de sincronizacao de email ausente/desabilitado';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_event_trigger
        WHERE evtname = 'ensure_rls' AND evtenabled = 'O'
    ) THEN
        RAISE EXCEPTION 'Event trigger ensure_rls ausente/desabilitado';
    END IF;
END
$$;

-- Cria apenas dados ficticios sob ROLLBACK.
INSERT INTO public.usuario (id, email)
VALUES ('550e8400-e29b-41d4-a716-446655440001', 'ana@example.org');

INSERT INTO public.publicacao (usuario_id, titulo, descricao)
VALUES ('550e8400-e29b-41d4-a716-446655440001', 'Publicacao de regressao', 'Teste CI');

-- Os triggers devem sobrescrever a data artificial fornecida no UPDATE.
UPDATE public.usuario
SET telefone = '31999999999', atualizado_em = '2000-01-01T00:00:00Z'
WHERE id = '550e8400-e29b-41d4-a716-446655440001';

UPDATE public.publicacao
SET titulo = 'Publicacao validada', atualizado_em = '2000-01-01T00:00:00Z'
WHERE usuario_id = '550e8400-e29b-41d4-a716-446655440001';

-- Atualizar auth.users deve continuar acionando o trigger SECURITY DEFINER.
UPDATE auth.users
SET email = 'ana.alterada@example.org'
WHERE id = '550e8400-e29b-41d4-a716-446655440001';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.usuario
        WHERE id = '550e8400-e29b-41d4-a716-446655440001'
          AND email = 'ana.alterada@example.org'
          AND atualizado_em >= transaction_timestamp() - INTERVAL '1 minute'
    ) THEN
        RAISE EXCEPTION 'Sincronizacao de email ou timestamp de usuario falhou';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.publicacao
        WHERE usuario_id = '550e8400-e29b-41d4-a716-446655440001'
          AND titulo = 'Publicacao validada'
          AND atualizado_em >= transaction_timestamp() - INTERVAL '1 minute'
    ) THEN
        RAISE EXCEPTION 'Timestamp de publicacao falhou';
    END IF;
END
$$;

CREATE TABLE public.__ci_tabela_com_rls (
    id INTEGER PRIMARY KEY
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_class
        WHERE oid = 'public.__ci_tabela_com_rls'::regclass
          AND relrowsecurity
    ) THEN
        RAISE EXCEPTION 'Event trigger ensure_rls nao habilitou RLS automaticamente';
    END IF;
END
$$;

ROLLBACK;

SELECT 'OK: grants, search_path, sincronizacao, timestamps e RLS automatica' AS resultado;

-- Histórico #223: não pode ficar acessível via Data API.
BEGIN;
DO $$
DECLARE papel TEXT;
BEGIN
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.publicacao_evento'::regclass) THEN
        RAISE EXCEPTION 'Histórico privado sem RLS';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid='public.registrar_publicacao_evento()'::regprocedure
        AND NOT prosecdef AND 'search_path=""'=ANY(proconfig)) THEN
        RAISE EXCEPTION 'Trigger de histórico com contexto inseguro';
    END IF;
    FOREACH papel IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF has_table_privilege(papel,'public.publicacao_evento','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
            OR has_sequence_privilege(papel,'public.publicacao_evento_id_seq','USAGE,SELECT,UPDATE')
            OR has_function_privilege(papel,'public.registrar_publicacao_evento()','EXECUTE') THEN
            RAISE EXCEPTION 'Privilégio indevido no histórico: %',papel;
        END IF;
    END LOOP;
END;
$$;
ROLLBACK;
