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

func TestLoadSecretKeyIsOptional(t *testing.T) {
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	t.Setenv("SUPABASE_PUBLISHABLE_KEY", "example")
	t.Setenv("DATABASE_URL", "postgresql://user:password@localhost:5432/database")
	t.Setenv("SUPABASE_SECRET_KEY", "")
	t.Setenv("APP_ENV", "development")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() não deveria exigir SUPABASE_SECRET_KEY: %v", err)
	}
	if cfg.SupabaseSecretKey != "" {
		t.Fatal("SUPABASE_SECRET_KEY deveria ficar vazia")
	}

	t.Setenv("SUPABASE_SECRET_KEY", "  segredo-de-teste  ")
	cfg, err = Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.SupabaseSecretKey != "segredo-de-teste" {
		t.Fatal("SUPABASE_SECRET_KEY não foi carregada sem espaços")
	}
}

func TestLoadExigeSecretKeyEmProducao(t *testing.T) {
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	t.Setenv("SUPABASE_PUBLISHABLE_KEY", "example")
	t.Setenv("DATABASE_URL", "postgresql://user:password@localhost:5432/database")
	t.Setenv("APP_ENV", "production")
	t.Setenv("SUPABASE_SECRET_KEY", "")

	if _, err := Load(); err == nil {
		t.Fatal("em produção, Load() deveria exigir SUPABASE_SECRET_KEY")
	}

	t.Setenv("SUPABASE_SECRET_KEY", "segredo-de-teste")
	if _, err := Load(); err != nil {
		t.Fatalf("com a chave configurada, Load() não deveria falhar: %v", err)
	}
}

func prepararAmbienteTesteExclusao(t *testing.T) {
	t.Helper()

	t.Setenv("APP_ENV", "development")
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	t.Setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_teste")
	t.Setenv("DATABASE_URL", "postgresql://user:password@localhost:5432/teste")
	t.Setenv("SUPABASE_SECRET_KEY", "")
	t.Setenv("ACCOUNT_DELETION_ENABLED", "")
}

func TestExclusaoDesativadaPorPadrao(t *testing.T) {
	prepararAmbienteTesteExclusao(t)

	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}

	if cfg.AccountDeletionEnabled {
		t.Fatal("exclusao deve estar desativada por padrao")
	}
}

func TestHabilitarExclusaoExigeChaveAdministrativa(t *testing.T) {
	prepararAmbienteTesteExclusao(t)

	t.Setenv("ACCOUNT_DELETION_ENABLED", "true")

	if _, err := Load(); err == nil {
		t.Fatal("exclusao habilitada deveria exigir chave administrativa")
	}

	t.Setenv("SUPABASE_SECRET_KEY", "sb_secret_apenas-para-teste")

	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}

	if !cfg.AccountDeletionEnabled {
		t.Fatal("exclusao deveria estar habilitada")
	}

	if cfg.SupabaseSecretKey != "sb_secret_apenas-para-teste" {
		t.Fatal("chave administrativa nao foi carregada")
	}
}

func TestExclusaoRejeitaFlagInvalida(t *testing.T) {
	prepararAmbienteTesteExclusao(t)

	t.Setenv("ACCOUNT_DELETION_ENABLED", "sim")

	if _, err := Load(); err == nil {
		t.Fatal("valor invalido deveria ser rejeitado")
	}
}

func TestProducaoExigeChaveMesmoSemExclusao(t *testing.T) {
	prepararAmbienteTesteExclusao(t)

	t.Setenv("APP_ENV", "production")
	t.Setenv("ACCOUNT_DELETION_ENABLED", "false")

	if _, err := Load(); err == nil {
		t.Fatal("producao deveria exigir chave administrativa")
	}

	t.Setenv("SUPABASE_SECRET_KEY", "sb_secret_apenas-para-teste")

	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}

	if cfg.AccountDeletionEnabled {
		t.Fatal("a exclusao deve continuar desativada")
	}
}
