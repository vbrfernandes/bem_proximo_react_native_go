BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS postgis
WITH SCHEMA extensions;

CREATE TABLE public.endereco (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    usuario_id UUID NOT NULL
        REFERENCES public.usuario(id)
        ON DELETE CASCADE,

    cep VARCHAR(8),
    logradouro VARCHAR(200),
    numero VARCHAR(20),
    complemento VARCHAR(100),

    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado CHAR(2) NOT NULL,

    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6),

    localizacao extensions.geography(POINT, 4326)
        GENERATED ALWAYS AS (
            CASE
                WHEN latitude IS NOT NULL
                 AND longitude IS NOT NULL
                THEN extensions.ST_SetSRID(
                    extensions.ST_MakePoint(
                        longitude::DOUBLE PRECISION,
                        latitude::DOUBLE PRECISION
                    ),
                    4326
                )::extensions.geography
                ELSE NULL
            END
        ) STORED,

    CONSTRAINT chk_endereco_completo CHECK (
        (
            cep IS NULL
            AND logradouro IS NULL
            AND numero IS NULL
            AND complemento IS NULL
        )
        OR
        (
            cep IS NOT NULL
            AND logradouro IS NOT NULL
            AND numero IS NOT NULL
        )
    ),

    CONSTRAINT chk_endereco_cep CHECK (
        cep IS NULL OR cep ~ '^[0-9]{8}$'
    ),

    CONSTRAINT chk_endereco_estado CHECK (
        estado ~ '^[A-Z]{2}$'
    ),

    CONSTRAINT chk_endereco_campos CHECK (
        TRIM(bairro) <> ''
        AND TRIM(cidade) <> ''
        AND (
            logradouro IS NULL OR TRIM(logradouro) <> ''
        )
        AND (
            numero IS NULL OR TRIM(numero) <> ''
        )
    ),

    CONSTRAINT chk_endereco_coordenadas CHECK (
        (latitude IS NULL AND longitude IS NULL)
        OR
        (latitude IS NOT NULL AND longitude IS NOT NULL)
    ),

    CONSTRAINT chk_endereco_latitude CHECK (
        latitude IS NULL OR latitude BETWEEN -90 AND 90
    ),

    CONSTRAINT chk_endereco_longitude CHECK (
        longitude IS NULL OR longitude BETWEEN -180 AND 180
    )
);

CREATE INDEX idx_endereco_usuario
    ON public.endereco(usuario_id);

CREATE INDEX idx_endereco_localizacao
    ON public.endereco
    USING GIST(localizacao);

ALTER TABLE public.endereco
    ENABLE ROW LEVEL SECURITY;

COMMIT;