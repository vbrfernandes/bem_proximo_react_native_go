import { requisitar } from "@/modules/autenticacao/services/apiPerfil";
import { supabase } from "@/modules/autenticacao/services/supabaseClient";
import type {
  NovaPublicacaoApi,
  PublicacaoApi,
  ItemPublicacaoApi,
  FotoPublicacaoApi,
} from "@/types/api";
import type { Oportunidade } from "@/modules/oportunidades/types";
export type StatusPublicacao =
  | "ATIVA"
  | "PAUSADA"
  | "CONCLUIDA"
  | "CANCELADA"
  | "EXPIRADA";
export type SituacaoPublicacao = "ativa" | "concluida" | "cancelada";
type SemId<T> = T extends unknown ? Omit<T, "id"> : never;
export type DadosEdicao = SemId<NovaPublicacaoApi>;
type Interessado = { conversa_id: string; nome: string; criada_em: string };
type ResumoApi = {
  fotos_pendentes?: boolean;
  id: string;
  tipo: PublicacaoApi["tipo"];
  titulo: string;
  status: StatusPublicacao;
  criado_em: string;
  categoria: string;
  quantidade: number;
  local: string;
  total_interessados: number;
  doacoes_vinculadas: boolean;
  doacoes_em_andamento: boolean;
  fotos?: FotoPublicacaoApi[];
};
export type SituacaoHistorico = StatusPublicacao | "EM_ANDAMENTO";
export type EventoPublicacao = {
  id: string;
  tipo: "CRIACAO" | "CRIACAO_LEGADA" | "STATUS" | "SITUACAO";
  status_anterior: StatusPublicacao | null;
  status_novo: StatusPublicacao | null;
  situacao_anterior: SituacaoHistorico | null;
  situacao_nova: SituacaoHistorico | null;
  registrado_em: string | null;
  motivo: string | null;
};
type DetalheApi = PublicacaoApi & {
  historico: EventoPublicacao[];
  historico_parcial: boolean;
  local: string;
  atualizado_em: string;
  motivo_cancelamento: string | null;
  doacoes_vinculadas: boolean;
  doacoes_em_andamento: boolean;
  interessados: Interessado[];
  arrecadacao: { item_publicacao_id: string; arrecadado: number }[];
};
export type PublicacaoPropria = Omit<
  Oportunidade,
  "itens" | "status" | "doacoes_em_andamento"
> & {
  fotosPendentes?: boolean;
  status: StatusPublicacao;
  historico: EventoPublicacao[];
  historicoParcial: boolean;
  resumo: string;
  quantidadeTexto: string;
  itens: ItemPublicacaoApi[];
  enderecoId: string | null;
  recorrente?: boolean;
  motivoCancelamento?: string | null;
  atualizadoEm?: string;
  totalInteressados: number;
  interessados: Interessado[];
  arrecadacao: { item_publicacao_id: string; arrecadado: number }[];
  doacoesVinculadas: boolean;
  doacoesEmAndamento: boolean;
};
const rota = "/usuarios/me/publicacoes";
export const MOTIVOS_CANCELAMENTO = [
  "Não preciso mais dos itens",
  "Itens indisponíveis",
  "Publicação cadastrada incorretamente",
  "Mudança de planejamento",
  "Outro motivo",
];
async function chamada<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sua sessão expirou. Entre novamente.");
  const resultado = await requisitar<T>(path, {
    token,
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (resultado.ok) return resultado.dados;
  const e = resultado.erro;
  if (e.codigo === "PUBLICATION_DONATION_CONFLICT")
    throw new Error("Existem doações vinculadas que impedem esta ação.");
  if (e.codigo === "PUBLICATION_STATUS_CONFLICT")
    throw new Error("A situação atual não permite esta ação.");
  if (e.codigo === "PUBLICATION_NOT_FOUND")
    throw new Error("Publicação não encontrada.");
  if (e.codigo === "VALIDATION_ERROR")
    throw new Error(
      Object.values(e.campos ?? {}).join(" ") || "Revise os dados.",
    );
  throw new Error("Não foi possível concluir a operação. Tente novamente.");
}
function tipo(t: PublicacaoApi["tipo"]): PublicacaoPropria["tipo"] {
  return t === "NECESSIDADE"
    ? "pedido"
    : t === "OFERTA"
      ? "oferta"
      : "campanha";
}
function resumo(p: ResumoApi): PublicacaoPropria {
  const t = tipo(p.tipo);
  return {
    id: p.id,
    historico: [],
    historicoParcial: true,
    tipo: t,
    titulo: p.titulo,
    descricao: "",
    categoria: p.categoria,
    local: p.local || "Sem localização",
    status: p.status,
    quantidade: p.quantidade,
    criado_em: p.criado_em,
    itens: [],
    fotos: p.fotos,
    fotosPendentes: p.fotos_pendentes,
    resumo: `${t === "pedido" ? "Pedido" : t === "oferta" ? "Oferta" : "Campanha"} · ${p.quantidade} tipo(s) de item`,
    quantidadeTexto: "",
    enderecoId: null,
    totalInteressados: p.total_interessados,
    interessados: [],
    arrecadacao: [],
    doacoesVinculadas: p.doacoes_vinculadas,
    doacoesEmAndamento: p.doacoes_em_andamento,
  };
}
export function rotuloStatusPublicacao(
  p: Pick<PublicacaoPropria, "tipo" | "status"> & {
    doacoesEmAndamento?: boolean;
    fotosPendentes?: boolean;
  },
): string {
  if (p.status === "ATIVA") {
    if (p.fotosPendentes) return "Envio de fotos pendente";
    if (p.doacoesEmAndamento && p.tipo !== "campanha") return "Em andamento";
    return p.tipo === "pedido"
      ? "Aberto"
      : p.tipo === "campanha"
        ? "Aberta"
        : "Disponível";
  }
  if (p.status === "CONCLUIDA")
    return p.tipo === "pedido"
      ? "Atendido"
      : p.tipo === "campanha"
        ? "Encerrada"
        : "Concluída";
  return p.status === "PAUSADA"
    ? "Pausada"
    : p.status === "EXPIRADA"
      ? "Expirada"
      : "Cancelada";
}
export function pertenceAba(
  p: PublicacaoPropria,
  aba: SituacaoPublicacao,
): boolean {
  return aba === "ativa"
    ? ["ATIVA", "PAUSADA"].includes(p.status)
    : aba === "concluida"
      ? ["CONCLUIDA", "EXPIRADA"].includes(p.status)
      : p.status === "CANCELADA";
}
export async function listarProprias(): Promise<PublicacaoPropria[]> {
  return (await chamada<{ publicacoes: ResumoApi[] }>(rota)).publicacoes.map(
    resumo,
  );
}
export async function buscarPropria(id: string): Promise<PublicacaoPropria> {
  const p = await chamada<DetalheApi>(`${rota}/${encodeURIComponent(id)}`);
  // Backend antigo/incompatível ou log malformado não é histórico vazio.
  if (!Array.isArray(p.historico) || typeof p.historico_parcial !== "boolean" ||
      p.historico.some((e) => !e || typeof e.id !== "string" ||
        !["CRIACAO", "CRIACAO_LEGADA", "STATUS", "SITUACAO"].includes(e.tipo) ||
        (e.situacao_nova !== null && !["ATIVA", "PAUSADA", "CONCLUIDA", "CANCELADA", "EXPIRADA", "EM_ANDAMENTO"].includes(e.situacao_nova)) ||
        (e.registrado_em !== null && typeof e.registrado_em !== "string") ||
        (e.motivo !== null && typeof e.motivo !== "string")) ||
      new Set(p.historico.map((e) => e.id)).size !== p.historico.length) {
    throw new Error("Não foi possível carregar o histórico. Tente novamente.");
  }
  const prioridades = ["URGENTE", "ALTA", "MEDIA", "BAIXA"];
  const prioridade = prioridades.find((v) =>
    p.itens.some((i) => i.prioridade === v),
  );
  return {
    ...resumo({
      id: p.id,
      tipo: p.tipo,
      titulo: p.titulo,
      status: p.status as StatusPublicacao,
      criado_em: p.criado_em,
      categoria: [...new Set(p.itens.map((i) => i.categoria))].join(", "),
      quantidade: p.itens.length,
      local: p.local,
      total_interessados: p.interessados.length,
      doacoes_vinculadas: p.doacoes_vinculadas,
      doacoes_em_andamento: p.doacoes_em_andamento,
    }),
    historico: p.historico,
    historicoParcial: p.historico_parcial,
    descricao: p.descricao,
    itens: p.itens,
    fotos: p.fotos,
    fotosPendentes: p.fotos_pendentes,
    prioridade,
    enderecoId: p.endereco_id,
    recorrente: p.recorrente,
    quantidadeTexto: p.itens
      .map((i) => `${i.quantidade} ${i.unidade} de ${i.nome}`)
      .join(" · "),
    campanha:
      p.tipo === "CAMPANHA"
        ? {
            inicio: p.inicio ?? "",
            fim: p.fim ?? "",
            forma_entrega: p.forma_entrega ?? "",
          }
        : undefined,
    interessados: p.interessados,
    arrecadacao: p.arrecadacao,
    doacoesEmAndamento: p.doacoes_em_andamento,
    motivoCancelamento: p.motivo_cancelamento,
    atualizadoEm: p.atualizado_em,
  };
}
export async function salvarEdicao(
  id: string,
  dados: DadosEdicao,
): Promise<void> {
  await chamada<PublicacaoApi>(
    `${rota}/${encodeURIComponent(id)}`,
    "PUT",
    dados,
  );
}
export async function cancelarPublicacao(
  id: string,
  motivo: string | null,
): Promise<void> {
  await chamada<PublicacaoApi>(
    `${rota}/${encodeURIComponent(id)}/cancelamento`,
    "POST",
    { motivo },
  );
}
export function tempoDesde(iso: string): string {
  const min = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
  if (!Number.isFinite(min) || min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)} h`;
  const dias = Math.floor(min / 1440);
  return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
}
