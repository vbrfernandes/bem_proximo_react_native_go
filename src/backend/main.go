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
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/conversas"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/database"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/doacoes"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/enderecos"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/geocodificacao"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/feedback"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/httpapi"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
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

	pool, err := database.NewPool(
		context.Background(),
		cfg.DatabaseURL,
	)
	if err != nil {
		return err
	}
	defer pool.Close()

	// Falhas temporarias nao impedem a inicializacao.
	// O endpoint /health continua monitorando o banco.
	if err := database.CheckConnection(
		context.Background(),
		pool,
	); err != nil {
		log.Print(
			"aviso: PostgreSQL indisponivel na inicializacao; consulte /health",
		)
	}

	verifier, err := auth.NewSupabaseVerifier(
		cfg.SupabaseURL,
		cfg.SupabasePublishableKey,
		nil,
	)
	if err != nil {
		return err
	}

	// Repositorios compartilhados.
	repositorioPerfil := perfil.NewRepositorioPostgres(pool)
	repositorioUsuarios := usuarios.NovoRepositorioPostgres(pool)

	// Servico de consulta e edicao do perfil.
	servicoPerfil := perfil.NovoServico(repositorioPerfil)

	router := httpapi.NewRouter(pool, verifier)
	httpapi.RegisterDocumentoCadastroRoute(router, usuarios.NovaConsultaDocumentoPostgres(pool))

	// #221: consultas reais de oportunidades para o fluxo Explorar.
	repoOportunidades := oportunidades.NovoRepositorio(pool)
	httpapi.RegisterOportunidadesRoutes(router, verifier, repoOportunidades)
	httpapi.RegisterLocalizacaoRoutes(router, verifier, pool)
	httpapi.RegisterPerfilInstitucionalRoute(router, verifier, repoOportunidades)

	// GET e PATCH /usuarios/me.
	httpapi.RegisterPerfilRoutes(
		router,
		verifier,
		servicoPerfil,
	)

	// POST /usuarios/perfil.
	httpapi.RegisterCadastroPerfilRoute(
		router,
		verifier,
		repositorioUsuarios,
		servicoPerfil,
	)

	// Um unico cliente administrativo para as operacoes
	// de descarte e de exclusao logica.
	var administrador *auth.SupabaseAdmin

	if cfg.SupabaseSecretKey == "" {
		// A release permite chave ausente fora de producao.
		// Nesse caso, o descarte permanece indisponivel.
		log.Print(
			"aviso: SUPABASE_SECRET_KEY ausente; " +
				"descarte de cadastro pendente indisponivel",
		)
	} else {
		administrador, err = auth.NewSupabaseAdmin(
			cfg.SupabaseURL,
			cfg.SupabaseSecretKey,
			nil,
		)
		if err != nil {
			return fmt.Errorf(
				"configurar cliente administrativo do Supabase: %w",
				err,
			)
		}
	}

	// Mantem a funcionalidade existente na release.
	// DELETE /usuarios/me/identidade-pendente.
	var removedorIdentidade httpapi.RemovedorIdentidade

	if administrador != nil {
		removedorIdentidade = administrador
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

	// Criação de necessidades, ofertas e campanhas e catálogo de categorias (#222).
	repoPublicacoes := publicacoes.NovoRepositorioPostgres(pool)
	servicoPublicacoes := publicacoes.NovoServico(repoPublicacoes)
	httpapi.RegisterPublicacoesRoutes(router, verifier, servicoPublicacoes)
	httpapi.RegisterPublicacoesPropriasRoutes(router, verifier, repoPublicacoes)

	// Fotos de necessidades, ofertas e campanhas (#297).
	var fotosPerfil httpapi.FotosPerfil
	var servicoFotos httpapi.ServicoPublicacoesFotos

	if cfg.SupabaseSecretKey == "" {
		log.Print(
			"aviso: SUPABASE_SECRET_KEY ausente; " +
				"fotos de publicações indisponíveis",
		)
	} else {
		storageFotos, err := publicacoes.NovoStorageFotos(
			cfg.SupabaseURL,
			cfg.SupabaseSecretKey,
		)

		if err != nil {
			return fmt.Errorf(
				"configurar armazenamento de fotos: %w",
				err,
			)
		}

		storagePerfil, err := publicacoes.NovoStoragePerfil(cfg.SupabaseURL, cfg.SupabaseSecretKey)
		if err != nil {
			return err
		}
		fotos := perfil.Fotos{Repo: repositorioPerfil, Storage: storagePerfil}
		ctxFotos, cancelarFotos := context.WithCancel(context.Background())
		defer cancelarFotos()
		go fotos.ExecutarLimpeza(ctxFotos)
		fotosPerfil = fotos
		servicoFotos = publicacoes.NovoServicoFotos(
			repoPublicacoes,
			storageFotos,
		)
	}

	httpapi.RegisterPerfilFotoRoutes(router, verifier, fotosPerfil)
	httpapi.RegisterInstituicaoFotoRoute(router, verifier, fotosPerfil)
	httpapi.RegisterConversaParticipanteFotoRoute(router, verifier, fotosPerfil)
	httpapi.RegisterDoacaoParticipanteFotoRoute(router, verifier, fotosPerfil)
	httpapi.RegisterPublicacoesFotosRoutes(
		router,
		verifier,
		servicoFotos,
	)

	// Conversas e mensagens entre quem publicou e quem se interessou (#224).
	servicoConversas := conversas.NovoServico(conversas.NovoRepositorioPostgres(pool))
	httpapi.RegisterConversasRoutes(router, verifier, servicoConversas)

	httpapi.RegisterDoacoesRoutes(router, verifier, doacoes.NovoRepositorio(pool))
	httpapi.RegisterFeedbackRoutes(router, verifier, feedback.NovoRepositorio(pool))

	// Funcionalidade da PR #196.
	// DELETE /usuarios/me.
	// Nunca registrada por padrao.
	if cfg.AccountDeletionEnabled {
		if administrador == nil {
			return errors.New(
				"exclusao de conta exige cliente administrativo do Supabase",
			)
		}

		servicoExclusao := perfil.NovoServicoExclusao(
			repositorioPerfil,
			administrador,
		)

		httpapi.RegisterExclusaoRoutes(
			router,
			verifier,
			servicoExclusao,
		)
	}

	server := httpapi.NewServerWithHandler(
		cfg.Port,
		router,
	)

	serverErrors := make(chan error, 1)

	go func() {
		serverErrors <- server.ListenAndServe()
	}()

	ctx, stop := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)
	defer stop()

	geocoder, err := geocodificacao.NovoClienteConfigurado(os.Getenv("GEOCODIFICACAO_URL"), os.Getenv("GEOCODIFICACAO_TOKEN"), os.Getenv("GEOAPIFY_API_KEY"), os.Getenv("GEOAPIFY_LIMITE_DIARIO"))
	if err != nil {
		return err
	}
	geoCtx, cancelGeo := context.WithCancel(ctx)
	geoFim := make(chan struct{})
	go func() { defer close(geoFim); geocodificacao.Manter(geoCtx, pool, geocoder) }()
	defer func() { cancelGeo(); <-geoFim }()
	campanhasCtx, cancelarCampanhas := context.WithCancel(ctx)
	campanhasFim := make(chan struct{})
	go func() {
		defer close(campanhasFim)
		database.ManterCampanhas(campanhasCtx, pool)
	}()
	defer func() {
		cancelarCampanhas()
		<-campanhasFim
	}()

	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf(
				"iniciar servidor HTTP: %w",
				err,
			)
		}

	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(
			context.Background(),
			10*time.Second,
		)
		defer cancel()

		if err := server.Shutdown(shutdownCtx); err != nil {
			return fmt.Errorf(
				"encerrar servidor HTTP: %w",
				err,
			)
		}
	}

	return nil
}
