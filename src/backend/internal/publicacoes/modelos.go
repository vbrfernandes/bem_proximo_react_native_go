// Package publicacoes cria necessidades, ofertas e campanhas (#222, RF-04,
// RF-05 e RF-06). A consulta pública das publicações fica no pacote
// oportunidades (#221); aqui ficam só a criação e o catálogo de categorias.
//
// O usuário vem sempre do token. Cada publicação é gravada numa transação
// única (publicacao, especialização e itens) e o id é gerado pelo app: repetir
// o mesmo POST devolve a publicação já criada em vez de duplicar.
package publicacoes

import (
	"context"
	"errors"
	"time"
)

// Tipo da publicação, igual ao usado no corpo do POST.
type Tipo string

const (
	TipoNecessidade Tipo = "NECESSIDADE"
	TipoOferta      Tipo = "OFERTA"
	TipoCampanha    Tipo = "CAMPANHA"
)

// Limites das colunas e regras de negócio (docs/15, seção 6.7).
const (
	TituloMin       = 5
	TituloMax       = 150 // publicacao.titulo VARCHAR(150)
	DescricaoMin    = 10
	DescricaoMax    = 1000
	ItensMax        = 20
	ItemNomeMin     = 2
	ItemNomeMax     = 150 // item.nome VARCHAR(150)
	UnidadeMax      = 50  // item_publicacao.unidade VARCHAR(50)
	TamanhoMax      = 50  // item_publicacao.tamanho VARCHAR(50)
	QuantidadeMax   = 9999
	FormaEntregaMax = 150 // campanha.forma_entrega VARCHAR(150)
	CampanhaDiasMax = 366 // uma campanha dura no máximo um ano
)

// Categoria do catálogo fixo (migration 20261122170000_catalogo_categorias).
type Categoria struct {
	ID   string `json:"id"`
	Nome string `json:"nome"`
}

// ItemNovo é um item já validado e normalizado.
type ItemNovo struct {
	CategoriaID string
	Nome        string
	Quantidade  int
	Unidade     string
	Prioridade  *string
	Condicao    *string
	Tamanho     *string
}

// NovaPublicacao é o corpo do POST já validado e normalizado.
type NovaPublicacao struct {
	FotosPendentes bool
	ID             string
	Tipo           Tipo
	Titulo         string
	Descricao      string
	EnderecoID     *string
	Itens          []ItemNovo

	// NECESSIDADE
	Recorrente bool
	// OFERTA (opcional): fim do dia informado, no horário de Brasília.
	Validade *time.Time
	// CAMPANHA: datas no formato AAAA-MM-DD.
	Inicio       string
	Fim          string
	FormaEntrega string
}

// ItemPublicacao é um item devolvido pela API.
type ItemPublicacao struct {
	ID          string  `json:"id"`
	ItemID      string  `json:"item_id"`
	CategoriaID string  `json:"categoria_id"`
	Categoria   string  `json:"categoria"`
	Nome        string  `json:"nome"`
	Quantidade  int     `json:"quantidade"`
	Unidade     string  `json:"unidade"`
	Prioridade  *string `json:"prioridade,omitempty"`
	Condicao    *string `json:"condicao,omitempty"`
	Tamanho     *string `json:"tamanho,omitempty"`
}

// Publicacao é a representação devolvida pelo POST.
type Publicacao struct {
	FotosVersao    int64            `json:"fotos_versao"`
	FotosPendentes bool             `json:"fotos_pendentes"`
	ID             string           `json:"id"`
	Tipo           Tipo             `json:"tipo"`
	Titulo         string           `json:"titulo"`
	Descricao      string           `json:"descricao"`
	EnderecoID     *string          `json:"endereco_id"`
	Status         string           `json:"status"`
	CriadoEm       time.Time        `json:"criado_em"`
	Itens          []ItemPublicacao `json:"itens"`
	Fotos          []FotoPublicacao `json:"fotos"`

	Recorrente   *bool      `json:"recorrente,omitempty"`
	Validade     *time.Time `json:"validade,omitempty"`
	Inicio       *string    `json:"inicio,omitempty"`
	Fim          *string    `json:"fim,omitempty"`
	FormaEntrega *string    `json:"forma_entrega,omitempty"`
}

var (
	ErrPerfilNaoEncontrado = errors.New("perfil não encontrado")
	// Conta que não está ATIVA (exclusão solicitada ou excluída).
	ErrContaInativa   = errors.New("conta não está ativa")
	ErrJSONInvalido   = errors.New("corpo JSON inválido")
	ErrDadosInvalidos = errors.New("dados de publicação inválidos")
	// O id enviado já pertence a uma publicação de outra pessoa.
	ErrIDEmUso = errors.New("id de publicação já usado")
	// Nenhuma publicação gravada com esse id.
	ErrEnvioNaoEncontrado = errors.New("publicação não encontrada")
)

// ErroValidacao lista os campos rejeitados (vai para error.fields).
type ErroValidacao struct {
	Campos map[string]string
}

func (e *ErroValidacao) Error() string { return ErrDadosInvalidos.Error() }

// Unwrap permite errors.Is(err, ErrDadosInvalidos).
func (e *ErroValidacao) Unwrap() error { return ErrDadosInvalidos }

// ErroDataPassada é o corpo recusado só porque a validade ou o fim da campanha
// ficou no passado. Se o id já é de uma publicação do mesmo usuário, é o app
// repetindo um envio que foi gravado antes da data passar: vale a gravada.
type ErroDataPassada struct {
	ID        string
	Validacao *ErroValidacao
}

func (e *ErroDataPassada) Error() string { return e.Validacao.Error() }

// Unwrap mantém o 422 com error.fields quando não é repetição.
func (e *ErroDataPassada) Unwrap() error { return e.Validacao }

func erroCampo(campo, mensagem string) *ErroValidacao {
	return &ErroValidacao{Campos: map[string]string{campo: mensagem}}
}

// Repositorio é a persistência usada pelo serviço.
type Repositorio interface {
	ListarCategorias(ctx context.Context) ([]Categoria, error)
	// Criar grava a publicação. criada=false quando o mesmo usuário já tinha
	// criado uma publicação com esse id (repetição do mesmo envio).
	Criar(ctx context.Context, usuarioID string, nova NovaPublicacao) (pub Publicacao, criada bool, err error)
	// BuscarEnvio devolve a publicação já gravada com esse id pelo usuário.
	// ErrEnvioNaoEncontrado se não existe; ErrIDEmUso se é de outra pessoa.
	BuscarEnvio(ctx context.Context, usuarioID, id string) (Publicacao, error)
}
