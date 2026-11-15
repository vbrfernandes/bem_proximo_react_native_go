import { conversasMock, USUARIO_ATUAL_MOCK_ID } from '@/mocks/conversas';
import type {
  ConversaResumo,
  Mensagem,
  ParticipanteConversa,
  PublicacaoConversa,
} from '@/types/api';

/*
 * Serviço SIMULADO de conversas (UI-E01, #188).
 * Tudo fica em memória: as mensagens enviadas somem quando o app reinicia.
 * A integração real (API Go + tabelas conversa/mensagem) é a INT-06; quando
 * vier, só este arquivo precisa trocar, mantendo as mesmas funções.
 */

const ATRASO_SIMULADO_MS = 400;

/** Para ver os estados da tela: /principal/mensagens?simular=vazio ou ?simular=erro */
export type Simulacao = 'vazio' | 'erro' | undefined;

export class ConversasServiceError extends Error {}

type ConversaInterna = {
  id: string;
  publicacao: PublicacaoConversa;
  participante: ParticipanteConversa;
  mensagens: Mensagem[];
};

let conversas: ConversaInterna[] = conversasMock.map((conversa) => ({
  ...conversa,
  mensagens: conversa.mensagens.map((mensagem) => ({ ...mensagem })),
}));

function esperar() {
  return new Promise((resolver) => setTimeout(resolver, ATRASO_SIMULADO_MS));
}

function gerarId(prefixo: string): string {
  return `${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function resumir(conversa: ConversaInterna): ConversaResumo {
  const ultima = conversa.mensagens.at(-1) ?? null;
  const naoLidas = conversa.mensagens.filter(
    (mensagem) => !mensagem.lida && mensagem.usuario_remetente_id !== USUARIO_ATUAL_MOCK_ID,
  ).length;

  return {
    id: conversa.id,
    publicacao: { ...conversa.publicacao },
    participante: { ...conversa.participante },
    ultima_mensagem: ultima ? { ...ultima } : null,
    nao_lidas: naoLidas,
  };
}

export function usuarioAtualId(): string {
  return USUARIO_ATUAL_MOCK_ID;
}

/** Conversas com a mensagem mais recente primeiro. */
export async function listarConversas(simulacao?: Simulacao): Promise<ConversaResumo[]> {
  await esperar();
  if (simulacao === 'erro') {
    throw new ConversasServiceError('Não foi possível carregar suas conversas.');
  }
  if (simulacao === 'vazio') return [];

  return conversas
    .map(resumir)
    .sort((a, b) =>
      (b.ultima_mensagem?.enviada_em ?? '').localeCompare(a.ultima_mensagem?.enviada_em ?? ''),
    );
}

export function buscarConversa(id: string): ConversaResumo | undefined {
  const conversa = conversas.find((item) => item.id === id);
  return conversa ? resumir(conversa) : undefined;
}

/** Histórico em ordem de envio (mais antiga primeiro). */
export async function listarMensagens(conversaId: string): Promise<Mensagem[]> {
  await esperar();
  const conversa = conversas.find((item) => item.id === conversaId);
  if (!conversa) throw new ConversasServiceError('Conversa não encontrada.');
  return conversa.mensagens.map((mensagem) => ({ ...mensagem }));
}

export function marcarComoLidas(conversaId: string) {
  conversas = conversas.map((conversa) =>
    conversa.id === conversaId
      ? {
          ...conversa,
          mensagens: conversa.mensagens.map((mensagem) =>
            mensagem.usuario_remetente_id === USUARIO_ATUAL_MOCK_ID
              ? mensagem
              : { ...mensagem, lida: true },
          ),
        }
      : conversa,
  );
}

/** Envio local: acrescenta a mensagem ao histórico, sem servidor. */
export async function enviarMensagem(conversaId: string, texto: string): Promise<Mensagem> {
  const conteudo = texto.trim();
  if (!conteudo) throw new ConversasServiceError('Digite uma mensagem.');

  const conversa = conversas.find((item) => item.id === conversaId);
  if (!conversa) throw new ConversasServiceError('Conversa não encontrada.');

  const nova: Mensagem = {
    id: gerarId('mensagem'),
    conversa_id: conversaId,
    usuario_remetente_id: USUARIO_ATUAL_MOCK_ID,
    conteudo,
    enviada_em: new Date().toISOString(),
    lida: true,
  };
  conversa.mensagens = [...conversa.mensagens, nova];
  return { ...nova };
}

/**
 * Para os detalhes da publicação (UI-B04, botão de contato): devolve a conversa
 * já existente com essa pessoa sobre essa publicação ou cria uma vazia.
 * Uma conversa por publicação + participante, sem duplicar.
 * Uso: router.push(`/conversa/${abrirConversaDaPublicacao(publicacao, participante)}`)
 */
export function abrirConversaDaPublicacao(
  publicacao: PublicacaoConversa,
  participante: ParticipanteConversa,
): string {
  const existente = conversas.find(
    (conversa) =>
      conversa.publicacao.id === publicacao.id &&
      conversa.participante.usuario_id === participante.usuario_id,
  );
  if (existente) return existente.id;

  const nova: ConversaInterna = {
    id: gerarId('conversa'),
    publicacao: { ...publicacao },
    participante: { ...participante },
    mensagens: [],
  };
  conversas = [...conversas, nova];
  return nova.id;
}
