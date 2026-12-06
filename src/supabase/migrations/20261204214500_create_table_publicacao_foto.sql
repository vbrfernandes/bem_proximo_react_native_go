
BEGIN;

-- Issue #297: associação de fotos às publicações.
CREATE TABLE public.publicacao_foto (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    publicacao_id UUID NOT NULL
        REFERENCES public.publicacao(id)
        ON DELETE CASCADE,

    caminho_storage TEXT NOT NULL,

    tipo_mime VARCHAR(50) NOT NULL,

    tamanho_bytes BIGINT NOT NULL,

    ordem SMALLINT NOT NULL,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_publicacao_foto_caminho
        UNIQUE (caminho_storage),

    CONSTRAINT uq_publicacao_foto_ordem
        UNIQUE (publicacao_id, ordem),

    CONSTRAINT chk_publicacao_foto_caminho
        CHECK (char_length(trim(caminho_storage)) > 0),

    CONSTRAINT chk_publicacao_foto_tipo
        CHECK (
            tipo_mime IN (
                'image/jpeg',
                'image/png',
                'image/webp'
            )
        ),

    CONSTRAINT chk_publicacao_foto_tamanho
        CHECK (
            tamanho_bytes > 0
            AND tamanho_bytes <= 5242880
        ),

    CONSTRAINT chk_publicacao_foto_ordem
        CHECK (ordem BETWEEN 1 AND 5)
);

-- A API Go é a fronteira de autorização.
-- Impede acesso direto pela Data API.
ALTER TABLE public.publicacao_foto
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.publicacao_foto
    FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.publicacao_foto IS
    'Fotos associadas a necessidades, ofertas e campanhas (#297).';

COMMENT ON COLUMN public.publicacao_foto.caminho_storage IS
    'Caminho relativo do arquivo no bucket privado de publicações.';

COMMENT ON COLUMN public.publicacao_foto.ordem IS
    'Posição de exibição da foto, de 1 a 5.';


-- Fila persistente de arquivos que precisam ser removidos.
-- Não possui FK, pois deve sobreviver à exclusão da publicação.

CREATE TABLE public.publicacao_foto_limpeza (
    caminho_storage TEXT PRIMARY KEY,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    tentar_apos TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_publicacao_foto_limpeza_caminho
        CHECK (char_length(trim(caminho_storage)) > 0)
);

CREATE INDEX idx_publicacao_foto_limpeza_pendentes
    ON public.publicacao_foto_limpeza (
        tentar_apos,
        criado_em
    );


ALTER TABLE public.publicacao_foto_limpeza
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.publicacao_foto_limpeza
    FROM PUBLIC, anon, authenticated;

-- Registra a limpeza na mesma transação da alteração da foto.
CREATE FUNCTION public.registrar_limpeza_publicacao_foto()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF OLD.caminho_storage = NEW.caminho_storage THEN
            RETURN NULL;
        END IF;
    END IF;

    INSERT INTO public.publicacao_foto_limpeza (
        caminho_storage
    )
    VALUES (
        OLD.caminho_storage
    )
    ON CONFLICT (caminho_storage) DO NOTHING;

    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION
    public.registrar_limpeza_publicacao_foto()
    FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_publicacao_foto_limpeza
AFTER DELETE OR UPDATE OF caminho_storage
ON public.publicacao_foto
FOR EACH ROW
EXECUTE FUNCTION public.registrar_limpeza_publicacao_foto();

COMMENT ON TABLE public.publicacao_foto_limpeza IS
    'Fila privada de arquivos pendentes de exclusão no Storage (#297).';

COMMIT;
