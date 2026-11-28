BEGIN;
ALTER TABLE public.publicacao ADD COLUMN motivo_cancelamento VARCHAR(150);
ALTER TABLE public.publicacao ADD CONSTRAINT chk_publicacao_motivo_cancelamento
CHECK (motivo_cancelamento IS NULL OR (status = 'CANCELADA' AND length(trim(motivo_cancelamento)) > 0));
COMMIT;
