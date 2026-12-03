package publicacoes

import (
	"context"

	"github.com/jackc/pgx/v5"
)

// SituacaoDoacao lê a situação persistida/derivada sob o lock de publicação
// já obtido pelo domínio. Campanhas nunca assumem EM_ANDAMENTO.
func SituacaoDoacao(ctx context.Context, tx pgx.Tx, id string) (string, error) {
	var situacao string
	err := tx.QueryRow(ctx, `SELECT CASE WHEN p.status='ATIVA'
 AND NOT EXISTS(SELECT 1 FROM public.campanha c WHERE c.publicacao_id=p.id)
 AND EXISTS(SELECT 1 FROM public.doacao d WHERE d.publicacao_id=p.id
 AND d.status IN ('EM_NEGOCIACAO','AGUARDANDO_ENTREGA','AGUARDANDO_CONFIRMACAO'))
 THEN 'EM_ANDAMENTO' ELSE p.status::text END FROM public.publicacao p WHERE p.id=$1::uuid`, id).Scan(&situacao)
	return situacao, err
}

// RegistrarSituacaoDoacao roda após todas as escritas e antes do commit da
// operação real. O trigger já registra mudanças do status persistido; aqui
// registramos apenas mudanças da situação derivada com status ATIVA inalterado.
// Não adquire locks adicionais nem altera o enum/status da publicação.
func RegistrarSituacaoDoacao(ctx context.Context, tx pgx.Tx, id, anterior string) error {
	nova, err := SituacaoDoacao(ctx, tx, id)
	if err != nil {
		return err
	}
	if anterior == nova {
		return nil
	}
	_, err = tx.Exec(ctx, `INSERT INTO public.publicacao_evento(publicacao_id,tipo,status_anterior,status_novo,situacao_anterior,situacao_nova)
 SELECT p.id,'SITUACAO',p.status,p.status,$2,$3 FROM public.publicacao p
 WHERE p.id=$1::uuid AND p.status='ATIVA' `, id, anterior, nova)
	return err
}
