
BEGIN;

CREATE TABLE public.publicacao_foto_envio (
    publicacao_id UUID NOT NULL
        REFERENCES public.publicacao(id)
        ON DELETE CASCADE,

    solicitacao_id UUID NOT NULL,

    foto_id UUID NOT NULL,

    hash_sha256 TEXT NOT NULL,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (publicacao_id, solicitacao_id),

    CONSTRAINT chk_publicacao_foto_envio_hash
        CHECK (hash_sha256 ~ '^[0-9a-f]{64}$')
);

ALTER TABLE public.publicacao_foto_envio
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.publicacao_foto_envio
    FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.publicacao_foto_envio IS
    'Registro de inclusões idempotentes de fotos de publicações (#297).';

COMMIT;
