package publicacoes

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"sync"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Storage simulado exclusivamente para testes.
type storageFotosIntegracao struct {
	mu           sync.Mutex
	arquivos     map[string][]byte
	falhaEnvio   bool
	falhaRemocao bool
}

func (s *storageFotosIntegracao) Enviar(
	_ context.Context,
	caminho string,
	dados []byte,
) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.arquivos[caminho] = bytes.Clone(dados)

	// Simula uma falha depois de gravar o arquivo.
	if s.falhaEnvio {
		return ErrStorageIndisponivel
	}

	return nil
}

func (s *storageFotosIntegracao) Remover(
	_ context.Context,
	caminho string,
) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.falhaRemocao {
		return ErrStorageIndisponivel
	}

	delete(s.arquivos, caminho)

	return nil
}

func (s *storageFotosIntegracao) Baixar(

	_ context.Context,
	caminho string,
) ([]byte, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	dados, existe := s.arquivos[caminho]

	if !existe {
		return nil, ErrStorageIndisponivel
	}

	return bytes.Clone(dados), nil
}

// Gera uma imagem PNG válida para os testes.
func gerarPNGTeste(
	t *testing.T,
	vermelho uint8,
) []byte {
	t.Helper()

	img := image.NewRGBA(image.Rect(0, 0, 2, 2))

	img.Set(0, 0, color.RGBA{
		R: vermelho,
		A: 255,
	})

	var buffer bytes.Buffer

	if err := png.Encode(&buffer, img); err != nil {
		t.Fatal(err)
	}

	return buffer.Bytes()
}

func testarFotosIntegracao(
	t *testing.T,
	ctx context.Context,
	pool *pgxpool.Pool,
) {
	repo := NovoRepositorioPostgres(pool)

	storage := &storageFotosIntegracao{
		arquivos: make(map[string][]byte),
	}

	servico := NovoServicoFotos(repo, storage)

	dono := criarUsuarioCI(t, ctx, pool, "ATIVA")
	outro := criarUsuarioCI(t, ctx, pool, "ATIVA")

	publicacaoID := novoUUID(t)

	corpo := fmt.Sprintf(`{
		"id": %q,
		"tipo": "OFERTA",
		"titulo": "Doação de roupas",
		"descricao": "Roupas disponíveis para doação.",
		"itens": [{
			"categoria_id": %q,
			"nome": "Roupas",
			"quantidade": 1,
			"unidade": "unidade"
		}]
	}`, publicacaoID, categoriaValida)

	pub, criada, err := NovoServico(repo).Criar(
		ctx,
		dono,
		[]byte(corpo),
	)

	if err != nil || !criada {
		t.Fatalf("criar publicação: %v", err)
	}

	if pub.Fotos == nil || len(pub.Fotos) != 0 {
		t.Fatal("nova publicação deve ter lista vazia de fotos")
	}

	marcador := "METADADO_PRIVADO_TESTE"

	dados := pngComMetadados(
		gerarPNGTeste(t, 100),
		marcador,
	)

	novosDados := pngComMetadados(
		gerarPNGTeste(t, 200),
		marcador,
	)

	dadosEsperados, _, _, err := NormalizarFoto(dados)
	if err != nil {
		t.Fatal(err)
	}

	novosDadosEsperados, _, _, err := NormalizarFoto(novosDados)
	if err != nil {
		t.Fatal(err)
	}

	// Inclusão e persistência.
	foto, err := servico.Adicionar(
		ctx,
		dono,
		publicacaoID,
		dados,
		novoUUID(t),
	)

	if err != nil {
		t.Fatalf("adicionar foto: %v", err)
	}

	if foto.Ordem != 1 ||
		foto.TipoMime != "image/png" ||
		foto.TamanhoBytes != int64(len(dadosEsperados)) {
		t.Fatalf("metadados incorretos: %+v", foto)
	}

	// Recria o serviço para conferir persistência.
	servico = NovoServicoFotos(
		NovoRepositorioPostgres(pool),
		storage,
	)

	lista, err := servico.ListarProprias(
		ctx, dono, publicacaoID,
	)

	if err != nil ||
		len(lista) != 1 ||
		lista[0].ID != foto.ID {
		t.Fatalf("foto não recuperada: %+v %v", lista, err)
	}

	detalhe, err := repo.DetalharPropria(
		ctx, dono, publicacaoID,
	)

	if err != nil ||
		len(detalhe.Fotos) != 1 ||
		detalhe.Fotos[0].ID != foto.ID {
		t.Fatalf("foto ausente no detalhe: %v", err)
	}

	proprias, err := repo.ListarProprias(ctx, dono)

	if err != nil ||
		len(proprias) != 1 ||
		len(proprias[0].Fotos) != 1 ||
		proprias[0].Fotos[0].ID != foto.ID {
		t.Fatalf("foto ausente na listagem: %v", err)
	}

	t.Log("PASS: inclusão e recuperação dos metadados")

	// Outro usuário não pode alterar a publicação.
	if _, err := servico.Adicionar(
		ctx, outro, publicacaoID, dados, novoUUID(t),
	); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
		t.Fatalf("inclusão por terceiro: %v", err)
	}

	if _, err := servico.Substituir(
		ctx, outro, publicacaoID, foto.ID, novosDados,
	); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
		t.Fatalf("substituição por terceiro: %v", err)
	}

	if err := servico.Remover(
		ctx, outro, publicacaoID, foto.ID,
	); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
		t.Fatalf("remoção por terceiro: %v", err)
	}

	if _, err := servico.ListarProprias(
		ctx, outro, publicacaoID,
	); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
		t.Fatalf("listagem privada por terceiro: %v", err)
	}

	t.Log("PASS: isolamento entre proprietários")

	// Publicação ativa permite leitura pública autenticada.
	conteudo, mime, err := servico.BaixarFoto(
		ctx, outro, publicacaoID, foto.ID,
	)

	if err != nil ||
		mime != "image/png" ||
		!bytes.Equal(conteudo, dadosEsperados) {
		t.Fatalf("download autorizado: %v", err)
	}

	if bytes.Contains(conteudo, []byte(marcador)) {
		t.Fatal("metadado privado preservado no armazenamento")
	}

	// Publicação pausada não permite leitura por terceiro.
	if _, err := pool.Exec(ctx, `
		UPDATE public.publicacao
		SET status = 'PAUSADA'
		WHERE id = $1::uuid
	`, publicacaoID); err != nil {
		t.Fatal(err)
	}

	if _, _, err := servico.BaixarFoto(
		ctx, outro, publicacaoID, foto.ID,
	); !errors.Is(err, ErrFotoNaoEncontrada) {
		t.Fatalf("foto privada exposta: %v", err)
	}

	if _, _, err := servico.BaixarFoto(
		ctx, dono, publicacaoID, foto.ID,
	); err != nil {
		t.Fatalf("proprietário perdeu acesso: %v", err)
	}

	if _, err := servico.Adicionar(
		ctx, dono, publicacaoID, dados, novoUUID(t),
	); !errors.Is(err, ErrSituacaoPublicacao) {
		t.Fatalf("edição de publicação pausada: %v", err)
	}

	if _, err := pool.Exec(ctx, `
		UPDATE public.publicacao
		SET status = 'ATIVA'
		WHERE id = $1::uuid
	`, publicacaoID); err != nil {
		t.Fatal(err)
	}

	t.Log("PASS: visibilidade pública e privada")

	// Substituição preserva ID e ordem.
	caminhoAnterior := foto.CaminhoStorage

	substituida, err := servico.Substituir(
		ctx,
		dono,
		publicacaoID,
		foto.ID,
		novosDados,
	)

	if err != nil {
		t.Fatalf("substituir foto: %v", err)
	}

	if substituida.ID != foto.ID ||
		substituida.Ordem != foto.Ordem ||
		substituida.CaminhoStorage == caminhoAnterior {
		t.Fatal("substituição não preservou ID e ordem")
	}

	if _, existe := storage.arquivos[caminhoAnterior]; existe {
		t.Fatal("arquivo anterior não foi removido")
	}

	conteudo, _, err = servico.BaixarFoto(
		ctx, dono, publicacaoID, foto.ID,
	)

	if err != nil || !bytes.Equal(conteudo, novosDadosEsperados) {
		t.Fatalf("conteúdo substituído incorreto: %v", err)
	}

	if bytes.Contains(conteudo, []byte(marcador)) {
		t.Fatal("metadado privado preservado na substituição")
	}

	if substituida.TamanhoBytes != int64(len(novosDadosEsperados)) {
		t.Fatal("tamanho da foto substituída incorreto")
	}

	t.Log("PASS: metadados privados removidos na inclusão e substituição")

	t.Log("PASS: substituição e limpeza da imagem anterior")

	// Limite de cinco fotos.
	for i := 1; i < MaxFotosPublicacao; i++ {
		if _, err := servico.Adicionar(
			ctx, dono, publicacaoID, dados, novoUUID(t),
		); err != nil {
			t.Fatalf("adicionar foto %d: %v", i+1, err)
		}
	}

	if _, err := servico.Adicionar(
		ctx, dono, publicacaoID, dados, novoUUID(t),
	); !errors.Is(err, ErrLimiteFotos) {
		t.Fatalf("limite não respeitado: %v", err)
	}

	lista, err = servico.ListarProprias(
		ctx, dono, publicacaoID,
	)

	if err != nil || len(lista) != MaxFotosPublicacao {
		t.Fatalf("quantidade incorreta: %v", err)
	}

	for i, f := range lista {
		if f.Ordem != i+1 {
			t.Fatal("ordenação incorreta")
		}
	}

	t.Log("PASS: limite e ordenação")

	// Remoção com Storage indisponível.
	storage.falhaRemocao = true

	if err := servico.Remover(
		ctx, dono, publicacaoID, foto.ID,
	); err != nil {
		t.Fatalf("remover vínculo: %v", err)
	}

	contarLinhas(
		t, ctx, pool,
		`SELECT COUNT(*) FROM public.publicacao_foto
		 WHERE id = $1::uuid`,
		foto.ID, 0,
	)

	contarLinhas(
		t, ctx, pool,
		`SELECT COUNT(*) FROM public.publicacao_foto_limpeza
		 WHERE caminho_storage = $1`,
		substituida.CaminhoStorage, 1,
	)

	storage.falhaRemocao = false

	// Antecipa a tentativa somente no banco descartável.
	if _, err := pool.Exec(ctx, `
		UPDATE public.publicacao_foto_limpeza
		SET tentar_apos = NOW()
		WHERE caminho_storage = $1
	`, substituida.CaminhoStorage); err != nil {
		t.Fatal(err)
	}

	concluida, err := servico.processarLimpezaFoto(
		ctx, substituida.CaminhoStorage,
	)

	if err != nil || !concluida {
		t.Fatalf("retomar limpeza: %v", err)
	}

	if _, existe := storage.arquivos[substituida.CaminhoStorage]; existe {
		t.Fatal("arquivo permaneceu no Storage")
	}

	contarLinhas(
		t, ctx, pool,
		`SELECT COUNT(*) FROM public.publicacao_foto_limpeza
		 WHERE caminho_storage = $1`,
		substituida.CaminhoStorage, 0,
	)

	t.Log("PASS: falha de remoção e retomada da limpeza")

	// Upload que grava o arquivo, mas retorna erro.
	storage.falhaEnvio = true

	if _, err := servico.Adicionar(
		ctx, dono, publicacaoID, dados, novoUUID(t),
	); !errors.Is(err, ErrStorageIndisponivel) {
		t.Fatalf("falha de upload não propagada: %v", err)
	}

	storage.falhaEnvio = false

	lista, err = servico.ListarProprias(
		ctx, dono, publicacaoID,
	)

	if err != nil || len(lista) != MaxFotosPublicacao-1 {
		t.Fatalf("upload com falha criou vínculo: %v", err)
	}

	var orfao string

	if err := pool.QueryRow(ctx, `
		SELECT caminho_storage
		FROM public.publicacao_foto_limpeza
		WHERE caminho_storage LIKE $1 || '/%'
	`, publicacaoID).Scan(&orfao); err != nil {
		t.Fatalf("reserva de upload perdida: %v", err)
	}

	if _, existe := storage.arquivos[orfao]; !existe {
		t.Fatal("simulação do upload interrompido incorreta")
	}

	if _, err := pool.Exec(ctx, `
		UPDATE public.publicacao_foto_limpeza
		SET tentar_apos = NOW()
		WHERE caminho_storage = $1
	`, orfao); err != nil {
		t.Fatal(err)
	}

	concluida, err = servico.processarLimpezaFoto(
		ctx, orfao,
	)

	if err != nil || !concluida {
		t.Fatalf("limpar upload interrompido: %v", err)
	}

	if _, existe := storage.arquivos[orfao]; existe {
		t.Fatal("upload órfão não foi removido")
	}

	t.Log("PASS: recuperação de upload interrompido")

	// Uma posição está disponível após a remoção anterior.
	chaveEnvio := novoUUID(t)

	primeiraFoto, err := servico.Adicionar(
		ctx,
		dono,
		publicacaoID,
		dados,
		chaveEnvio,
	)

	if err != nil {
		t.Fatalf("primeiro envio: %v", err)
	}

	quantidadeArquivos := len(storage.arquivos)

	// Repete o envio mesmo com a publicação no limite.
	repetida, err := servico.Adicionar(
		ctx,
		dono,
		publicacaoID,
		dados,
		chaveEnvio,
	)

	if err != nil {
		t.Fatalf("reenvio idempotente: %v", err)
	}

	if repetida.ID != primeiraFoto.ID ||
		repetida.CaminhoStorage != primeiraFoto.CaminhoStorage {
		t.Fatal("reenvio criou outra foto")
	}

	if len(storage.arquivos) != quantidadeArquivos {
		t.Fatal("reenvio criou outro arquivo")
	}

	contarLinhas(
		t, ctx, pool,
		`SELECT COUNT(*) FROM public.publicacao_foto
	 WHERE publicacao_id = $1::uuid`,
		publicacaoID,
		MaxFotosPublicacao,
	)

	t.Log("PASS: reenvio não duplica fotos")

	// Mesma chave, mas conteúdo diferente.
	if _, err := servico.Adicionar(
		ctx,
		dono,
		publicacaoID,
		novosDados,
		chaveEnvio,
	); !errors.Is(err, ErrChaveFotoConflito) {
		t.Fatalf("chave reutilizada com conteúdo diferente: %v", err)
	}

	t.Log("PASS: conflito de conteúdo identificado")

	// Uma requisição antiga não pode recriar uma foto removida.
	if err := servico.Remover(
		ctx,
		dono,
		publicacaoID,
		primeiraFoto.ID,
	); err != nil {
		t.Fatal(err)
	}

	if _, err := servico.Adicionar(
		ctx,
		dono,
		publicacaoID,
		dados,
		chaveEnvio,
	); !errors.Is(err, ErrChaveFotoConflito) {
		t.Fatalf("foto removida foi recriada: %v", err)
	}

	contarLinhas(
		t, ctx, pool,
		`SELECT COUNT(*) FROM public.publicacao_foto
	 WHERE id = $1::uuid`,
		primeiraFoto.ID,
		0,
	)

	t.Log("PASS: reenvio não recria foto removida")

	t.Run("uploads concorrentes", func(t *testing.T) {
		type resultadoEnvio struct {
			foto FotoPublicacao
			err  error
		}

		executarDois := func(
			chaveA string,
			chaveB string,
		) []resultadoEnvio {
			inicio := make(chan struct{})
			prontos := make(chan struct{}, 2)
			resultados := make(chan resultadoEnvio, 2)

			for _, chave := range []string{
				chaveA,
				chaveB,
			} {
				go func(chave string) {
					prontos <- struct{}{}

					<-inicio

					foto, err := servico.Adicionar(
						ctx,
						dono,
						publicacaoID,
						dados,
						chave,
					)

					resultados <- resultadoEnvio{
						foto: foto,
						err:  err,
					}
				}(chave)
			}

			// Libera as duas requisições juntas.
			<-prontos
			<-prontos

			close(inicio)

			return []resultadoEnvio{
				<-resultados,
				<-resultados,
			}
		}

		// Confirma que existe exatamente uma vaga.
		lista, err := servico.ListarProprias(
			ctx,
			dono,
			publicacaoID,
		)

		if err != nil {
			t.Fatal(err)
		}

		if len(lista) != MaxFotosPublicacao-1 {
			t.Fatalf(
				"esperado %d fotos antes do teste, obtido %d",
				MaxFotosPublicacao-1,
				len(lista),
			)
		}

		t.Run("mesma chave não duplica foto", func(t *testing.T) {
			quantidadeAntes := len(storage.arquivos)

			chave := novoUUID(t)

			resultados := executarDois(
				chave,
				chave,
			)

			for _, resultado := range resultados {
				if resultado.err != nil {
					t.Fatalf(
						"envio idempotente concorrente: %v",
						resultado.err,
					)
				}
			}

			primeira := resultados[0].foto
			segunda := resultados[1].foto

			if primeira.ID == "" ||
				primeira.ID != segunda.ID {
				t.Fatal(
					"requisições retornaram fotos diferentes",
				)
			}

			if primeira.CaminhoStorage != segunda.CaminhoStorage {
				t.Fatal(
					"requisições criaram caminhos diferentes",
				)
			}

			if len(storage.arquivos) != quantidadeAntes+1 {
				t.Fatal(
					"envio concorrente criou arquivos duplicados",
				)
			}

			contarLinhas(
				t,
				ctx,
				pool,
				`SELECT COUNT(*)
			 FROM public.publicacao_foto
			 WHERE publicacao_id = $1::uuid`,
				publicacaoID,
				MaxFotosPublicacao,
			)

			// Libera novamente a última vaga.
			if err := servico.Remover(
				ctx,
				dono,
				publicacaoID,
				primeira.ID,
			); err != nil {
				t.Fatal(err)
			}

			t.Log(
				"PASS: requisições concorrentes com a mesma chave não duplicam fotos",
			)
		})

		t.Run("duas chaves disputam última vaga", func(t *testing.T) {
			quantidadeAntes := len(storage.arquivos)

			resultados := executarDois(
				novoUUID(t),
				novoUUID(t),
			)

			sucessos := 0
			conflitosLimite := 0

			for _, resultado := range resultados {
				switch {
				case resultado.err == nil:
					sucessos++

				case errors.Is(
					resultado.err,
					ErrLimiteFotos,
				):
					conflitosLimite++

				default:
					t.Fatalf(
						"erro inesperado: %v",
						resultado.err,
					)
				}
			}

			if sucessos != 1 ||
				conflitosLimite != 1 {
				t.Fatalf(
					"sucessos=%d, conflitos=%d",
					sucessos,
					conflitosLimite,
				)
			}

			if len(storage.arquivos) != quantidadeAntes+1 {
				t.Fatal(
					"quantidade incorreta de arquivos",
				)
			}

			contarLinhas(
				t,
				ctx,
				pool,
				`SELECT COUNT(*)
			 FROM public.publicacao_foto
			 WHERE publicacao_id = $1::uuid`,
				publicacaoID,
				MaxFotosPublicacao,
			)

			contarLinhas(
				t,
				ctx,
				pool,
				`SELECT COUNT(DISTINCT ordem)
			 FROM public.publicacao_foto
			 WHERE publicacao_id = $1::uuid`,
				publicacaoID,
				MaxFotosPublicacao,
			)

			t.Log(
				"PASS: uploads concorrentes respeitam limite e ordenação",
			)
		})
	})

}
