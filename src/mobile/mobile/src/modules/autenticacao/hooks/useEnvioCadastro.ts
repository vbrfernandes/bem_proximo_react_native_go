import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  cadastrarConta,
  montarCorpoPerfil,
  type DadosCadastro,
  type ResultadoCadastro,
} from '@/modules/autenticacao/services/cadastro';
import { salvarRascunho } from '@/modules/autenticacao/services/rascunhoCadastro';

/** Tempo máximo de espera por uma tentativa de cadastro. */
export const TEMPO_LIMITE_CADASTRO_MS = 20_000;

/**
 * Depois do tempo limite, por quanto tempo a tentativa antiga ainda bloqueia
 * um cadastro com OUTRA conta (outro e-mail ou senha). Passado esse prazo, ela
 * é dada como perdida (ex.: rede travada) e um cadastro novo é liberado.
 */
export const TEMPO_DESCARTE_TENTATIVA_MS = 20_000;

const MENSAGEM_TEMPO_ESGOTADO =
  'O servidor demorou para responder. Aguarde um instante e toque em "Criar conta" de novo. Se a conta já tiver sido criada, o cadastro continua de onde parou.';

const MENSAGEM_AGUARDE_TENTATIVA =
  'Ainda estamos processando a tentativa anterior. Aguarde alguns segundos e tente de novo.';

const MENSAGEM_FALHA =
  'Não foi possível criar a conta. Verifique sua conexão e tente novamente.';

const MENSAGEM_FALHA_RASCUNHO =
  'Não foi possível guardar os dados para finalizar o cadastro. Tente novamente.';

type Tentativa = {
  /** E-mail e senha: identificam a conta no Supabase Auth. */
  conta: string;
  requisicao: Promise<ResultadoCadastro>;
  /** Momento em que a tela desistiu de esperar (tempo esgotado), ou null. */
  abandonadaEm: number | null;
  /** Dada como perdida: um resultado que chegue depois é ignorado. */
  descartada: boolean;
};

/** E-mail (sem diferença de maiúsculas) e senha: o que o signUp usa. */
function chaveDaConta(dados: DadosCadastro): string {
  return `${dados.email.trim().toLowerCase()}\n${dados.senha}`;
}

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
 * - Mesma CONTA (e-mail e senha) de uma tentativa anterior: nunca chama o
 *   `signUp` de novo. Reaproveita a requisição pendente, o resultado que chegou
 *   atrasado ou a confirmação já enviada. Se outros dados mudaram (telefone,
 *   endereço, documento...), só atualiza o rascunho que será enviado após a
 *   confirmação do código.
 * - OUTRA conta com a tentativa anterior ainda pendente: pede para aguardar.
 * - Se a anterior não responder em `TEMPO_DESCARTE_TENTATIVA_MS` depois do tempo
 *   limite, ela é dada como perdida (ex.: rede travada) e um cadastro novo é
 *   iniciado, para a mesma conta ou para outra (evita travar para sempre). A
 *   tentativa descartada não grava mais o rascunho, para não sobrescrever o
 *   cadastro mais novo.
 * - Se a tela perdeu o foco (a pessoa saiu dela), o resultado não navega:
 *   fica guardado para o próximo toque.
 */
export function useEnvioCadastro() {
  const navigation = useNavigation();
  const travado = useRef(false);
  const mantendoTrava = useRef(false);
  const montado = useRef(true);
  const tentativa = useRef<Tentativa | null>(null);
  /** Último resultado bem-sucedido (atrasado ou confirmação enviada), por conta. */
  const resultadoGuardado = useRef<{ conta: string; resultado: ResultadoCadastro } | null>(null);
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

  function guardar(conta: string, resultado: ResultadoCadastro) {
    if (resultado.status !== 'erro') {
      resultadoGuardado.current = { conta, resultado };
    }
  }

  function iniciarRequisicao(conta: string, dados: DadosCadastro): Tentativa {
    const nova: Tentativa = {
      conta,
      requisicao: Promise.resolve({ status: 'erro', mensagem: MENSAGEM_FALHA }),
      abandonadaEm: null,
      descartada: false,
    };
    // Uma tentativa descartada não pode gravar o rascunho de outro cadastro.
    nova.requisicao = cadastrarConta(dados, { aindaValida: () => !nova.descartada });
    tentativa.current = nova;

    nova.requisicao
      .then((resultado) => {
        // Respondeu depois que a tela desistiu de esperar: guarda para o
        // próximo toque, em vez de chamar signUp de novo.
        if (nova.abandonadaEm !== null && !nova.descartada) {
          guardar(conta, resultado);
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

  // A confirmação já foi pedida com dados antigos: grava o rascunho com os
  // dados atuais, que serão enviados ao confirmar o código.
  async function atualizarRascunho(dados: DadosCadastro): Promise<ResultadoCadastro | null> {
    const salvo = await salvarRascunho({
      email: dados.email,
      corpo: montarCorpoPerfil(dados),
    });
    return salvo ? null : { status: 'erro', mensagem: MENSAGEM_FALHA_RASCUNHO };
  }

  function liberar() {
    travado.current = false;
    if (montado.current) setEnviando(false);
  }

  /** Decide o que fazer com o resultado: navegar (mantendo a trava) ou liberar. */
  async function concluir(
    conta: string,
    dados: DadosCadastro,
    resultado: ResultadoCadastro,
  ): Promise<ResultadoCadastro | null> {
    if (resultado.status === 'confirmacao_pendente') {
      guardar(conta, resultado);
      const falhaRascunho = await atualizarRascunho(dados);
      if (falhaRascunho) {
        liberar();
        return falhaRascunho;
      }
    }

    // A pessoa saiu da tela enquanto esperava: não navega por ela.
    if (!telaAtiva()) {
      guardar(conta, resultado);
      liberar();
      return null;
    }

    if (navegaParaOutraTela(resultado)) {
      // Mantém o botão travado durante a transição para a próxima tela.
      mantendoTrava.current = true;
      return resultado;
    }

    liberar();
    return resultado;
  }

  async function enviar(dados: DadosCadastro): Promise<ResultadoCadastro | null> {
    if (travado.current) {
      return null;
    }

    const conta = chaveDaConta(dados);
    travado.current = true;
    setEnviando(true);

    // Mesma conta que já tem resultado (atrasado ou confirmação enviada):
    // segue sem novo signUp.
    const guardado = resultadoGuardado.current;
    if (guardado?.conta === conta) {
      if (guardado.resultado.status !== 'confirmacao_pendente') {
        resultadoGuardado.current = null;
      }
      return concluir(conta, dados, guardado.resultado);
    }

    const pendente = tentativa.current;
    if (pendente) {
      const perdida =
        pendente.abandonadaEm !== null &&
        Date.now() - pendente.abandonadaEm >= TEMPO_DESCARTE_TENTATIVA_MS;

      if (perdida) {
        // Não respondeu nem depois da espera extra: dá como perdida, ignora o
        // que ela devolver depois e inicia uma tentativa nova (mesmo que seja
        // a mesma conta, que assim não fica sem saída).
        pendente.descartada = true;
        tentativa.current = null;
      } else if (pendente.conta !== conta) {
        liberar();
        return { status: 'erro', mensagem: MENSAGEM_AGUARDE_TENTATIVA };
      }
    }

    const atual = tentativa.current ?? iniciarRequisicao(conta, dados);
    atual.abandonadaEm = null;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const tempoEsgotado = new Promise<'tempo_esgotado'>((resolve) => {
      timer = setTimeout(() => resolve('tempo_esgotado'), TEMPO_LIMITE_CADASTRO_MS);
    });

    let resultado: ResultadoCadastro;
    try {
      const corrida = await Promise.race([atual.requisicao, tempoEsgotado]);
      if (corrida === 'tempo_esgotado') {
        atual.abandonadaEm = Date.now();
        resultado = { status: 'erro', mensagem: MENSAGEM_TEMPO_ESGOTADO };
      } else {
        resultado = corrida;
      }
    } catch {
      resultado = { status: 'erro', mensagem: MENSAGEM_FALHA };
    } finally {
      clearTimeout(timer);
    }

    // Saiu da tela antes do tempo limite: marca como abandonada para que um
    // resultado tardio ainda seja guardado.
    if (!telaAtiva() && resultado.status === 'erro' && atual.abandonadaEm === null) {
      atual.abandonadaEm = Date.now();
    }

    return concluir(conta, dados, resultado);
  }

  return { enviando, enviar };
}
