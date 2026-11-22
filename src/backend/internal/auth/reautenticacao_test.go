package auth

import (
	"encoding/base64"
	"encoding/json"
	"testing"
	"time"
)

func tokenTesteReautenticacao(
	t *testing.T,
	claims map[string]any,
) string {
	t.Helper()

	payload, err := json.Marshal(claims)
	if err != nil {
		t.Fatal(err)
	}

	return "e30." +
		base64.RawURLEncoding.EncodeToString(payload) +
		".assinatura-simulada"
}

func TestSenhaRecenteEmTokenVerificado(t *testing.T) {
	const usuarioID = "550e8400-e29b-41d4-a716-446655440001"
	const sessaoID = "550e8400-e29b-41d4-a716-446655440002"

	agora := time.Now().UTC()

	casos := []struct {
		nome     string
		usuario  string
		metodo   string
		idade    time.Duration
		esperado bool
	}{
		{
			nome:     "senha confirmada recentemente",
			usuario:  usuarioID,
			metodo:   "password",
			idade:    30 * time.Second,
			esperado: true,
		},
		{
			nome:     "autenticacao antiga",
			usuario:  usuarioID,
			metodo:   "password",
			idade:    10 * time.Minute,
			esperado: false,
		},
		{
			nome:     "usuario diferente",
			usuario:  "550e8400-e29b-41d4-a716-446655440003",
			metodo:   "password",
			idade:    30 * time.Second,
			esperado: false,
		},
		{
			nome:     "token apenas renovado",
			usuario:  usuarioID,
			metodo:   "token_refresh",
			idade:    10 * time.Second,
			esperado: false,
		},
		{
			nome:     "autenticacao no futuro",
			usuario:  usuarioID,
			metodo:   "password",
			idade:    -30 * time.Second,
			esperado: false,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			token := tokenTesteReautenticacao(t, map[string]any{
				"sub":        caso.usuario,
				"role":       "authenticated",
				"session_id": sessaoID,
				"amr": []map[string]any{
					{
						"method": caso.metodo,
						"timestamp": agora.Add(
							-caso.idade,
						).Unix(),
					},
				},
			})

			resultado := SenhaRecenteEmTokenVerificado(
				token, usuarioID, agora,
			)

			if resultado != caso.esperado {
				t.Fatalf(
					"resultado = %v, esperado %v",
					resultado, caso.esperado,
				)
			}
		})
	}

	t.Run("token malformado", func(t *testing.T) {
		if SenhaRecenteEmTokenVerificado(
			"token-invalido", usuarioID, agora,
		) {
			t.Fatal("token invalido foi aceito")
		}
	})
}
