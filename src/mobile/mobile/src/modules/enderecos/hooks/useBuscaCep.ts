import { useCallback, useEffect, useRef, useState } from "react";

import { somenteNumeros } from "@/modules/autenticacao/utils/validacoes";

import {
  buscarEnderecoPorCep,
  type EnderecoDoCep,
} from "../services/buscarCep";

export type StatusBuscaCep =
  | "ocioso"
  | "buscando"
  | "encontrado"
  | "nao_encontrado"
  | "erro";

const MENSAGENS: Record<StatusBuscaCep, string | null> = {
  ocioso: null,
  buscando: "Buscando endereço pelo CEP…",
  encontrado: "CEP localizado. Confira os dados e complete o endereço.",
  nao_encontrado: "CEP não encontrado. Preencha o endereço manualmente.",
  erro: "Não foi possível buscar o CEP agora. Preencha o endereço manualmente.",
};

const CAMPOS_CEP: (keyof EnderecoDoCep)[] = [
  "logradouro",
  "bairro",
  "cidade",
  "estado",
];

/**
 * Consulta o endereço quando o CEP possui oito dígitos.
 * Preserva número, complemento e alterações manuais durante a consulta.
 * Ignora respostas antigas e evita manter dados de outro CEP.
 */
export function useBuscaCep(
  preencher: (dados: Partial<EnderecoDoCep>) => void,
) {
  const [status, setStatus] = useState<StatusBuscaCep>("ocioso");

  const buscaAtual = useRef(0);
  const ultimoCep = useRef<string | null>(null);
  const ultimoCepCompleto = useRef<string | null>(null);
  const montado = useRef(true);

  const camposEditados = useRef(new Set<keyof EnderecoDoCep>());

  const preencherRef = useRef(preencher);
  useEffect(() => {
    preencherRef.current = preencher;
  }, [preencher]);

  useEffect(() => {
    montado.current = true;

    return () => {
      montado.current = false;
      buscaAtual.current += 1;
    };
  }, []);

  const aoEditarCampo = useCallback((campo: string) => {
    if (
      campo === "logradouro" ||
      campo === "bairro" ||
      campo === "cidade" ||
      campo === "estado"
    ) {
      camposEditados.current.add(campo);
    }
  }, []);

  const aoDigitarCep = useCallback((valor: string, valorAnterior: string) => {
    const cep = somenteNumeros(valor);
    const cepAnterior = somenteNumeros(valorAnterior);

    // Preserva o CEP de um endereço já preenchido ou salvo.
    if (ultimoCepCompleto.current === null && cepAnterior.length === 8) {
      ultimoCepCompleto.current = cepAnterior;

      CAMPOS_CEP.forEach((campo) => {
        camposEditados.current.add(campo);
      });
    }

    // CEP incompleto: invalida a consulta pendente,
    // mas preserva os dados do endereço e as edições manuais.
    if (cep.length !== 8) {
      buscaAtual.current += 1;
      ultimoCep.current = null;
      setStatus("ocioso");
      return;
    }

    // Limpa os dados somente quando outro CEP completo é informado.
    if (
      ultimoCepCompleto.current !== null &&
      cep !== ultimoCepCompleto.current
    ) {
      preencherRef.current({
        logradouro: "",
        bairro: "",
        cidade: "",
        estado: "",
      });

      camposEditados.current.clear();
    }

    ultimoCepCompleto.current = cep;

    if (cep === ultimoCep.current) return;

    ultimoCep.current = cep;

    const busca = ++buscaAtual.current;

    setStatus("buscando");

    buscarEnderecoPorCep(cep)
      .then((endereco) => {
        if (!montado.current || busca !== buscaAtual.current) {
          return;
        }

        if (!endereco) {
          setStatus("nao_encontrado");
          return;
        }

        const dados: Partial<EnderecoDoCep> = {};

        CAMPOS_CEP.forEach((campo) => {
          if (endereco[campo] && !camposEditados.current.has(campo)) {
            dados[campo] = endereco[campo];
          }
        });

        preencherRef.current(dados);
        setStatus("encontrado");
      })
      .catch(() => {
        if (!montado.current || busca !== buscaAtual.current) {
          return;
        }

        ultimoCep.current = null;
        setStatus("erro");
      });
  }, []);

  const limpar = useCallback(() => {
    buscaAtual.current += 1;
    ultimoCep.current = null;
    ultimoCepCompleto.current = null;
    camposEditados.current.clear();
    setStatus("ocioso");
  }, []);

  return {
    status,
    mensagem: MENSAGENS[status],
    erro: status === "nao_encontrado" || status === "erro",
    aoDigitarCep,
    aoEditarCampo,
    limpar,
  };
}
