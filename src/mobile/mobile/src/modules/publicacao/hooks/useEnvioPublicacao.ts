import { useCallback, useRef, useState } from 'react';

import type { NovaPublicacaoApi, PublicacaoApi } from '@/types/api';

import { criarPublicacao, novoIdPublicacao, PublicacaoServiceError } from '../services/publicacoes';

type CorpoSemId<T> = T extends unknown ? Omit<T, 'id'> : never;

/**
 * Envio de uma publicação com o id gerado uma vez por formulário.
 * Se a conexão cair, tentar de novo reusa o mesmo id e a API não duplica.
 * Só um id usado por outra pessoa (409) gera um id novo.
 *
 * Quando não dá para saber se o envio foi gravado (sem resposta ou erro do
 * servidor), a próxima tentativa repete exatamente o mesmo corpo, mesmo que a
 * pessoa tenha mexido no formulário nesse meio tempo: se o primeiro envio foi
 * gravado, a API devolve essa publicação, e a confirmação mostra o que de fato
 * foi publicado. Quando a API responde com erro, nada foi gravado e a próxima
 * tentativa usa o formulário atual.
 */
export function useEnvioPublicacao() {
  const id = useRef(novoIdPublicacao());
  // Corpo enviado cujo resultado não se sabe (pode ter sido gravado).
  const semResposta = useRef<NovaPublicacaoApi | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [envioIncerto, setEnvioIncerto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [camposApi, setCamposApi] = useState<Record<string, string>>({});

  const executar = useCallback(
    async (tentativa: NovaPublicacaoApi): Promise<PublicacaoApi | null> => {
      setEnviando(true);
      setErro(null);
      setCamposApi({});
      try {
        const publicacao = await criarPublicacao(tentativa);
        semResposta.current = null;
        setEnvioIncerto(false);
        return publicacao;
      } catch (e) {
        const resultadoIncerto =
          !(e instanceof PublicacaoServiceError) || e.motivo === 'conexao' || e.motivo === 'servidor';
        semResposta.current = resultadoIncerto ? tentativa : null;
        setEnvioIncerto(resultadoIncerto);
        if (e instanceof PublicacaoServiceError) {
          if (e.motivo === 'conflito') id.current = novoIdPublicacao();
          setCamposApi(e.campos ?? {});
          setErro(e.message);
        } else {
          setErro('Não foi possível publicar agora. Tente de novo.');
        }
        return null;
      } finally {
        setEnviando(false);
      }
    },
    [],
  );

  /** Envia o formulário (ou repete o envio incerto, se houver). */
  const enviar = useCallback(
    (corpo: CorpoSemId<NovaPublicacaoApi>): Promise<PublicacaoApi | null> =>
      executar(semResposta.current ?? ({ ...corpo, id: id.current } as NovaPublicacaoApi)),
    [executar],
  );

  /**
   * Repete o envio incerto sem passar pelo formulário. As telas chamam isto
   * antes das validações locais: uma campanha gravada no último dia pode ser
   * recuperada no dia seguinte, quando a data já não passaria na validação.
   */
  const repetirEnvioIncerto = useCallback(async (): Promise<PublicacaoApi | null> => {
    if (!semResposta.current) return null;
    return executar(semResposta.current);
  }, [executar]);

  /** A pessoa mexeu num campo: o erro da API daquele campo some. */
  const limparCampoApi = useCallback((campo: string) => {
    setCamposApi((atual) => {
      if (!atual[campo]) return atual;
      const proximo = { ...atual };
      delete proximo[campo];
      return proximo;
    });
  }, []);

  return { enviar, repetirEnvioIncerto, envioIncerto, enviando, erro, camposApi, limparCampoApi };
}
