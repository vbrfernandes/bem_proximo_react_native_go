import type { Mensagem, ParticipanteConversa, PublicacaoConversa } from '@/types/api';

/**
 * Conversas fictícias para a UI-E01 (#188), baseadas nas telas 28 e 29 do
 * wireframe. Não representam usuários nem publicações reais.
 */

/** Quem está usando o app nas conversas simuladas. */
export const USUARIO_ATUAL_MOCK_ID = 'usuario-atual';

type ConversaMock = {
  id: string;
  publicacao: PublicacaoConversa;
  participante: ParticipanteConversa;
  mensagens: Mensagem[];
};

/** Minutos antes de agora, para os horários sempre parecerem recentes. */
function minutosAtras(minutos: number): string {
  return new Date(Date.now() - minutos * 60_000).toISOString();
}

/** Dias antes de hoje, num horário fixo do dia. */
function diasAtras(dias: number, hora: number, minuto: number): string {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  data.setHours(hora, minuto, 0, 0);
  return data.toISOString();
}

function mensagem(
  conversaId: string,
  numero: number,
  remetente: string,
  conteudo: string,
  enviadaEm: string,
  lida = true,
): Mensagem {
  return {
    id: `${conversaId}-m${numero}`,
    conversa_id: conversaId,
    usuario_remetente_id: remetente,
    conteudo,
    enviada_em: enviadaEm,
    lida,
  };
}

const MARIANA = 'usuario-mariana';
const HELENA = 'usuario-helena';
const INSTITUICAO = 'usuario-instituicao';

export const conversasMock: ConversaMock[] = [
  {
    id: 'conversa-cesta-mariana',
    publicacao: {
      id: 'publicacao-cesta-basica',
      titulo: 'Cesta básica disponível',
      local: 'Lourdes, BH',
    },
    participante: { usuario_id: MARIANA, nome: 'Mariana Souza', perfil_verificado: true },
    mensagens: [
      mensagem('conversa-cesta-mariana', 1, MARIANA, 'Oi! Vi a cesta básica disponível. Ainda está com você?', minutosAtras(40)),
      mensagem('conversa-cesta-mariana', 2, USUARIO_ATUAL_MOCK_ID, 'Oi, Mariana! Está sim. Pode retirar quando quiser.', minutosAtras(32)),
      mensagem('conversa-cesta-mariana', 3, MARIANA, 'Que ótimo, obrigada!', minutosAtras(24), false),
      mensagem('conversa-cesta-mariana', 4, MARIANA, 'Combinado! Posso retirar na quarta, às 18h.', minutosAtras(22), false),
    ],
  },
  {
    id: 'conversa-cestas-helena',
    publicacao: {
      id: 'publicacao-alimentos-familias',
      titulo: 'Alimentos para famílias',
      local: 'Centro, BH',
    },
    participante: { usuario_id: HELENA, nome: 'Helena Costa', perfil_verificado: true },
    mensagens: [
      mensagem('conversa-cestas-helena', 1, USUARIO_ATUAL_MOCK_ID, 'Oi, Helena! Vocês ainda precisam de alimentos?', diasAtras(1, 9, 30)),
      mensagem('conversa-cestas-helena', 2, HELENA, 'Precisamos sim! Tenho 2 cestas disponíveis ainda para montar.', diasAtras(1, 10, 5)),
    ],
  },
  {
    id: 'conversa-campanha-instituicao',
    publicacao: {
      id: 'publicacao-campanha-escolar',
      titulo: 'Material escolar para estudantes',
      local: 'Pampulha, BH',
    },
    participante: { usuario_id: INSTITUICAO, nome: 'Instituto Aprender Junto', perfil_verificado: false },
    mensagens: [
      mensagem('conversa-campanha-instituicao', 1, USUARIO_ATUAL_MOCK_ID, 'Deixei os cadernos na secretaria hoje.', diasAtras(5, 16, 40)),
      mensagem('conversa-campanha-instituicao', 2, INSTITUICAO, 'Obrigada por apoiar a campanha!', diasAtras(5, 17, 2)),
    ],
  },
];
