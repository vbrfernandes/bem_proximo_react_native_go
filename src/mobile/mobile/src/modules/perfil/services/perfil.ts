/**
 * Serviço de perfil — versão MOCK (RF03-T02).
 *
 * Usa os contratos de `types/api.ts` e os mocks de `mocks/usuarios.ts` (BASE-T04).
 * Na integração (RF03-T03), trocar o corpo de `obterPerfil` e `atualizarPerfil`
 * pelas chamadas à API Go (GET e PATCH do perfil), mantendo as assinaturas.
 */

import { erroPatchVazioMock, perfilCnpjMock, perfilCpfMock, perfilInstituicaoMock } from '@/mocks/usuarios';
import type { ApiError, PerfilUsuario } from '@/types/api';

import type { AtualizarPerfilRequest } from '../utils/perfil';

const ATRASO_MS = 800;

/** Erro no formato padrão da API (`ApiError`). */
export class PerfilServiceError extends Error {
  readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.error.message);
    this.name = 'PerfilServiceError';
    this.apiError = apiError;
  }
}

export type PerfilMock = 'cpf' | 'cnpj' | 'instituicao';

/** Opções para testar os estados da tela em desenvolvimento. */
export const simulacao = {
  perfil: 'cpf' as PerfilMock,
  falharCarregamento: false,
  falharSalvamento: false,
};

// "Banco" em memória: as edições ficam salvas enquanto o app estiver aberto.
const perfis: Record<PerfilMock, PerfilUsuario> = {
  cpf: structuredClone(perfilCpfMock),
  cnpj: structuredClone(perfilCnpjMock),
  instituicao: structuredClone(perfilInstituicaoMock),
};

function aguardar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function obterPerfil(): Promise<PerfilUsuario> {
  await aguardar(ATRASO_MS);

  if (simulacao.falharCarregamento) {
    throw new PerfilServiceError({
      error: { code: 'INTERNAL_ERROR', message: 'Não foi possível carregar seu perfil.' },
    });
  }

  return structuredClone(perfis[simulacao.perfil]);
}

export async function atualizarPerfil(dados: AtualizarPerfilRequest): Promise<PerfilUsuario> {
  await aguardar(ATRASO_MS);

  if (Object.keys(dados).length === 0) {
    throw new PerfilServiceError(erroPatchVazioMock);
  }

  if (simulacao.falharSalvamento) {
    throw new PerfilServiceError({
      error: { code: 'INTERNAL_ERROR', message: 'Não foi possível salvar as alterações.' },
    });
  }

  const perfil = structuredClone(perfis[simulacao.perfil]);

  if ('telefone' in dados && dados.telefone !== undefined) perfil.telefone = dados.telefone;

  if (perfil.tipo_conta === 'CPF') {
    if ('nome_completo' in dados && dados.nome_completo) {
      perfil.dados_cpf.nome_completo = dados.nome_completo;
    }
  } else {
    if ('razao_social' in dados && dados.razao_social) perfil.dados_cnpj.razao_social = dados.razao_social;
    if ('nome_fantasia' in dados && dados.nome_fantasia) perfil.dados_cnpj.nome_fantasia = dados.nome_fantasia;
    if ('instituicao' in dados && dados.instituicao) perfil.instituicao = dados.instituicao;
  }

  perfil.atualizado_em = new Date().toISOString();
  perfis[simulacao.perfil] = perfil;

  return structuredClone(perfil);
}
