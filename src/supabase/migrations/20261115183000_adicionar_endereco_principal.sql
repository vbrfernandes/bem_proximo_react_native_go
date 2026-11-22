-- #227 (INT-09): endereço principal e data de criação dos endereços.
--
-- Antes desta migration, o perfil usava como endereço "principal" o primeiro
-- da lista ordenada por (cep IS NULL), id. Como o id é um UUID aleatório, com
-- mais de um endereço o principal podia trocar sozinho.

BEGIN;

-- Os defaults preenchem as linhas que já existem, então o NOT NULL não falha.
-- Para endereços antigos, criado_em fica com a data desta migration.
ALTER TABLE public.endereco
    ADD COLUMN principal BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Backfill: marca como principal, para cada usuário, o mesmo endereço que o
-- perfil já mostrava (mesma ordenação usada pela API até aqui).
UPDATE public.endereco AS e
SET principal = TRUE
FROM (
    SELECT DISTINCT ON (usuario_id) id
    FROM public.endereco
    ORDER BY usuario_id, (cep IS NULL) ASC, id ASC
) AS escolhido
WHERE e.id = escolhido.id;

-- No máximo um endereço principal por usuário.
CREATE UNIQUE INDEX uq_endereco_principal_por_usuario
    ON public.endereco (usuario_id)
    WHERE principal;

COMMENT ON COLUMN public.endereco.principal IS
    'Endereço principal do usuário (no máximo um por usuário).';
COMMENT ON COLUMN public.endereco.criado_em IS
    'Data de criação do endereço. Endereços anteriores a esta coluna usam a data da migration.';

COMMIT;
