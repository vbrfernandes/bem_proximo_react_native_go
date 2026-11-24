package conversas

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
	"unicode/utf8"
)

var regexUUID = regexp.MustCompile(
	`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`,
)

func idValido(id string) bool { return regexUUID.MatchString(id) }

// Servico aplica as regras de conversas sobre o repositório.
type Servico struct {
	repositorio Repositorio
}

func NovoServico(repositorio Repositorio) *Servico {
	if repositorio == nil {
		panic("repositório de conversas é obrigatório")
	}
	return &Servico{repositorio: repositorio}
}

// lerObjeto exige um único objeto JSON só com os campos permitidos.
func lerObjeto(corpo []byte, permitidos ...string) (map[string]json.RawMessage, error) {
	corpo = bytes.TrimSpace(corpo)
	if len(corpo) == 0 || corpo[0] != '{' {
		return nil, ErrJSONInvalido
	}
	decodificador := json.NewDecoder(bytes.NewReader(corpo))
	var campos map[string]json.RawMessage
	if err := decodificador.Decode(&campos); err != nil || decodificador.More() {
		return nil, ErrJSONInvalido
	}
	aceitos := make(map[string]bool, len(permitidos))
	for _, nome := range permitidos {
		aceitos[nome] = true
	}
	erros := make(map[string]string)
	for nome := range campos {
		if !aceitos[nome] {
			erros[nome] = "Campo não permitido."
		}
	}
	if len(erros) > 0 {
		return nil, &ErroValidacao{Campos: erros}
	}
	return campos, nil
}

func lerTexto(raw json.RawMessage) (string, bool) {
	if len(raw) == 0 {
		return "", false
	}
	var texto string
	if err := json.Unmarshal(raw, &texto); err != nil {
		return "", false
	}
	return strings.TrimSpace(texto), true
}

// Listar devolve as conversas do usuário, com a atividade mais recente primeiro.
func (s *Servico) Listar(ctx context.Context, usuarioID string) ([]Conversa, error) {
	return s.repositorio.Listar(ctx, usuarioID)
}

// Buscar devolve uma conversa do usuário pelo id.
func (s *Servico) Buscar(ctx context.Context, usuarioID, conversaID string) (Conversa, error) {
	conversaID = strings.TrimSpace(conversaID)
	if !idValido(conversaID) {
		return Conversa{}, ErrConversaNaoEncontrada
	}
	return s.repositorio.Buscar(ctx, usuarioID, strings.ToLower(conversaID))
}

// Abrir lê {"publicacao_id": "..."} e devolve a conversa do usuário sobre
// essa publicação, criando-a se ainda não existir.
func (s *Servico) Abrir(ctx context.Context, usuarioID string, corpo []byte) (Conversa, bool, error) {
	campos, err := lerObjeto(corpo, "publicacao_id")
	if err != nil {
		return Conversa{}, false, err
	}
	raw, ok := campos["publicacao_id"]
	if !ok {
		return Conversa{}, false, erroCampo("publicacao_id", "Campo obrigatório.")
	}
	publicacaoID, ok := lerTexto(raw)
	if !ok || !idValido(publicacaoID) {
		return Conversa{}, false, erroCampo("publicacao_id", "Informe o id de uma publicação.")
	}
	return s.repositorio.Abrir(ctx, usuarioID, strings.ToLower(publicacaoID))
}

// ListarMensagens devolve o histórico da conversa (mais antiga primeiro).
func (s *Servico) ListarMensagens(ctx context.Context, usuarioID, conversaID string) ([]Mensagem, error) {
	conversaID = strings.TrimSpace(conversaID)
	if !idValido(conversaID) {
		return nil, ErrConversaNaoEncontrada
	}
	return s.repositorio.ListarMensagens(ctx, usuarioID, strings.ToLower(conversaID))
}

// Enviar lê {"id": "...", "conteudo": "..."}. O id é gerado pelo app: reenviar
// a mesma mensagem não duplica.
func (s *Servico) Enviar(ctx context.Context, usuarioID, conversaID string, corpo []byte) (Mensagem, bool, error) {
	conversaID = strings.TrimSpace(conversaID)
	if !idValido(conversaID) {
		return Mensagem{}, false, ErrConversaNaoEncontrada
	}
	campos, err := lerObjeto(corpo, "id", "conteudo")
	if err != nil {
		return Mensagem{}, false, err
	}

	erros := make(map[string]string)
	var id string
	if raw, ok := campos["id"]; !ok {
		erros["id"] = "Campo obrigatório."
	} else if texto, ok := lerTexto(raw); !ok || !idValido(texto) {
		erros["id"] = "Informe um UUID."
	} else {
		id = strings.ToLower(texto)
	}

	var conteudo string
	if raw, ok := campos["conteudo"]; !ok {
		erros["conteudo"] = "Campo obrigatório."
	} else if texto, ok := lerTexto(raw); !ok {
		erros["conteudo"] = "Informe um texto."
	} else if texto == "" {
		erros["conteudo"] = "Digite uma mensagem."
	} else if utf8.RuneCountInString(texto) > MensagemMax {
		erros["conteudo"] = fmt.Sprintf("Use no máximo %d caracteres.", MensagemMax)
	} else {
		conteudo = texto
	}

	if len(erros) > 0 {
		return Mensagem{}, false, &ErroValidacao{Campos: erros}
	}
	return s.repositorio.Enviar(ctx, usuarioID, strings.ToLower(conversaID), id, conteudo)
}

// MarcarComoLidas marca como lidas as mensagens da outra pessoa.
func (s *Servico) MarcarComoLidas(ctx context.Context, usuarioID, conversaID string) error {
	conversaID = strings.TrimSpace(conversaID)
	if !idValido(conversaID) {
		return ErrConversaNaoEncontrada
	}
	return s.repositorio.MarcarComoLidas(ctx, usuarioID, strings.ToLower(conversaID))
}
