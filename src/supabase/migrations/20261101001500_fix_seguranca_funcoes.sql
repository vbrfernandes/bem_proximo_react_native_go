BEGIN;

-- As tres funcoes de timestamp executam apenas operacoes do pg_catalog.
-- Fixar search_path evita resolucao por schemas mutaveis sem alterar triggers.
ALTER FUNCTION public.atualizar_usuario_timestamp()
    SET search_path = '';

ALTER FUNCTION public.atualizar_publicacao_timestamp()
    SET search_path = '';

ALTER FUNCTION public.update_updated_at()
    SET search_path = '';

-- Essa funcao e acionada pelo trigger de auth.users, nao por clientes da API.
-- Revoga privilegios herdados de PUBLIC e grants diretos, sem alterar seu
-- SECURITY DEFINER, seu owner ou o trigger existente.
REVOKE EXECUTE ON FUNCTION public.sincronizar_email_usuario()
    FROM PUBLIC, anon, authenticated;

-- O event trigger ensure_rls / funcao rls_auto_enable existe no Supabase
-- hospedado, mas nao faz parte das migrations de uma base PostgreSQL vazia.
-- Aplicar o endurecimento somente quando a funcao estiver instalada.
DO $$
BEGIN
    IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
        EXECUTE '
            REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
            FROM PUBLIC, anon, authenticated
        ';
    END IF;
END
$$;

COMMIT;
