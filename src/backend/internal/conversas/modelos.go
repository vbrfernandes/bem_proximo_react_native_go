// Package conversas guarda as conversas entre quem publicou e quem se
// interessou por uma publicação (#224, RF-12).
//
// Cada conversa pertence a uma publicação e tem dois participantes: o dono da
// publicação e o interessado. Uma publicação pode ter várias conversas (uma
// por interessado), mas o mesmo interessado nunca abre duas sobre a mesma
// publicação. Só os participantes enxergam a conversa: para qualquer outra
// pessoa ela simplesmente não existe.
package conversas

import (
	"context"
	"errors"
	"time"
)

const (
	MensagemMax = 1000
	// Quantas mensagens o histórico devolve (as mais recentes).
	HistoricoMax = 200
	// Quantas conversas a lista devolve (as com atividade mais recente).
	ConversasMax = 100
)

// PublicacaoConversa é a publicação à qual a conversa está ligada.
type PublicacaoConversa struct {
	ID     string `json:"id"`
	Titulo string `json:"titulo"`
	// "Bairro, Cidade" ou vazio quando a publicação não tem localização.
	Local string `json:"local"`
}

// ParticipanteConversa é a outra pessoa da conversa.
type ParticipanteConversa struct {
	UsuarioID string `json:"usuario_id"`
	Nome      string `json:"nome"`
	// true quando a outra conta é uma instituição (CNPJ institucional).
	PerfilVerificado bool `json:"perfil_verificado"`
	// Versão da foto de perfil (nome do arquivo) ou nulo quando não há foto.
	// A imagem é lida em GET /conversas/:id/participante/foto.
	FotoPerfil *string `json:"foto_perfil"`
}

// Mensagem é uma mensagem do histórico.
type Mensagem struct {
	ID                 string    `json:"id"`
	ConversaID         string    `json:"conversa_id"`
	UsuarioRemetenteID string    `json:"usuario_remetente_id"`
	Conteudo           string    `json:"conteudo"`
	EnviadaEm          time.Time `json:"enviada_em"`
	Lida               bool      `json:"lida"`
}

// Conversa é o item da lista de conversas (vista por um dos participantes).
type Conversa struct {
	ID             string               `json:"id"`
	Publicacao     PublicacaoConversa   `json:"publicacao"`
	Participante   ParticipanteConversa `json:"participante"`
	UltimaMensagem *Mensagem            `json:"ultima_mensagem"`
	// Mensagens da outra pessoa que ainda não foram lidas.
	NaoLidas int       `json:"nao_lidas"`
	CriadaEm time.Time `json:"criada_em"`
}

var (
	ErrPerfilNaoEncontrado = errors.New("perfil não encontrado")
	// Conta que não está ATIVA (exclusão solicitada ou excluída).
	ErrContaInativa = errors.New("conta não está ativa")
	// Conversa inexistente ou da qual o usuário não participa.
	ErrConversaNaoEncontrada = errors.New("conversa não encontrada")
	// Publicação inexistente, não ATIVA ou de conta não ATIVA.
	ErrPublicacaoNaoEncontrada = errors.New("publicação não encontrada")
	ErrJSONInvalido            = errors.New("corpo JSON inválido")
	ErrDadosInvalidos          = errors.New("dados inválidos")
	// O id de mensagem enviado já pertence a outra mensagem.
	ErrIDEmUso = errors.New("id de mensagem já usado")
)

// ErroValidacao lista os campos rejeitados (vai para error.fields).
type ErroValidacao struct {
	Campos map[string]string
}

func (e *ErroValidacao) Error() string { return ErrDadosInvalidos.Error() }

// Unwrap permite errors.Is(err, ErrDadosInvalidos).
func (e *ErroValidacao) Unwrap() error { return ErrDadosInvalidos }

func erroCampo(campo, mensagem string) *ErroValidacao {
	return &ErroValidacao{Campos: map[string]string{campo: mensagem}}
}

// Repositorio é a persistência usada pelo serviço. Toda operação recebe o
// usuário do token e só enxerga conversas das quais ele participa.
type Repositorio interface {
	Listar(ctx context.Context, usuarioID string) ([]Conversa, error)
	// Buscar devolve uma conversa da qual o usuário participa, mesmo fora das
	// ConversasMax mais recentes.
	Buscar(ctx context.Context, usuarioID, conversaID string) (Conversa, error)
	// Abrir devolve a conversa do usuário sobre a publicação, criando-a se
	// ainda não existir (criada=true).
	Abrir(ctx context.Context, usuarioID, publicacaoID string) (conversa Conversa, criada bool, err error)
	ListarMensagens(ctx context.Context, usuarioID, conversaID string) ([]Mensagem, error)
	// Enviar grava a mensagem. criada=false quando o mesmo id já tinha sido
	// gravado pelo mesmo usuário na mesma conversa (reenvio).
	Enviar(ctx context.Context, usuarioID, conversaID, mensagemID, conteudo string) (msg Mensagem, criada bool, err error)
	MarcarComoLidas(ctx context.Context, usuarioID, conversaID string) error
}
