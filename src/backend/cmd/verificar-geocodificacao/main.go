// Consulta somente um endereço público conhecido, sem acessar o banco.
package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/geocodificacao"
)

func main() {
	c, err := geocodificacao.NovoClienteConfigurado("", "", os.Getenv("GEOAPIFY_API_KEY"), "")
	if err != nil || c == nil {
		fmt.Fprintln(os.Stderr, "Configure GEOAPIFY_API_KEY somente no ambiente do backend.")
		os.Exit(1)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	p, err := c.Resolver(ctx, geocodificacao.Endereco{Logradouro: "Avenida Afonso Pena", Numero: "1212", Bairro: "Centro", Cidade: "Belo Horizonte", Estado: "MG", Pais: "BR"})
	if err != nil {
		fmt.Fprintln(os.Stderr, "Verificação do endereço público falhou:", err)
		os.Exit(1)
	}
	fmt.Printf("Geoapify aprovado: endereço público de Belo Horizonte, Brasil, latitude %.6f, longitude %.6f. Nenhum acesso ao banco.\n", *p.Latitude, *p.Longitude)
}
