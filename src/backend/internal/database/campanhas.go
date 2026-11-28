package database

import (
	"context"
	"log"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// ExpirarCampanhas persiste somente transições de campanhas com prazo encerrado.
// O último dia é inclusivo no calendário de Brasília. Uma campanha pausada
// também perde o prazo; estados finais não são alterados.
func ExpirarCampanhas(ctx context.Context, pool *pgxpool.Pool) (int64, error) {
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.ReadCommitted})
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// A edição (#223) deve obter o mesmo lock antes de ler/alterar o prazo.
	// Ignora registros em uso, e reavalia as datas em outro comando para
	// não usar uma versão antiga do prazo em uma transação concorrente.
	rows, err := tx.Query(ctx, `
		SELECT p.id::text
		FROM public.publicacao p
		JOIN public.campanha c ON c.publicacao_id = p.id
		WHERE p.status IN ('ATIVA', 'PAUSADA')
		  AND c.fim < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
		ORDER BY p.id
		FOR NO KEY UPDATE OF p SKIP LOCKED
	`)
	if err != nil {
		return 0, err
	}
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return 0, err
		}
		ids = append(ids, id)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return 0, err
	}
	if len(ids) == 0 {
		return 0, tx.Commit(ctx)
	}

	tag, err := tx.Exec(ctx, `
		UPDATE public.publicacao p
		SET status = 'EXPIRADA'
		FROM public.campanha c
		WHERE c.publicacao_id = p.id
		  AND p.id IN (SELECT unnest($1::text[])::uuid)
		  AND p.status IN ('ATIVA', 'PAUSADA')
		  AND c.fim < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
	`, ids)
	if err != nil {
		return 0, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}
	return tag.RowsAffected(), nil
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
