/*
 * Preenchimento automático do endereço pelo CEP (#227).
 * Consulta o ViaCEP e, se ele falhar ou não achar, a BrasilAPI. Só o CEP sai
 * do aparelho: nenhum dado da pessoa é enviado a esses serviços.
 */

const TEMPO_LIMITE_MS = 6_000;

/** Campos que o CEP consegue preencher. Número e complemento ficam com a pessoa. */
export type EnderecoDoCep = {
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
};

type Consulta = { tipo: 'encontrado'; endereco: EnderecoDoCep } | { tipo: 'nao_encontrado' };

async function buscarJson(url: string): Promise<{ status: number; corpo: unknown }> {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(url, {
      signal: controle.signal,
      headers: { Accept: 'application/json' },
    });
    let corpo: unknown = null;
    try {
      corpo = await resposta.json();
    } catch {
      // Corpo sem JSON: fica só com o status.
    }
    return { status: resposta.status, corpo };
  } finally {
    clearTimeout(timer);
  }
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

async function consultarViaCep(cep: string): Promise<Consulta> {
  const { status, corpo } = await buscarJson(`https://viacep.com.br/ws/${cep}/json/`);
  const dados = (corpo ?? {}) as Record<string, unknown>;
  // CEP com formato válido mas inexistente: 200 com { "erro": true }.
  if (status === 200 && (dados.erro === true || dados.erro === 'true')) {
    return { tipo: 'nao_encontrado' };
  }
  if (status !== 200) throw new Error(`ViaCEP respondeu ${status}`);
  return {
    tipo: 'encontrado',
    endereco: {
      logradouro: texto(dados.logradouro),
      bairro: texto(dados.bairro),
      cidade: texto(dados.localidade),
      estado: texto(dados.uf).toUpperCase(),
    },
  };
}

async function consultarBrasilApi(cep: string): Promise<Consulta> {
  const { status, corpo } = await buscarJson(`https://brasilapi.com.br/api/cep/v1/${cep}`);
  if (status === 404) return { tipo: 'nao_encontrado' };
  if (status !== 200) throw new Error(`BrasilAPI respondeu ${status}`);
  const dados = (corpo ?? {}) as Record<string, unknown>;
  return {
    tipo: 'encontrado',
    endereco: {
      logradouro: texto(dados.street),
      bairro: texto(dados.neighborhood),
      cidade: texto(dados.city),
      estado: texto(dados.state).toUpperCase(),
    },
  };
}

/**
 * Devolve o endereço do CEP (8 dígitos, sem máscara), ou null se nenhum dos
 * serviços conhece o CEP. Lança erro só quando não foi possível consultar.
 */
export async function buscarEnderecoPorCep(cep: string): Promise<EnderecoDoCep | null> {
  let falhou = false;

  for (const consultar of [consultarViaCep, consultarBrasilApi]) {
    try {
      const resultado = await consultar(cep);
      if (resultado.tipo === 'encontrado' && resultado.endereco.cidade) {
        return resultado.endereco;
      }
    } catch {
      falhou = true;
    }
  }

  if (falhou) throw new Error('Não foi possível consultar o CEP.');
  return null;
}
