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
  /** 14 caracteres normalizados; 12 primeiros alfanuméricos e 2 dígitos verificadores. */
  cnpj: string;
}

export interface Instituicao {
  tipo_instituicao: TipoInstituicao;
  /** Nome completo do responsável pela instituição (até 150 caracteres). */
  nome_responsavel: string;
}

/** Classificações oferecidas pelas opções atuais da interface. */
export type TipoInstituicaoOrganizacao = Extract<
  TipoInstituicao,
  'EMPRESARIAL' | 'ONG' | 'RELIGIOSA'
>;

export interface InstituicaoOrganizacao extends Instituicao {
  tipo_instituicao: TipoInstituicaoOrganizacao;
}

/** Endereço inicial; complemento ausente significa não informado. */
export interface EnderecoInicial {
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  complemento?: string;
}

/**
 * Endereço cadastrado pelo usuário (tabela `endereco`, docs/05; API em docs/15,
 * seção 6.5). Cada usuário tem exatamente um endereço principal, que é o
 * `endereco` do perfil. Coordenadas existem no banco, mas não vêm na API.
 * Endereços antigos podem ter cep, logradouro e numero vazios.
 */
export interface EnderecoUsuario extends EnderecoInicial {
  id: string;
  principal: boolean;
}

interface PerfilBase {
  id: string;
  email: string;
  telefone: string | null;
  status: StatusConta;
  criado_em: string;
  atualizado_em: string;
  excluido_em: string | null;
  endereco: EnderecoInicial;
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

export type PerfilUsuario = (PerfilCpf | PerfilCnpj) & { foto_perfil?: string | null };

export interface CriarPerfilCpfRequest {
  tipo_conta: 'CPF';
  nome_completo: string;
  cpf: string;
  telefone?: string | null;
  endereco: EnderecoInicial;
}

interface CriarPerfilCnpjBaseRequest {
  tipo_conta: 'CNPJ';
  razao_social: string;
  nome_fantasia: string;
  /** CNPJ validado e normalizado: 14 caracteres, letras maiúsculas. */
  cnpj: string;
  telefone?: string | null;
  endereco: EnderecoInicial;
}

/** Empresa, ONG ou instituição religiosa selecionada na interface. */
export interface CriarPerfilOrganizacaoRequest extends CriarPerfilCnpjBaseRequest {
  instituicao: InstituicaoOrganizacao;
}

/** Contrato institucional geral da API, inclusive classificações futuras da interface. */
export interface CriarPerfilCnpjInstitucionalRequest extends CriarPerfilCnpjBaseRequest {
  instituicao: Instituicao;
}

/** Possibilidade do modelo físico; não representa a opção Empresa da interface. */
export interface CriarPerfilCnpjGeralRequest extends CriarPerfilCnpjBaseRequest {
  instituicao?: never;
}

export type CriarPerfilCnpjRequest =
  | CriarPerfilCnpjInstitucionalRequest
  | CriarPerfilCnpjGeralRequest;

export type CriarPerfilRequest =
  | CriarPerfilCpfRequest
  | CriarPerfilCnpjRequest;

/** Exige pelo menos um campo editável; o servidor também rejeita PATCH vazio. */
type PeloMenosUm<T> = {
  [K in keyof T]-?: Required<Pick<T, K>> & Partial<Omit<T, K>>;
}[keyof T];

export type AtualizarPerfilCpfRequest = PeloMenosUm<{
  nome_completo: string;
  telefone: string | null;
}>;

export type AtualizarPerfilCnpjRequest = PeloMenosUm<{
  razao_social: string;
  nome_fantasia: string;
  telefone: string | null;
  instituicao: Instituicao;
}>;

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'PROFILE_NOT_FOUND'
  | 'PROFILE_ALREADY_EXISTS'
  | 'DOCUMENT_ALREADY_EXISTS'
  | 'VALIDATION_ERROR'
  | 'CONVERSATION_NOT_FOUND'
  | 'PUBLICATION_NOT_FOUND'
  | 'MESSAGE_ID_CONFLICT'
  | 'INTERNAL_ERROR';

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}

// ---------------------------------------------------------------------------
// Conversas e mensagens (#188 telas, #224 integração)
// Mesmo formato da API Go (docs/15, seção 6.8).
// ---------------------------------------------------------------------------

/** Linha da tabela `mensagem`. */
export interface Mensagem {
  id: string;
  conversa_id: string;
  usuario_remetente_id: string;
  conteudo: string;
  /** ISO 8601 com fuso. */
  enviada_em: string;
  lida: boolean;
}

/** A outra pessoa da conversa (vem de `conversa_participante` + `usuario`). */
export interface ParticipanteConversa {
  usuario_id: string;
  nome: string;
  perfil_verificado: boolean;
  /** Versão da foto de perfil; nulo quando a pessoa não tem foto. */
  foto_perfil?: string | null;
}

/** Publicação à qual a conversa está vinculada (`conversa.publicacao_id`). */
export interface PublicacaoConversa {
  id: string;
  titulo: string;
  local: string;
}

/** Item da lista de conversas: uma conversa por publicação e participante. */
export interface ConversaResumo {
  id: string;
  publicacao: PublicacaoConversa;
  participante: ParticipanteConversa;
  /** ISO 8601 com fuso. */
  criada_em: string;
  ultima_mensagem: Mensagem | null;
  nao_lidas: number;
}

/* ---------- Publicações (#222, docs/15 seção 6.7) ---------- */

export type TipoPublicacaoApi = 'NECESSIDADE' | 'OFERTA' | 'CAMPANHA';

/** Domínio `prioridade` (docs/05). Na tela de necessidade aparece como "Urgência". */
export type PrioridadeItem = 'BAIXA' | 'MEDIA' | 'ALTA' | 'URGENTE';

/** Domínio `condicao_item` (docs/05). Só existe em ofertas. */
export type CondicaoItem = 'NOVO' | 'SEMINOVO' | 'USADO_BOM_ESTADO';

/** Categoria fixa (GET /categorias). */
export interface CategoriaPublicacao {
  id: string;
  nome: string;
}

/** Item enviado no POST /publicacoes. O nome é livre; a categoria é fixa. */
export interface ItemNovaPublicacao {
  categoria_id: string;
  nome: string;
  quantidade: number;
  unidade: string;
  prioridade?: PrioridadeItem;
  condicao?: CondicaoItem;
  tamanho?: string;
}

interface NovaPublicacaoBase {
  fotos_pendentes?: boolean;
  /** UUID gerado pelo app; reenviar o mesmo id não duplica a publicação. */
  id: string;
  titulo: string;
  descricao: string;
  endereco_id: string | null;
  itens: ItemNovaPublicacao[];
}

/** Corpo do POST /publicacoes. */
export type NovaPublicacaoApi =
  | (NovaPublicacaoBase & { tipo: 'NECESSIDADE'; recorrente: boolean })
  | (NovaPublicacaoBase & { tipo: 'OFERTA'; validade?: string })
  | (NovaPublicacaoBase & { tipo: 'CAMPANHA'; inicio: string; fim: string; forma_entrega: string });

/** Item devolvido pela API. */
export interface ItemPublicacaoApi {
  id: string;
  item_id: string;
  categoria_id: string;
  categoria: string;
  nome: string;
  quantidade: number;
  unidade: string;
  prioridade?: PrioridadeItem;
  condicao?: CondicaoItem;
  tamanho?: string;
}


/** Metadados de uma foto persistida na API Go (#297). */
export interface FotoPublicacaoApi {
  id: string;
  publicacao_id: string;
  tipo_mime: 'image/jpeg' | 'image/png' | 'image/webp';
  tamanho_bytes: number;
  ordem: number;
  criado_em: string;
}


/** Resposta do POST /publicacoes (201, ou 200 quando o mesmo id é reenviado). */
export interface PublicacaoApi {
  fotos_versao?: number;
  fotos_pendentes?: boolean;
  id: string;
  tipo: TipoPublicacaoApi;
  titulo: string;
  descricao: string;
  endereco_id: string | null;
  status: string;
  criado_em: string;
  itens: ItemPublicacaoApi[];
  fotos?: FotoPublicacaoApi[];
  recorrente?: boolean;
  validade?: string;
  inicio?: string;
  fim?: string;
  forma_entrega?: string;
}

// Situacoes da doacao conforme o enum status_doacao.
export type StatusDoacao =
  | 'EM_NEGOCIACAO'
  | 'AGUARDANDO_ENTREGA'
  | 'AGUARDANDO_CONFIRMACAO'
  | 'CONCLUIDA'
  | 'CANCELADA';
