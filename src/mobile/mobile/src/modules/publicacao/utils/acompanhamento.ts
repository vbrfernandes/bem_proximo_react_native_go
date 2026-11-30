// Eventos comprovados pelo backend; não sintetizar datas a partir do estado atual.
import { rotuloStatusPublicacao, type PublicacaoPropria } from "../services/proprias";

export type EventoHistorico = { id: string; rotulo: string; data: string | null; motivo: string | null };
type Dados = Pick<PublicacaoPropria, "tipo" | "historico">;

export function historicoPublicacao(publicacao: Dados): EventoHistorico[] {
  return publicacao.historico.map((evento) => ({
    id: evento.id,
    rotulo: evento.tipo === "CRIACAO" || evento.tipo === "CRIACAO_LEGADA"
      ? "Publicada"
      : evento.situacao_nova === "EM_ANDAMENTO" ? "Em andamento"
      : evento.situacao_nova ? rotuloStatusPublicacao({ tipo: publicacao.tipo, status: evento.situacao_nova })
      : "Situação não informada",
    data: evento.registrado_em,
    motivo: evento.motivo,
  }));
}

/** Datas civis não mudam de dia; timestamps são apresentados no fuso de São Paulo. */
export function formatarDataHistorico(data: string | null): string {
  if (!data) return "Data não informada";
  if (/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    const d = new Date(`${data}T12:00:00Z`);
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== data) return "Data não informada";
    return `${data.slice(8,10)}/${data.slice(5,7)}/${data.slice(0,4)}`;
  }
  // Exige ISO com fuso, sem interpretar um horário local ambíguo.
  if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(data)) return "Data não informada";
  const civil = data.slice(0, 10);
  const dia = new Date(`${civil}T12:00:00Z`);
  if (!Number.isFinite(dia.getTime()) || dia.toISOString().slice(0, 10) !== civil) return "Data não informada";
  const d = new Date(data);
  if (!Number.isFinite(d.getTime())) return "Data não informada";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}
