// Comando administrativo de lote único para retomar exclusões pendentes.
// Não publica uma rota HTTP nem executa recuperações automaticamente.
package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/config"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/database"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
)

func main() {
	if err := run(os.Args[1:]); err != nil {
		log.Fatal(err)
	}
}

func run(args []string) error {
	flags := flag.NewFlagSet("retomar-exclusoes", flag.ContinueOnError)
	executar := flags.Bool("executar", false, "processar exclusões pendentes; padrão: somente consultar")
	confirmar := flags.String("confirmar", "", "confirmação obrigatória no modo de execução")
	tempoLimite := flags.Duration("timeout", 10*time.Minute, "prazo máximo da operação")

	if err := flags.Parse(args); err != nil {
		return err
	}
	if flags.NArg() != 0 {
		return fmt.Errorf("argumentos não reconhecidos: %v", flags.Args())
	}
	if err := validarModo(*executar, *confirmar); err != nil {
		return err
	}
	if *tempoLimite <= 0 {
		return fmt.Errorf("-timeout deve ser positivo")
	}

	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("configuração da recuperação: %w", err)
	}
	if *executar && !cfg.AccountDeletionEnabled {
		return fmt.Errorf("execução bloqueada: ACCOUNT_DELETION_ENABLED deve ser true")
	}

	ctxSinal, cancelarSinal := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancelarSinal()
	ctx, cancelar := context.WithTimeout(ctxSinal, *tempoLimite)
	defer cancelar()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		return fmt.Errorf("abrir PostgreSQL: %w", err)
	}
	defer pool.Close()
	if err := database.CheckConnection(ctx, pool); err != nil {
		return fmt.Errorf("PostgreSQL indisponível; operação não executada")
	}

	repositorio := perfil.NewRepositorioPostgres(pool)
	if !*executar {
		ids, err := repositorio.ListarExclusoesPendentes(ctx)
		if err != nil {
			return fmt.Errorf("consultar pendências: %w", err)
		}
		fmt.Printf("Consulta: %d conta(s) pendente(s) no primeiro lote (limite 50). Nenhuma exclusão executada.\n", len(ids))
		return nil
	}

	administrador, err := auth.NewSupabaseAdmin(cfg.SupabaseURL, cfg.SupabaseSecretKey, nil)
	if err != nil {
		return fmt.Errorf("preparar cliente administrativo do Supabase: %w", err)
	}
	servico := perfil.NovoServicoExclusao(repositorio, administrador)
	resultado, err := perfil.RetomarExclusoesPendentes(ctx, repositorio, servico)
	if err != nil {
		return fmt.Errorf("retomar pendências: %w", err)
	}

	fmt.Printf("Retomada: encontradas=%d, concluídas=%d, falhas=%d (máximo de 50 por execução).\n",
		resultado.Encontradas, resultado.Concluidas, len(resultado.Falhas))
	for _, falha := range resultado.Falhas {
		// Apenas UUID e diagnóstico; não imprimir dados do perfil ou credenciais.
		log.Printf("falha na retomada da conta %s: %v", falha.UsuarioID, falha.Err)
	}
	if resultado.Encontradas == 50 {
		log.Print("o lote atingiu o limite de 50; consulte novamente para verificar outras pendências")
	}
	if len(resultado.Falhas) > 0 {
		return fmt.Errorf("%d exclusão(ões) permanecem pendentes; verifique o log antes de repetir", len(resultado.Falhas))
	}
	return nil
}
