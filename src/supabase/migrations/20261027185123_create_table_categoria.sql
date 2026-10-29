BEGIN;

CREATE TABLE public.categoria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    nome VARCHAR(100) NOT NULL,
    descricao TEXT,

    CONSTRAINT chk_categoria_nome_nao_vazio
        CHECK (LENGTH(TRIM(nome)) > 0)
);

ALTER TABLE public.categoria
ENABLE ROW LEVEL SECURITY;

COMMIT;
