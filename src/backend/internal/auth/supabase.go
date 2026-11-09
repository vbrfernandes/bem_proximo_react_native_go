package auth

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

var uuidPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

var ErrInvalidAPIKey = errors.New("chave de API do Supabase Auth rejeitada")
var ErrAuthUnavailable = errors.New("Supabase Auth indisponível")
var ErrUnexpectedAuthResponse = errors.New("resposta inesperada do Supabase Auth")

type SupabaseVerifier struct {
	userURL        string
	healthURL      string
	publishableKey string
	client         *http.Client
}

func NewSupabaseVerifier(rawURL, publishableKey string, client *http.Client) (*SupabaseVerifier, error) {
	baseURL, err := url.Parse(strings.TrimSpace(rawURL))
	if err != nil || baseURL.Scheme != "https" || baseURL.Host == "" || baseURL.User != nil || baseURL.RawQuery != "" || baseURL.Fragment != "" {
		return nil, errors.New("SUPABASE_URL deve ser uma URL HTTPS válida")
	}
	if strings.TrimSpace(publishableKey) == "" {
		return nil, errors.New("SUPABASE_PUBLISHABLE_KEY deve estar configurada")
	}

	if client == nil {
		client = &http.Client{Timeout: 5 * time.Second}
	}
	clientCopy := *client
	clientCopy.CheckRedirect = func(_ *http.Request, _ []*http.Request) error {
		return http.ErrUseLastResponse
	}

	return &SupabaseVerifier{
		userURL:        baseURL.JoinPath("auth", "v1", "user").String(),
		healthURL:      baseURL.JoinPath("auth", "v1", "health").String(),
		publishableKey: strings.TrimSpace(publishableKey),
		client:         &clientCopy,
	}, nil
}

// Ping checks the Auth service without a user token. It does not validate a login.
func (v *SupabaseVerifier) Ping(ctx context.Context) error {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, v.healthURL, nil)
	if err != nil {
		return fmt.Errorf("preparar verificação do Supabase Auth: %w", err)
	}
	request.Header.Set("apikey", v.publishableKey)

	response, err := v.client.Do(request)
	if err != nil {
		return fmt.Errorf("consultar saúde do Supabase Auth: %w", err)
	}
	defer response.Body.Close()

	switch {
	case response.StatusCode == http.StatusOK:
		return nil
	case response.StatusCode == http.StatusUnauthorized || response.StatusCode == http.StatusForbidden:
		return ErrInvalidAPIKey
	case response.StatusCode >= http.StatusInternalServerError:
		return ErrAuthUnavailable
	default:
		return fmt.Errorf("%w: HTTP %d", ErrUnexpectedAuthResponse, response.StatusCode)
	}
}

func (v *SupabaseVerifier) Verify(ctx context.Context, token string) (Identity, error) {
	if strings.TrimSpace(token) == "" {
		return Identity{}, ErrInvalidToken
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodGet, v.userURL, nil)
	if err != nil {
		return Identity{}, fmt.Errorf("preparar validação no Supabase Auth: %w", err)
	}
	request.Header.Set("apikey", v.publishableKey)
	request.Header.Set("Authorization", "Bearer "+token)

	response, err := v.client.Do(request)
	if err != nil {
		return Identity{}, fmt.Errorf("consultar Supabase Auth: %w", err)
	}
	defer response.Body.Close()

	if response.StatusCode == http.StatusUnauthorized || response.StatusCode == http.StatusForbidden {
		return Identity{}, ErrInvalidToken
	}
	if response.StatusCode != http.StatusOK {
		return Identity{}, fmt.Errorf("Supabase Auth respondeu com HTTP %d", response.StatusCode)
	}

	var user struct {
		ID    string `json:"id"`
		Email string `json:"email"`
	}
	if err := json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(&user); err != nil {
		return Identity{}, fmt.Errorf("resposta inválida do Supabase Auth: %w", err)
	}
	if !uuidPattern.MatchString(user.ID) || strings.TrimSpace(user.Email) == "" {
		return Identity{}, errors.New("Supabase Auth retornou identidade incompleta")
	}

	return Identity{UserID: user.ID, Email: user.Email}, nil
}
