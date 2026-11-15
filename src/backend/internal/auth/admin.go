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

// SupabaseAdmin chama a API de administração do Supabase Auth.
// Usa a chave secreta, que só existe no backend e nunca vai para o app.
type SupabaseAdmin struct {
	usersURL  string
	secretKey string
	client    *http.Client
}

func NewSupabaseAdmin(rawURL, secretKey string, client *http.Client) (*SupabaseAdmin, error) {
	baseURL, err := url.Parse(strings.TrimSpace(rawURL))
	if err != nil || baseURL.Scheme != "https" || baseURL.Host == "" || baseURL.User != nil || baseURL.RawQuery != "" || baseURL.Fragment != "" {
		return nil, errors.New("SUPABASE_URL deve ser uma URL HTTPS válida")
	}
	if strings.TrimSpace(secretKey) == "" {
		return nil, errors.New("SUPABASE_SECRET_KEY deve estar configurada")
	}

	if client == nil {
		client = &http.Client{Timeout: 5 * time.Second}
	}
	clientCopy := *client
	clientCopy.CheckRedirect = func(_ *http.Request, _ []*http.Request) error {
		return http.ErrUseLastResponse
	}

	return &SupabaseAdmin{
		usersURL:  baseURL.JoinPath("auth", "v1", "admin", "users").String(),
		secretKey: strings.TrimSpace(secretKey),
		client:    &clientCopy,
	}, nil
}

// ExcluirUsuario apaga a identidade em auth.users (DELETE /auth/v1/admin/users/{id}).
// Usuário já inexistente (404) conta como sucesso, para a operação poder ser repetida.
func (a *SupabaseAdmin) ExcluirUsuario(ctx context.Context, userID string) error {
	if !uuidPattern.MatchString(userID) {
		return errors.New("identificador de usuário inválido")
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodDelete, a.usersURL+"/"+userID, nil)
	if err != nil {
		return fmt.Errorf("preparar exclusão no Supabase Auth: %w", err)
	}
	// As chaves novas (sb_secret_...) não são JWT: vão só no header apikey.
	request.Header.Set("apikey", a.secretKey)

	response, err := a.client.Do(request)
	if err != nil {
		return fmt.Errorf("excluir usuário no Supabase Auth: %w", err)
	}
	defer response.Body.Close()

	switch {
	case response.StatusCode >= 200 && response.StatusCode < 300:
		return nil
	case response.StatusCode == http.StatusNotFound:
		return nil
	case response.StatusCode == http.StatusUnauthorized || response.StatusCode == http.StatusForbidden:
		return ErrInvalidAPIKey
	case response.StatusCode >= http.StatusInternalServerError:
		return ErrAuthUnavailable
	default:
		return fmt.Errorf("%w: HTTP %d", ErrUnexpectedAuthResponse, response.StatusCode)
	}
}
