package httpapi

import (
	"bytes"
	"context"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

const (
	usuarioFotosTeste    = "550e8400-e29b-41d4-a716-446655440001"
	publicacaoFotosTeste = "550e8400-e29b-41d4-a716-446655440002"
	idFotoTeste          = "550e8400-e29b-41d4-a716-446655440003"
)

type servicoFotosTeste struct {
	operacao     string
	usuarioID    string
	publicacaoID string
	fotoID       string
	dados        []byte
	err          error
	chamadas     int
}

func (s *servicoFotosTeste) registrar(
	operacao string,
	usuarioID string,
	publicacaoID string,
	fotoID string,
) {
	s.chamadas++
	s.operacao = operacao
	s.usuarioID = usuarioID
	s.publicacaoID = publicacaoID
	s.fotoID = fotoID
}

func fotoRespostaTeste() publicacoes.FotoPublicacao {
	return publicacoes.FotoPublicacao{
		ID:             idFotoTeste,
		PublicacaoID:   publicacaoFotosTeste,
		CaminhoStorage: "caminho-interno-privado",
		TipoMime:       "image/png",
		TamanhoBytes:   100,
		Ordem:          1,
	}
}

func (s *servicoFotosTeste) ListarProprias(
	_ context.Context,
	usuarioID string,
	publicacaoID string,
) ([]publicacoes.FotoPublicacao, error) {
	s.registrar("listar", usuarioID, publicacaoID, "")

	return []publicacoes.FotoPublicacao{
		fotoRespostaTeste(),
	}, s.err
}

func (s *servicoFotosTeste) Adicionar(
	_ context.Context,
	usuarioID string,
	publicacaoID string,
	dados []byte,
	solicitacaoID string,
) (publicacoes.FotoPublicacao, error) {
	s.registrar("adicionar", usuarioID, publicacaoID, "")
	s.dados = dados

	return fotoRespostaTeste(), s.err
}

func (s *servicoFotosTeste) Substituir(
	_ context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
	dados []byte,
) (publicacoes.FotoPublicacao, error) {
	s.registrar("substituir", usuarioID, publicacaoID, fotoID)
	s.dados = dados

	return fotoRespostaTeste(), s.err
}

func (s *servicoFotosTeste) Remover(
	_ context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
) error {
	s.registrar("remover", usuarioID, publicacaoID, fotoID)

	return s.err
}

func (s *servicoFotosTeste) BaixarFoto(
	_ context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
) ([]byte, string, error) {
	s.registrar("baixar", usuarioID, publicacaoID, fotoID)

	return []byte("imagem-teste"), "image/png", s.err
}

func novoRouterFotosTeste(
	servico ServicoPublicacoesFotos,
) *gin.Engine {
	gin.SetMode(gin.TestMode)

	router := gin.New()

	verificador := &fakeVerifier{
		identity: auth.Identity{
			UserID: usuarioFotosTeste,
			Email:  "teste@example.org",
		},
	}

	RegisterPublicacoesFotosRoutes(
		router,
		verificador,
		servico,
	)

	return router
}

func requisicaoFotoTeste(
	t *testing.T,
	metodo string,
	rota string,
	campo string,
	dados []byte,
) *http.Request {
	t.Helper()

	var corpo bytes.Buffer

	writer := multipart.NewWriter(&corpo)

	parte, err := writer.CreateFormFile(
		campo,
		"foto.png",
	)

	if err != nil {
		t.Fatal(err)
	}

	if _, err := parte.Write(dados); err != nil {
		t.Fatal(err)
	}

	if err := writer.Close(); err != nil {
		t.Fatal(err)
	}

	req := httptest.NewRequest(
		metodo,
		rota,
		&corpo,
	)

	req.Header.Set(
		"Content-Type",
		writer.FormDataContentType(),
	)

	req.Header.Set(
		"Authorization",
		"Bearer token-teste",
	)

	req.Header.Set(
		"Idempotency-Key",
		"550e8400-e29b-41d4-a716-446655440004",
	)
	return req
}

func TestFotosPublicacoesOperacoes(t *testing.T) {
	rota := "/usuarios/me/publicacoes/" +
		publicacaoFotosTeste + "/fotos"

	rotaFoto := rota + "/" + idFotoTeste

	rotaConteudo := "/publicacoes/" +
		publicacaoFotosTeste +
		"/fotos/" + idFotoTeste + "/conteudo"

	casos := []struct {
		nome     string
		metodo   string
		rota     string
		operacao string
		status   int
		upload   bool
		fotoID   string
	}{
		{"listar", "GET", rota, "listar", 200, false, ""},
		{"adicionar", "POST", rota, "adicionar", 201, true, ""},
		{"substituir", "PUT", rotaFoto, "substituir", 200, true, idFotoTeste},
		{"remover", "DELETE", rotaFoto, "remover", 204, false, idFotoTeste},
		{"baixar", "GET", rotaConteudo, "baixar", 200, false, idFotoTeste},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			servico := &servicoFotosTeste{}
			router := novoRouterFotosTeste(servico)

			var req *http.Request

			dados := []byte("arquivo-teste")

			if caso.upload {
				req = requisicaoFotoTeste(
					t,
					caso.metodo,
					caso.rota,
					"foto",
					dados,
				)
			} else {
				req = httptest.NewRequest(
					caso.metodo,
					caso.rota,
					nil,
				)

				req.Header.Set(
					"Authorization",
					"Bearer token-teste",
				)
			}

			resp := httptest.NewRecorder()

			router.ServeHTTP(resp, req)

			if resp.Code != caso.status {
				t.Fatalf(
					"status=%d; esperado=%d; corpo=%s",
					resp.Code,
					caso.status,
					resp.Body.String(),
				)
			}

			if servico.chamadas != 1 ||
				servico.usuarioID != usuarioFotosTeste ||
				servico.publicacaoID != publicacaoFotosTeste ||
				servico.operacao != caso.operacao ||
				servico.fotoID != caso.fotoID {
				t.Fatal("operação ou identidade incorreta")
			}

			if caso.upload &&
				!bytes.Equal(servico.dados, dados) {
				t.Fatal("arquivo recebido incorretamente")
			}

			if strings.Contains(
				resp.Body.String(),
				"caminho-interno-privado",
			) {
				t.Fatal("caminho privado do Storage exposto")
			}

			if resp.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("resposta não deveria permitir cache")
			}

			if caso.operacao == "baixar" {
				if resp.Header().Get("Content-Type") != "image/png" {
					t.Fatal("tipo MIME incorreto")
				}

				if resp.Header().Get("X-Content-Type-Options") != "nosniff" {
					t.Fatal("cabeçalho nosniff ausente")
				}

				if resp.Body.String() != "imagem-teste" {
					t.Fatal("conteúdo da imagem incorreto")
				}
			}
		})
	}
}

func TestFotosPublicacoesExigemAutenticacao(t *testing.T) {
	servico := &servicoFotosTeste{}

	router := novoRouterFotosTeste(servico)

	rota := "/usuarios/me/publicacoes/" +
		publicacaoFotosTeste + "/fotos"

	rotaFoto := rota + "/" + idFotoTeste

	rotaConteudo := "/publicacoes/" +
		publicacaoFotosTeste +
		"/fotos/" + idFotoTeste + "/conteudo"

	casos := []struct {
		metodo string
		rota   string
	}{
		{"GET", rota},
		{"POST", rota},
		{"POST", rota + "/finalizar"},
		{"POST", rota + "/retomar"},
		{"POST", rota + "/reconciliar/" + idFotoTeste},
		{"PUT", rotaFoto},
		{"DELETE", rotaFoto},
		{"GET", rotaConteudo},
	}

	for _, caso := range casos {
		req := httptest.NewRequest(
			caso.metodo,
			caso.rota,
			nil,
		)

		resp := httptest.NewRecorder()

		router.ServeHTTP(resp, req)

		if resp.Code != http.StatusUnauthorized {
			t.Fatalf(
				"%s %s deveria retornar 401; retornou %d",
				caso.metodo,
				caso.rota,
				resp.Code,
			)
		}
	}

	if servico.chamadas != 0 {
		t.Fatal("serviço chamado sem autenticação")
	}
}

func TestFotosPublicacoesMapeiamErros(t *testing.T) {
	rota := "/usuarios/me/publicacoes/" +
		publicacaoFotosTeste + "/fotos"

	casos := []struct {
		nome   string
		err    error
		status int
		codigo string
	}{
		{
			"alheia",
			publicacoes.ErrPublicacaoPropriaNaoEncontrada,
			404,
			"PUBLICATION_NOT_FOUND",
		},
		{
			"conta inativa",
			publicacoes.ErrContaInativa,
			403,
			"FORBIDDEN",
		},
		{
			"foto inexistente",
			publicacoes.ErrFotoNaoEncontrada,
			404,
			"PHOTO_NOT_FOUND",
		},
		{
			"limite",
			publicacoes.ErrLimiteFotos,
			409,
			"PHOTO_LIMIT_REACHED",
		},
		{
			"situação",
			publicacoes.ErrSituacaoPublicacao,
			409,
			"PUBLICATION_STATUS_CONFLICT",
		},
		{
			"doações",
			publicacoes.ErrPublicacaoComDoacoes,
			409,
			"PUBLICATION_DONATION_CONFLICT",
		},
		{
			"storage indisponível",
			publicacoes.ErrStorageIndisponivel,
			503,
			"SERVICE_UNAVAILABLE",
		},
		{
			"foto inválida",
			publicacoes.ErrFotoInvalida,
			422,
			"VALIDATION_ERROR",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			servico := &servicoFotosTeste{
				err: caso.err,
			}

			router := novoRouterFotosTeste(servico)

			req := requisicaoFotoTeste(
				t,
				http.MethodPost,
				rota,
				"foto",
				[]byte("arquivo-teste"),
			)

			resp := httptest.NewRecorder()

			router.ServeHTTP(resp, req)

			if resp.Code != caso.status ||
				!containsErrorCode(
					resp.Body.String(),
					caso.codigo,
				) {
				t.Fatalf(
					"resposta incorreta: %d %s",
					resp.Code,
					resp.Body.String(),
				)
			}
		})
	}
}

func TestFotosPublicacoesValidamMultipart(t *testing.T) {
	rota := "/usuarios/me/publicacoes/" +
		publicacaoFotosTeste + "/fotos"

	casos := []struct {
		nome   string
		campo  string
		dados  []byte
		status int
	}{
		{
			"campo incorreto",
			"arquivo",
			[]byte("teste"),
			400,
		},
		{
			"arquivo vazio",
			"foto",
			[]byte{},
			422,
		},
		{
			"arquivo acima do limite",
			"foto",
			make([]byte, publicacoes.MaxTamanhoFoto+1),
			413,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			servico := &servicoFotosTeste{}

			router := novoRouterFotosTeste(servico)

			req := requisicaoFotoTeste(
				t,
				http.MethodPost,
				rota,
				caso.campo,
				caso.dados,
			)

			resp := httptest.NewRecorder()

			router.ServeHTTP(resp, req)

			if resp.Code != caso.status {
				t.Fatalf(
					"status=%d; esperado=%d",
					resp.Code,
					caso.status,
				)
			}

			if servico.chamadas != 0 {
				t.Fatal("arquivo inválido chegou ao serviço")
			}
		})
	}
}

func TestFotosPublicacoesSemStorage(t *testing.T) {
	router := novoRouterFotosTeste(nil)

	req := httptest.NewRequest(
		http.MethodGet,
		"/usuarios/me/publicacoes/"+
			publicacaoFotosTeste+"/fotos",
		nil,
	)

	req.Header.Set(
		"Authorization",
		"Bearer token-teste",
	)

	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusServiceUnavailable {
		t.Fatalf(
			"esperado 503; retornou %d",
			resp.Code,
		)
	}
}

func TestFotosPublicacoesCoexistemComRotasAtuais(t *testing.T) {
	gin.SetMode(gin.TestMode)

	router := gin.New()

	verificador := &fakeVerifier{}

	repo := &publicacoes.RepositorioPostgres{}

	RegisterPublicacoesRoutes(
		router,
		verificador,
		publicacoes.NovoServico(repo),
	)

	RegisterPublicacoesPropriasRoutes(
		router,
		verificador,
		repo,
	)

	RegisterPublicacoesFotosRoutes(
		router,
		verificador,
		&servicoFotosTeste{},
	)

	if len(router.Routes()) != 14 {
		t.Fatalf(
			"quantidade inesperada de rotas: %d",
			len(router.Routes()),
		)
	}
}

// Verificador imutável para requisições concorrentes.
type verificadorFotosConcorrente struct{}

func (verificadorFotosConcorrente) Verify(
	_ context.Context,
	_ string,
) (auth.Identity, error) {
	return auth.Identity{
		UserID: usuarioFotosTeste,
		Email:  "teste@example.org",
	}, nil
}

type servicoFotosBloqueado struct {
	servicoFotosTeste
	iniciadas        chan struct{}
	uploadsIniciados chan struct{}
	liberar          chan struct{}
}

func (s *servicoFotosBloqueado) BaixarFoto(
	ctx context.Context,
	_ string,
	_ string,
	_ string,
) ([]byte, string, error) {
	select {
	case s.iniciadas <- struct{}{}:
	case <-ctx.Done():
		return nil, "", ctx.Err()
	}

	select {
	case <-s.liberar:
		return []byte("imagem-teste"), "image/png", nil
	case <-ctx.Done():
		return nil, "", ctx.Err()
	}
}

func (s *servicoFotosBloqueado) aguardarUpload(
	ctx context.Context,
) (publicacoes.FotoPublicacao, error) {
	select {
	case s.uploadsIniciados <- struct{}{}:
	case <-ctx.Done():
		return publicacoes.FotoPublicacao{}, ctx.Err()
	}

	select {
	case <-s.liberar:
		return fotoRespostaTeste(), nil

	case <-ctx.Done():
		return publicacoes.FotoPublicacao{}, ctx.Err()
	}
}

func (s *servicoFotosBloqueado) Adicionar(
	ctx context.Context,
	_ string,
	_ string,
	_ []byte,
	_ string,
) (publicacoes.FotoPublicacao, error) {
	return s.aguardarUpload(ctx)
}

func (s *servicoFotosBloqueado) Substituir(
	ctx context.Context,
	_ string,
	_ string,
	_ string,
	_ []byte,
) (publicacoes.FotoPublicacao, error) {
	return s.aguardarUpload(ctx)
}

func TestFotosPublicacoesLimitamProcessamentoSimultaneo(
	t *testing.T,
) {
	gin.SetMode(gin.TestMode)

	servico := &servicoFotosBloqueado{
		iniciadas:        make(chan struct{}, 8),
		uploadsIniciados: make(chan struct{}, 8),
		liberar:          make(chan struct{}),
	}

	liberado := false

	defer func() {
		if !liberado {
			close(servico.liberar)
		}
	}()

	router := gin.New()

	RegisterPublicacoesFotosRoutes(
		router,
		verificadorFotosConcorrente{},
		servico,
	)

	rota := "/usuarios/me/publicacoes/" +
		publicacaoFotosTeste + "/fotos"

	rotaFoto := rota + "/" + idFotoTeste

	rotaConteudo := "/publicacoes/" +
		publicacaoFotosTeste +
		"/fotos/" + idFotoTeste + "/conteudo"

	requisicaoGet := func(caminho string) *http.Request {
		req := httptest.NewRequest(
			http.MethodGet,
			caminho,
			nil,
		)

		req.Header.Set(
			"Authorization",
			"Bearer token-teste",
		)

		return req
	}

	requisicaoUpload := func(
		metodo string,
		caminho string,
	) *http.Request {
		return requisicaoFotoTeste(
			t,
			metodo,
			caminho,
			"foto",
			[]byte("arquivo-teste"),
		)
	}

	resultados := make(chan int, 6)

	iniciar := func(req *http.Request) {
		go func() {
			resp := httptest.NewRecorder()

			router.ServeHTTP(resp, req)

			resultados <- resp.Code
		}()
	}

	aguardar := func(canal chan struct{}) {
		t.Helper()

		select {
		case <-canal:
		case <-time.After(5 * time.Second):
			t.Fatal("operação não iniciou")
		}
	}

	// Ocupa todas as quatro vagas de download.
	for i := 0; i < 4; i++ {
		iniciar(requisicaoGet(rotaConteudo))
	}

	for i := 0; i < 4; i++ {
		aguardar(servico.iniciadas)
	}

	// Mesmo com os downloads ocupados,
	// inclusão e substituição devem iniciar.
	iniciar(requisicaoUpload(http.MethodPost, rota))
	iniciar(requisicaoUpload(http.MethodPut, rotaFoto))

	aguardar(servico.uploadsIniciados)
	aguardar(servico.uploadsIniciados)

	// Os dois limites agora estão ocupados.
	requisicoes := []*http.Request{
		requisicaoGet(rotaConteudo),
		requisicaoUpload(http.MethodPost, rota),
		requisicaoUpload(http.MethodPut, rotaFoto),
	}

	for _, req := range requisicoes {
		resp := httptest.NewRecorder()
		concluida := make(chan struct{})

		go func() {
			router.ServeHTTP(resp, req)
			close(concluida)
		}()

		select {
		case <-concluida:
		case <-time.After(5 * time.Second):
			t.Fatal("requisição excedente ficou bloqueada")
		}

		if resp.Code != http.StatusServiceUnavailable {
			t.Fatalf(
				"esperado 503, recebido %d",
				resp.Code,
			)
		}

		if resp.Header().Get("Retry-After") != "2" {
			t.Fatal("Retry-After ausente ou incorreto")
		}
	}

	// A listagem de metadados permanece disponível.
	listagem := httptest.NewRecorder()

	router.ServeHTTP(
		listagem,
		requisicaoGet(rota),
	)

	if listagem.Code != http.StatusOK {
		t.Fatal("limite bloqueou a listagem")
	}

	// Libera as seis operações.
	close(servico.liberar)
	liberado = true

	sucessos := 0
	criacoes := 0

	for i := 0; i < 6; i++ {
		select {
		case status := <-resultados:
			switch status {
			case http.StatusOK:
				sucessos++
			case http.StatusCreated:
				criacoes++
			default:
				t.Fatalf("status inesperado: %d", status)
			}

		case <-time.After(5 * time.Second):
			t.Fatal("operação não finalizou")
		}
	}

	if sucessos != 5 || criacoes != 1 {
		t.Fatalf(
			"respostas inesperadas: 200=%d, 201=%d",
			sucessos,
			criacoes,
		)
	}

	// Confirma recuperação após saturação.
	download := httptest.NewRecorder()

	router.ServeHTTP(
		download,
		requisicaoGet(rotaConteudo),
	)

	if download.Code != http.StatusOK {
		t.Fatal("vaga de download não foi liberada")
	}

	upload := httptest.NewRecorder()

	router.ServeHTTP(
		upload,
		requisicaoUpload(http.MethodPost, rota),
	)

	if upload.Code != http.StatusCreated {
		t.Fatal("vaga de upload não foi liberada")
	}
}
