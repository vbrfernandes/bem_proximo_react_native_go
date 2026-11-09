
/**
 * RF03-T03 — Integração do perfil com a API Go.
 *
 * O Supabase Auth gerencia a sessão.
 * A API Go consulta e atualiza os dados do perfil.
 *
 * GET   /usuarios/me
 * PATCH /usuarios/me
 */

import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import type { PerfilUsuario } from '@/types/api';

import type { AtualizarPerfilRequest } from '../utils/perfil';

import {
  consultarPerfilHttp,
  salvarPerfilHttp,
  PerfilServiceError,
} from './perfilHttp';

// Mantém a exportação utilizada pela tela existente.
export { PerfilServiceError } from './perfilHttp';

/**
 * Recupera o token de acesso da sessão atual.
 * Não cria sessões fictícias e não armazena credenciais.
 */
async function obterTokenAcesso(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new PerfilServiceError({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Não foi possível recuperar sua sessão. Entre novamente.',
      },
    });
  }

  const token = data.session?.access_token;

  if (!token) {
    throw new PerfilServiceError({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Faça login para acessar seu perfil.',
      },
    });
  }

  return token;
}

/**
 * Consulta o perfil do usuário autenticado.
 * O backend identifica o usuário pelo token.
 */
export async function obterPerfil(): Promise<PerfilUsuario> {
  const token = await obterTokenAcesso();

  return consultarPerfilHttp(token);
}

/**
 * Envia exclusivamente os campos editáveis do perfil.
 * As validações e a persistência são feitas pela API Go.
 */
export async function atualizarPerfil(
  dados: AtualizarPerfilRequest,
): Promise<PerfilUsuario> {
  const token = await obterTokenAcesso();

  return salvarPerfilHttp(token, dados);
}
