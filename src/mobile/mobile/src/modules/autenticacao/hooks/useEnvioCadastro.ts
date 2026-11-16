import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  cadastrarConta,
  montarCorpoPerfil,
  salvarRascunhoEmOrdem,
  type DadosCadastro,
  type ResultadoCadastro,
} from '@/modules/autenticacao/services/cadastro';
import { lerRascunho } from '@/modules/autenticacao/services/rascunhoCadastro';

/** Tempo máximo de espera por uma tentativa de cadastro. */
export const TEMPO_LIMITE_CADASTRO_MS = 20_000;

/**
 * Depois do tempo limite, por quanto tempo a tentativa antiga ainda bloqueia
 * um cadastro com OUTRA conta (outro e-mail ou senha). Passado esse prazo, ela
 * é dada como perdida (ex.: rede travada) e um cadastro novo é liberado.
 */
export const TEMPO_DESCARTE_TENTATIVA_MS = 20_000;

/**
 * Por quanto tempo um resultado guardado (ex.: código já enviado) é reaproveitado
 * por um novo toque com a mesma conta. Como o estado agora vale para o app todo,
 * evita reaproveitar um cadastro antigo muito tempo depois.
 */
export const TEMPO_RESULTADO_GUARDADO_MS = 10 * 60_000;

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
  /**
   * Primeiro tempo esgotado. Não é reiniciado por toques posteriores: o prazo
   * de descarte conta a partir daqui.
   */
  primeiroTimeoutEm: number | null;
  /** Ninguém está esperando a resposta (tempo esgotado ou saiu da tela). */
  abandonada: boolean;
  /** Dada como perdida: um resultado que chegue depois é ignorado. */
  descartada: boolean;
};

type ResultadoGuardado = { conta: string; resultado: ResultadoCadastro; em: number };

/**
 * Estado COMPARTILHADO entre as telas de cadastro (pessoa física e organização).
 * Cada tela tem a própria instância do hook, mas a tentativa pendente e o
 * resultado guardado precisam ser os mesmos: senão uma tentativa antiga iniciada
 * numa tela poderia gravar o rascunho por cima do cadastro feito na outra (#229).
 */
const compartilhado: {
  tentativa: Tentativa | null;
  resultadoGuardado: ResultadoGuardado | null;
  /**
   * Contas cuja tentativa anterior ficou sem resposta definitiva (dada como
   * perdida, ou a retomada falhou por rede). A próxima tentativa dessas contas
   * tenta retomar antes de chamar signUp.
   */
  contasIncertas: Set<string>;
  /** Conta da tentativa iniciada por último (a que vale agora). */
  contaMaisRecente: string | null;
} = {
  tentativa: null,
  resultadoGuardado: null,
  contasIncertas: new Set(),
  contaMaisRecente: null,
};

/**
 * Resumo (hash) da senha, para a chave da conta não guardar a senha em texto
 * enquanto o app está aberto. Não é criptografia: só evita manter a senha
 * original nas estruturas compartilhadas (cyrb53, 53 bits).
 */
function resumoDaSenha(senha: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < senha.length; i++) {
    const c = senha.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** E-mail (sem diferença de maiúsculas) e senha: o que o signUp usa. */
function chaveDaConta(dados: DadosCadastro): string {
  return `${dados.email.trim().toLowerCase()}\n${resumoDaSenha(dados.senha)}`;
}

/**
 * Uma confirmação guardada só vale enquanto o cadastro pendente existe. O
 * rascunho é apagado quando o fluxo termina: cadastro concluído, cancelado por
 * CPF/CNPJ em uso (#214) ou "Corrigir dados do cadastro". Sem ele, a conta não
 * está mais aguardando o código e o próximo toque precisa de uma tentativa nova.
 */
async function confirmacaoAindaPendente(email: string): Promise<boolean> {
  // lerRascunho já devolve null se a leitura falhar.
  const rascunho = await lerRascunho();
  return rascunho?.email.trim().toLowerCase() === email.trim().toLowerCase();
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
 *   cadastro mais novo. O prazo conta do PRIMEIRO tempo esgotado e não é
 *   reiniciado por novos toques.
 * - Conta cuja tentativa ficou sem resposta definitiva (perdida, ou retomada
 *   que falhou por rede): a próxima tentativa dela primeiro tenta retomar a
 *   conta e só chama signUp se tiver certeza de que ela não existe. Enquanto a
 *   retomada falhar por rede, o signUp não é chamado.
 * - A tentativa pendente e o resultado guardado valem para as duas telas de
 *   cadastro (pessoa física e organização), não só para a tela atual.
 * - Uma confirmação guardada só é reaproveitada enquanto o rascunho do cadastro
 *   pendente existe (ver confirmacaoAindaPendente). Sem resultado guardado (ex.:
 *   expirou), se o rascunho da conta ainda existe, cadastrarConta retoma a conta
 *   antes do signUp.
 * - A chave da conta guarda um resumo da senha, não a senha.
 * - O rascunho é gravado em fila (salvarRascunhoEmOrdem): uma gravação antiga
 *   nunca termina depois de uma mais nova.
 * - Quando o cadastro segue com uma conta (vai para a confirmação ou conclui),
 *   qualquer tentativa pendente de OUTRA conta é descartada: ela não grava mais
 *   o rascunho por cima.
 * - Se a tela perdeu o foco (a pessoa saiu dela), o resultado não navega:
 *   fica guardado para o próximo toque.
 */
export function useEnvioCadastro() {
  const navigation = useNavigation();
  const travado = useRef(false);
  const mantendoTrava = useRef(false);
  const montado = useRef(true);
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
      compartilhado.resultadoGuardado = { conta, resultado, em: Date.now() };
    }
  }

  function iniciarRequisicao(conta: string, dados: DadosCadastro): Tentativa {
    // Conta com tentativa anterior sem resposta definitiva: retoma antes do signUp.
    // (Se o aparelho ainda tem o cadastro dela aguardando o código, cadastrarConta
    // também retoma antes, ver #229.)
    const retomarAntes = compartilhado.contasIncertas.has(conta);
    const nova: Tentativa = {
      conta,
      requisicao: Promise.resolve({ status: 'erro', mensagem: MENSAGEM_FALHA }),
      primeiroTimeoutEm: null,
      abandonada: false,
      descartada: false,
    };
    // Uma tentativa descartada não pode gravar o rascunho de outro cadastro.
    nova.requisicao = cadastrarConta(dados, {
      aindaValida: () => !nova.descartada,
      // Substituída por outra tentativa da MESMA conta: a sessão é do mesmo
      // usuário e não pode ser encerrada (derrubaria a da tentativa nova).
      substitutaDaMesmaConta: () => compartilhado.contaMaisRecente === conta,
      retomarAntes,
    });
    compartilhado.tentativa = nova;
    compartilhado.contaMaisRecente = conta;

    nova.requisicao
      .then((resultado) => {
        if (nova.descartada) return;
        // Retomada sem resposta definitiva: a próxima tentativa retoma de novo.
        // Qualquer outra resposta encerra a dúvida sobre esta conta.
        if (resultado.status === 'erro' && resultado.contaIncerta) {
          compartilhado.contasIncertas.add(conta);
        } else {
          compartilhado.contasIncertas.delete(conta);
        }
        // Respondeu depois que a tela desistiu de esperar: guarda para o
        // próximo toque, em vez de chamar signUp de novo.
        if (nova.abandonada) {
          guardar(conta, resultado);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (compartilhado.tentativa === nova) {
          compartilhado.tentativa = null;
        }
      });

    return nova;
  }

  function descartarPendenteDeOutraConta(conta: string) {
    const pendente = compartilhado.tentativa;
    if (pendente && pendente.conta !== conta) {
      pendente.descartada = true;
      // Ficou sem resposta: se a pessoa voltar para essa conta, retoma antes do signUp.
      compartilhado.contasIncertas.add(pendente.conta);
      compartilhado.tentativa = null;
    }
  }

  // A confirmação já foi pedida com dados antigos: grava o rascunho com os
  // dados atuais, que serão enviados ao confirmar o código.
  async function atualizarRascunho(dados: DadosCadastro): Promise<ResultadoCadastro | null> {
    const salvo = await salvarRascunhoEmOrdem({
      email: dados.email,
      corpo: montarCorpoPerfil(dados),
    });
    return salvo === true ? null : { status: 'erro', mensagem: MENSAGEM_FALHA_RASCUNHO };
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
    // O cadastro vai seguir com ESTA conta: uma tentativa ainda pendente de
    // outra conta é descartada, para não gravar o rascunho por cima depois.
    if (navegaParaOutraTela(resultado)) {
      descartarPendenteDeOutraConta(conta);
    }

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
    const guardado = compartilhado.resultadoGuardado;
    if (guardado && Date.now() - guardado.em >= TEMPO_RESULTADO_GUARDADO_MS) {
      compartilhado.resultadoGuardado = null;
    } else if (guardado?.conta === conta) {
      if (guardado.resultado.status !== 'confirmacao_pendente') {
        compartilhado.resultadoGuardado = null;
        return concluir(conta, dados, guardado.resultado);
      }
      if (await confirmacaoAindaPendente(dados.email)) {
        return concluir(conta, dados, guardado.resultado);
      }
      // O fluxo dessa confirmação já terminou: segue para uma tentativa nova.
      compartilhado.resultadoGuardado = null;
    }

    const pendente = compartilhado.tentativa;
    if (pendente) {
      const perdida =
        pendente.primeiroTimeoutEm !== null &&
        Date.now() - pendente.primeiroTimeoutEm >= TEMPO_DESCARTE_TENTATIVA_MS;

      if (perdida) {
        // Não respondeu nem depois da espera extra: dá como perdida, ignora o
        // que ela devolver depois e inicia uma tentativa nova (mesmo que seja
        // a mesma conta, que assim não fica sem saída).
        pendente.descartada = true;
        compartilhado.contasIncertas.add(pendente.conta);
        compartilhado.tentativa = null;
      } else if (pendente.conta !== conta) {
        liberar();
        return { status: 'erro', mensagem: MENSAGEM_AGUARDE_TENTATIVA };
      }
    }

    // Se a conta tem tentativa anterior sem resposta definitiva, a nova primeiro
    // tenta retomá-la (a anterior pode ter sido processada) antes de chamar signUp.
    const atual = compartilhado.tentativa ?? iniciarRequisicao(conta, dados);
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
        atual.primeiroTimeoutEm ??= Date.now();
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
    if (!telaAtiva() && resultado.status === 'erro') {
      atual.abandonada = true;
    }

    return concluir(conta, dados, resultado);
  }

  return { enviando, enviar };
}
