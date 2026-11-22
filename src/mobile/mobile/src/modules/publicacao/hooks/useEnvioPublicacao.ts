import { useCallback, useRef, useState } from 'react';

import type { NovaPublicacaoApi, PublicacaoApi } from '@/types/api';

import { criarPublicacao, novoIdPublicacao, PublicacaoServiceError } from '../services/publicacoes';

type CorpoSemId<T> = T extends unknown ? Omit<T, 'id'> : never;

/**
 * Envio de uma publicação com o id gerado uma vez por formulário.
 * Se a conexão cair, tentar de novo reusa o mesmo id e a API não duplica.
 * Só um id usado por outra pessoa (409) gera um id novo.
 */
export function useEnvioPublicacao() {
  const id = useRef(novoIdPublicacao());
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [camposApi, setCamposApi] = useState<Record<string, string>>({});

  const enviar = useCallback(
    async (corpo: CorpoSemId<NovaPublicacaoApi>): Promise<PublicacaoApi | null> => {
      setEnviando(true);
      setErro(null);
      setCamposApi({});
      try {
        return await criarPublicacao({ ...corpo, id: id.current } as NovaPublicacaoApi);
      } catch (e) {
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

  /** A pessoa mexeu num campo: o erro da API daquele campo some. */
  const limparCampoApi = useCallback((campo: string) => {
    setCamposApi((atual) => {
      if (!atual[campo]) return atual;
      const proximo = { ...atual };
      delete proximo[campo];
      return proximo;
    });
  }, []);

  return { enviar, enviando, erro, camposApi, limparCampoApi };
}
