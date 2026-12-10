
import { useCallback, useRef, useState } from 'react';
import { useSessaoFotos } from './useSessaoFotos';

import type {
  NovaPublicacaoApi,
  PublicacaoApi,
} from '@/types/api';

import {
  criarPublicacao,
  novoIdPublicacao,
  PublicacaoServiceError,
} from '../services/publicacoes';

import {
  adicionarFoto,
  finalizarFotosIniciais,
  resultadoFotoIncerto,
  listarFotosProprias,
  type FotoSelecionada,
} from '../services/fotos';

type CorpoSemId<T> =
  T extends unknown ? Omit<T, 'id'> : never;

export function useEnvioPublicacao() {
  const obterSignal = useSessaoFotos();
  const [fotoIncerta, setFotoIncerta] = useState(false);
  const fotoIncertaRef = useRef(false);
  const id = useRef(novoIdPublicacao());

  const semResposta =
    useRef<NovaPublicacaoApi | null>(null);

  const publicacaoGravada =
    useRef<PublicacaoApi | null>(null);

  const fotosDaTentativa =
    useRef<FotoSelecionada[]>([]);

  const chavesConfirmadas =
    useRef(new Set<string>());

  const [confirmadas, setConfirmadas] = useState<ReadonlySet<string>>(new Set());

  const emCurso = useRef(false);

  const [enviando, setEnviando] = useState(false);

  const [envioIncerto, setEnvioIncerto] =
    useState(false);

  const [publicacaoCriada, setPublicacaoCriada] =
    useState(false);

  const [selecionando, setSelecionando] =
    useState(false);

  const [fotos, setFotos] =
    useState<FotoSelecionada[]>([]);

  const [fotosEnviadas, setFotosEnviadas] =
    useState(0);

  const [erro, setErro] =
    useState<string | null>(null);

  const [camposApi, setCamposApi] =
    useState<Record<string, string>>({});

  const executar = useCallback(
    async (
      tentativa: NovaPublicacaoApi | null,
    ): Promise<PublicacaoApi | null> => {
      if (emCurso.current) return null;
      const signal = obterSignal();

      emCurso.current = true;

      setEnviando(true);
      setErro(null);
      setCamposApi({});

      try {
        if (signal.aborted) throw new Error('Operação cancelada.');
        let publicacao = publicacaoGravada.current;

        // Etapa 1: grava ou recupera a publicação.
        if (!publicacao) {
          if (!tentativa) return null;

          publicacao =
            await criarPublicacao(tentativa);
          if (signal.aborted) throw new Error('Operação cancelada.');

          publicacaoGravada.current = publicacao;

          semResposta.current = null;

          setEnvioIncerto(false);
          setPublicacaoCriada(true);
        }

        // Etapa 2: envia apenas as fotos que ainda
        // não tiveram seu envio confirmado.
        for (const foto of fotosDaTentativa.current) {
          if (
            chavesConfirmadas.current.has(
              foto.chaveEnvio,
            )
          ) {
            continue;
          }

          try {
            await adicionarFoto(publicacao.id, foto, { signal, inicial: true, versao: publicacao.fotos_versao ?? 0 });
            if (signal.aborted) throw new Error('Operação cancelada.');
            fotoIncertaRef.current = false;
            setFotoIncerta(false);
          } catch (erro) {
            fotoIncertaRef.current = resultadoFotoIncerto(erro, fotoIncertaRef.current, 'adicionar');
            setFotoIncerta(fotoIncertaRef.current);
            throw erro;
          }

          chavesConfirmadas.current.add(
            foto.chaveEnvio,
          );

          setConfirmadas(new Set(chavesConfirmadas.current));
          setFotosEnviadas(
            chavesConfirmadas.current.size,
          );
        }

        // Recupera os metadados efetivamente
        // persistidos antes da confirmação.
        if (fotosDaTentativa.current.length > 0) {
          const fotosPersistidas =
            await listarFotosProprias(publicacao.id, signal);
          if (signal.aborted) throw new Error('Operação cancelada.');

          publicacao = {
            ...publicacao,
            fotos: fotosPersistidas,
          };

          publicacaoGravada.current = publicacao;
        }

        if (publicacao.fotos_pendentes) {
          publicacao = await finalizarFotosIniciais(publicacao.id, signal, publicacao.fotos_versao ?? 0);
          if (signal.aborted) throw new Error('Operação cancelada.');
          publicacaoGravada.current = publicacao;
        }
        return publicacao;
      } catch (e) {
        if (signal.aborted) return null;
        // Uma falha de foto não significa que a
        // criação da publicação tenha falhado.
        if (publicacaoGravada.current) {
          const mensagem =
            e instanceof Error
              ? e.message
              : 'Não foi possível concluir o envio.';

          setErro(
            'Sua publicação já foi criada, mas o envio ' +
            'das fotos ainda não foi concluído. ' +
            mensagem,
          );

          return null;
        }

        // Preserva o comportamento original
        // para criação com resposta incerta.
        const resultadoIncerto =
          !(e instanceof PublicacaoServiceError) ||
          e.motivo === 'conexao' ||
          e.motivo === 'servidor';

        semResposta.current =
          resultadoIncerto ? tentativa : null;

        setEnvioIncerto(resultadoIncerto);

        if (e instanceof PublicacaoServiceError) {
          if (e.motivo === 'conflito') {
            id.current = novoIdPublicacao();
          }

          setCamposApi(e.campos ?? {});
          setErro(e.message);
        } else {
          setErro(
            'Não foi possível publicar agora. Tente de novo.',
          );
        }

        return null;
      } finally {
        emCurso.current = false;
        setEnviando(false);
      }
    },
    [obterSignal],
  );

  const enviar = useCallback(
    (
      corpo: CorpoSemId<NovaPublicacaoApi>,
    ): Promise<PublicacaoApi | null> => {
      if (emCurso.current || selecionando) {
        return Promise.resolve(null);
      }

      if (publicacaoGravada.current) {
        if (!fotoIncertaRef.current) fotosDaTentativa.current = [...fotos];
        return executar(null);
      }

      // Congela as imagens da tentativa original.
      // Em caso de falha, mantém as mesmas chaves.
      if (!semResposta.current) {
        fotosDaTentativa.current = [...fotos];
      }

      return executar(
        semResposta.current ??
          ({
            ...corpo,
            id: id.current,
            fotos_pendentes: fotos.length > 0,
          } as NovaPublicacaoApi),
      );
    },
    [executar, fotos, selecionando],
  );

  const repetirEnvioIncerto = useCallback(
    async (): Promise<PublicacaoApi | null> => {
      if (publicacaoGravada.current) {
        if (!fotoIncertaRef.current) fotosDaTentativa.current = [...fotos];
        return executar(null);
      }

      if (!semResposta.current) return null;

      return executar(semResposta.current);
    },
    [executar, fotos],
  );

  // Permite concluir uma publicação já criada,
  // sem tentar novamente as fotos pendentes.
  // Consulta o banco para não afirmar que uma
  // imagem foi enviada ou descartada sem evidência.
  const concluirSemPendentes = useCallback(
    async (): Promise<PublicacaoApi | null> => {
      const publicacao = publicacaoGravada.current;
      const signal = obterSignal();

      if (!publicacao || emCurso.current || fotoIncertaRef.current) {
        return null;
      }

      emCurso.current = true;

      setEnviando(true);
      setErro(null);

      try {
        const fotosPersistidas =
          await listarFotosProprias(publicacao.id, signal);
        if (signal.aborted) throw new Error('Operação cancelada.');

        const confirmada = {
          ...publicacao,
          fotos: fotosPersistidas,
        };

        const finalizada = publicacao.fotos_pendentes
          ? await finalizarFotosIniciais(publicacao.id, signal, publicacao.fotos_versao ?? 0) : confirmada;
        if (signal.aborted) throw new Error('Operação cancelada.');
        publicacaoGravada.current = finalizada;
        return finalizada;
      } catch {
        setErro(
          'Sua publicação está criada, mas não foi possível ' +
          'confirmar quais fotos estão salvas. Tente novamente.',
        );

        return null;
      } finally {
        emCurso.current = false;
        setEnviando(false);
      }
    },
    [obterSignal],
  );

  const limparCampoApi = useCallback(
    (campo: string) => {
      setCamposApi((atual) => {
        if (!atual[campo]) return atual;

        const proximo = { ...atual };

        delete proximo[campo];

        return proximo;
      });
    },
    [],
  );

  const bloqueado = enviando || selecionando;

  const formularioBloqueado =
    bloqueado || envioIncerto || publicacaoCriada;

  return {
    enviar,
    repetirEnvioIncerto,
    concluirSemPendentes,

    envioIncerto,
    enviando,
    publicacaoCriada,

    erro,
    camposApi,
    limparCampoApi,

    fotos: publicacaoCriada ? fotos.filter((f) => !confirmadas.has(f.chaveEnvio)) : fotos,
    setFotos: (novas: FotoSelecionada[]) => {
      if (emCurso.current || fotoIncertaRef.current || semResposta.current) return;
      if (novas.length + chavesConfirmadas.current.size > 5) return;
      setFotos(novas);
    },
    fotosEnviadas,

    selecionando,
    setSelecionando,

    bloqueado,
    formularioBloqueado,
    fotosBloqueadas: bloqueado || envioIncerto || fotoIncerta,
    fotoIncerta,
  };
}
