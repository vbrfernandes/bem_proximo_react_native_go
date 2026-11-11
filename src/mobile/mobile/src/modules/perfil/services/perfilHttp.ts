
import type { ApiError, PerfilUsuario } from '@/types/api';
import type { AtualizarPerfilRequest } from '../utils/perfil';

/** Erro padronizado das operações de perfil. */
export class PerfilServiceError extends Error {
  readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.error.message);
    this.name = 'PerfilServiceError';
    this.apiError = apiError;
  }
}

type Metodo = 'GET' | 'PATCH';

function criarErro(code: ApiError['error']['code'], message: string) {
  return new PerfilServiceError({
    error: { code, message },
  });
}

function normalizarErro(corpo: unknown, status: number): ApiError {
  if (corpo && typeof corpo === 'object' && 'error' in corpo) {
    const erro = corpo.error;

    if (
      erro &&
      typeof erro === 'object' &&
      'code' in erro &&
      'message' in erro &&
      typeof erro.code === 'string' &&
      typeof erro.message === 'string'
    ) {
      const campos: Record<string, string> = {};

      if ('fields' in erro && erro.fields &&
          typeof erro.fields === 'object') {
        for (const [chave, valor] of Object.entries(erro.fields)) {
          if (typeof valor !== 'string') continue;

          const campo = chave === 'instituicao.nome_responsavel'
            ? 'nome_responsavel'
            : chave;

          campos[campo] = valor;
        }
      }

      return {
        error: {
          code: erro.code as ApiError['error']['code'],
          message: erro.message,
          ...(Object.keys(campos).length ? { fields: campos } : {}),
        },
      };
    }
  }

  return {
    error: {
      code: status === 401 ? 'UNAUTHENTICATED'
        : status === 403 ? 'FORBIDDEN'
        : 'INTERNAL_ERROR',
      message: status === 401
        ? 'Sua sessão é inválida ou expirou.'
        : 'Não foi possível concluir a operação.',
    },
  };
}

function ehPerfilUsuario(valor: unknown): valor is PerfilUsuario {
  if (!valor || typeof valor !== 'object') return false;

  const perfil = valor as Partial<PerfilUsuario>;

  return typeof perfil.id === 'string' &&
    (perfil.tipo_conta === 'CPF'
      ? !!perfil.dados_cpf
      : perfil.tipo_conta === 'CNPJ' && !!perfil.dados_cnpj);
}

async function requisitarPerfil(
  metodo: Metodo,
  token: string,
  dados?: AtualizarPerfilRequest,
): Promise<PerfilUsuario> {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL?.trim()
    .replace(/\/+$/, '');

  if (!baseUrl) {
    throw criarErro('INTERNAL_ERROR', 'Endereço da API não configurado.');
  }

  if (!token.trim()) {
    throw criarErro('UNAUTHENTICATED', 'Faça login para acessar seu perfil.');
  }

  if (metodo === 'PATCH' && (!dados || Object.keys(dados).length === 0)) {
    throw criarErro('VALIDATION_ERROR', 'Nenhum campo foi alterado.');
  }

  let resposta: Response;

  try {
    resposta = await fetch(`${baseUrl}/usuarios/me`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(metodo === 'PATCH'
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      ...(metodo === 'PATCH' ? { body: JSON.stringify(dados) } : {}),
    });
  } catch {
    throw criarErro(
      'INTERNAL_ERROR',
      'Não foi possível conectar ao servidor. Verifique sua conexão.',
    );
  }

  const corpo: unknown = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new PerfilServiceError(normalizarErro(corpo, resposta.status));
  }

  if (!ehPerfilUsuario(corpo)) {
    throw criarErro('INTERNAL_ERROR', 'Resposta inválida do servidor.');
  }

  return corpo;
}

export function consultarPerfilHttp(token: string): Promise<PerfilUsuario> {
  return requisitarPerfil('GET', token);
}

export function salvarPerfilHttp(
  token: string,
  dados: AtualizarPerfilRequest,
): Promise<PerfilUsuario> {
  return requisitarPerfil('PATCH', token, dados);
}
