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

// CEP com exatamente 8 dígitos, sem máscara (docs/15, seção 3).
export function validarCEP(valor: string): boolean {
  return somenteNumeros(valor).length === 8;
}

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

// UF com 2 letras maiúsculas de uma unidade federativa.
export function validarUF(valor: string): boolean {
  return UFS.includes(valor);
}

export type EnderecoFormulario = {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
};

// Primeira mensagem de erro do endereço, ou null quando válido (docs/15, seção 3).
export function validarEnderecoFormulario(
  endereco: EnderecoFormulario,
): string | null {
  if (!validarCEP(endereco.cep)) {
    return 'Informe um CEP com 8 dígitos.';
  }
  if (!validarTexto(endereco.logradouro, 200)) {
    return 'Informe o logradouro, com até 200 caracteres.';
  }
  if (!validarTexto(endereco.numero, 20)) {
    return 'Informe o número, com até 20 caracteres.';
  }
  if (!validarTexto(endereco.bairro, 100)) {
    return 'Informe o bairro, com até 100 caracteres.';
  }
  if (!validarTexto(endereco.cidade, 100)) {
    return 'Informe a cidade, com até 100 caracteres.';
  }
  if (!validarUF(endereco.estado.trim().toUpperCase())) {
    return 'Informe a UF com 2 letras.';
  }
  if (endereco.complemento.trim().length > 100) {
    return 'O complemento deve ter até 100 caracteres.';
  }
  return null;
}

export const MENSAGEM_SENHA_INVALIDA =
  'A senha deve ter pelo menos 8 caracteres, com letra maiúscula, letra minúscula e número.';

// Mesma regra configurada no Supabase Auth (RF02-T01).
// Os indicadores de recuperação e os demais formulários usam a mesma política.
export function requisitosSenha(valor: string) {
  return [
    { texto: 'Pelo menos 8 caracteres', cumprido: valor.length >= 8 },
    { texto: 'Letra maiúscula e minúscula', cumprido: /[a-z]/.test(valor) && /[A-Z]/.test(valor) },
    { texto: 'Pelo menos um número', cumprido: /\d/.test(valor) },
  ];
}

export function validarSenha(valor: string): boolean {
  return requisitosSenha(valor).every((requisito) => requisito.cumprido);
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
