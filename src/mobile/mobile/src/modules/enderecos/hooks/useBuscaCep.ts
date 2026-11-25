import { useCallback, useEffect, useRef, useState } from 'react';

import { somenteNumeros } from '@/modules/autenticacao/utils/validacoes';

import { buscarEnderecoPorCep, type EnderecoDoCep } from '../services/buscarCep';

export type StatusBuscaCep = 'ocioso' | 'buscando' | 'encontrado' | 'nao_encontrado' | 'erro';

const MENSAGENS: Record<StatusBuscaCep, string | null> = {
  ocioso: null,
  buscando: 'Buscando endereço pelo CEP…',
  encontrado: 'Endereço preenchido pelo CEP. Confira e informe o número.',
  nao_encontrado: 'CEP não encontrado. Preencha o endereço manualmente.',
  erro: 'Não foi possível buscar o CEP agora. Preencha o endereço manualmente.',
};

/**
 * Busca o endereço quando a pessoa termina de DIGITAR o CEP (8 dígitos).
 * Só dispara pelo que é digitado: abrir um endereço já salvo não sobrescreve
 * nada. Preenche rua, bairro, cidade e UF que vierem do serviço; número e
 * complemento nunca são alterados. Se a pessoa mudar o CEP no meio da busca,
 * o resultado antigo é ignorado.
 */
export function useBuscaCep(preencher: (dados: Partial<EnderecoDoCep>) => void) {
  const [status, setStatus] = useState<StatusBuscaCep>('ocioso');
  const buscaAtual = useRef(0);
  const ultimoCep = useRef<string | null>(null);
  const montado = useRef(true);
  const preencherRef = useRef(preencher);
  preencherRef.current = preencher;

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const aoDigitarCep = useCallback((valor: string) => {
    const cep = somenteNumeros(valor);

    if (cep.length !== 8) {
      // CEP incompleto: cancela a busca em andamento.
      buscaAtual.current += 1;
      ultimoCep.current = null;
      setStatus('ocioso');
      return;
    }
    if (cep === ultimoCep.current) return;

    ultimoCep.current = cep;
    const busca = ++buscaAtual.current;
    setStatus('buscando');

    buscarEnderecoPorCep(cep)
      .then((endereco) => {
        if (!montado.current || busca !== buscaAtual.current) return;
        if (!endereco) {
          setStatus('nao_encontrado');
          return;
        }
        // Só os campos que o serviço trouxe (CEP de cidade pequena pode vir sem rua).
        const dados: Partial<EnderecoDoCep> = {};
        (Object.keys(endereco) as (keyof EnderecoDoCep)[]).forEach((campo) => {
          if (endereco[campo]) dados[campo] = endereco[campo];
        });
        preencherRef.current(dados);
        setStatus('encontrado');
      })
      .catch(() => {
        if (!montado.current || busca !== buscaAtual.current) return;
        // Permite tentar de novo apagando e redigitando o último dígito.
        ultimoCep.current = null;
        setStatus('erro');
      });
  }, []);

  /** Volta ao estado inicial (ex.: ao reabrir o modal de endereço). */
  const limpar = useCallback(() => {
    buscaAtual.current += 1;
    ultimoCep.current = null;
    setStatus('ocioso');
  }, []);

  return {
    status,
    mensagem: MENSAGENS[status],
    erro: status === 'nao_encontrado' || status === 'erro',
    aoDigitarCep,
    limpar,
  };
}
