BEGIN;

DO $$
BEGIN
    IF to_regtype('public.status_publicacao') IS NULL THEN
        CREATE TYPE public.status_publicacao AS ENUM (
            'ATIVA',
            'PAUSADA',
            'CONCLUIDA',
            'CANCELADA',
            'EXPIRADA'
        );
    END IF;
END
$$;

CREATE TABLE public.publicacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    usuario_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE CASCADE,

    endereco_id UUID
        REFERENCES public.endereco(id)
        ON DELETE SET NULL,

    titulo VARCHAR(200) NOT NULL,
    descricao TEXT,

    status public.status_publicacao NOT NULL DEFAULT 'ATIVA',

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_publicacao_usuario
    ON public.publicacao(usuario_id);

CREATE INDEX idx_publicacao_endereco
    ON public.publicacao(endereco_id);

CREATE INDEX idx_publicacao_status
    ON public.publicacao(status);

CREATE OR REPLACE FUNCTION public.atualizar_publicacao_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.atualizado_em := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_publicacao_atualizado_em
BEFORE UPDATE ON public.publicacao
FOR EACH ROW
EXECUTE FUNCTION public.atualizar_publicacao_timestamp();

ALTER TABLE public.publicacao
    ENABLE ROW LEVEL SECURITY;

COMMIT;