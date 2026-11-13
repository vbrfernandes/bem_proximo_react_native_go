import { useRef, useState } from 'react';

import {
  cadastrarConta,
  type DadosCadastro,
  type ResultadoCadastro,
} from '@/modules/autenticacao/services/cadastro';

/** Tempo máximo de espera por uma tentativa de cadastro. */
export const TEMPO_LIMITE_CADASTRO_MS = 20_000;

const MENSAGEM_TEMPO_ESGOTADO =
  'O servidor demorou para responder. Aguarde um instante e toque em "Criar conta" de novo. Se a conta já tiver sido criada, o cadastro continua de onde parou.';

const MENSAGEM_FALHA =
  'Não foi possível criar a conta. Verifique sua conexão e tente novamente.';

/**
 * Garante uma única tentativa de cadastro por vez (#229).
 *
 * - A trava em `useRef` bloqueia toques que chegam antes do próximo render
 *   (o `useState` sozinho não impede chamadas repetidas).
 * - Depois do tempo limite, a tela é liberada com uma mensagem de erro, sem
 *   repetir o cadastro automaticamente.
 * - Se a pessoa tentar de novo enquanto a requisição anterior ainda não
 *   respondeu, a mesma requisição é reaproveitada, sem disparar outro código.
 */
export function useEnvioCadastro() {
  const travado = useRef(false);
  const emAndamento = useRef<Promise<ResultadoCadastro> | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(
    dados: DadosCadastro,
  ): Promise<ResultadoCadastro | null> {
    if (travado.current) {
      return null;
    }

    travado.current = true;
    setEnviando(true);

    if (!emAndamento.current) {
      const requisicao = cadastrarConta(dados);
      emAndamento.current = requisicao;
      requisicao
        .finally(() => {
          if (emAndamento.current === requisicao) {
            emAndamento.current = null;
          }
        })
        .catch(() => undefined);
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const tempoEsgotado = new Promise<ResultadoCadastro>((resolve) => {
      timer = setTimeout(
        () => resolve({ status: 'erro', mensagem: MENSAGEM_TEMPO_ESGOTADO }),
        TEMPO_LIMITE_CADASTRO_MS,
      );
    });

    try {
      return await Promise.race([emAndamento.current, tempoEsgotado]);
    } catch {
      return { status: 'erro', mensagem: MENSAGEM_FALHA };
    } finally {
      clearTimeout(timer);
      travado.current = false;
      setEnviando(false);
    }
  }

  return { enviando, enviar };
}
