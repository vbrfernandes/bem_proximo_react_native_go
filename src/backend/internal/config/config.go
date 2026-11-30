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

	// Utilizada somente pelo backend para operacoes
	// administrativas do Supabase Auth.
	SupabaseSecretKey string

	// Exclusao de conta desativada por padrao.
	AccountDeletionEnabled bool
}

func Load() (Config, error) {
	supabaseURL := strings.TrimSpace(os.Getenv("SUPABASE_URL"))
	publishableKey := strings.TrimSpace(os.Getenv("SUPABASE_PUBLISHABLE_KEY"))

	if supabaseURL == "" || publishableKey == "" {
		return Config{}, errors.New(
			"SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY devem estar configuradas",
		)
	}

	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if databaseURL == "" {
		return Config{}, errors.New(
			"DATABASE_URL deve estar configurada",
		)
	}

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}

	secretKey := strings.TrimSpace(os.Getenv("SUPABASE_SECRET_KEY"))

	// Preserva a regra da release: a chave administrativa
	// e obrigatoria em producao para o descarte de
	// identidades pendentes.
	ambiente := strings.TrimSpace(os.Getenv("APP_ENV"))
	if strings.EqualFold(ambiente, "production") && secretKey == "" {
		return Config{}, errors.New(
			"SUPABASE_SECRET_KEY deve estar configurada quando APP_ENV=production",
		)
	}

	// A exclusao de contas e uma funcionalidade separada.
	// Somente o valor literal "true" permite habilita-la.
	deletionFlag := strings.TrimSpace(
		os.Getenv("ACCOUNT_DELETION_ENABLED"),
	)

	if deletionFlag != "" &&
		deletionFlag != "true" &&
		deletionFlag != "false" {
		return Config{}, errors.New(
			"ACCOUNT_DELETION_ENABLED deve ser true ou false",
		)
	}

	deletionEnabled := deletionFlag == "true"

	if deletionEnabled && secretKey == "" {
		return Config{}, errors.New(
			"SUPABASE_SECRET_KEY obrigatoria quando a exclusao estiver habilitada",
		)
	}

	portNumber, err := strconv.Atoi(port)
	if err != nil || portNumber < 1 || portNumber > 65535 {
		return Config{}, errors.New(
			"PORT deve ser um número entre 1 e 65535",
		)
	}

	return Config{
		Port:                   port,
		DatabaseURL:            databaseURL,
		SupabaseURL:            supabaseURL,
		SupabasePublishableKey: publishableKey,
		SupabaseSecretKey:      secretKey,
		AccountDeletionEnabled: deletionEnabled,
	}, nil
}
