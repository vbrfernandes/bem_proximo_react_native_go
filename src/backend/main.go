package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/config"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/database"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/enderecos"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/httpapi"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
)

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	pool, err := database.NewPool(context.Background(), cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()
	// A falha temporaria nao impede a API de subir; /health continua monitorando.
	// Nao registrar o erro bruto para evitar vazamento da string de conexao.
	if err := database.CheckConnection(context.Background(), pool); err != nil {
		log.Print("aviso: PostgreSQL indisponível na inicialização; consulte /health")
	}
	verifier, err := auth.NewSupabaseVerifier(cfg.SupabaseURL, cfg.SupabasePublishableKey, nil)
	if err != nil {
		return err
	}

	// Repositório responsável pelas operações no PostgreSQL.
	repositorioPerfil := perfil.NewRepositorioPostgres(pool)

	// Serviço responsável pelas regras de negócio.
	servicoPerfil := perfil.NovoServico(repositorioPerfil)

	// Cria o roteador Gin com o health check existente.
	router := httpapi.NewRouter(pool, verifier)

	// Registra as rotas protegidas de perfil.
	httpapi.RegisterPerfilRoutes(
		router,
		verifier,
		servicoPerfil,
	)

	// O mesmo repositório grava o perfil e fornece a trava de cadastro usada
	// pelo descarte da identidade pendente (#214).
	repositorioUsuarios := usuarios.NovoRepositorioPostgres(pool)

	// Registra o cadastro do perfil (POST /usuarios/perfil).
	httpapi.RegisterCadastroPerfilRoute(
		router,
		verifier,
		repositorioUsuarios,
		servicoPerfil,
	)

	// Descarta a identidade Auth de um cadastro que não conseguiu criar perfil
	// (DELETE /usuarios/me/identidade-pendente, #214). Sem a chave secreta
	// (permitido só fora de produção), a rota continua registrada, mas responde 503.
	var removedorIdentidade httpapi.RemovedorIdentidade
	if cfg.SupabaseSecretKey == "" {
		log.Print("aviso: SUPABASE_SECRET_KEY ausente; descarte de cadastro pendente indisponível")
	} else {
		admin, err := auth.NewSupabaseAdmin(cfg.SupabaseURL, cfg.SupabaseSecretKey, nil)
		if err != nil {
			return err
		}
		removedorIdentidade = admin
	}
	httpapi.RegisterDescartarIdentidadePendenteRoute(
		router,
		verifier,
		servicoPerfil,
		repositorioUsuarios,
		removedorIdentidade,
	)

	// Endereços do usuário logado (/usuarios/me/enderecos, #227).
	servicoEnderecos := enderecos.NovoServico(enderecos.NovoRepositorioPostgres(pool))
	httpapi.RegisterEnderecosRoutes(router, verifier, servicoEnderecos)

	// Cria o servidor utilizando o roteador configurado.
	server := httpapi.NewServerWithHandler(cfg.Port, router)

	serverErrors := make(chan error, 1)
	go func() {
		serverErrors <- server.ListenAndServe()
	}()

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf("iniciar servidor HTTP: %w", err)
		}
	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := server.Shutdown(shutdownCtx); err != nil {
			return fmt.Errorf("encerrar servidor HTTP: %w", err)
		}
	}

	return nil
}
