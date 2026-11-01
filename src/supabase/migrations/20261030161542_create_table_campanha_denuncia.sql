BEGIN;

-- Especializacao de publicacao para campanhas.
CREATE TABLE public.campanha (
    publicacao_id UUID PRIMARY KEY
        REFERENCES public.publicacao(id)
        ON DELETE CASCADE,

    inicio DATE NOT NULL,
    fim DATE NOT NULL,
    forma_entrega VARCHAR(150) NOT NULL,

    CONSTRAINT chk_campanha_periodo
        CHECK (fim >= inicio),

    CONSTRAINT chk_campanha_forma_entrega
        CHECK (LENGTH(TRIM(forma_entrega)) > 0)
);

ALTER TABLE public.campanha
    ENABLE ROW LEVEL SECURITY;

-- Dominio de situacao de denuncias.
DO $$
BEGIN
    IF to_regtype('public.status_denuncia') IS NULL THEN
        CREATE TYPE public.status_denuncia AS ENUM (
            'PENDENTE',
            'EM_ANALISE',
            'RESOLVIDA',
            'REJEITADA'
        );
    END IF;
END
$$;

-- Denuncias vinculadas a usuarios e publicacoes.
CREATE TABLE public.denuncia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    usuario_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE RESTRICT,

    publicacao_id UUID NOT NULL
        REFERENCES public.publicacao(id)
        ON DELETE RESTRICT,

    motivo VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,
    status public.status_denuncia NOT NULL DEFAULT 'PENDENTE',
    criada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_denuncia_motivo
        CHECK (LENGTH(TRIM(motivo)) > 0),

    CONSTRAINT chk_denuncia_descricao
        CHECK (LENGTH(TRIM(descricao)) > 0)
);

CREATE INDEX idx_denuncia_usuario_id
    ON public.denuncia(usuario_id);

CREATE INDEX idx_denuncia_publicacao_id
    ON public.denuncia(publicacao_id);

ALTER TABLE public.denuncia
    ENABLE ROW LEVEL SECURITY;

COMMIT;
