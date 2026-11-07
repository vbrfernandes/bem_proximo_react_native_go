package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

// Simula apenas o repositório, mantendo o serviço real.
type repositorioFluxoPerfilFake struct {
	atual             perfil.Perfil
	usuarioConsultado string
	usuarioAtualizado string
	consultas         int
	atualizacoes      int
	dadosRecebidos    perfil.AtualizacaoValidada
}

func (f *repositorioFluxoPerfilFake) ConsultarPerfil(
	_ context.Context,
	usuarioID string,
) (perfil.Perfil, error) {
	f.consultas++
	f.usuarioConsultado = usuarioID
	return f.atual, nil
}

func (f *repositorioFluxoPerfilFake) AtualizarPerfil(
	_ context.Context,
	usuarioID string,
	dados perfil.AtualizacaoValidada,
) (perfil.Perfil, error) {
	f.atualizacoes++
	f.usuarioAtualizado = usuarioID
	f.dadosRecebidos = dados

	resultado := f.atual

	if dados.NomeCompleto != nil && resultado.DadosCPF != nil {
		cpf := *resultado.DadosCPF
		cpf.NomeCompleto = *dados.NomeCompleto
		resultado.DadosCPF = &cpf
	}

	if dados.TelefoneInformado {
		resultado.Telefone = dados.Telefone
	}

	return resultado, nil
}

func criarRouterFluxoPerfil(
	repositorio *repositorioFluxoPerfilFake,
) *gin.Engine {
	gin.SetMode(gin.TestMode)

	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	servico := perfil.NovoServico(repositorio)

	RegisterPerfilRoutes(
		router,
		verificadorPerfilFake{},
		servico,
	)

	return router
}

func executarFluxoPatch(
	router *gin.Engine,
	corpo string,
	comToken bool,
) *httptest.ResponseRecorder {
	req := httptest.NewRequest(
		http.MethodPatch,
		"/usuarios/me",
		strings.NewReader(corpo),
	)
	req.Header.Set("Content-Type", "application/json")

	if comToken {
		req.Header.Set("Authorization", "Bearer token-teste")
	}

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)
	return resp
}

func TestFluxoCompletoPatchCPF(t *testing.T) {
	telefoneAnterior := "+5531999998888"

	repositorio := &repositorioFluxoPerfilFake{
		atual: perfil.Perfil{
			ID:        usuarioTeste,
			Email:     "ana@example.org",
			Telefone:  &telefoneAnterior,
			TipoConta: perfil.ContaCPF,
			Status:    perfil.StatusAtiva,
			DadosCPF: &perfil.DadosCPF{
				NomeCompleto: "Ana Costa",
				CPF:          "52998224725",
			},
		},
	}

	router := criarRouterFluxoPerfil(repositorio)

	resp := executarFluxoPatch(
		router,
		`{"nome_completo":"Ana Maria Costa","telefone":null}`,
		true,
	)

	if resp.Code != http.StatusOK {
		t.Fatalf("esperado 200: %s", resp.Body.String())
	}

	if repositorio.usuarioConsultado != usuarioTeste ||
		repositorio.usuarioAtualizado != usuarioTeste {
		t.Fatal("UUID não corresponde ao usuário autenticado")
	}

	if repositorio.consultas != 1 ||
		repositorio.atualizacoes != 1 {
		t.Fatal("fluxo não percorreu consulta e atualização")
	}

	if !repositorio.dadosRecebidos.TelefoneInformado ||
		repositorio.dadosRecebidos.Telefone != nil {
		t.Fatal("telefone null não chegou corretamente ao repositório")
	}

	var resultado perfil.Perfil
	if err := json.Unmarshal(resp.Body.Bytes(), &resultado); err != nil {
		t.Fatal(err)
	}

	if resultado.DadosCPF == nil ||
		resultado.DadosCPF.NomeCompleto != "Ana Maria Costa" {
		t.Fatal("nome atualizado não retornado")
	}

	if resultado.Telefone != nil {
		t.Fatal("telefone deveria ter sido removido")
	}
}

func TestFluxoCompletoRejeitaCamposProibidos(t *testing.T) {
	casos := []struct {
		nome  string
		corpo string
	}{
		{"alterar email", `{"email":"outro@example.org"}`},
		{"alterar UUID", `{"id":"outro-usuario"}`},
		{"campo CNPJ em CPF", `{"razao_social":"Empresa Teste"}`},
		{"telefone inválido", `{"telefone":"123"}`},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			repositorio := &repositorioFluxoPerfilFake{
				atual: perfil.Perfil{
					ID:        usuarioTeste,
					TipoConta: perfil.ContaCPF,
					Status:    perfil.StatusAtiva,
				},
			}

			router := criarRouterFluxoPerfil(repositorio)

			resp := executarFluxoPatch(router, caso.corpo, true)

			if resp.Code != http.StatusUnprocessableEntity {
				t.Fatalf(
					"esperado 422, recebido %d: %s",
					resp.Code,
					resp.Body.String(),
				)
			}

			if repositorio.atualizacoes != 0 {
				t.Fatal("dados inválidos chegaram à persistência")
			}
		})
	}
}

func TestFluxoCompletoSemTokenNaoConsultaPerfil(t *testing.T) {
	repositorio := &repositorioFluxoPerfilFake{
		atual: perfil.Perfil{
			ID:        usuarioTeste,
			TipoConta: perfil.ContaCPF,
			Status:    perfil.StatusAtiva,
		},
	}

	router := criarRouterFluxoPerfil(repositorio)

	resp := executarFluxoPatch(
		router,
		`{"nome_completo":"Ana Maria Costa"}`,
		false,
	)

	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("esperado 401, recebido %d", resp.Code)
	}

	if repositorio.consultas != 0 ||
		repositorio.atualizacoes != 0 {
		t.Fatal("requisição sem token acessou o repositório")
	}
}

func TestFluxoCompletoPatchCNPJInstitucional(t *testing.T) {
	repositorio := &repositorioFluxoPerfilFake{
		atual: perfil.Perfil{
			ID:        usuarioTeste,
			Email:     "ong@example.org",
			TipoConta: perfil.ContaCNPJ,
			Status:    perfil.StatusAtiva,
			DadosCNPJ: &perfil.DadosCNPJ{
				RazaoSocial:  "Associacao Esperanca",
				NomeFantasia: "Esperanca",
				CNPJ:         "12345678000195",
			},
			Instituicao: &perfil.Instituicao{
				TipoInstituicao: perfil.InstituicaoONG,
				NomeResponsavel: "Ana Costa",
			},
		},
	}

	router := criarRouterFluxoPerfil(repositorio)

	resp := executarFluxoPatch(
		router,
		`{
			"razao_social": "Instituto Solidariedade",
			"nome_fantasia": "Rede Solidaria",
			"instituicao": {
				"tipo_instituicao": "ONG",
				"nome_responsavel": "Maria Souza"
			}
		}`,
		true,
	)

	if resp.Code != http.StatusOK {
		t.Fatalf(
			"esperado 200, recebido %d: %s",
			resp.Code,
			resp.Body.String(),
		)
	}

	if repositorio.atualizacoes != 1 ||
		repositorio.usuarioAtualizado != usuarioTeste {
		t.Fatal("atualizacao nao chegou ao usuario autenticado")
	}

	dados := repositorio.dadosRecebidos

	if dados.RazaoSocial == nil ||
		*dados.RazaoSocial != "Instituto Solidariedade" {
		t.Fatal("razao social incorreta")
	}

	if dados.NomeFantasia == nil ||
		*dados.NomeFantasia != "Rede Solidaria" {
		t.Fatal("nome fantasia incorreto")
	}

	if dados.Instituicao == nil ||
		dados.Instituicao.TipoInstituicao != perfil.InstituicaoONG ||
		dados.Instituicao.NomeResponsavel != "Maria Souza" {
		t.Fatal("dados institucionais incorretos")
	}
}

func TestFluxoCNPJGeralNaoAlteraInstituicao(t *testing.T) {
	repositorio := &repositorioFluxoPerfilFake{
		atual: perfil.Perfil{
			ID:        usuarioTeste,
			TipoConta: perfil.ContaCNPJ,
			Status:    perfil.StatusAtiva,
		},
	}

	router := criarRouterFluxoPerfil(repositorio)

	resp := executarFluxoPatch(
		router,
		`{
			"instituicao": {
				"tipo_instituicao": "ONG",
				"nome_responsavel": "Maria Souza"
			}
		}`,
		true,
	)

	if resp.Code != http.StatusUnprocessableEntity {
		t.Fatalf(
			"esperado 422, recebido %d",
			resp.Code,
		)
	}

	if repositorio.atualizacoes != 0 {
		t.Fatal("instituicao inexistente nao pode ser atualizada")
	}
}
