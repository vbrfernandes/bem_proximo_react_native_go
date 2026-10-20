export type TipoConta = 'CPF' | 'CNPJ';

export type StatusConta =
  | 'ATIVA'
  | 'EXCLUSAO_SOLICITADA'
  | 'EXCLUIDA';

export type TipoInstituicao =
  | 'RELIGIOSA'
  | 'GOVERNAMENTAL'
  | 'BANCO_DE_ALIMENTOS'
  | 'EMPRESARIAL'
  | 'ONG'
  | 'OUTRAS';

export interface DadosCpf {
  nome_completo: string;
  cpf: string;
}

export interface DadosCnpj {
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
}

export interface Instituicao {
  tipo_instituicao: TipoInstituicao;
}

interface PerfilBase {
  id: string;
  email: string;
  telefone: string | null;
  status: StatusConta;
  criado_em: string;
  atualizado_em: string;
  excluido_em: string | null;
}

export interface PerfilCpf extends PerfilBase {
  tipo_conta: 'CPF';
  dados_cpf: DadosCpf;
  dados_cnpj: null;
  instituicao: null;
}

export interface PerfilCnpj extends PerfilBase {
  tipo_conta: 'CNPJ';
  dados_cpf: null;
  dados_cnpj: DadosCnpj;
  instituicao: Instituicao | null;
}

export type PerfilUsuario = PerfilCpf | PerfilCnpj;

export interface CriarPerfilCpfRequest {
  tipo_conta: 'CPF';
  nome_completo: string;
  cpf: string;
  telefone?: string | null;
}

export interface CriarPerfilCnpjRequest {
  tipo_conta: 'CNPJ';
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  telefone?: string | null;
  instituicao?: Instituicao;
}

export type CriarPerfilRequest =
  | CriarPerfilCpfRequest
  | CriarPerfilCnpjRequest;

export interface AtualizarPerfilCpfRequest {
  nome_completo?: string;
  telefone?: string | null;
}

export interface AtualizarPerfilCnpjRequest {
  razao_social?: string;
  nome_fantasia?: string;
  telefone?: string | null;
  instituicao?: Instituicao;
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'PROFILE_NOT_FOUND'
  | 'PROFILE_ALREADY_EXISTS'
  | 'DOCUMENT_ALREADY_EXISTS'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_ERROR';

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}