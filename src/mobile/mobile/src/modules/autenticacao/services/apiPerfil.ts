import { ErroConfiguracaoApi, montarUrlApi } from '@/config/api';
import type {
  CategoriaPublicacao,
  EnderecoInicial,
  EnderecoUsuario,
  NovaPublicacaoApi,
  PublicacaoApi,
} from '@/types/api';
import { tratarNaoAutorizado } from './controleAcesso';

export type ErroApi = {
  tipo: 'conexao' | 'api' | 'configuracao';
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

export async function requisitar<T>(
  caminho: string,
  init: RequestInit & { token: string },
): Promise<ResultadoApi<T>> {
  const { token, ...opcoes } = init;
  let url: string;

  try {
    url = montarUrlApi(caminho);
  } catch (erro) {
    if (erro instanceof ErroConfiguracaoApi) {
      return {
        ok: false,
        erro: { tipo: 'configuracao' },
      };
    }

    throw erro;
  }

  let resposta: Response;
  try {
    resposta = await fetch(url, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        ...opcoes.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Falha de rede: nenhuma resposta do servidor. Não expõe o endereço da API.
    return { ok: false, erro: { tipo: 'conexao' } };
  }

  if (opcoes.signal?.aborted) return { ok: false, erro: { tipo: 'conexao' } };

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

/* ---------- Endereços do usuário (#227, docs/15 seção 6.6) ---------- */

const ROTA_ENDERECOS = '/usuarios/me/enderecos';

// GET /usuarios/me/enderecos: principal primeiro.
export function listarEnderecosApi(token: string) {
  return requisitar<{ enderecos: EnderecoUsuario[] }>(ROTA_ENDERECOS, { token, method: 'GET' });
}

// POST /usuarios/me/enderecos: cria um endereço (não principal).
export function criarEnderecoApi(token: string, endereco: EnderecoInicial) {
  return requisitar<EnderecoUsuario>(ROTA_ENDERECOS, {
    token,
    method: 'POST',
    body: JSON.stringify(endereco),
  });
}

// PATCH /usuarios/me/enderecos/{id}: complemento null remove o complemento.
export function atualizarEnderecoApi(
  token: string,
  id: string,
  endereco: Omit<EnderecoInicial, 'complemento'> & { complemento: string | null },
) {
  return requisitar<EnderecoUsuario>(`${ROTA_ENDERECOS}/${encodeURIComponent(id)}`, {
    token,
    method: 'PATCH',
    body: JSON.stringify(endereco),
  });
}

// PUT /usuarios/me/enderecos/{id}/principal: torna o endereço o principal.
export function definirEnderecoPrincipalApi(token: string, id: string) {
  return requisitar<EnderecoUsuario>(`${ROTA_ENDERECOS}/${encodeURIComponent(id)}/principal`, {
    token,
    method: 'PUT',
  });
}

/* ---------- Publicações (#222, docs/15 seção 6.7) ---------- */

export function listarCategoriasApi(token: string, signal?: AbortSignal) {
  return requisitar<{ categorias: CategoriaPublicacao[] }>('/categorias', { token, method: 'GET', signal });
}

export function criarPublicacaoApi(token: string, corpo: NovaPublicacaoApi) {
  return requisitar<PublicacaoApi>('/publicacoes', {
    token,
    method: 'POST',
    body: JSON.stringify(corpo),
  });
}
