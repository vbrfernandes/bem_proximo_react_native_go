BEGIN;

-- RF01-T02: padronizar os limites de email e nome completo.
ALTER TABLE public.usuario
    ALTER COLUMN email TYPE VARCHAR(320);

ALTER TABLE public.usuario_cpf
    ALTER COLUMN nome_completo TYPE VARCHAR(150);

-- RF01-T02: aceitar CNPJ numerico ou alfanumerico normalizado.
-- A unicidade e os digitos verificadores permanecem validados separadamente.
ALTER TABLE public.usuario_cnpj
    DROP CONSTRAINT usuario_cnpj_cnpj_check;

ALTER TABLE public.usuario_cnpj
    ADD CONSTRAINT chk_usuario_cnpj_formato
    CHECK (cnpj ~ '^[A-Z0-9]{12}[0-9]{2}$');

COMMIT;
