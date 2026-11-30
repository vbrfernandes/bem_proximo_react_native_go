BEGIN;
-- Uma conversa pode originar novas doações após o encerramento da anterior.
ALTER TABLE public.doacao DROP CONSTRAINT doacao_conversa_id_key;
CREATE UNIQUE INDEX uq_doacao_conversa_em_andamento ON public.doacao(conversa_id)
 WHERE status IN ('EM_NEGOCIACAO','AGUARDANDO_ENTREGA','AGUARDANDO_CONFIRMACAO');
ALTER TABLE public.doacao
 ADD COLUMN versao INTEGER NOT NULL DEFAULT 1 CHECK (versao > 0),
 ADD COLUMN forma_entrega VARCHAR(50),
 ADD COLUMN data_combinada DATE,
 ADD COLUMN observacao VARCHAR(1000) NOT NULL DEFAULT '',
 ADD CONSTRAINT chk_doacao_combinacao CHECK (
   (forma_entrega IS NULL AND data_combinada IS NULL) OR
   (forma_entrega IN ('Retirada combinada','Entrega combinada') AND data_combinada IS NOT NULL)
 );
-- As escritas passam exclusivamente pela API Go, que aplica locks, participação e transições.
-- RLS já habilitada nas duas tabelas; nenhuma política de escrita direta é criada.
REVOKE ALL ON public.doacao, public.item_doacao FROM anon, authenticated;
-- Guarda também chaves de solicitações que retomaram uma negociação existente.
CREATE TABLE public.inicio_doacao (
 id UUID PRIMARY KEY,
 usuario_id UUID NOT NULL REFERENCES public.usuario(id),
 conversa_id UUID NOT NULL REFERENCES public.conversa(id),
 doacao_id UUID NOT NULL REFERENCES public.doacao(id),
 itens JSONB NOT NULL CHECK (jsonb_typeof(itens)='array')
);
ALTER TABLE public.inicio_doacao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.inicio_doacao FROM PUBLIC, anon, authenticated;
COMMIT;
