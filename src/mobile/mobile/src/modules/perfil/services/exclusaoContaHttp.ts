
/**
 * Serviço HTTP de exclusão de conta.
 *
 * Envia exclusivamente o token de autenticação
 * recente ao backend Go.
 *
 * Nunca envia a senha nem a chave administrativa.
 */

export class ExclusaoContaHttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: string,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ExclusaoContaHttpError';
  }
}

export async function excluirContaHttp(
  token: string,
): Promise<void> {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, '');

  if (!baseUrl) {
    throw new ExclusaoContaHttpError(
      0,
      'API_NOT_CONFIGURED',
      'Endereço da API não configurado.',
    );
  }

  if (!token.trim()) {
    throw new ExclusaoContaHttpError(
      401,
      'UNAUTHENTICATED',
      'Confirme sua identidade novamente.',
    );
  }

  let resposta: Response;

  try {
    resposta = await fetch(`${baseUrl}/usuarios/me`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
  } catch {
    throw new ExclusaoContaHttpError(
      0,
      'CONNECTION_ERROR',
      'Não foi possível conectar ao servidor.',
    );
  }

  // Exclusão concluída pelo backend.
  if (resposta.status === 204) {
    return;
  }

  const corpo = await resposta.json().catch(() => null) as {
    error?: {
      code?: string;
      message?: string;
    };
  } | null;

  const codigo = corpo?.error?.code ?? 'UNKNOWN_ERROR';

  let mensagem = 'Não foi possível excluir sua conta.';

  switch (resposta.status) {
    case 401:
      mensagem = 'Sua sessão expirou. Entre novamente.';
      break;

    case 403:
      mensagem = codigo === 'RECENT_AUTH_REQUIRED'
        ? 'Confirme sua senha novamente.'
        : 'A exclusão não foi autorizada.';
      break;

    case 404:
      mensagem = codigo === 'PROFILE_NOT_FOUND'
        ? 'Perfil não encontrado.'
        : 'A exclusão está indisponível neste ambiente.';
      break;

    case 503:
      mensagem = 'Serviço temporariamente indisponível.';
      break;
  }

  throw new ExclusaoContaHttpError(
    resposta.status,
    codigo,
    mensagem,
  );
}
