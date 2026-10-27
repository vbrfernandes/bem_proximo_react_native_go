BEGIN;

CREATE TABLE public.avaliacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    avaliador_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE RESTRICT,

    avaliado_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE RESTRICT,

    doacao_id UUID
        REFERENCES public.doacao(id)
        ON DELETE RESTRICT,

    nota INTEGER NOT NULL,
    comentario TEXT,

    criada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_avaliacao_usuarios_diferentes
        CHECK (avaliador_id <> avaliado_id),

    CONSTRAINT chk_avaliacao_nota
        CHECK (nota BETWEEN 1 AND 5)
);

CREATE INDEX idx_avaliacao_avaliado_id
    ON public.avaliacao(avaliado_id);

CREATE INDEX idx_avaliacao_avaliador_id
    ON public.avaliacao(avaliador_id);

CREATE INDEX idx_avaliacao_doacao_id
    ON public.avaliacao(doacao_id);

ALTER TABLE public.avaliacao
ENABLE ROW LEVEL SECURITY;

COMMIT;
