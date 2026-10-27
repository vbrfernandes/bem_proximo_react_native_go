BEGIN;

CREATE TYPE public.status_conta AS ENUM (
    'ATIVA',
    'EXCLUSAO_SOLICITADA',
    'EXCLUIDA'
);

CREATE TYPE public.tipo_instituicao AS ENUM (
    'RELIGIOSA',
    'GOVERNAMENTAL',
    'BANCO_DE_ALIMENTOS',
    'EMPRESARIAL',
    'ONG',
    'OUTRAS'
);

CREATE TABLE usuario (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  telefone VARCHAR(20),
  status status_conta NOT NULL DEFAULT 'ATIVA',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  excluido_em TIMESTAMPTZ
);

CREATE TABLE usuario_cpf (
  usuario_id UUID PRIMARY KEY REFERENCES usuario(id) ON DELETE CASCADE,
  nome_completo VARCHAR(200) NOT NULL,
  cpf VARCHAR(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$')
);

CREATE TABLE usuario_cnpj (
  usuario_id UUID PRIMARY KEY REFERENCES usuario(id) ON DELETE CASCADE,
  cnpj VARCHAR(14) NOT NULL UNIQUE CHECK (cnpj ~ '^[0-9]{14}$'),
  razao_social VARCHAR(200) NOT NULL,
  nome_fantasia VARCHAR(200) NOT NULL
);

CREATE TABLE instituicao (
  usuario_cnpj_id UUID PRIMARY KEY REFERENCES usuario_cnpj(usuario_id) ON DELETE CASCADE,
  tipo_instituicao tipo_instituicao NOT NULL,
  nome_responsavel VARCHAR(150) NOT NULL
);


CREATE FUNCTION public.atualizar_usuario_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_usuario_atualizado_em
BEFORE UPDATE ON public.usuario
FOR EACH ROW
EXECUTE FUNCTION public.atualizar_usuario_timestamp();

ALTER TABLE public.usuario
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.usuario_cpf
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.usuario_cnpj
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.instituicao
    ENABLE ROW LEVEL SECURITY;

DROP TABLE public.profiles;

CREATE OR REPLACE FUNCTION public.sincronizar_email_usuario()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.usuario
    SET
        email = NEW.email,
        atualizado_em = NOW()
    WHERE id = NEW.id;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sincronizar_email_usuario
AFTER UPDATE OF email ON auth.users
FOR EACH ROW
WHEN (OLD.email IS DISTINCT FROM NEW.email)
EXECUTE FUNCTION public.sincronizar_email_usuario();

ALTER TABLE public.endereco
ENABLE ROW LEVEL SECURITY;

COMMIT;

