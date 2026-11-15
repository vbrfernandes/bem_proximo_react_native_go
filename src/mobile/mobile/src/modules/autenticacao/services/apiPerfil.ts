import { tratarNaoAutorizado } from './controleAcesso';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export type ErroApi = {
  tipo: 'conexao' | 'api';
  status?: number;
  codigo?: string;
  campos?: Record<string, string>;
};

export type ResultadoApi<T> =
  | { ok: true; dados: T }
  | { ok: false; erro: ErroApi };

type CorpoErro = {
  error?: { code?: string; fields?: Record<string, string> };
};

async function requisitar<T>(
  caminho: string,
  init: RequestInit & { token: string },
): Promise<ResultadoApi<T>> {
  const { token, ...opcoes } = init;

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Falha de rede: nenhuma resposta do servidor. Não expõe o endereço da API.
    return { ok: false, erro: { tipo: 'conexao' } };
  }

  if (resposta.status === 401) {
    // Backend rejeitou o token: encerra a sessão para bloquear rotas privadas.
    await tratarNaoAutorizado(token);
  }

  if (resposta.ok) {
    // 204 No Content não tem corpo para ler.
    if (resposta.status === 204) {
      return { ok: true, dados: undefined as T };
    }
    return { ok: true, dados: (await resposta.json()) as T };
  }

  let corpo: CorpoErro = {};
  try {
    corpo = (await resposta.json()) as CorpoErro;
  } catch {
    // Corpo sem JSON: fica apenas com o status.
  }

  return {
    ok: false,
    erro: {
      tipo: 'api',
      status: resposta.status,
      codigo: corpo.error?.code,
      campos: corpo.error?.fields,
    },
  };
}

// POST /usuarios/perfil (docs/15, seção 6.1).
export function criarPerfil(token: string, corpo: object) {
  return requisitar<unknown>('/usuarios/perfil', {
    token,
    method: 'POST',
    body: JSON.stringify(corpo),
  });
}

// GET /usuarios/me (docs/15, seção 6.2): usado para confirmar um perfil já existente.
export function consultarMeuPerfil(token: string) {
  return requisitar<unknown>('/usuarios/me', { token, method: 'GET' });
}

// DELETE /usuarios/me/identidade-pendente (#214): apaga a conta do Supabase Auth
// que ainda não tem perfil. A API recusa (409) se o perfil já existir.
export function descartarIdentidadePendente(token: string) {
  return requisitar<void>('/usuarios/me/identidade-pendente', {
    token,
    method: 'DELETE',
  });
}
