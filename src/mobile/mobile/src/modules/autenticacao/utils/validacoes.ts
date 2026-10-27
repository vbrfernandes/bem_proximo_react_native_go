// CPF
export function somenteNumeros(valor: string): string {
  return valor.replace(/\D/g, '');
}

export function normalizarCPF(valor: string): string {
  return somenteNumeros(valor).slice(0, 11);
}

export function formatarCPF(valor: string): string {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (numeros.length <= 3) {
    return numeros;
  }

  if (numeros.length <= 6) {
    return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
  }

  if (numeros.length <= 9) {
    return (
      `${numeros.slice(0, 3)}.` +
      `${numeros.slice(3, 6)}.` +
      `${numeros.slice(6)}`
    );
  }

  return (
    `${numeros.slice(0, 3)}.` +
    `${numeros.slice(3, 6)}.` +
    `${numeros.slice(6, 9)}-` +
    `${numeros.slice(9)}`
  );
}

export function validarCPF(valor: string): boolean {
  const cpf = somenteNumeros(valor);

  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  for (let posicao = 9; posicao <= 10; posicao++) {
    let soma = 0;

    for (let i = 0; i < posicao; i++) {
      soma += Number(cpf[i]) * (posicao + 1 - i);
    }

    const resto = (soma * 10) % 11;
    const digito = resto === 10 ? 0 : resto;

    if (digito !== Number(cpf[posicao])) {
      return false;
    }
  }

  return true;
}

export function formatarTelefone(valor: string): string {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (!numeros) return '';

  if (numeros.length <= 2) {
    return `(${numeros}`;
  }

  if (numeros.length <= 6) {
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  }

  const separador = numeros.length === 11 ? 7 : 6;

  return (
    `(${numeros.slice(0, 2)}) ` +
    `${numeros.slice(2, separador)}-` +
    `${numeros.slice(separador)}`
  );
}

export function validarTelefone(valor: string): boolean {
  const numeros = somenteNumeros(valor);
  return numeros.length === 10 || numeros.length === 11;
}

export function validarEmail(valor: string): boolean {
  const email = valor.trim();

  return (
    email.length <= LIMITES.email &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

// Limites conforme docs/15-Contratos da API.md (seção 3).
export const LIMITES = {
  nomeCompleto: 150,
  email: 320,
  telefone: 20,
  razaoSocial: 200,
  nomeFantasia: 200,
  logradouro: 200,
  numero: 20,
  bairro: 100,
  cidade: 100,
  complemento: 100,
} as const;

export function validarNomeCompleto(valor: string): boolean {
  const nome = valor.trim();
  const partes = nome.split(/\s+/);

  return (
    partes.length >= 2 &&
    partes.every((parte) => parte.length > 0) &&
    nome.length <= LIMITES.nomeCompleto
  );
}

// Texto obrigatório: não pode ser vazio após o trim e respeita o limite.
export function validarTexto(valor: string, maximo: number): boolean {
  const texto = valor.trim();

  return texto.length > 0 && texto.length <= maximo;
}

export function validarCEP(valor: string): boolean {
  return somenteNumeros(valor).length === 8;
}

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function validarUF(valor: string): boolean {
  return UFS.includes(valor);
}

export type EnderecoParaValidar = {
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  complemento?: string;
};

export type ErrosEndereco = Partial<
  Record<keyof EnderecoParaValidar, string>
>;

// Valida o endereço inicial inteiro, como exige o contrato (endereco obrigatório).
export function validarEndereco(
  endereco: EnderecoParaValidar,
): ErrosEndereco {
  const erros: ErrosEndereco = {};

  if (!validarCEP(endereco.cep)) {
    erros.cep = 'Informe um CEP com 8 dígitos.';
  }

  if (!validarTexto(endereco.logradouro, LIMITES.logradouro)) {
    erros.logradouro = 'Informe o logradouro.';
  }

  if (!validarTexto(endereco.numero, LIMITES.numero)) {
    erros.numero = 'Informe o número.';
  }

  if (!validarTexto(endereco.bairro, LIMITES.bairro)) {
    erros.bairro = 'Informe o bairro.';
  }

  if (!validarTexto(endereco.cidade, LIMITES.cidade)) {
    erros.cidade = 'Informe a cidade.';
  }

  if (!validarUF(endereco.estado)) {
    erros.estado = 'Informe a UF com 2 letras maiúsculas.';
  }

  if (
    endereco.complemento !== undefined &&
    endereco.complemento.trim().length > LIMITES.complemento
  ) {
    erros.complemento = 'O complemento deve ter até 100 caracteres.';
  }

  return erros;
}

export const MENSAGEM_SENHA_INVALIDA =
  'A senha deve ter pelo menos 8 caracteres, com letra maiúscula, letra minúscula e número.';

// Mesma regra configurada no Supabase Auth (RF02-T01).
export function validarSenha(valor: string): boolean {
  return (
    valor.length >= 8 &&
    /[a-z]/.test(valor) &&
    /[A-Z]/.test(valor) &&
    /\d/.test(valor)
  );
}


// CNPJ

export function normalizarCNPJ(valor: string): string {
  return valor
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
}

export function formatarCNPJ(valor: string): string {
  const cnpj = normalizarCNPJ(valor).slice(0, 14);

  return (
    cnpj.slice(0, 2) +
    (cnpj.length > 2 ? `.${cnpj.slice(2, 5)}` : '') +
    (cnpj.length > 5 ? `.${cnpj.slice(5, 8)}` : '') +
    (cnpj.length > 8 ? `/${cnpj.slice(8, 12)}` : '') +
    (cnpj.length > 12 ? `-${cnpj.slice(12, 14)}` : '')
  );
}

export function validarCNPJ(valor: string): boolean {
  const cnpj = normalizarCNPJ(valor);

  if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) {
    return false;
  }

  // Rejeita sequências numéricas repetidas.
  if (/^(\d)\1{13}$/.test(cnpj)) {
    return false;
  }

  const pesosPrimeiro = [
    5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2,
  ];

  const pesosSegundo = [
    6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2,
  ];

  function calcularDigito(
    caracteres: string,
    pesos: number[],
  ): number {
    const soma = caracteres
      .split('')
      .reduce((total, caractere, indice) => {
        const valorASCII = caractere.charCodeAt(0) - 48;
        return total + valorASCII * pesos[indice];
      }, 0);

    const resto = soma % 11;

    return resto < 2 ? 0 : 11 - resto;
  }

  const primeiro = calcularDigito(
    cnpj.slice(0, 12),
    pesosPrimeiro,
  );

  const segundo = calcularDigito(
    cnpj.slice(0, 12) + primeiro,
    pesosSegundo,
  );

  return cnpj.slice(12) === `${primeiro}${segundo}`;
}
