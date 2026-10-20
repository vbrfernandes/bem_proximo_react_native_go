import type {
  ApiError,
  AtualizarPerfilCnpjRequest,
  AtualizarPerfilCpfRequest,
  CriarPerfilCnpjRequest,
  CriarPerfilCpfRequest,
  PerfilCnpj,
  PerfilCpf,
} from '../types/api';

/**
 * Requests de criação de perfil
 */

export const criarPerfilCpfMock: CriarPerfilCpfRequest = {
  tipo_conta: 'CPF',
  nome_completo: 'Ana Costa',
  cpf: '52998224725',
  telefone: '+5531999998888',
};

export const criarPerfilCnpjMock: CriarPerfilCnpjRequest = {
  tipo_conta: 'CNPJ',
  razao_social: 'Exemplo Comércio Ltda',
  nome_fantasia: 'Exemplo Comércio',
  cnpj: '11222333000181',
  telefone: null,
};

export const criarPerfilInstituicaoMock: CriarPerfilCnpjRequest = {
  tipo_conta: 'CNPJ',
  razao_social: 'Associação Exemplo',
  nome_fantasia: 'Rede Exemplo',
  cnpj: '11444777000161',
  telefone: '+553133332222',
  instituicao: {
    tipo_instituicao: 'ONG',
  },
};

/**
 * Perfis retornados pela API
 */

export const perfilCpfMock: PerfilCpf = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  email: 'ana@example.org',
  telefone: '+5531999998888',
  status: 'ATIVA',
  criado_em: '2026-10-20T22:30:00Z',
  atualizado_em: '2026-10-20T22:30:00Z',
  excluido_em: null,
  tipo_conta: 'CPF',
  dados_cpf: {
    nome_completo: 'Ana Costa',
    cpf: '52998224725',
  },
  dados_cnpj: null,
  instituicao: null,
};

export const perfilCnpjMock: PerfilCnpj = {
  id: '550e8400-e29b-41d4-a716-446655440002',
  email: 'contato@exemplo.org',
  telefone: null,
  status: 'ATIVA',
  criado_em: '2026-10-20T22:35:00Z',
  atualizado_em: '2026-10-20T22:35:00Z',
  excluido_em: null,
  tipo_conta: 'CNPJ',
  dados_cpf: null,
  dados_cnpj: {
    razao_social: 'Exemplo Comércio Ltda',
    nome_fantasia: 'Exemplo Comércio',
    cnpj: '11222333000181',
  },
  instituicao: null,
};

export const perfilInstituicaoMock: PerfilCnpj = {
  id: '550e8400-e29b-41d4-a716-446655440003',
  email: 'contato@redeexemplo.org',
  telefone: '+553133332222',
  status: 'ATIVA',
  criado_em: '2026-10-20T22:40:00Z',
  atualizado_em: '2026-10-20T22:40:00Z',
  excluido_em: null,
  tipo_conta: 'CNPJ',
  dados_cpf: null,
  dados_cnpj: {
    razao_social: 'Associação Exemplo',
    nome_fantasia: 'Rede Exemplo',
    cnpj: '11444777000161',
  },
  instituicao: {
    tipo_instituicao: 'ONG',
  },
};

/**
 * Requests de atualização de perfil
 */

export const atualizarPerfilCpfMock: AtualizarPerfilCpfRequest = {
  nome_completo: 'Ana Maria Costa',
  telefone: null,
};

export const atualizarPerfilCnpjMock: AtualizarPerfilCnpjRequest = {
  nome_fantasia: 'Exemplo Comércio Atualizado',
};

export const atualizarInstituicaoMock: AtualizarPerfilCnpjRequest = {
  instituicao: {
    tipo_instituicao: 'ONG',
  },
};

/**
 * Erros padronizados da API
 */

export const erroValidacaoMock: ApiError = {
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Dados inválidos.',
    fields: {
      cpf: 'CPF deve conter 11 dígitos.',
    },
  },
};

export const erroNaoAutenticadoMock: ApiError = {
  error: {
    code: 'UNAUTHENTICATED',
    message: 'Sessão ausente ou inválida.',
  },
};

export const erroDocumentoExistenteMock: ApiError = {
  error: {
    code: 'DOCUMENT_ALREADY_EXISTS',
    message: 'Documento já cadastrado.',
  },
};

export const erroPerfilExistenteMock: ApiError = {
  error: {
    code: 'PROFILE_ALREADY_EXISTS',
    message: 'Perfil já cadastrado.',
  },
};