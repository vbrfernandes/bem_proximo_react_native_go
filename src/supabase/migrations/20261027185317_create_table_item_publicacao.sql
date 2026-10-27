BEGIN;

DO $$
BEGIN
    IF to_regtype('public.prioridade') IS NULL THEN
        CREATE TYPE public.prioridade AS ENUM (
            'BAIXA',
            'MEDIA',
            'ALTA',
            'URGENTE'
        );
    END IF;

    IF to_regtype('public.condicao_item') IS NULL THEN
        CREATE TYPE public.condicao_item AS ENUM (
            'NOVO',
            'SEMINOVO',
            'USADO_BOM_ESTADO'
        );
    END IF;
END
$$;

CREATE TABLE public.item_publicacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    publicacao_id UUID NOT NULL
        REFERENCES public.publicacao(id)
        ON DELETE CASCADE,

    item_id UUID NOT NULL
        REFERENCES public.item(id)
        ON DELETE RESTRICT,

    quantidade INTEGER NOT NULL,
    unidade VARCHAR(50) NOT NULL,
    tamanho VARCHAR(50),

    prioridade public.prioridade,
    condicao public.condicao_item,

    CONSTRAINT chk_item_publicacao_quantidade
        CHECK (quantidade > 0),

    CONSTRAINT chk_item_publicacao_unidade
        CHECK (LENGTH(TRIM(unidade)) > 0)
);

CREATE INDEX idx_item_publicacao_publicacao_id
    ON public.item_publicacao(publicacao_id);

CREATE INDEX idx_item_publicacao_item_id
    ON public.item_publicacao(item_id);

ALTER TABLE public.item_publicacao
ENABLE ROW LEVEL SECURITY;

COMMIT;
