BEGIN;

CREATE TABLE public.item (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    categoria_id UUID NOT NULL
        REFERENCES public.categoria(id)
        ON DELETE RESTRICT,

    nome VARCHAR(150) NOT NULL,
    descricao TEXT,

    CONSTRAINT chk_item_nome_nao_vazio
        CHECK (LENGTH(TRIM(nome)) > 0)
);

CREATE INDEX idx_item_categoria_id
    ON public.item(categoria_id);

ALTER TABLE public.item
ENABLE ROW LEVEL SECURITY;

COMMIT;
