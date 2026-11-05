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

// SupabaseAdmin executa operacoes administrativas
// exclusivamente no backend.
type SupabaseAdmin struct {
	adminUsersURL string
	secretKey     string
	legacyJWT     bool
	client        *http.Client
}

// NewSupabaseAdmin prepara o cliente administrativo.
// Aceita a chave sb_secret_ ou a chave legada service_role.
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
		baseURL.Fragment != "" ||
		(baseURL.Path != "" && baseURL.Path != "/") {
		return nil, errors.New(
			"SUPABASE_URL administrativa deve ser HTTPS",
		)
	}

	key := strings.TrimSpace(secretKey)

	// As novas chaves secretas nao sao JWTs.
	// As chaves legadas service_role usam formato JWT.
	isSecret := strings.HasPrefix(key, "sb_secret_")
	isLegacyJWT := strings.Count(key, ".") == 2

	if !isSecret && !isLegacyJWT {
		return nil, errors.New(
			"chave administrativa do Supabase invalida",
		)
	}

	if client == nil {
		client = &http.Client{
			Timeout: 5 * time.Second,
		}
	}

	// Impede que redirecionamentos repassem credenciais.
	clientCopy := *client
	clientCopy.CheckRedirect = func(
		_ *http.Request,
		_ []*http.Request,
	) error {
		return http.ErrUseLastResponse
	}

	return &SupabaseAdmin{
		adminUsersURL: baseURL.JoinPath(
			"auth", "v1", "admin", "users",
		).String(),
		secretKey: key,
		legacyJWT: isLegacyJWT,
		client:    &clientCopy,
	}, nil
}

// ExcluirUsuarioLogicamente realiza a exclusao logica
// da identidade no Supabase Auth.
//
// Preserva o registro em auth.users e remove as sessoes.
// Tokens de acesso ja emitidos podem permanecer validos
// ate sua expiracao, exigindo bloqueio na API.
func (a *SupabaseAdmin) ExcluirUsuarioLogicamente(
	ctx context.Context,
	usuarioID string,
) error {
	if !uuidPattern.MatchString(usuarioID) {
		return errors.New("identificador de usuario invalido")
	}

	const corpo = `{"should_soft_delete":true}`

	endpoint := a.adminUsersURL + "/" + usuarioID

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodDelete,
		endpoint,
		strings.NewReader(corpo),
	)
	if err != nil {
		return fmt.Errorf(
			"preparar exclusao logica administrativa: %w",
			err,
		)
	}

	request.Header.Set(
		"Content-Type",
		"application/json",
	)
	request.Header.Set("apikey", a.secretKey)

	// Chaves legadas sao JWTs e podem ser usadas como Bearer.
	// Chaves sb_secret_ devem ficar apenas no header apikey.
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

	case response.StatusCode == http.StatusUnauthorized,
		response.StatusCode == http.StatusForbidden:
		return ErrAdminSemPermissao

	case response.StatusCode == http.StatusNotFound:
		return ErrAdminUsuarioNaoEncontrado

	case response.StatusCode == http.StatusTooManyRequests,
		response.StatusCode >= http.StatusInternalServerError:
		return ErrAdminIndisponivel

	default:
		return fmt.Errorf(
			"resposta inesperada do Supabase Auth: HTTP %d",
			response.StatusCode,
		)
	}
}
