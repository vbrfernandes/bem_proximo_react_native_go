package publicacoes

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
)

var ErrSessaoFotoConflito = errors.New("outra sessão retomou as fotos; recarregue e revise as alterações")

var ErrOperacaoFotoRejeitada = errors.New("operação encerrada sem gravação; selecione novamente a foto")

type contextoFoto struct {
	chave   string
	inicial bool
	hash    string
	versao  int64
}
type chaveContextoFoto struct{}

// ContextoOperacaoFoto transporta somente parâmetros já validados pelo HTTP.
func ContextoOperacaoFoto(ctx context.Context, chave string, inicial bool, versoes ...int64) context.Context {
	versao := int64(-1)
	if inicial {
		versao = 0
	}
	if len(versoes) > 0 {
		versao = versoes[0]
	}
	return context.WithValue(ctx, chaveContextoFoto{}, contextoFoto{chave: chave, inicial: inicial, versao: versao})
}

type ResultadoOperacaoFoto struct {
	Hash   string          `json:"-"`
	Estado string          `json:"estado"`
	Foto   *FotoPublicacao `json:"foto"`
}

func consultarOperacaoFoto(ctx context.Context, tx pgx.Tx, pub, chave, operacao, alvo string) (*ResultadoOperacaoFoto, error) {
	var estado, op, a, hash string
	var raw []byte
	err := tx.QueryRow(ctx, `SELECT estado,operacao,alvo,foto,hash_sha256 FROM public.publicacao_foto_operacao WHERE publicacao_id=$1::uuid AND chave=$2::uuid`, pub, chave).Scan(&estado, &op, &a, &raw, &hash)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if op != operacao || a != alvo {
		return nil, ErrChaveFotoConflito
	}
	r := &ResultadoOperacaoFoto{Estado: estado, Hash: hash}
	if len(raw) > 0 {
		if err := json.Unmarshal(raw, &r.Foto); err != nil {
			return nil, err
		}
	}
	return r, nil
}

// Sempre chamado sob o bloqueio da publicação, antes de qualquer escrita final.
func iniciarOperacaoFoto(ctx context.Context, tx pgx.Tx, pub, chave, operacao, alvo string) (*ResultadoOperacaoFoto, error) {
	if chave == "" {
		return nil, nil
	} // compatibilidade com clientes anteriores (PUT/DELETE).
	if !regexUUID.MatchString(chave) {
		return nil, ErrFotoInvalida
	}
	r, err := consultarOperacaoFoto(ctx, tx, pub, chave, operacao, alvo)
	if err != nil {
		return nil, err
	}
	if r != nil && r.Estado == "REJEITADA" {
		return nil, ErrOperacaoFotoRejeitada
	}
	if r != nil {
		parametros := parametrosOperacaoFoto(ctx)
		if r.Hash != parametros.hash {
			return nil, ErrChaveFotoConflito
		}
		return r, nil
	}
	parametros := parametrosOperacaoFoto(ctx)
	if parametros.inicial || parametros.versao >= 0 {
		var pendente bool
		var versao int64
		if err := tx.QueryRow(ctx, `SELECT fotos_pendentes,fotos_versao FROM public.publicacao WHERE id=$1::uuid`, pub).Scan(&pendente, &versao); err != nil {
			return nil, err
		}
		if parametros.versao >= 0 && versao != parametros.versao {
			return nil, ErrSessaoFotoConflito
		}
		if parametros.inicial && !pendente {
			return nil, ErrOperacaoFotoRejeitada
		}
	}
	return nil, nil
}

func confirmarOperacaoFoto(ctx context.Context, tx pgx.Tx, pub, chave, op, alvo string, foto *FotoPublicacao) error {
	if chave == "" {
		return nil
	}
	raw, err := json.Marshal(foto)
	if err != nil {
		return err
	}
	parametros := parametrosOperacaoFoto(ctx)
	_, err = tx.Exec(ctx, `INSERT INTO public.publicacao_foto_operacao(publicacao_id,chave,operacao,alvo,estado,foto,hash_sha256) VALUES($1::uuid,$2::uuid,$3,$4,'CONFIRMADA',$5::jsonb,$6)`, pub, chave, op, alvo, raw, parametros.hash)
	return err
}

// Reconciliar espera escritas que já possuem o lock e sela a chave ausente.
// Uma requisição atrasada encontrará REJEITADA antes de gravar. Ausência numa
// listagem, sozinha, nunca é usada como evidência de cancelamento.
func (s *ServicoFotos) Reconciliar(ctx context.Context, usuario, pub, chave, op, alvo string) (ResultadoOperacaoFoto, error) {
	if !regexUUID.MatchString(pub) || !regexUUID.MatchString(chave) || (op != "adicionar" && op != "substituir" && op != "remover") || (op == "adicionar" && alvo != "") || (op != "adicionar" && !regexUUID.MatchString(alvo)) {
		return ResultadoOperacaoFoto{}, ErrFotoInvalida
	}
	tx, err := s.repositorio.db.Begin(ctx)
	if err != nil {
		return ResultadoOperacaoFoto{}, err
	}
	defer rollbackTransacaoFoto(tx)
	if err := bloquearPropria(ctx, tx, usuario, pub); err != nil {
		return ResultadoOperacaoFoto{}, err
	}
	r, err := consultarOperacaoFoto(ctx, tx, pub, chave, op, alvo)
	if err != nil {
		return ResultadoOperacaoFoto{}, err
	}
	if r == nil && op == "adicionar" {
		// Inclui registros gravados antes da introdução do diário de operações.
		var fotoID string
		err := tx.QueryRow(ctx, `SELECT foto_id::text FROM public.publicacao_foto_envio WHERE publicacao_id=$1::uuid AND solicitacao_id=$2::uuid`, pub, chave).Scan(&fotoID)
		if err == nil {
			f, e := buscarFoto(ctx, tx, pub, fotoID)
			if e != nil && !errors.Is(e, ErrFotoNaoEncontrada) {
				return ResultadoOperacaoFoto{}, e
			}
			r = &ResultadoOperacaoFoto{Estado: "CONFIRMADA"}
			if e == nil {
				r.Foto = &f
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return ResultadoOperacaoFoto{}, err
		}
	}
	if r == nil {
		r = &ResultadoOperacaoFoto{Estado: "REJEITADA"}
		// Remoção ausente é conclusiva sob o mesmo lock que impede escrita tardia.
		if op == "remover" {
			_, e := buscarFoto(ctx, tx, pub, alvo)
			if errors.Is(e, ErrFotoNaoEncontrada) {
				r.Estado = "CONFIRMADA"
			} else if e != nil {
				return ResultadoOperacaoFoto{}, e
			}
		}
		_, err = tx.Exec(ctx, `INSERT INTO public.publicacao_foto_operacao(publicacao_id,chave,operacao,alvo,estado) VALUES($1::uuid,$2::uuid,$3,$4,$5)`, pub, chave, op, alvo, r.Estado)
		if err != nil {
			return ResultadoOperacaoFoto{}, err
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return ResultadoOperacaoFoto{}, err
	}
	return *r, nil
}

// FinalizarInicial não altera o status de negócio. Publicação, doações e fotos
// usam a mesma linha como barreira transacional.
func (s *ServicoFotos) FinalizarInicial(ctx context.Context, usuario, pub string) (Publicacao, error) {
	if !regexUUID.MatchString(pub) {
		return Publicacao{}, ErrPublicacaoPropriaNaoEncontrada
	}
	tx, err := s.repositorio.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, err
	}
	defer rollbackTransacaoFoto(tx)
	if err := bloquearPropria(ctx, tx, usuario, pub); err != nil {
		return Publicacao{}, err
	}
	parametros := parametrosOperacaoFoto(ctx)
	if parametros.versao >= 0 {
		var versao int64
		if err := tx.QueryRow(ctx, `SELECT fotos_versao FROM public.publicacao WHERE id=$1::uuid`, pub).Scan(&versao); err != nil {
			return Publicacao{}, err
		}
		if versao != parametros.versao {
			return Publicacao{}, ErrSessaoFotoConflito
		}
	}
	if _, err := tx.Exec(ctx, `UPDATE public.publicacao SET fotos_pendentes=FALSE WHERE id=$1::uuid`, pub); err != nil {
		return Publicacao{}, err
	}
	p, err := buscar(ctx, tx, pub)
	if err != nil {
		return Publicacao{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Publicacao{}, err
	}
	return p, nil
}

func parametrosOperacaoFoto(ctx context.Context) contextoFoto {
	p, ok := ctx.Value(chaveContextoFoto{}).(contextoFoto)
	if !ok {
		p.versao = -1
	}
	return p
}

// RetomarFotos invalida escritas ainda não confirmadas de editores anteriores.
// A versão é persistida sob o mesmo lock que as fotos, antes de devolver a lista.
func (s *ServicoFotos) RetomarFotos(ctx context.Context, usuario, pub string) (Publicacao, error) {
	if !regexUUID.MatchString(pub) {
		return Publicacao{}, ErrPublicacaoPropriaNaoEncontrada
	}
	tx, err := s.repositorio.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, err
	}
	defer rollbackTransacaoFoto(tx)
	if err := bloquearEdicaoFotos(ctx, tx, usuario, pub); err != nil {
		return Publicacao{}, err
	}
	if _, err := tx.Exec(ctx, `UPDATE public.publicacao SET fotos_versao=fotos_versao+1 WHERE id=$1::uuid`, pub); err != nil {
		return Publicacao{}, err
	}
	p, err := buscar(ctx, tx, pub)
	if err != nil {
		return Publicacao{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Publicacao{}, err
	}
	return p, nil
}
