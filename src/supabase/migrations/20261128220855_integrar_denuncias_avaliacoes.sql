BEGIN;

ALTER TABLE public.avaliacao ADD COLUMN feedback TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.avaliacao ADD CONSTRAINT chk_avaliacao_comentario_tamanho
 CHECK (comentario IS NULL OR char_length(comentario) <= 2000);
ALTER TABLE public.avaliacao ADD CONSTRAINT chk_avaliacao_feedback
 CHECK (array_position(feedback,NULL) IS NULL AND
  ((doacao_id IS NULL AND feedback <@ ARRAY['Atendimento cordial','Informações claras','Boa organização']::text[] AND cardinality(feedback)<=3)
   OR (doacao_id IS NOT NULL AND feedback <@ ARRAY['Pontual','Cordial','Item como descrito','Combinou bem']::text[] AND cardinality(feedback)<=4)));

-- Não apaga nem escolhe avaliações históricas: duplicatas devem ser conciliadas
-- explicitamente antes da aplicação, se existirem no ambiente de destino.
CREATE UNIQUE INDEX uq_avaliacao_institucional_autor
 ON public.avaliacao(avaliador_id,avaliado_id) WHERE doacao_id IS NULL;
CREATE UNIQUE INDEX uq_avaliacao_doacao_autor
 ON public.avaliacao(avaliador_id,doacao_id) WHERE doacao_id IS NOT NULL;
CREATE INDEX idx_avaliacao_institucional_recente
 ON public.avaliacao(avaliado_id,criada_em DESC,id DESC) WHERE doacao_id IS NULL;
CREATE INDEX idx_denuncia_reenvio
 ON public.denuncia(usuario_id,publicacao_id,motivo);

-- A tela 34 oferece detalhes opcionais: o motivo continua obrigatório.
ALTER TABLE public.denuncia DROP CONSTRAINT chk_denuncia_descricao;
ALTER TABLE public.denuncia ADD CONSTRAINT chk_denuncia_descricao_tamanho
 CHECK (char_length(descricao)<=2000);

-- A API Go é a fronteira de autorização. Nenhum acesso direto via Data API.
ALTER TABLE public.avaliacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.denuncia ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.avaliacao,public.denuncia FROM PUBLIC,anon,authenticated;
COMMIT;
