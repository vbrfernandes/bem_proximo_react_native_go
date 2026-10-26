package config

import "testing"

func TestLoadUsesConfiguredPort(t *testing.T) {
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	t.Setenv("SUPABASE_PUBLISHABLE_KEY", "example")
	t.Setenv("DATABASE_URL", "postgresql://user:password@localhost:5432/database")
	t.Setenv("PORT", "9090")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() retornou erro: %v", err)
	}
	if cfg.Port != "9090" {
		t.Fatalf("porta = %q; esperado 9090", cfg.Port)
	}
	if cfg.DatabaseURL != "postgresql://user:password@localhost:5432/database" {
		t.Fatal("DATABASE_URL não foi carregada")
	}
	if cfg.SupabaseURL != "https://example.supabase.co" || cfg.SupabasePublishableKey != "example" {
		t.Fatal("configuração do Supabase Auth não foi carregada")
	}
}

func TestLoadRejectsInvalidPort(t *testing.T) {
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	t.Setenv("SUPABASE_PUBLISHABLE_KEY", "example")
	t.Setenv("DATABASE_URL", "postgresql://user:password@localhost:5432/database")
	t.Setenv("PORT", "70000")

	if _, err := Load(); err == nil {
		t.Fatal("Load() deveria rejeitar porta fora do intervalo")
	}
}

func TestLoadRequiresDatabaseURL(t *testing.T) {
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	t.Setenv("SUPABASE_PUBLISHABLE_KEY", "example")
	t.Setenv("DATABASE_URL", "")

	if _, err := Load(); err == nil {
		t.Fatal("Load() deveria exigir DATABASE_URL")
	}
}
