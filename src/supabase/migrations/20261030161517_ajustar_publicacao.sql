BEGIN;

-- Ajusta a tabela publicacao ao modelo fisico documentado.
ALTER TABLE public.publicacao
    ALTER COLUMN titulo TYPE VARCHAR(150),
    ALTER COLUMN descricao SET NOT NULL;

COMMIT;
