BEGIN;
-- Somente contadores operacionais. Não armazena endereços, chaves ou coordenadas.
CREATE TABLE public.geocodificacao_cota (
 provedor text NOT NULL CHECK (provedor='geoapify'),
 dia date NOT NULL,
 solicitacoes integer NOT NULL CHECK (solicitacoes>=0),
 ultima_solicitacao timestamptz NOT NULL,
 PRIMARY KEY(provedor,dia)
);
ALTER TABLE public.geocodificacao_cota ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.geocodificacao_cota FROM PUBLIC, anon, authenticated;
COMMIT;
