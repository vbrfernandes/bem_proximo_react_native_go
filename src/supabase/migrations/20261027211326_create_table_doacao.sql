BEGIN;

DO $$
BEGIN
    IF to_regtype('public.status_doacao') IS NULL THEN
        CREATE TYPE public.status_doacao AS ENUM (
            'EM_NEGOCIACAO',
            'AGUARDANDO_ENTREGA',
            'AGUARDANDO_CONFIRMACAO',
            'CONCLUIDA',
            'CANCELADA'
        );
    END IF;
END
$$;

CREATE TABLE public.doacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    publicacao_id UUID NOT NULL
        REFERENCES public.publicacao(id)
        ON DELETE RESTRICT,

    doador_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE RESTRICT,

    donatario_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE RESTRICT,

    conversa_id UUID UNIQUE
        REFERENCES public.conversa(id)
        ON DELETE SET NULL,

    status public.status_doacao
        NOT NULL DEFAULT 'EM_NEGOCIACAO',

    iniciada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmada_em TIMESTAMPTZ,
    concluida_em TIMESTAMPTZ,

    CONSTRAINT chk_doacao_usuarios_diferentes
        CHECK (doador_id <> donatario_id),

    CONSTRAINT chk_doacao_datas
        CHECK (
            (confirmada_em IS NULL OR confirmada_em >= iniciada_em)
            AND
            (concluida_em IS NULL OR concluida_em >= iniciada_em)
        )
);

CREATE INDEX idx_doacao_publicacao_id
    ON public.doacao(publicacao_id);

CREATE INDEX idx_doacao_doador_id
    ON public.doacao(doador_id);

CREATE INDEX idx_doacao_donatario_id
    ON public.doacao(donatario_id);

ALTER TABLE public.doacao
ENABLE ROW LEVEL SECURITY;

COMMIT;
