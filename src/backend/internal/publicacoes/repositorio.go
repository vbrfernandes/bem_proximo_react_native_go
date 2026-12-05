package publicacoes

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type banco interface {
	Begin(ctx context.Context) (pgx.Tx, error)
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

// consultor é o que as leituras precisam (pool ou transação).
type consultor interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

// RepositorioPostgres grava publicações nas tabelas publicacao, necessidade,
// oferta, campanha, item e item_publicacao.
type RepositorioPostgres struct {
	db banco
}

func NovoRepositorioPostgres(pool *pgxpool.Pool) *RepositorioPostgres {
	if pool == nil {
		panic("pool PostgreSQL é obrigatório")
	}
	return &RepositorioPostgres{db: pool}
}

// ListarCategorias devolve o catálogo fixo em ordem alfabética, com "Outros"
// por último.
func (r *RepositorioPostgres) ListarCategorias(ctx context.Context) ([]Categoria, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id::text, nome
		FROM public.categoria
		ORDER BY (LOWER(nome) = 'outros') ASC, nome ASC`)
	if err != nil {
		return nil, fmt.Errorf("listar categorias: %w", err)
	}
	defer rows.Close()

	lista := make([]Categoria, 0)
	for rows.Next() {
		var c Categoria
		if err := rows.Scan(&c.ID, &c.Nome); err != nil {
			return nil, fmt.Errorf("ler categoria: %w", err)
		}
		lista = append(lista, c)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("percorrer categorias: %w", err)
	}
	return lista, nil
}

// verificarConta confirma que o perfil existe e está ATIVO. FOR NO KEY UPDATE
// segura a linha até o fim da transação: a exclusão da conta (ou qualquer
// mudança de status) espera a publicação terminar de ser gravada, e quem vier
// depois já vê a conta inativa. É o mesmo bloqueio usado nos endereços.
func verificarConta(ctx context.Context, tx pgx.Tx, usuarioID string) error {
	var status string
	err := tx.QueryRow(ctx, `
		SELECT status::text FROM public.usuario
		WHERE id = $1::uuid
		FOR NO KEY UPDATE`, usuarioID).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrPerfilNaoEncontrado
	}
	if err != nil {
		return fmt.Errorf("verificar conta: %w", err)
	}
	// Só conta ATIVA publica: EXCLUSAO_SOLICITADA e EXCLUIDA não.
	if status != "ATIVA" {
		return ErrContaInativa
	}
	return nil
}

// Criar grava a publicação inteira numa transação. Se o id já existe e é do
// mesmo usuário, nada é gravado e a publicação existente volta com criada=false.
func (r *RepositorioPostgres) Criar(
	ctx context.Context,
	usuarioID string,
	nova NovaPublicacao,
) (Publicacao, bool, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, false, fmt.Errorf("iniciar transação: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := verificarConta(ctx, tx, usuarioID); err != nil {
		return Publicacao{}, false, err
	}

	// O id vem do app. ON CONFLICT faz o segundo envio do mesmo id não gravar
	// nada; quem esperar pelo primeiro vê a linha já confirmada.
	var inserido string
	err = tx.QueryRow(ctx, `
		INSERT INTO public.publicacao (id, usuario_id, endereco_id, titulo, descricao, fotos_pendentes)
		VALUES ($1::uuid, $2::uuid, NULL, $3, $4, $5)
		ON CONFLICT (id) DO NOTHING
		RETURNING id::text`,
		nova.ID, usuarioID, nova.Titulo, nova.Descricao, nova.FotosPendentes,
	).Scan(&inserido)
	if errors.Is(err, pgx.ErrNoRows) {
		return r.repeticao(ctx, tx, usuarioID, nova.ID)
	}
	if err != nil {
		return Publicacao{}, false, fmt.Errorf("gravar publicação: %w", err)
	}

	if nova.EnderecoID != nil {
		if err := vincularEndereco(ctx, tx, usuarioID, nova.ID, *nova.EnderecoID); err != nil {
			return Publicacao{}, false, err
		}
	}

	if err := gravarEspecializacao(ctx, tx, nova); err != nil {
		return Publicacao{}, false, err
	}
	if err := gravarItens(ctx, tx, nova); err != nil {
		return Publicacao{}, false, err
	}

	pub, err := buscar(ctx, tx, nova.ID)
	if err != nil {
		return Publicacao{}, false, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Publicacao{}, false, fmt.Errorf("confirmar publicação: %w", err)
	}
	return pub, true, nil
}

// BuscarEnvio devolve a publicação que o usuário já gravou com esse id.
func (r *RepositorioPostgres) BuscarEnvio(ctx context.Context, usuarioID, id string) (Publicacao, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, fmt.Errorf("iniciar transação: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := verificarConta(ctx, tx, usuarioID); err != nil {
		return Publicacao{}, err
	}
	var dono string
	err = tx.QueryRow(ctx,
		`SELECT usuario_id::text FROM public.publicacao WHERE id = $1::uuid`, id,
	).Scan(&dono)
	if errors.Is(err, pgx.ErrNoRows) {
		return Publicacao{}, ErrEnvioNaoEncontrado
	}
	if err != nil {
		return Publicacao{}, fmt.Errorf("consultar publicação existente: %w", err)
	}
	if dono != usuarioID {
		return Publicacao{}, ErrIDEmUso
	}
	return buscar(ctx, tx, id)
}

// repeticao trata um id que já existe: do mesmo usuário é o mesmo envio
// repetido (devolve a publicação); de outra pessoa é conflito.
func (r *RepositorioPostgres) repeticao(
	ctx context.Context,
	tx pgx.Tx,
	usuarioID, id string,
) (Publicacao, bool, error) {
	var dono string
	err := tx.QueryRow(ctx,
		`SELECT usuario_id::text FROM public.publicacao WHERE id = $1::uuid`, id,
	).Scan(&dono)
	if err != nil {
		return Publicacao{}, false, fmt.Errorf("consultar publicação existente: %w", err)
	}
	if dono != usuarioID {
		return Publicacao{}, false, ErrIDEmUso
	}
	pub, err := buscar(ctx, tx, id)
	if err != nil {
		return Publicacao{}, false, err
	}
	return pub, false, nil
}

// vincularEndereco só aceita endereço do próprio usuário. Endereço de outra
// pessoa ou inexistente dá o mesmo erro, sem revelar se ele existe.
func vincularEndereco(ctx context.Context, tx pgx.Tx, usuarioID, publicacaoID, enderecoID string) error {
	var existe bool
	err := tx.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM public.endereco
			WHERE id = $1::uuid AND usuario_id = $2::uuid
		)`, enderecoID, usuarioID).Scan(&existe)
	if err != nil {
		return fmt.Errorf("conferir endereço: %w", err)
	}
	if !existe {
		return erroCampo("endereco_id", "Endereço não encontrado.")
	}
	_, err = tx.Exec(ctx,
		`UPDATE public.publicacao SET endereco_id = $2::uuid WHERE id = $1::uuid`,
		publicacaoID, enderecoID)
	if err != nil {
		return fmt.Errorf("vincular endereço: %w", err)
	}
	return nil
}

func gravarEspecializacao(ctx context.Context, tx pgx.Tx, nova NovaPublicacao) error {
	var err error
	switch nova.Tipo {
	case TipoNecessidade:
		_, err = tx.Exec(ctx,
			`INSERT INTO public.necessidade (publicacao_id, recorrente) VALUES ($1::uuid, $2)`,
			nova.ID, nova.Recorrente)
	case TipoOferta:
		_, err = tx.Exec(ctx,
			`INSERT INTO public.oferta (publicacao_id, validade) VALUES ($1::uuid, $2)`,
			nova.ID, nova.Validade)
	case TipoCampanha:
		_, err = tx.Exec(ctx, `
			INSERT INTO public.campanha (publicacao_id, inicio, fim, forma_entrega)
			VALUES ($1::uuid, $2::date, $3::date, $4)`,
			nova.ID, nova.Inicio, nova.Fim, nova.FormaEntrega)
	default:
		return fmt.Errorf("tipo de publicação desconhecido: %q", nova.Tipo)
	}
	if err != nil {
		return fmt.Errorf("gravar %s: %w", nova.Tipo, err)
	}
	return nil
}

// gravarItens reaproveita o item da categoria com o mesmo nome (sem diferenciar
// maiúsculas) ou cria um novo, e liga cada um à publicação.
func gravarItens(ctx context.Context, tx pgx.Tx, nova NovaPublicacao) error {
	for i, item := range nova.Itens {
		var categoriaExiste bool
		err := tx.QueryRow(ctx,
			`SELECT EXISTS (SELECT 1 FROM public.categoria WHERE id = $1::uuid)`,
			item.CategoriaID,
		).Scan(&categoriaExiste)
		if err != nil {
			return fmt.Errorf("conferir categoria: %w", err)
		}
		if !categoriaExiste {
			return erroCampo(fmt.Sprintf("itens[%d].categoria_id", i), "Categoria não encontrada.")
		}

		// O índice uq_item_categoria_nome garante um item por nome na categoria,
		// mesmo com duas publicações gravando ao mesmo tempo.
		_, err = tx.Exec(ctx, `
			INSERT INTO public.item (categoria_id, nome)
			VALUES ($1::uuid, $2)
			ON CONFLICT (categoria_id, (LOWER(nome))) DO NOTHING`,
			item.CategoriaID, item.Nome)
		if err != nil {
			return fmt.Errorf("gravar item: %w", err)
		}

		var itemID string
		err = tx.QueryRow(ctx, `
			SELECT id::text FROM public.item
			WHERE categoria_id = $1::uuid AND LOWER(nome) = LOWER($2)`,
			item.CategoriaID, item.Nome,
		).Scan(&itemID)
		if err != nil {
			return fmt.Errorf("consultar item: %w", err)
		}

		_, err = tx.Exec(ctx, `
			INSERT INTO public.item_publicacao
				(publicacao_id, item_id, quantidade, unidade, tamanho, prioridade, condicao)
			VALUES ($1::uuid, $2::uuid, $3, $4, $5,
				$6::public.prioridade, $7::public.condicao_item)`,
			nova.ID, itemID, item.Quantidade, item.Unidade, item.Tamanho,
			item.Prioridade, item.Condicao)
		if err != nil {
			return fmt.Errorf("gravar item da publicação: %w", err)
		}
	}
	return nil
}

// buscar monta a representação da publicação (usada dentro da transação).
func buscar(ctx context.Context, db consultor, id string) (Publicacao, error) {
	var (
		pub          Publicacao
		tipo         string
		recorrente   *bool
		validade     *time.Time
		inicio, fim  *time.Time
		formaEntrega *string
	)
	err := db.QueryRow(ctx, `
		SELECT p.id::text, p.titulo, p.descricao, p.endereco_id::text,
		       CASE WHEN p.status IN ('ATIVA', 'PAUSADA') AND c.fim < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
		            THEN 'EXPIRADA' ELSE p.status::text END, p.criado_em,
		       CASE WHEN n.publicacao_id IS NOT NULL THEN 'NECESSIDADE'
		            WHEN o.publicacao_id IS NOT NULL THEN 'OFERTA'
		            ELSE 'CAMPANHA' END,
		       n.recorrente, o.validade, c.inicio, c.fim, c.forma_entrega, p.fotos_pendentes, p.fotos_versao
		FROM public.publicacao p
		LEFT JOIN public.necessidade n ON n.publicacao_id = p.id
		LEFT JOIN public.oferta o ON o.publicacao_id = p.id
		LEFT JOIN public.campanha c ON c.publicacao_id = p.id
		WHERE p.id = $1::uuid`, id,
	).Scan(
		&pub.ID, &pub.Titulo, &pub.Descricao, &pub.EnderecoID,
		&pub.Status, &pub.CriadoEm, &tipo,
		&recorrente, &validade, &inicio, &fim, &formaEntrega, &pub.FotosPendentes, &pub.FotosVersao,
	)
	if err != nil {
		return Publicacao{}, fmt.Errorf("consultar publicação: %w", err)
	}
	pub.Tipo = Tipo(tipo)
	switch pub.Tipo {
	case TipoNecessidade:
		pub.Recorrente = recorrente
	case TipoOferta:
		pub.Validade = validade
	case TipoCampanha:
		if inicio != nil {
			texto := inicio.Format("2006-01-02")
			pub.Inicio = &texto
		}
		if fim != nil {
			texto := fim.Format("2006-01-02")
			pub.Fim = &texto
		}
		pub.FormaEntrega = formaEntrega
	}

	rows, err := db.Query(ctx, `
		SELECT ip.id::text, it.id::text, cat.id::text, cat.nome, it.nome,
		       ip.quantidade, ip.unidade, ip.prioridade::text, ip.condicao::text, ip.tamanho
		FROM public.item_publicacao ip
		JOIN public.item it ON it.id = ip.item_id
		JOIN public.categoria cat ON cat.id = it.categoria_id
		WHERE ip.publicacao_id = $1::uuid
		ORDER BY it.nome, ip.id`, id)
	if err != nil {
		return Publicacao{}, fmt.Errorf("consultar itens: %w", err)
	}
	defer rows.Close()

	pub.Itens = make([]ItemPublicacao, 0)
	for rows.Next() {
		var item ItemPublicacao
		if err := rows.Scan(
			&item.ID, &item.ItemID, &item.CategoriaID, &item.Categoria, &item.Nome,
			&item.Quantidade, &item.Unidade, &item.Prioridade, &item.Condicao, &item.Tamanho,
		); err != nil {
			return Publicacao{}, fmt.Errorf("ler item: %w", err)
		}
		pub.Itens = append(pub.Itens, item)
	}

	if err := rows.Err(); err != nil {
		return Publicacao{}, fmt.Errorf("percorrer itens: %w", err)
	}

	rows.Close()

	pub.Fotos, err = listarFotos(ctx, db, id)

	if err != nil {
		return Publicacao{}, fmt.Errorf(
			"consultar fotos da publicação: %w",
			err,
		)
	}

	return pub, nil

}
