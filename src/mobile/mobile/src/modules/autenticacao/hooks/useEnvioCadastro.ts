import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  cadastrarConta,
  type DadosCadastro,
  type ResultadoCadastro,
} from '@/modules/autenticacao/services/cadastro';

/** Tempo máximo de espera por uma tentativa de cadastro. */
export const TEMPO_LIMITE_CADASTRO_MS = 20_000;

const MENSAGEM_TEMPO_ESGOTADO =
  'O servidor demorou para responder. Aguarde um instante e toque em "Criar conta" de novo. Se a conta já tiver sido criada, o cadastro continua de onde parou.';

const MENSAGEM_DADOS_ALTERADOS =
  'Ainda estamos processando a tentativa anterior. Aguarde alguns segundos e tente de novo.';

const MENSAGEM_FALHA =
  'Não foi possível criar a conta. Verifique sua conexão e tente novamente.';

type Tentativa = {
  /** Identifica os dados enviados: outra chave é outro cadastro. */
  chave: string;
  requisicao: Promise<ResultadoCadastro>;
  /** A tela parou de esperar (tempo esgotado ou saiu da tela). */
  abandonada: boolean;
};

/** Resultados que levam para outra tela: a trava continua até a tela voltar ao foco. */
function navegaParaOutraTela(resultado: ResultadoCadastro): boolean {
  return resultado.status === 'concluido' || resultado.status === 'confirmacao_pendente';
}

/**
 * Garante uma única tentativa de cadastro por vez (#229).
 *
 * - A trava em `useRef` bloqueia toques que chegam antes do próximo render
 *   (o `useState` sozinho não impede chamadas repetidas).
 * - Depois do tempo limite, a tela é liberada com uma mensagem de erro, sem
 *   repetir o cadastro automaticamente. O `signUp` do supabase-js não aceita
 *   cancelamento, então a requisição continua rodando em segundo plano.
 * - Novo toque com os MESMOS dados: reaproveita a requisição pendente ou, se
 *   ela já respondeu depois do tempo limite, devolve esse resultado guardado,
 *   sem novo `signUp` nem novo código.
 * - Novo toque com dados DIFERENTES enquanto a anterior não respondeu: não
 *   envia nada e pede para aguardar (evita seguir com o e-mail antigo).
 * - Se a tela perdeu o foco (a pessoa saiu dela), o resultado não navega:
 *   fica guardado para o próximo toque.
 * - Depois que um código foi enviado, tocar de novo com os mesmos dados (por
 *   exemplo, ao voltar da tela de confirmação) reabre a confirmação, sem novo
 *   `signUp`. Mudar os dados (ex.: corrigir o e-mail) faz um cadastro novo.
 */
export function useEnvioCadastro() {
  const navigation = useNavigation();
  const travado = useRef(false);
  const mantendoTrava = useRef(false);
  const montado = useRef(true);
  const tentativa = useRef<Tentativa | null>(null);
  const resultadoAtrasado = useRef<{ chave: string; resultado: ResultadoCadastro } | null>(null);
  const confirmacaoEnviada = useRef<{ chave: string; resultado: ResultadoCadastro } | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // Ao voltar para a tela (ex.: "Alterar e-mail" na confirmação), libera a
  // trava mantida durante a navegação.
  useFocusEffect(
    useCallback(() => {
      if (mantendoTrava.current) {
        mantendoTrava.current = false;
        travado.current = false;
        setEnviando(false);
      }
    }, []),
  );

  function telaAtiva(): boolean {
    return montado.current && navigation.isFocused();
  }

  function iniciarRequisicao(chave: string, dados: DadosCadastro): Tentativa {
    const nova: Tentativa = { chave, requisicao: cadastrarConta(dados), abandonada: false };
    tentativa.current = nova;

    nova.requisicao
      .then((resultado) => {
        // Respondeu depois que a tela desistiu de esperar: guarda para o
        // próximo toque com os mesmos dados, em vez de chamar signUp de novo.
        if (nova.abandonada && resultado.status !== 'erro') {
          resultadoAtrasado.current = { chave, resultado };
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (tentativa.current === nova) {
          tentativa.current = null;
        }
      });

    return nova;
  }

  async function enviar(dados: DadosCadastro): Promise<ResultadoCadastro | null> {
    if (travado.current) {
      return null;
    }

    const chave = JSON.stringify(dados);

    const atrasado = resultadoAtrasado.current;
    resultadoAtrasado.current = null;
    const jaEnviado = atrasado?.chave === chave
      ? atrasado.resultado
      : confirmacaoEnviada.current?.chave === chave
        ? confirmacaoEnviada.current.resultado
        : null;
    if (jaEnviado) {
      if (jaEnviado.status === 'confirmacao_pendente') {
        confirmacaoEnviada.current = { chave, resultado: jaEnviado };
      }
      if (navegaParaOutraTela(jaEnviado)) {
        travado.current = true;
        mantendoTrava.current = true;
        setEnviando(true);
      }
      return jaEnviado;
    }

    if (tentativa.current && tentativa.current.chave !== chave) {
      return { status: 'erro', mensagem: MENSAGEM_DADOS_ALTERADOS };
    }

    travado.current = true;
    setEnviando(true);

    const atual = tentativa.current ?? iniciarRequisicao(chave, dados);
    atual.abandonada = false;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const tempoEsgotado = new Promise<'tempo_esgotado'>((resolve) => {
      timer = setTimeout(() => resolve('tempo_esgotado'), TEMPO_LIMITE_CADASTRO_MS);
    });

    let resultado: ResultadoCadastro;
    try {
      const corrida = await Promise.race([atual.requisicao, tempoEsgotado]);
      if (corrida === 'tempo_esgotado') {
        atual.abandonada = true;
        resultado = { status: 'erro', mensagem: MENSAGEM_TEMPO_ESGOTADO };
      } else {
        resultado = corrida;
      }
    } catch {
      resultado = { status: 'erro', mensagem: MENSAGEM_FALHA };
    } finally {
      clearTimeout(timer);
    }

    if (resultado.status === 'confirmacao_pendente') {
      confirmacaoEnviada.current = { chave, resultado };
    }

    // A pessoa saiu da tela enquanto esperava: não navega por ela.
    if (!telaAtiva()) {
      if (resultado.status !== 'erro') {
        resultadoAtrasado.current = { chave, resultado };
      } else if (tentativa.current === atual) {
        atual.abandonada = true;
      }
      travado.current = false;
      if (montado.current) setEnviando(false);
      return null;
    }

    if (navegaParaOutraTela(resultado)) {
      // Mantém o botão travado durante a transição para a próxima tela.
      mantendoTrava.current = true;
    } else {
      travado.current = false;
      setEnviando(false);
    }
    return resultado;
  }

  return { enviando, enviar };
}
