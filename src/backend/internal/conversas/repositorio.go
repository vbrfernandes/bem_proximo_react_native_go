package conversas

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type banco interface {
	Begin(ctx context.Context) (pgx.Tx, error)
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

type consultor interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

// RepositorioPostgres grava e consulta conversa, conversa_participante e
// mensagem. Toda consulta parte do participante do token.
type RepositorioPostgres struct {
	db banco
}

func NovoRepositorioPostgres(pool *pgxpool.Pool) *RepositorioPostgres {
	if pool == nil {
		panic("pool PostgreSQL é obrigatório")
	}
	return &RepositorioPostgres{db: pool}
}

// verificarConta confirma que o perfil existe e está ATIVO.
func verificarConta(ctx context.Context, db consultor, usuarioID string) error {
	var status string
	err := db.QueryRow(ctx,
		`SELECT status::text FROM public.usuario WHERE id = $1::uuid`, usuarioID,
	).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrPerfilNaoEncontrado
	}
	if err != nil {
		return fmt.Errorf("verificar conta: %w", err)
	}
	if status != "ATIVA" {
		return ErrContaInativa
	}
	return nil
}

// participa confirma que o usuário é participante da conversa.
func participa(ctx context.Context, db consultor, usuarioID, conversaID string) error {
	var existe bool
	err := db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM public.conversa_participante
			WHERE conversa_id = $1::uuid AND usuario_id = $2::uuid
		)`, conversaID, usuarioID).Scan(&existe)
	if err != nil {
		return fmt.Errorf("conferir participante: %w", err)
	}
	if !existe {
		return ErrConversaNaoEncontrada
	}
	return nil
}

// consultaConversas monta a lista vista pelo participante $1. O nome da outra
// pessoa vem do CPF (nome completo) ou do CNPJ (nome fantasia); a localização
// da publicação mostra só bairro e cidade.
const consultaConversas = `
SELECT c.id::text, c.criada_em,
       p.id::text, p.titulo,
       COALESCE(CONCAT_WS(', ', NULLIF(e.bairro, ''), NULLIF(e.cidade, '')), ''),
       outro.usuario_id::text,
       CASE WHEN uo.status = 'EXCLUIDA' THEN 'Conta excluída'
            ELSE COALESCE(cj.nome_fantasia, cf.nome_completo, 'Usuário') END,
       (i.usuario_cnpj_id IS NOT NULL),
       (SELECT split_part(pf.caminho, '/', 2) FROM public.perfil_foto pf
         WHERE pf.usuario_id = outro.usuario_id AND uo.status = 'ATIVA'),
       um.id::text, um.usuario_remetente_id::text, um.conteudo, um.enviada_em, um.lida,
       (SELECT COUNT(*)::int FROM public.mensagem m
         WHERE m.conversa_id = c.id AND m.usuario_remetente_id <> $1::uuid AND NOT m.lida)
FROM public.conversa c
JOIN public.conversa_participante eu
  ON eu.conversa_id = c.id AND eu.usuario_id = $1::uuid
JOIN public.conversa_participante outro
  ON outro.conversa_id = c.id AND outro.usuario_id <> $1::uuid
JOIN public.usuario uo ON uo.id = outro.usuario_id
JOIN public.publicacao p ON p.id = c.publicacao_id
LEFT JOIN public.endereco e ON e.id = p.endereco_id AND e.usuario_id = p.usuario_id
LEFT JOIN public.usuario_cpf cf ON cf.usuario_id = outro.usuario_id
LEFT JOIN public.usuario_cnpj cj ON cj.usuario_id = outro.usuario_id
LEFT JOIN public.instituicao i ON i.usuario_cnpj_id = outro.usuario_id
LEFT JOIN LATERAL (
	SELECT id, usuario_remetente_id, conteudo, enviada_em, lida
	FROM public.mensagem
	WHERE conversa_id = c.id
	ORDER BY enviada_em DESC, id DESC
	LIMIT 1
) um ON TRUE`

type linha interface {
	Scan(dest ...any) error
}

func lerConversa(l linha) (Conversa, error) {
	var (
		c                                Conversa
		msgID, msgRemetente, msgConteudo *string
		msgEnviada                       *time.Time
		msgLida                          *bool
	)
	err := l.Scan(
		&c.ID, &c.CriadaEm,
		&c.Publicacao.ID, &c.Publicacao.Titulo, &c.Publicacao.Local,
		&c.Participante.UsuarioID, &c.Participante.Nome, &c.Participante.PerfilVerificado,
		&c.Participante.FotoPerfil,
		&msgID, &msgRemetente, &msgConteudo, &msgEnviada, &msgLida,
		&c.NaoLidas,
	)
	if err != nil {
		return Conversa{}, err
	}
	if msgID != nil {
		c.UltimaMensagem = &Mensagem{
			ID:                 *msgID,
			ConversaID:         c.ID,
			UsuarioRemetenteID: *msgRemetente,
			Conteudo:           *msgConteudo,
			EnviadaEm:          *msgEnviada,
			Lida:               *msgLida,
		}
	}
	return c, nil
}

func (r *RepositorioPostgres) Listar(ctx context.Context, usuarioID string) ([]Conversa, error) {
	if err := verificarConta(ctx, r.db, usuarioID); err != nil {
		return nil, err
	}
	rows, err := r.db.Query(ctx, consultaConversas+`
		ORDER BY COALESCE(um.enviada_em, c.criada_em) DESC, c.id
		LIMIT $2`, usuarioID, ConversasMax)
	if err != nil {
		return nil, fmt.Errorf("listar conversas: %w", err)
	}
	defer rows.Close()

	lista := make([]Conversa, 0)
	for rows.Next() {
		c, err := lerConversa(rows)
		if err != nil {
			return nil, fmt.Errorf("ler conversa: %w", err)
		}
		lista = append(lista, c)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("percorrer conversas: %w", err)
	}
	return lista, nil
}

// Buscar devolve a conversa vista pelo participante; para quem não participa
// ela não existe.
func (r *RepositorioPostgres) Buscar(ctx context.Context, usuarioID, conversaID string) (Conversa, error) {
	if err := verificarConta(ctx, r.db, usuarioID); err != nil {
		return Conversa{}, err
	}
	return buscarConversa(ctx, r.db, usuarioID, conversaID)
}

func buscarConversa(ctx context.Context, db consultor, usuarioID, conversaID string) (Conversa, error) {
	c, err := lerConversa(db.QueryRow(ctx, consultaConversas+` WHERE c.id = $2::uuid`, usuarioID, conversaID))
	if errors.Is(err, pgx.ErrNoRows) {
		return Conversa{}, ErrConversaNaoEncontrada
	}
	if err != nil {
		return Conversa{}, fmt.Errorf("consultar conversa: %w", err)
	}
	return c, nil
}

// Abrir trava a publicação durante a criação: dois toques em "Conversar" ao
// mesmo tempo resultam numa conversa só.
func (r *RepositorioPostgres) Abrir(ctx context.Context, usuarioID, publicacaoID string) (Conversa, bool, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Conversa{}, false, fmt.Errorf("iniciar transação: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := verificarConta(ctx, tx, usuarioID); err != nil {
		return Conversa{}, false, err
	}

	var donoID, statusPublicacao, statusDono string
	err = tx.QueryRow(ctx, `
		SELECT p.usuario_id::text, CASE WHEN p.fotos_pendentes THEN 'PAUSADA' ELSE p.status::text END, u.status::text
		FROM public.publicacao p
		JOIN public.usuario u ON u.id = p.usuario_id
		WHERE p.id = $1::uuid
		FOR NO KEY UPDATE OF p`, publicacaoID,
	).Scan(&donoID, &statusPublicacao, &statusDono)
	if errors.Is(err, pgx.ErrNoRows) {
		return Conversa{}, false, ErrPublicacaoNaoEncontrada
	}
	if err != nil {
		return Conversa{}, false, fmt.Errorf("consultar publicação: %w", err)
	}
	if donoID == usuarioID {
		return Conversa{}, false, erroCampo("publicacao_id", "Você não pode abrir uma conversa sobre a própria publicação.")
	}

	// Conversa já existente é devolvida mesmo se a publicação foi encerrada depois.
	var existente string
	err = tx.QueryRow(ctx, `
		SELECT c.id::text
		FROM public.conversa c
		JOIN public.conversa_participante a ON a.conversa_id = c.id AND a.usuario_id = $2::uuid
		JOIN public.conversa_participante b ON b.conversa_id = c.id AND b.usuario_id = $3::uuid
		WHERE c.publicacao_id = $1::uuid
		ORDER BY c.criada_em
		LIMIT 1`, publicacaoID, usuarioID, donoID,
	).Scan(&existente)
	if err == nil {
		c, err := buscarConversa(ctx, tx, usuarioID, existente)
		return c, false, err
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return Conversa{}, false, fmt.Errorf("consultar conversa existente: %w", err)
	}

	// Conversa nova só com publicação ATIVA de conta ATIVA.
	if statusPublicacao != "ATIVA" || statusDono != "ATIVA" {
		return Conversa{}, false, ErrPublicacaoNaoEncontrada
	}

	// Verifica o prazo depois de obter o lock da publicação, sem depender
	// da rodada periódica que persiste a expiração.
	var vencida bool
	if err := tx.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM public.campanha
			WHERE publicacao_id = $1::uuid
			  AND fim < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
		)`, publicacaoID).Scan(&vencida); err != nil {
		return Conversa{}, false, fmt.Errorf("consultar prazo da campanha: %w", err)
	}
	if vencida {
		return Conversa{}, false, ErrPublicacaoNaoEncontrada
	}

	var conversaID string
	if err := tx.QueryRow(ctx, `
		INSERT INTO public.conversa (publicacao_id) VALUES ($1::uuid) RETURNING id::text`,
		publicacaoID,
	).Scan(&conversaID); err != nil {
		return Conversa{}, false, fmt.Errorf("criar conversa: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO public.conversa_participante (conversa_id, usuario_id)
		VALUES ($1::uuid, $2::uuid), ($1::uuid, $3::uuid)`,
		conversaID, usuarioID, donoID); err != nil {
		return Conversa{}, false, fmt.Errorf("gravar participantes: %w", err)
	}

	c, err := buscarConversa(ctx, tx, usuarioID, conversaID)
	if err != nil {
		return Conversa{}, false, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Conversa{}, false, fmt.Errorf("confirmar conversa: %w", err)
	}
	return c, true, nil
}

const colunasMensagem = `id::text, conversa_id::text, usuario_remetente_id::text, conteudo, enviada_em, lida`

func lerMensagem(l linha) (Mensagem, error) {
	var m Mensagem
	err := l.Scan(&m.ID, &m.ConversaID, &m.UsuarioRemetenteID, &m.Conteudo, &m.EnviadaEm, &m.Lida)
	return m, err
}

func (r *RepositorioPostgres) ListarMensagens(ctx context.Context, usuarioID, conversaID string) ([]Mensagem, error) {
	if err := verificarConta(ctx, r.db, usuarioID); err != nil {
		return nil, err
	}
	if err := participa(ctx, r.db, usuarioID, conversaID); err != nil {
		return nil, err
	}

	// As mais recentes, devolvidas da mais antiga para a mais nova.
	rows, err := r.db.Query(ctx, `
		SELECT `+colunasMensagem+` FROM (
			SELECT * FROM public.mensagem
			WHERE conversa_id = $1::uuid
			ORDER BY enviada_em DESC, id DESC
			LIMIT $2
		) recentes
		ORDER BY enviada_em ASC, id ASC`, conversaID, HistoricoMax)
	if err != nil {
		return nil, fmt.Errorf("listar mensagens: %w", err)
	}
	defer rows.Close()

	lista := make([]Mensagem, 0)
	for rows.Next() {
		m, err := lerMensagem(rows)
		if err != nil {
			return nil, fmt.Errorf("ler mensagem: %w", err)
		}
		lista = append(lista, m)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("percorrer mensagens: %w", err)
	}
	return lista, nil
}

func (r *RepositorioPostgres) Enviar(
	ctx context.Context,
	usuarioID, conversaID, mensagemID, conteudo string,
) (Mensagem, bool, error) {
	if err := verificarConta(ctx, r.db, usuarioID); err != nil {
		return Mensagem{}, false, err
	}
	if err := participa(ctx, r.db, usuarioID, conversaID); err != nil {
		return Mensagem{}, false, err
	}

	m, err := lerMensagem(r.db.QueryRow(ctx, `
		INSERT INTO public.mensagem (id, conversa_id, usuario_remetente_id, conteudo)
		VALUES ($1::uuid, $2::uuid, $3::uuid, $4)
		ON CONFLICT (id) DO NOTHING
		RETURNING `+colunasMensagem,
		mensagemID, conversaID, usuarioID, conteudo))
	if err == nil {
		return m, true, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return Mensagem{}, false, fmt.Errorf("gravar mensagem: %w", err)
	}

	// Mesmo id: se é a mesma mensagem reenviada, devolve a já gravada.
	existente, err := lerMensagem(r.db.QueryRow(ctx,
		`SELECT `+colunasMensagem+` FROM public.mensagem WHERE id = $1::uuid`, mensagemID))
	if err != nil {
		return Mensagem{}, false, fmt.Errorf("consultar mensagem existente: %w", err)
	}
	if existente.ConversaID != conversaID || existente.UsuarioRemetenteID != usuarioID {
		return Mensagem{}, false, ErrIDEmUso
	}
	return existente, false, nil
}

func (r *RepositorioPostgres) MarcarComoLidas(ctx context.Context, usuarioID, conversaID string) error {
	if err := verificarConta(ctx, r.db, usuarioID); err != nil {
		return err
	}
	if err := participa(ctx, r.db, usuarioID, conversaID); err != nil {
		return err
	}
	// Só as mensagens da outra pessoa; as próprias não mudam.
	if _, err := r.db.Exec(ctx, `
		UPDATE public.mensagem SET lida = TRUE
		WHERE conversa_id = $1::uuid AND usuario_remetente_id <> $2::uuid AND NOT lida`,
		conversaID, usuarioID); err != nil {
		return fmt.Errorf("marcar como lidas: %w", err)
	}
	return nil
}
