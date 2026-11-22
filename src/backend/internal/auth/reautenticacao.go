package auth

import (
	"encoding/base64"
	"encoding/json"
	"strings"
	"time"
)

const janelaConfirmacaoSenha = 2 * time.Minute

type claimsReautenticacao struct {
	Sub       string `json:"sub"`
	Role      string `json:"role"`
	SessionID string `json:"session_id"`
	AMR       []struct {
		Method    string `json:"method"`
		Timestamp int64  `json:"timestamp"`
	} `json:"amr"`
}

// SenhaRecenteEmTokenVerificado examina os claims de um JWT
// que JA FOI validado pelo middleware Authenticate.
//
// Esta funcao NAO verifica a assinatura do JWT.
// Nunca deve ser usada isoladamente para autorizar exclusoes.
func SenhaRecenteEmTokenVerificado(
	token string,
	usuarioID string,
	agora time.Time,
) bool {
	partes := strings.Split(token, ".")
	if len(partes) != 3 || partes[2] == "" {
		return false
	}

	payload, err := base64.RawURLEncoding.DecodeString(partes[1])
	if err != nil {
		return false
	}

	var claims claimsReautenticacao
	if err := json.Unmarshal(payload, &claims); err != nil {
		return false
	}

	if claims.Sub != usuarioID ||
		claims.Role != "authenticated" ||
		claims.SessionID == "" {
		return false
	}

	for _, metodo := range claims.AMR {
		if metodo.Method != "password" || metodo.Timestamp <= 0 {
			continue
		}

		instante := time.Unix(metodo.Timestamp, 0)
		idade := agora.Sub(instante)

		if idade >= 0 && idade <= janelaConfirmacaoSenha {
			return true
		}
	}

	return false
}
