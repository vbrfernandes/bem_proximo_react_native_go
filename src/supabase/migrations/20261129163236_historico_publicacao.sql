BEGIN;

-- Serializa o backfill com escritores concorrentes durante a instalação.
LOCK TABLE public.publicacao IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE public.publicacao_evento (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    publicacao_id UUID NOT NULL REFERENCES public.publicacao(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('CRIACAO', 'STATUS', 'CRIACAO_LEGADA')),
    status_anterior public.status_publicacao,
    status_novo public.status_publicacao,
    registrado_em TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    motivo TEXT,
    CHECK (
        (tipo = 'CRIACAO' AND status_anterior IS NULL AND status_novo IS NOT NULL)
        OR (tipo = 'CRIACAO_LEGADA' AND status_anterior IS NULL AND status_novo IS NULL)
        OR (tipo = 'STATUS' AND status_anterior IS NOT NULL AND status_novo IS NOT NULL
            AND status_anterior <> status_novo)
    ),
    CHECK (motivo IS NULL OR status_novo = 'CANCELADA')
);
CREATE INDEX idx_publicacao_evento_ordem ON public.publicacao_evento(publicacao_id, id);
CREATE UNIQUE INDEX idx_publicacao_evento_criacao ON public.publicacao_evento(publicacao_id)
    WHERE tipo IN ('CRIACAO', 'CRIACAO_LEGADA');

-- A API Go é o único leitor. Nenhum acesso pelo Data API, mesmo autenticado.
ALTER TABLE public.publicacao_evento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.publicacao_evento FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.publicacao_evento_id_seq FROM PUBLIC, anon, authenticated;

-- criado_em prova a criação, mas não o status inicial nem transições anteriores.
INSERT INTO public.publicacao_evento(publicacao_id, tipo, registrado_em)
SELECT id, 'CRIACAO_LEGADA', criado_em FROM public.publicacao ORDER BY criado_em, id;

CREATE FUNCTION public.registrar_publicacao_evento()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.publicacao_evento(publicacao_id, tipo, status_novo, registrado_em, motivo)
        VALUES (NEW.id, 'CRIACAO', NEW.status, NEW.criado_em, NEW.motivo_cancelamento);
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.publicacao_evento(publicacao_id, tipo, status_anterior, status_novo, motivo)
        VALUES (NEW.id, 'STATUS', OLD.status, NEW.status, NEW.motivo_cancelamento);
    END IF;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.registrar_publicacao_evento() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_publicacao_evento
AFTER INSERT OR UPDATE OF status ON public.publicacao
FOR EACH ROW EXECUTE FUNCTION public.registrar_publicacao_evento();

COMMENT ON TABLE public.publicacao_evento IS
'Log privado de criação e status persistidos (#223 fase A). Append-only pelos escritores de domínio; removido somente em cascata com a publicação. Situação derivada de doações pendente da fase B.';
COMMENT ON COLUMN public.publicacao_evento.registrado_em IS
'Criação: criado_em comprovado. Transição: instante de gravação no banco, não a meia-noite de expiração da campanha.';
COMMIT;
