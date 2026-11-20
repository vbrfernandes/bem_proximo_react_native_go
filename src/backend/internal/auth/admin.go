package auth

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

var (
	ErrAdminSemPermissao = errors.New(
		"credencial administrativa do Supabase rejeitada",
	)

	ErrAdminUsuarioNaoEncontrado = errors.New(
		"identidade nao encontrada no Supabase Auth",
	)

	ErrAdminIndisponivel = errors.New(
		"Supabase Auth administrativo indisponivel",
	)
)

// SupabaseAdmin executa operações administrativas do Supabase Auth.
// A chave secreta permanece exclusivamente no backend.
type SupabaseAdmin struct {
	usersURL  string
	secretKey string
	legacyJWT bool
	client    *http.Client
}

func NewSupabaseAdmin(
	rawURL string,
	secretKey string,
	client *http.Client,
) (*SupabaseAdmin, error) {
	baseURL, err := url.Parse(strings.TrimSpace(rawURL))

	if err != nil ||
		baseURL.Scheme != "https" ||
		baseURL.Host == "" ||
		baseURL.User != nil ||
		baseURL.RawQuery != "" ||
		baseURL.Fragment != "" {
		return nil, errors.New(
			"SUPABASE_URL deve ser uma URL HTTPS válida",
		)
	}

	key := strings.TrimSpace(secretKey)

	if key == "" {
		return nil, errors.New(
			"SUPABASE_SECRET_KEY deve estar configurada",
		)
	}

	if strings.HasPrefix(key, "sb_publishable_") {
		return nil, errors.New(
			"SUPABASE_SECRET_KEY nao pode ser uma chave publicavel",
		)
	}

	if client == nil {
		client = &http.Client{
			Timeout: 5 * time.Second,
		}
	}

	clientCopy := *client

	// Nunca encaminhar credenciais em redirecionamentos.
	clientCopy.CheckRedirect = func(
		_ *http.Request,
		_ []*http.Request,
	) error {
		return http.ErrUseLastResponse
	}

	return &SupabaseAdmin{
		usersURL: baseURL.JoinPath(
			"auth", "v1", "admin", "users",
		).String(),
		secretKey: key,
		legacyJWT: strings.Count(key, ".") == 2,
		client:    &clientCopy,
	}, nil
}

// ExcluirUsuario descarta a identidade Auth de um cadastro pendente.
// Preserva o comportamento da release: HTTP 404 é sucesso.
func (a *SupabaseAdmin) ExcluirUsuario(
	ctx context.Context,
	userID string,
) error {
	if !uuidPattern.MatchString(userID) {
		return errors.New("identificador de usuário inválido")
	}

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodDelete,
		a.usersURL+"/"+userID,
		nil,
	)
	if err != nil {
		return fmt.Errorf(
			"preparar exclusão no Supabase Auth: %w", err,
		)
	}

	request.Header.Set("apikey", a.secretKey)

	if a.legacyJWT {
		request.Header.Set(
			"Authorization",
			"Bearer "+a.secretKey,
		)
	}

	response, err := a.client.Do(request)
	if err != nil {
		return fmt.Errorf(
			"excluir usuário no Supabase Auth: %w", err,
		)
	}
	defer response.Body.Close()

	switch {
	case response.StatusCode >= 200 &&
		response.StatusCode < 300:
		return nil

	case response.StatusCode == http.StatusNotFound:
		return nil

	case response.StatusCode == http.StatusUnauthorized ||
		response.StatusCode == http.StatusForbidden:
		return ErrInvalidAPIKey

	case response.StatusCode >= http.StatusInternalServerError:
		return ErrAuthUnavailable

	default:
		return fmt.Errorf(
			"%w: HTTP %d",
			ErrUnexpectedAuthResponse,
			response.StatusCode,
		)
	}
}

// ExcluirUsuarioLogicamente solicita a exclusão lógica de uma
// conta, preservando a separação entre Auth e dados históricos.
//
// Diferentemente de ExcluirUsuario, HTTP 404 retorna um erro
// específico. O serviço de perfil decide se uma retomada
// previamente pendente pode considerar esse 404 concluído.
func (a *SupabaseAdmin) ExcluirUsuarioLogicamente(
	ctx context.Context,
	usuarioID string,
) error {
	if !uuidPattern.MatchString(usuarioID) {
		return errors.New("identificador de usuario invalido")
	}

	const corpo = `{"should_soft_delete":true}`

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodDelete,
		a.usersURL+"/"+usuarioID,
		strings.NewReader(corpo),
	)
	if err != nil {
		return fmt.Errorf(
			"preparar exclusao logica administrativa: %w",
			err,
		)
	}

	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("apikey", a.secretKey)

	if a.legacyJWT {
		request.Header.Set(
			"Authorization",
			"Bearer "+a.secretKey,
		)
	}

	response, err := a.client.Do(request)
	if err != nil {
		return fmt.Errorf(
			"%w: %v",
			ErrAdminIndisponivel,
			err,
		)
	}
	defer response.Body.Close()

	switch {
	case response.StatusCode == http.StatusOK:
		return nil

	case response.StatusCode == http.StatusUnauthorized ||
		response.StatusCode == http.StatusForbidden:
		return ErrAdminSemPermissao

	case response.StatusCode == http.StatusNotFound:
		return ErrAdminUsuarioNaoEncontrado

	case response.StatusCode == http.StatusTooManyRequests ||
		response.StatusCode >= http.StatusInternalServerError:
		return ErrAdminIndisponivel

	default:
		return fmt.Errorf(
			"resposta inesperada do Supabase Auth: HTTP %d",
			response.StatusCode,
		)
	}
}
