import {
  requisitar,
  type ErroApi,
  type ResultadoApi,
} from '@/modules/autenticacao/services/apiPerfil';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import type { ConversaResumo, Mensagem } from '@/types/api';

/*
 * Conversas e mensagens pela API Go (#224, docs/15 seção 6.8).
 * Não há Realtime: o chat consulta o histórico de tempos em tempos e a lista
 * recarrega quando a aba volta ao foco.
 */

export type MotivoErroConversa =
  | 'conexao' // sem resposta: dá para tentar de novo (a mensagem não duplica)
  | 'nao_encontrada'
  | 'publicacao' // publicação encerrada ou inexistente
  | 'validacao'
  | 'conflito' // id de mensagem já usado: gerar outro id
  | 'sessao'
  | 'conta'
  | 'servidor';

export class ConversasServiceError extends Error {
  constructor(
    message: string,
    readonly motivo: MotivoErroConversa,
    /** Erros por campo devolvidos pela API (conteudo, publicacao_id, ...). */
    readonly campos?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ConversasServiceError';
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MENSAGEM_SESSAO = 'Sua sessão expirou. Entre novamente para ver suas conversas.';

// Cópia da última lista, para o chat abrir sem buscar tudo de novo. É
// descartada ao sair da conta ou trocar de conta.
let donoId: string | null = null;
let ultimaLista: ConversaResumo[] = [];

function trocarDono(novoDono: string | null) {
  if (novoDono === donoId) return;
  donoId = novoDono;
  ultimaLista = [];
}

// Sair ou trocar de conta descarta a memória da conta anterior.
supabase.auth.onAuthStateChange((_evento, sessao) => {
  trocarDono(sessao?.user.id ?? null);
});

type Sessao = { token: string; usuarioId: string };

async function sessaoAtual(): Promise<Sessao> {
  const { data, error } = await supabase.auth.getSession();
  const sessao = data.session;
  if (error || !sessao) {
    trocarDono(null);
    throw new ConversasServiceError(MENSAGEM_SESSAO, 'sessao');
  }
  trocarDono(sessao.user.id);
  return { token: sessao.access_token, usuarioId: sessao.user.id };
}

/**
 * Uma resposta que chega depois de o usuário trocar de conta é da conta
 * anterior: não entra na memória e não é devolvida para a tela.
 */
function conferirDono(usuarioId: string) {
  if (donoId !== usuarioId) {
    throw new ConversasServiceError(MENSAGEM_SESSAO, 'sessao');
  }
}

/** Id de quem está usando o app (o da última sessão consultada). */
export function usuarioAtualId(): string | null {
  return donoId;
}

function erroDaApi(erro: ErroApi, padrao: string): ConversasServiceError {
  if (erro.tipo === 'conexao') {
    return new ConversasServiceError(
      'Sem conexão com o servidor. Verifique sua internet e tente novamente.',
      'conexao',
    );
  }
  if (erro.tipo === 'configuracao') {
    return new ConversasServiceError('O app não está configurado para falar com o servidor.', 'servidor');
  }
  switch (erro.codigo) {
    case 'CONVERSATION_NOT_FOUND':
      return new ConversasServiceError('Conversa não encontrada.', 'nao_encontrada');
    case 'PUBLICATION_NOT_FOUND':
      return new ConversasServiceError('Esta publicação não está mais disponível.', 'publicacao');
    case 'MESSAGE_ID_CONFLICT':
      return new ConversasServiceError('Não foi possível enviar agora. Tente de novo.', 'conflito');
    case 'VALIDATION_ERROR':
      return new ConversasServiceError(
        erro.campos?.conteudo ?? erro.campos?.publicacao_id ?? padrao,
        'validacao',
        erro.campos,
      );
    case 'UNAUTHENTICATED':
      return new ConversasServiceError(MENSAGEM_SESSAO, 'sessao');
    case 'FORBIDDEN':
      return new ConversasServiceError('Esta conta não pode usar as mensagens.', 'conta');
    case 'PROFILE_NOT_FOUND':
      return new ConversasServiceError('Conclua seu cadastro antes de usar as mensagens.', 'conta');
    default:
      return new ConversasServiceError(padrao, 'servidor');
  }
}

function dadosOuErro<T>(resultado: ResultadoApi<T>, padrao: string): T {
  if (!resultado.ok) throw erroDaApi(resultado.erro, padrao);
  return resultado.dados;
}

function guardarNaLista(conversa: ConversaResumo) {
  if (ultimaLista.some((item) => item.id === conversa.id)) {
    ultimaLista = ultimaLista.map((item) => (item.id === conversa.id ? conversa : item));
    return;
  }
  ultimaLista = [conversa, ...ultimaLista];
}

/** GET /conversas: atividade mais recente primeiro. */
export async function listarConversas(): Promise<ConversaResumo[]> {
  const { token, usuarioId } = await sessaoAtual();
  const { conversas } = dadosOuErro(
    await requisitar<{ conversas: ConversaResumo[] }>('/conversas', { token, method: 'GET' }),
    'Não foi possível carregar suas conversas.',
  );
  conferirDono(usuarioId);
  ultimaLista = conversas;
  return conversas;
}

/** A conversa como veio na última lista (para mostrar o cabeçalho na hora). */
export function conversaEmCache(id: string): ConversaResumo | undefined {
  return ultimaLista.find((conversa) => conversa.id === id);
}

/** GET /conversas/{id}: cabeçalho do chat, inclusive de conversas antigas. */
export async function buscarConversa(id: string): Promise<ConversaResumo> {
  const { token, usuarioId } = await sessaoAtual();
  const conversa = dadosOuErro(
    await requisitar<ConversaResumo>(`/conversas/${encodeURIComponent(id)}`, {
      token,
      method: 'GET',
    }),
    'Não foi possível abrir a conversa.',
  );
  conferirDono(usuarioId);
  guardarNaLista(conversa);
  return conversa;
}

/** GET /conversas/{id}/mensagens: mais antiga primeiro. */
export async function listarMensagens(conversaId: string): Promise<Mensagem[]> {
  const { token, usuarioId } = await sessaoAtual();
  const { mensagens } = dadosOuErro(
    await requisitar<{ mensagens: Mensagem[] }>(
      `/conversas/${encodeURIComponent(conversaId)}/mensagens`,
      { token, method: 'GET' },
    ),
    'Não foi possível carregar as mensagens.',
  );
  conferirDono(usuarioId);
  return mensagens;
}

/** POST /conversas/{id}/leitura: marca como lidas as mensagens da outra pessoa. */
export async function marcarComoLidas(conversaId: string): Promise<void> {
  const { token, usuarioId } = await sessaoAtual();
  dadosOuErro(
    await requisitar<void>(`/conversas/${encodeURIComponent(conversaId)}/leitura`, {
      token,
      method: 'POST',
    }),
    'Não foi possível marcar as mensagens como lidas.',
  );
  conferirDono(usuarioId);
  ultimaLista = ultimaLista.map((conversa) =>
    conversa.id === conversaId ? { ...conversa, nao_lidas: 0 } : conversa,
  );
}

/**
 * Id de uma mensagem nova (UUID v4). Gere um por mensagem e reuse nas novas
 * tentativas: a API não grava a mesma mensagem duas vezes. Não precisa ser
 * criptográfico; se colidir com o de outra pessoa a API responde conflito e o
 * app gera outro.
 */
export function novoIdMensagem(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** POST /conversas/{id}/mensagens. */
export async function enviarMensagem(
  conversaId: string,
  mensagemId: string,
  texto: string,
): Promise<Mensagem> {
  const conteudo = texto.trim();
  if (!conteudo) throw new ConversasServiceError('Digite uma mensagem.', 'validacao');

  const { token, usuarioId } = await sessaoAtual();
  const mensagem = dadosOuErro(
    await requisitar<Mensagem>(`/conversas/${encodeURIComponent(conversaId)}/mensagens`, {
      token,
      method: 'POST',
      body: JSON.stringify({ id: mensagemId, conteudo }),
    }),
    'Não foi possível enviar a mensagem.',
  );
  conferirDono(usuarioId);
  return mensagem;
}

/**
 * Para os detalhes da publicação (botão de contato): devolve o id da conversa
 * de quem está usando o app sobre essa publicação, criando-a se ainda não
 * existir. Nunca duplica. Uso:
 *
 *   const id = await abrirConversaDaPublicacao(publicacao.id);
 *   router.push({ pathname: '/conversa/[id]', params: { id } });
 */
export async function abrirConversaDaPublicacao(
  publicacaoId: string,
  signal?: AbortSignal,
): Promise<string> {
  const cancelamento = () =>
    new ConversasServiceError('Abertura da conversa cancelada.', 'conexao');
  if (signal?.aborted) throw cancelamento();
  if (!UUID.test(publicacaoId)) {
    throw new ConversasServiceError(
      'Identificador de publicação inválido.',
      'validacao',
    );
  }
  publicacaoId = publicacaoId.toLowerCase();

  const { token, usuarioId } = await sessaoAtual();
  if (signal?.aborted) throw cancelamento();

  const controller = new AbortController();
  const abortar = () => controller.abort();
  signal?.addEventListener('abort', abortar, { once: true });
  const timeout = setTimeout(abortar, 15_000);
  try {
    const resultado = await requisitar<ConversaResumo>('/conversas', {
      token,
      method: 'POST',
      body: JSON.stringify({ publicacao_id: publicacaoId }),
      signal: controller.signal,
    });
    if (controller.signal.aborted) throw cancelamento();

    const conversa = dadosOuErro(
      resultado,
      'Não foi possível abrir a conversa agora.',
    );
    conferirDono(usuarioId);
    if (
      typeof conversa?.id !== 'string' ||
      !UUID.test(conversa.id) ||
      conversa.publicacao?.id !== publicacaoId ||
      typeof conversa.publicacao.titulo !== 'string' ||
      typeof conversa.publicacao.local !== 'string' ||
      typeof conversa.participante?.usuario_id !== 'string' ||
      !UUID.test(conversa.participante.usuario_id) ||
      conversa.participante.usuario_id.toLowerCase() ===
        usuarioId.toLowerCase() ||
      typeof conversa.participante.nome !== 'string' ||
      typeof conversa.participante.perfil_verificado !== 'boolean'
    ) {
      throw new ConversasServiceError(
        'O servidor retornou uma conversa inválida. Tente novamente.',
        'servidor',
      );
    }
    guardarNaLista(conversa);
    return conversa.id;
  } catch (erro) {
    if (signal?.aborted) throw cancelamento();
    if (controller.signal.aborted) {
      throw new ConversasServiceError(
        'A abertura da conversa demorou demais. Tente novamente.',
        'conexao',
      );
    }
    throw erro;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abortar);
  }
}
