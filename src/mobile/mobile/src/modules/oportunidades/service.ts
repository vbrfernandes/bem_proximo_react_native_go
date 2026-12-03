import { ErroConfiguracaoApi, montarUrlApi } from "@/config/api";
import { supabase } from "@/modules/autenticacao/services/supabaseClient";
import type {
  ConsultaOportunidades,
  Oportunidade,
  PaginaOportunidades,
  TipoOportunidade,
} from "./types";

export class ErroOportunidades extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErroOportunidades";
  }
}

export class ErroConexaoOportunidades extends ErroOportunidades {}

async function requisitar<T>(rota: string, signal?: AbortSignal): Promise<T> {
  const verificarCancelamento = () => {
    if (signal?.aborted) throw new ErroOportunidades("Consulta cancelada.");
  };
  verificarCancelamento();
  const { data, error } = await supabase.auth.getSession();
  verificarCancelamento();
  if (error || !data.session?.access_token) {
    throw new ErroOportunidades("Faça login para consultar as oportunidades.");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  const abortar = () => controller.abort();
  signal?.addEventListener("abort", abortar, { once: true });

  try {
    const resposta = await fetch(montarUrlApi(rota), {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
      signal: controller.signal,
    });
    const corpo: unknown = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erro = corpo as { error?: { message?: string } } | null;
      throw new ErroOportunidades(
        erro?.error?.message ||
          (resposta.status === 404
            ? "Oportunidade não encontrada."
            : "Não foi possível consultar as oportunidades."),
      );
    }
    if (!corpo || typeof corpo !== "object") {
      throw new ErroOportunidades("Resposta inválida da API.");
    }
    return corpo as T;
  } catch (erro) {
    if (
      erro instanceof ErroOportunidades ||
      erro instanceof ErroConfiguracaoApi
    )
      throw erro;
    if (signal?.aborted) throw new ErroOportunidades("Consulta cancelada.");
    throw new ErroConexaoOportunidades(
      controller.signal.aborted
        ? "A consulta demorou demais. Tente novamente."
        : "Não foi possível conectar ao servidor. Verifique sua conexão.",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortar);
  }
}

export async function listarOportunidades(
  filtros: ConsultaOportunidades = {},
  signal?: AbortSignal,
): Promise<PaginaOportunidades> {
  const parametros = new URLSearchParams();
  for (const chave of [
    "latitude",
    "longitude",
    "distancia_maxima",
    "mapa",
  ] as const) {
    if (filtros[chave] !== undefined)
      parametros.set(chave, String(filtros[chave]));
  }
  if (filtros.tipo) parametros.set("tipo", filtros.tipo);
  if (filtros.busca?.trim()) parametros.set("busca", filtros.busca.trim());
  if (filtros.categoria?.trim())
    parametros.set("categoria", filtros.categoria.trim());
  if (filtros.prioridade) parametros.set("prioridade", filtros.prioridade);
  if (filtros.localizacao?.trim())
    parametros.set("localizacao", filtros.localizacao.trim());
  if (filtros.ordem) parametros.set("ordem", filtros.ordem);
  parametros.set("pagina", String(filtros.pagina ?? 1));
  parametros.set("limite", String(filtros.limite ?? 20));
  const resultado = await requisitar<PaginaOportunidades>(
    `/oportunidades?${parametros.toString()}`,
    signal,
  );
  if (!Array.isArray(resultado.dados) || typeof resultado.pagina !== "number") {
    throw new ErroOportunidades("Resposta inválida da API.");
  }
  return resultado;
}

export async function consultarOportunidade(
  tipo: TipoOportunidade,
  id: string,
  signal?: AbortSignal,
): Promise<Oportunidade> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new ErroOportunidades("Identificador de publicação inválido.");
  }
  const resultado = await requisitar<Oportunidade>(
    `/oportunidades/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}`,
    signal,
  );
  if (
    typeof resultado.id !== "string" ||
    resultado.id.toLowerCase() !== id.toLowerCase() ||
    resultado.tipo !== tipo ||
    !Array.isArray(resultado.itens)
  ) {
    throw new ErroOportunidades("Resposta inválida da API.");
  }
  return resultado;
}
