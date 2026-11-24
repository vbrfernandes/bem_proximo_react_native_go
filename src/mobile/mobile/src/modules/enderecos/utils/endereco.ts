import { ENDERECO_VAZIO } from '@/modules/autenticacao/utils/enderecoCampos';
import {
  somenteNumeros,
  validarCEP,
  validarTexto,
  validarUF,
  type EnderecoFormulario,
} from '@/modules/autenticacao/utils/validacoes';
import type { EnderecoInicial, EnderecoUsuario } from '@/types/api';

export type ErrosEndereco = Partial<Record<keyof EnderecoFormulario, string>>;

/** Máscara 00000-000 enquanto a pessoa digita. */
export function formatarCEP(valor: string): string {
  const numeros = somenteNumeros(valor).slice(0, 8);
  return numeros.length > 5 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : numeros;
}

/**
 * Valida todos os campos de uma vez, para marcar cada campo com erro.
 * Usa as mesmas regras do cadastro (docs/15, seção 3).
 */
export function validarCamposEndereco(endereco: EnderecoFormulario): ErrosEndereco {
  const erros: ErrosEndereco = {};

  if (!validarCEP(endereco.cep)) erros.cep = 'Informe um CEP com 8 dígitos.';
  if (!validarTexto(endereco.logradouro, 200)) erros.logradouro = 'Informe o logradouro.';
  if (!validarTexto(endereco.numero, 20)) erros.numero = 'Informe o número.';
  if (endereco.complemento.trim().length > 100) {
    erros.complemento = 'O complemento deve ter até 100 caracteres.';
  }
  if (!validarTexto(endereco.bairro, 100)) erros.bairro = 'Informe o bairro.';
  if (!validarTexto(endereco.cidade, 100)) erros.cidade = 'Informe a cidade.';
  if (!validarUF(endereco.estado.trim().toUpperCase())) {
    erros.estado = 'Informe a UF com 2 letras (ex.: MG).';
  }

  return erros;
}

/** Converte o formulário para o formato da API: sem máscara e sem complemento vazio. */
export function formularioParaEndereco(formulario: EnderecoFormulario): EnderecoInicial {
  const complemento = formulario.complemento.trim();

  return {
    cep: somenteNumeros(formulario.cep),
    logradouro: formulario.logradouro.trim(),
    numero: formulario.numero.trim(),
    bairro: formulario.bairro.trim(),
    cidade: formulario.cidade.trim(),
    estado: formulario.estado.trim().toUpperCase(),
    ...(complemento ? { complemento } : {}),
  };
}

export function enderecoParaFormulario(endereco?: EnderecoUsuario): EnderecoFormulario {
  if (!endereco) return ENDERECO_VAZIO;

  return {
    cep: formatarCEP(endereco.cep),
    logradouro: endereco.logradouro,
    numero: endereco.numero,
    complemento: endereco.complemento ?? '',
    bairro: endereco.bairro,
    cidade: endereco.cidade,
    estado: endereco.estado,
  };
}

/** "Rua dos Timbiras, 120 - Apto 202" */
export function linhaRua(endereco: EnderecoInicial): string {
  // Endereços antigos podem ter só bairro, cidade e UF.
  if (!endereco.logradouro) return 'Rua não informada';
  const base = endereco.numero ? `${endereco.logradouro}, ${endereco.numero}` : endereco.logradouro;
  return endereco.complemento ? `${base} - ${endereco.complemento}` : base;
}

/** "Funcionários, Belo Horizonte - MG" */
export function linhaCidade(endereco: EnderecoInicial): string {
  return `${endereco.bairro}, ${endereco.cidade} - ${endereco.estado}`;
}

/** "CEP 30140-071" */
export function linhaCep(endereco: EnderecoInicial): string {
  return endereco.cep ? `CEP ${formatarCEP(endereco.cep)}` : 'CEP não informado';
}
