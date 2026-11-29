BEGIN;
-- Preferências independentes. Somente a API autenticada acessa esta tabela.
CREATE TABLE public.preferencia_localizacao (
 usuario_id uuid PRIMARY KEY REFERENCES public.usuario(id) ON DELETE CASCADE,
 usar_localizacao boolean NOT NULL DEFAULT false,
 aparecer_mapa boolean NOT NULL DEFAULT false,
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.preferencia_localizacao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.preferencia_localizacao FROM PUBLIC, anon, authenticated;
-- Estado da fila no próprio endereço: backfill automático, sem duplicar endereços.
ALTER TABLE public.endereco
 ADD COLUMN geocodificar_apos timestamptz NOT NULL DEFAULT now(),
 ADD COLUMN geocodificado_em timestamptz;
CREATE INDEX idx_endereco_geocodificar ON public.endereco(geocodificar_apos) WHERE geocodificado_em IS NULL;
CREATE FUNCTION public.invalidar_geocodificacao() RETURNS trigger
 LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF (NEW.cep,NEW.logradouro,NEW.numero,NEW.bairro,NEW.cidade,NEW.estado)
 IS DISTINCT FROM (OLD.cep,OLD.logradouro,OLD.numero,OLD.bairro,OLD.cidade,OLD.estado) THEN
  NEW.latitude := NULL; NEW.longitude := NULL;
  NEW.geocodificado_em := NULL; NEW.geocodificar_apos := now();
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.invalidar_geocodificacao() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER invalidar_geocodificacao BEFORE UPDATE ON public.endereco
 FOR EACH ROW EXECUTE FUNCTION public.invalidar_geocodificacao();
COMMENT ON COLUMN public.endereco.latitude IS 'Coordenada privada; nunca publicar diretamente para pessoa física.';
COMMIT;
