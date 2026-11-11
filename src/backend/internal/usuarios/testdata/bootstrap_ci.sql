-- Somente para CI com PostgreSQL descartavel.
-- Simula o minimo do esquema Supabase Auth para executar as migrations reais.
-- NUNCA executar em um projeto Supabase existente.
DROP EXTENSION IF EXISTS postgis CASCADE;

CREATE SCHEMA auth;

CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;

CREATE TABLE auth.users (
    id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE
);

CREATE FUNCTION auth.uid()
RETURNS UUID
LANGUAGE sql STABLE
AS $$
    SELECT NULL::UUID;
$$;

-- A identidade existe apenas neste banco efemero, e nao ha perfil cadastrado.
INSERT INTO auth.users (id, email)
VALUES ('550e8400-e29b-41d4-a716-446655440001', 'ana@example.org');
