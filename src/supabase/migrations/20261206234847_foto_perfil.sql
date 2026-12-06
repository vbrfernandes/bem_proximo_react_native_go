BEGIN;
CREATE TABLE public.perfil_foto (
    usuario_id uuid PRIMARY KEY REFERENCES public.usuario(id) ON DELETE CASCADE,
    caminho text NOT NULL UNIQUE CHECK (split_part(caminho, '/', 1) = usuario_id::text
        AND caminho ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$')
);
CREATE TABLE public.perfil_foto_limpeza (
    caminho text PRIMARY KEY,
    tentar_apos timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.perfil_foto_limpeza(tentar_apos);
ALTER TABLE public.perfil_foto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfil_foto_limpeza ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.perfil_foto, public.perfil_foto_limpeza FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.enfileirar_foto_perfil() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    INSERT INTO public.perfil_foto_limpeza(caminho) VALUES (OLD.caminho)
    ON CONFLICT DO NOTHING;
    RETURN NULL;
END;
$$;
CREATE TRIGGER perfil_foto_descartada AFTER UPDATE OR DELETE ON public.perfil_foto
FOR EACH ROW EXECUTE FUNCTION public.enfileirar_foto_perfil();

CREATE FUNCTION public.remover_foto_conta_excluida() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    DELETE FROM public.perfil_foto WHERE usuario_id = NEW.id;
    RETURN NULL;
END;
$$;
CREATE TRIGGER perfil_foto_exclusao AFTER UPDATE OF status ON public.usuario
FOR EACH ROW WHEN (NEW.status = 'EXCLUIDA')
EXECUTE FUNCTION public.remover_foto_conta_excluida();
REVOKE ALL ON FUNCTION public.enfileirar_foto_perfil(), public.remover_foto_conta_excluida() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
    IF to_regclass('storage.buckets') IS NOT NULL THEN
        INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
        VALUES ('fotos-perfil','fotos-perfil',false,5242880,ARRAY['image/jpeg','image/png']);
        CREATE POLICY perfil_foto_somente_backend ON storage.objects
            AS RESTRICTIVE FOR ALL TO anon, authenticated
            USING (bucket_id <> 'fotos-perfil')
            WITH CHECK (bucket_id <> 'fotos-perfil');
    END IF;
END;
$$;
COMMIT;
