BEGIN;

ALTER TABLE public.publicacao ADD COLUMN fotos_pendentes BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.publicacao ADD COLUMN fotos_versao BIGINT NOT NULL DEFAULT 0 CHECK (fotos_versao >= 0);

-- Resultado imutável por chave, inclusive cancelamento confirmado pela reconciliação.
CREATE TABLE public.publicacao_foto_operacao (
    publicacao_id UUID NOT NULL REFERENCES public.publicacao(id) ON DELETE CASCADE,
    chave UUID NOT NULL,
    operacao TEXT NOT NULL CHECK (operacao IN ('adicionar', 'substituir', 'remover')),
    alvo TEXT NOT NULL,
    estado TEXT NOT NULL CHECK (estado IN ('CONFIRMADA', 'REJEITADA')),
    foto JSONB,
    hash_sha256 TEXT NOT NULL DEFAULT '' CHECK (hash_sha256 = '' OR hash_sha256 ~ '^[0-9a-f]{64}$'),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (publicacao_id, chave)
);
ALTER TABLE public.publicacao_foto_operacao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.publicacao_foto_operacao FROM PUBLIC, anon, authenticated;

-- Proteção também para inserções fora da API. Serializa com fotos/finalização.
CREATE FUNCTION public.impedir_doacao_fotos_pendentes() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pendente BOOLEAN;
BEGIN
    SELECT fotos_pendentes INTO pendente FROM public.publicacao
    WHERE id = NEW.publicacao_id FOR UPDATE;
    IF pendente THEN
        RAISE EXCEPTION 'envio inicial de fotos pendente' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_doacao_fotos_pendentes BEFORE INSERT ON public.doacao
FOR EACH ROW EXECUTE FUNCTION public.impedir_doacao_fotos_pendentes();
COMMIT;
