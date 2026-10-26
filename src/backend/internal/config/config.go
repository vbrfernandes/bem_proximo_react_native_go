package config

import (
	"errors"
	"os"
	"strconv"
	"strings"
)

type Config struct {
	Port string
}

func Load() (Config, error) {
	if strings.TrimSpace(os.Getenv("SUPABASE_URL")) == "" || strings.TrimSpace(os.Getenv("SUPABASE_PUBLISHABLE_KEY")) == "" {
		return Config{}, errors.New("SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY devem estar configuradas")
	}

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}

	portNumber, err := strconv.Atoi(port)
	if err != nil || portNumber < 1 || portNumber > 65535 {
		return Config{}, errors.New("PORT deve ser um número entre 1 e 65535")
	}

	return Config{Port: port}, nil
}
