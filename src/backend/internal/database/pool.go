package database

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func NewPool(ctx context.Context, databaseURL string) (*pgxpool.Pool, error) {
	if strings.TrimSpace(databaseURL) == "" {
		return nil, errors.New("DATABASE_URL deve estar configurada")
	}
	config, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, errors.New("DATABASE_URL inválida")
	}
	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, errors.New("não foi possível criar o pool PostgreSQL")
	}
	return pool, nil
}

// connectionPinger permite testar a disponibilidade sem depender de um banco real.
type connectionPinger interface {
	Ping(context.Context) error
}

// CheckConnection verifica a conexao com prazo limitado. Um erro nao invalida
// o pool: o health check continua tentando e pode detectar a recuperacao.
func CheckConnection(ctx context.Context, pinger connectionPinger) error {
	if pinger == nil {
		return errors.New("pool PostgreSQL não configurado")
	}

	checkCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()

	return pinger.Ping(checkCtx)
}
