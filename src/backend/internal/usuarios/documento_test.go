package usuarios

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
)

type bancoDocumentoFake struct {
	ocupado bool
	err     error
	sql     string
	args    []any
}

func (b *bancoDocumentoFake) QueryRow(_ context.Context, sql string, args ...any) pgx.Row {
	b.sql, b.args = sql, args
	return b
}

func (b *bancoDocumentoFake) Scan(dest ...any) error {
	*(dest[0].(*bool)) = b.ocupado
	return b.err
}

func TestDocumentoEmUso(t *testing.T) {
	for _, caso := range []struct{ tipo, entrada, normalizado, tabela string }{
		{"CPF", "529.982.247-25", "52998224725", "usuario_cpf"},
		{"CNPJ", "12.abc.345/01de-35", "12ABC34501DE35", "usuario_cnpj"},
	} {
		for _, ocupado := range []bool{true, false} {
			t.Run(caso.tipo+caso.entrada+map[bool]string{true: "ocupado", false: "livre"}[ocupado], func(t *testing.T) {
				banco := &bancoDocumentoFake{ocupado: ocupado}
				resultado, err := NovaConsultaDocumentoPostgres(banco).DocumentoEmUso(context.Background(), caso.tipo, caso.entrada)
				if err != nil || resultado != ocupado {
					t.Fatalf("resultado=%v erro=%v", resultado, err)
				}
				if banco.args[0] != caso.normalizado || !strings.Contains(banco.sql, caso.tabela) || !strings.Contains(banco.sql, "$1") {
					t.Fatal("consulta deve usar a tabela correta e documento normalizado parametrizado")
				}
			})
		}
	}
}

func TestDocumentoInvalidoNaoConsultaBanco(t *testing.T) {
	for _, caso := range [][2]string{{"CPF", "11111111111"}, {"CPF", "52998224724"}, {"CNPJ", "12ABC34501DE00"}, {"OUTRO", "52998224725"}, {"CPF", "' OR 1=1"}} {
		banco := &bancoDocumentoFake{}
		_, err := NovaConsultaDocumentoPostgres(banco).DocumentoEmUso(context.Background(), caso[0], caso[1])
		if !errors.Is(err, ErrCadastroInvalido) || banco.sql != "" {
			t.Fatal("entrada inválida consultou banco")
		}
	}
}

func TestDocumentoPropagaFalhaBanco(t *testing.T) {
	banco := &bancoDocumentoFake{err: context.DeadlineExceeded}
	_, err := NovaConsultaDocumentoPostgres(banco).DocumentoEmUso(context.Background(), "CPF", "52998224725")
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatal("falha do banco foi ocultada")
	}
}
