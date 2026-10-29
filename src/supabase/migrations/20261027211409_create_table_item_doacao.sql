BEGIN;

CREATE TABLE public.item_doacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    doacao_id UUID NOT NULL
        REFERENCES public.doacao(id)
        ON DELETE CASCADE,

    item_publicacao_id UUID NOT NULL
        REFERENCES public.item_publicacao(id)
        ON DELETE RESTRICT,

    quantidade INTEGER NOT NULL,

    CONSTRAINT chk_item_doacao_quantidade
        CHECK (quantidade > 0),

    CONSTRAINT uq_item_doacao_item
        UNIQUE (doacao_id, item_publicacao_id)
);

CREATE INDEX idx_item_doacao_doacao_id
    ON public.item_doacao(doacao_id);

CREATE INDEX idx_item_doacao_item_publicacao_id
    ON public.item_doacao(item_publicacao_id);

ALTER TABLE public.item_doacao
ENABLE ROW LEVEL SECURITY;

COMMIT;
