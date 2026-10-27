BEGIN;

CREATE TABLE conversa_participante (
  conversa_id UUID NOT NULL REFERENCES conversa(id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  entrou_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (conversa_id, usuario_id)
);

ALTER TABLE public.conversa_participante
ENABLE ROW LEVEL SECURITY;

COMMIT;