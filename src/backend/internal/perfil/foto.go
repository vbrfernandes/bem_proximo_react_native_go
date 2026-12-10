package perfil

import (
	"context"
	"errors"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/jackc/pgx/v5"
	"time"
)

var ErrSemFoto = errors.New("perfil sem foto")

type Fotos struct {
	Repo    *RepositorioPostgres
	Storage publicacoes.ArmazenamentoFotos
}

func (f Fotos) Consultar(ctx context.Context, id string) ([]byte, error) {
	p, err := f.Repo.ConsultarPerfil(ctx, id)
	if err != nil {
		return nil, err
	}
	if p.FotoPerfil == nil {
		return nil, ErrSemFoto
	}
	return f.Storage.Baixar(ctx, id+"/"+*p.FotoPerfil)
}

// ConsultarInstituicao compartilha somente a foto de uma instituição ativa.
// A imagem continua privada no Storage; perfis pessoais não são expostos.
func (f Fotos) ConsultarInstituicao(ctx context.Context, id string) ([]byte, error) {
	var caminho string
	err := f.Repo.pool.QueryRow(ctx, `SELECT f.caminho
        FROM public.instituicao i
        JOIN public.usuario u ON u.id=i.usuario_cnpj_id AND u.status='ATIVA'
        JOIN public.perfil_foto f ON f.usuario_id=u.id
        WHERE i.usuario_cnpj_id=$1::uuid`, id).Scan(&caminho)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrSemFoto
	}
	if err != nil {
		return nil, err
	}
	return f.Storage.Baixar(ctx, caminho)
}

// verificarSolicitanteFoto bloqueia contas sem acesso antes de consultar o vínculo.
func (f Fotos) verificarSolicitanteFoto(ctx context.Context, id string) error {
	var ativa bool
	err := f.Repo.pool.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM public.usuario WHERE id=$1::uuid AND status='ATIVA')`, id).Scan(&ativa)
	if err != nil {
		return err
	}
	if !ativa {
		return ErrContaExcluida
	}
	return nil
}

// ConsultarParticipante devolve a foto da outra pessoa de uma conversa da qual
// o solicitante participa. Perfis pessoais continuam privados fora da conversa.
func (f Fotos) ConsultarParticipante(ctx context.Context, solicitante, conversaID string) ([]byte, error) {
	if err := f.verificarSolicitanteFoto(ctx, solicitante); err != nil {
		return nil, err
	}
	var caminho string
	err := f.Repo.pool.QueryRow(ctx, `SELECT pf.caminho
        FROM public.conversa_participante eu
        JOIN public.usuario solicitante ON solicitante.id=eu.usuario_id AND solicitante.status='ATIVA'
        JOIN public.conversa_participante outro
          ON outro.conversa_id=eu.conversa_id AND outro.usuario_id<>eu.usuario_id
        JOIN public.usuario u ON u.id=outro.usuario_id AND u.status='ATIVA'
        JOIN public.perfil_foto pf ON pf.usuario_id=u.id
        WHERE eu.conversa_id=$1::uuid AND eu.usuario_id=$2::uuid`, conversaID, solicitante).Scan(&caminho)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrSemFoto
	}
	if err != nil {
		return nil, err
	}
	return f.Storage.Baixar(ctx, caminho)
}

// ConsultarParticipanteDoacao devolve a foto da outra pessoa de uma doação da
// qual o solicitante é doador ou donatário.
func (f Fotos) ConsultarParticipanteDoacao(ctx context.Context, solicitante, doacaoID string) ([]byte, error) {
	if err := f.verificarSolicitanteFoto(ctx, solicitante); err != nil {
		return nil, err
	}
	var caminho string
	err := f.Repo.pool.QueryRow(ctx, `SELECT pf.caminho
        FROM public.doacao d
        JOIN public.usuario solicitante ON solicitante.id=$2::uuid AND solicitante.status='ATIVA'
        JOIN public.usuario u ON u.id = CASE WHEN d.doador_id=$2::uuid THEN d.donatario_id ELSE d.doador_id END
          AND u.status='ATIVA'
        JOIN public.perfil_foto pf ON pf.usuario_id=u.id
        WHERE d.id=$1::uuid AND (d.doador_id=$2::uuid OR d.donatario_id=$2::uuid)`, doacaoID, solicitante).Scan(&caminho)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrSemFoto
	}
	if err != nil {
		return nil, err
	}
	return f.Storage.Baixar(ctx, caminho)
}

func (f Fotos) Alterar(ctx context.Context, id string, dados []byte, ext string) (*string, error) {
	pool := f.Repo.pool
	var caminho string
	// A reserva sobrevive a rollback, timeout e encerramento do processo.
	if dados != nil {
		err := pool.QueryRow(ctx, `INSERT INTO public.perfil_foto_limpeza(caminho,tentar_apos)
 VALUES ($1::text||'/'||gen_random_uuid()::text||'.'||$2,now()+interval '5 minutes') RETURNING caminho`, id, ext).Scan(&caminho)
		if err != nil {
			return nil, err
		}
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(context.Background())
	var status string
	err = tx.QueryRow(ctx, "SELECT status::text FROM public.usuario WHERE id=$1 FOR UPDATE", id).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrPerfilNaoEncontrado
	}
	if err != nil {
		return nil, err
	}
	if StatusConta(status) != StatusAtiva {
		return nil, ErrContaExcluida
	}
	if _, err = consultarPerfil(ctx, tx, id); err != nil {
		return nil, err
	}
	if dados == nil {
		_, err = tx.Exec(ctx, "DELETE FROM public.perfil_foto WHERE usuario_id=$1", id)
	} else {
		tag, e := tx.Exec(ctx, "DELETE FROM public.perfil_foto_limpeza WHERE caminho=$1", caminho)
		if e != nil {
			return nil, e
		}
		if tag.RowsAffected() != 1 {
			return nil, errors.New("reserva expirada")
		}
		if err = f.Storage.Enviar(ctx, caminho, dados); err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, `INSERT INTO public.perfil_foto(usuario_id,caminho) VALUES ($1,$2)
 ON CONFLICT(usuario_id) DO UPDATE SET caminho=excluded.caminho`, id, caminho)
	}
	if err != nil {
		return nil, err
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, err
	}
	if dados == nil {
		return nil, nil
	}
	versao := caminho[len(id)+1:]
	return &versao, nil
}

// LimparUma mantém a reserva bloqueada durante a exclusão e permite múltiplas instâncias.
func (f Fotos) LimparUma(ctx context.Context) (bool, error) {
	tx, err := f.Repo.pool.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer tx.Rollback(context.Background())
	var caminho string
	err = tx.QueryRow(ctx, `SELECT caminho FROM public.perfil_foto_limpeza WHERE tentar_apos<=now()
 ORDER BY tentar_apos LIMIT 1 FOR UPDATE SKIP LOCKED`).Scan(&caminho)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	falha := f.Storage.Remover(ctx, caminho)
	if falha != nil {
		_, err = tx.Exec(ctx, "UPDATE public.perfil_foto_limpeza SET tentar_apos=now()+interval '5 minutes' WHERE caminho=$1", caminho)
	} else {
		_, err = tx.Exec(ctx, "DELETE FROM public.perfil_foto_limpeza WHERE caminho=$1", caminho)
	}
	if err != nil {
		return false, err
	}
	if err = tx.Commit(ctx); err != nil {
		return false, err
	}
	return true, falha
}
func (f Fotos) ExecutarLimpeza(ctx context.Context) {
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			for i := 0; i < 100; i++ {
				ok, err := f.LimparUma(ctx)
				if err != nil || !ok {
					break
				}
			}
		}
	}
}
