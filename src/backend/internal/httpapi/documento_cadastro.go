package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

type ConsultorDocumento interface {
	DocumentoEmUso(context.Context, string, string) (bool, error)
}

// Limite local por endereço da conexão, sem confiar em X-Forwarded-For.
// Em múltiplas réplicas, complementar com limite compartilhado no gateway.
type tentativasDocumento struct {
	sync.Mutex
	ips map[string]janelaDocumento
}

type janelaDocumento struct {
	quantidade int
	fim        time.Time
}

func (l *tentativasDocumento) permitir(ip string, agora time.Time) (bool, int) {
	l.Lock()
	defer l.Unlock()
	janela, existe := l.ips[ip]
	if !existe || !agora.Before(janela.fim) {
		if len(l.ips) >= 10000 {
			for chave, valor := range l.ips {
				if !agora.Before(valor.fim) {
					delete(l.ips, chave)
				}
			}
			if len(l.ips) >= 10000 {
				return false, 300
			}
		}
		janela = janelaDocumento{fim: agora.Add(5 * time.Minute)}
	}
	if janela.quantidade >= 10 {
		return false, int(janela.fim.Sub(agora).Seconds()) + 1
	}
	janela.quantidade++
	l.ips[ip] = janela
	return true, 0
}

func RegisterDocumentoCadastroRoute(router *gin.Engine, consulta ConsultorDocumento) {
	limite := &tentativasDocumento{ips: make(map[string]janelaDocumento)}
	router.POST("/cadastro/validar-documento", func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		ip, _, err := net.SplitHostPort(c.Request.RemoteAddr)
		if err != nil {
			ip = c.Request.RemoteAddr
		}
		if permitido, espera := limite.permitir(ip, time.Now()); !permitido {
			c.Header("Retry-After", strconv.Itoa(espera))
			WriteError(c, http.StatusTooManyRequests, "RATE_LIMITED", "Muitas tentativas. Aguarde alguns minutos.", nil)
			return
		}
		var entrada struct {
			Tipo      string `json:"tipo"`
			Documento string `json:"documento"`
		}
		decoder := json.NewDecoder(http.MaxBytesReader(c.Writer, c.Request.Body, 1024))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&entrada); err != nil {
			WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Dados de cadastro inválidos.", nil)
			return
		}
		if err := decoder.Decode(new(any)); err != io.EOF {
			WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Dados de cadastro inválidos.", nil)
			return
		}
		ctx, cancelar := context.WithTimeout(c.Request.Context(), 3*time.Second)
		defer cancelar()
		ocupado, err := consulta.DocumentoEmUso(ctx, entrada.Tipo, entrada.Documento)
		switch {
		case errors.Is(err, usuarios.ErrCadastroInvalido):
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Confira o CPF ou CNPJ informado.", nil)
		case err != nil:
			WriteError(c, http.StatusServiceUnavailable, "SERVICE_UNAVAILABLE", "Não foi possível validar o documento. Tente novamente.", nil)
		case ocupado:
			WriteError(c, http.StatusConflict, "DOCUMENT_ALREADY_EXISTS", "Este "+entrada.Tipo+" já está sendo utilizado por outra conta. Entre na sua conta ou recupere a senha.", nil)
		default:
			c.Status(http.StatusNoContent)
		}
	})
}
