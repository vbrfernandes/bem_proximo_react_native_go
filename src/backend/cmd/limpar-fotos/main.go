// Comando administrativo de limpeza de fotos (#297).
// Por padrão, apenas consulta pendências.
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

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/config"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/database"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
)

const confirmacaoExata = "LIMPAR_FOTOS_PENDENTES"

func main() {
	if err := run(os.Args[1:]); err != nil {
		log.Fatal(err)
	}
}

func run(args []string) error {
	flags := flag.NewFlagSet(
		"limpar-fotos",
		flag.ContinueOnError,
	)

	executar := flags.Bool(
		"executar",
		false,
		"processar pendências; padrão: apenas consultar",
	)

	confirmar := flags.String(
		"confirmar",
		"",
		"confirmação obrigatória para exclusão",
	)

	if err := flags.Parse(args); err != nil {
		return err
	}

	if flags.NArg() != 0 {
		return fmt.Errorf("argumentos não reconhecidos")
	}

	if !*executar && *confirmar != "" {
		return fmt.Errorf(
			"-confirmar exige -executar",
		)
	}

	if *executar && *confirmar != confirmacaoExata {
		return fmt.Errorf(
			"execução bloqueada: confirmação inválida",
		)
	}

	cfg, err := config.Load()

	if err != nil {
		return err
	}

	ctxSinal, cancelarSinal := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)

	defer cancelarSinal()

	ctx, cancelar := context.WithTimeout(
		ctxSinal,
		15*time.Minute,
	)

	defer cancelar()

	pool, err := database.NewPool(
		ctx,
		cfg.DatabaseURL,
	)

	if err != nil {
		return fmt.Errorf(
			"não foi possível abrir o PostgreSQL",
		)
	}

	defer pool.Close()

	if err := database.CheckConnection(
		ctx,
		pool,
	); err != nil {
		return fmt.Errorf(
			"PostgreSQL indisponível",
		)
	}

	repo := publicacoes.NovoRepositorioPostgres(pool)

	if !*executar {
		quantidade, err := repo.QuantidadeLimpezasProntas(ctx)

		if err != nil {
			return fmt.Errorf(
				"não foi possível consultar a fila de fotos",
			)
		}

		fmt.Printf(
			"Pendências prontas no primeiro lote: %d (limite %d).\n",
			quantidade,
			publicacoes.LimiteLoteLimpezaFotos,
		)

		fmt.Println("Nenhum arquivo foi excluído.")

		return nil
	}

	storage, err := publicacoes.NovoStorageFotos(
		cfg.SupabaseURL,
		cfg.SupabaseSecretKey,
	)

	if err != nil {
		return err
	}

	servico := publicacoes.NovoServicoFotos(
		repo,
		storage,
	)

	resultado, err := servico.ProcessarLimpezasPendentes(ctx)

	fmt.Printf(
		"Encontradas=%d concluídas=%d ignoradas=%d falhas=%d\n",
		resultado.Encontradas,
		resultado.Concluidas,
		resultado.Ignoradas,
		resultado.Falhas,
	)

	if err != nil {
		return fmt.Errorf(
			"processamento incompleto; verifique as pendências antes de repetir",
		)
	}

	return nil
}
