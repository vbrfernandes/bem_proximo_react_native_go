package database

import (
	"context"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// ExpirarCampanhas persiste somente transições de campanhas com prazo encerrado.
// O último dia é inclusivo no calendário de Brasília. Uma campanha pausada
// também perde o prazo; estados finais não são alterados.
func ExpirarCampanhas(ctx context.Context, pool *pgxpool.Pool) (int64, error) {
	tag, err := pool.Exec(ctx, `
		UPDATE public.publicacao p
		SET status = 'EXPIRADA'
		FROM public.campanha c
		WHERE c.publicacao_id = p.id
		  AND p.status IN ('ATIVA', 'PAUSADA')
		  AND c.fim < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
	`)
	return tag.RowsAffected(), err
}

// ManterCampanhas atualiza na inicialização e repete enquanto a API estiver
// ativa. Após indisponibilidade do banco ou reinício, a próxima rodada recupera
// as campanhas vencidas. As consultas públicas não dependem deste intervalo.
func ManterCampanhas(ctx context.Context, pool *pgxpool.Pool) {
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	for {
		if ctx.Err() != nil {
			return
		}
		consulta, cancelar := context.WithTimeout(ctx, 10*time.Second)
		_, err := ExpirarCampanhas(consulta, pool)
		cancelar()
		if err != nil && ctx.Err() == nil {
			log.Print("aviso: não foi possível atualizar a expiração de campanhas")
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}
