package config

import (
	"errors"
	"os"
	"strconv"
	"strings"
)

type Config struct {
	Port                   string
	DatabaseURL            string
	SupabaseURL            string
	SupabasePublishableKey string
	// SupabaseSecretKey fica só no backend. É obrigatória com APP_ENV=production;
	// no ambiente local é opcional e, sem ela, a rota que descarta a identidade
	// Auth de um cadastro pendente responde 503.
	SupabaseSecretKey string
}

func Load() (Config, error) {
	supabaseURL := strings.TrimSpace(os.Getenv("SUPABASE_URL"))
	publishableKey := strings.TrimSpace(os.Getenv("SUPABASE_PUBLISHABLE_KEY"))
	if supabaseURL == "" || publishableKey == "" {
		return Config{}, errors.New("SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY devem estar configuradas")
	}
	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if databaseURL == "" {
		return Config{}, errors.New("DATABASE_URL deve estar configurada")
	}

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}

	secretKey := strings.TrimSpace(os.Getenv("SUPABASE_SECRET_KEY"))
	if strings.EqualFold(strings.TrimSpace(os.Getenv("APP_ENV")), "production") && secretKey == "" {
		return Config{}, errors.New("SUPABASE_SECRET_KEY deve estar configurada quando APP_ENV=production")
	}

	portNumber, err := strconv.Atoi(port)
	if err != nil || portNumber < 1 || portNumber > 65535 {
		return Config{}, errors.New("PORT deve ser um número entre 1 e 65535")
	}

	return Config{
		Port:                   port,
		DatabaseURL:            databaseURL,
		SupabaseURL:            supabaseURL,
		SupabasePublishableKey: publishableKey,
		SupabaseSecretKey:      secretKey,
	}, nil
}
