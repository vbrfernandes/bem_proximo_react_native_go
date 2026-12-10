import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { useFocusEffect } from "expo-router";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { requisitar } from "@/modules/autenticacao/services/apiPerfil";
import { supabase } from "@/modules/autenticacao/services/supabaseClient";
import type { StatusDoacao } from "@/types/api";
export type { StatusDoacao } from "@/types/api";
export type ItemDoacao = {
  item_publicacao_id: string;
  quantidade: number;
  nome: string;
  unidade: string;
  categoria: string;
};
export type Doacao = {
  foto_capa_id?: string | null;
  versao: number;
  id: string;
  publicacao_id: string;
  conversa_id: string;
  doador_id: string;
  donatario_id: string;
  status: StatusDoacao;
  titulo: string;
  descricao: string;
  tipo: string;
  local: string;
  forma_entrega: string;
  data_combinada: string;
  observacao: string;
  iniciada_em: string;
  concluida_em: string | null;
  itens: ItemDoacao[];
  participantes: { id: string; nome: string; papel: string; foto_perfil?: string | null }[];
};
export type ContextoDoacao = {
  publicacao_id: string;
  titulo: string;
  descricao: string;
  doacao_id: string;
  itens: ItemDoacao[];
};
export async function chamada<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sua sessão expirou. Entre novamente.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let r;
  try {
    r = await requisitar<T>(path, {
      token,
      method,
      signal: controller.signal,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } finally {
    clearTimeout(timeout);
  }
  if (r.ok) return r.dados;
  const mensagens: Record<string, string> = {
    DONATION_CONFLICT:
      "A situação ou disponibilidade mudou. Recarregue antes de tentar novamente.",
    DONATION_NOT_FOUND: "Doação ou conversa indisponível.",
    VALIDATION_ERROR: "Revise os itens, quantidades, forma de entrega e data.",
    UNAUTHORIZED: "Sua sessão expirou. Entre novamente.",
    FORBIDDEN: "Esta conta não pode executar a operação.",
  };
  throw new Error(
    mensagens[r.erro.codigo ?? ""] ??
      "Não foi possível concluir a operação. Tente novamente.",
  );
}
const ouvintes = new Set<() => void>();
let revisao = 0;
function invalidar() {
  revisao++;
  ouvintes.forEach((fn) => fn());
}
function assinar(fn: () => void) {
  ouvintes.add(fn);
  return () => {
    ouvintes.delete(fn);
  };
}
export const contextoDoacao = (id: string) =>
  chamada<ContextoDoacao>(
    `/conversas/${encodeURIComponent(id)}/doacao-contexto`,
  );
export async function iniciarDoacao(
  id: string,
  conversa_id: string,
  itens: { item_publicacao_id: string; quantidade: number }[],
) {
  const d = await chamada<Doacao>("/doacoes", "POST", {
    id,
    conversa_id,
    itens,
  });
  invalidar();
  return d;
}
export async function alterarDoacao(
  d: Doacao,
  status: StatusDoacao,
  dados: Partial<
    Pick<Doacao, "forma_entrega" | "data_combinada" | "observacao">
  > = {},
) {
  const nova = await chamada<Doacao>(`/doacoes/${d.id}`, "PUT", {
    status,
    status_esperado: d.status,
    versao_esperada: d.versao,
    forma_entrega: d.forma_entrega,
    data_combinada: d.data_combinada,
    observacao: d.observacao,
    ...dados,
  });
  invalidar();
  return nova;
}
export function useDoacoes(id?: string) {
  const { sessao } = useSessao();
  const usuario = sessao?.user.id;
  const versao = useSyncExternalStore(assinar, () => revisao);
  const [tentativa, setTentativa] = useState(0);
  const [estado, setEstado] = useState<{
    usuario?: string;
    id?: string;
    dados: Doacao[];
    erro: string;
    carregando: boolean;
  }>({ dados: [], erro: "", carregando: true });
  const requisicao = useMemo(() => ({ usuario, id, versao, tentativa }), [usuario, id, versao, tentativa]);
  useFocusEffect(
    useCallback(() => {
      const { usuario, id } = requisicao;
      let ativo = true;
      if (!usuario) return;
      const consulta = id
        ? chamada<Doacao>(`/doacoes/${encodeURIComponent(id)}`).then((d) => [d])
        : chamada<{ doacoes: Doacao[] }>("/doacoes").then((r) => r.doacoes);
      void consulta
        .then((dados) => {
          if (ativo)
            setEstado({ usuario, id, dados, erro: "", carregando: false });
        })
        .catch((e: unknown) => {
          if (ativo)
            setEstado({
              usuario,
              id,
              dados: [],
              erro:
                e instanceof Error
                  ? e.message
                  : "Não foi possível consultar doações.",
              carregando: false,
            });
        });
      return () => {
        ativo = false;
      };
      // A revisão compartilhada e a tentativa disparam nova consulta sem alterar o ID.
    }, [requisicao]),
  );
  const visivel = estado.usuario === usuario && estado.id === id && !!usuario;
  return {
    doacoes: visivel ? estado.dados : [],
    erro: visivel ? estado.erro : "",
    carregando: !visivel || estado.carregando,
    recarregar: () => setTentativa((n) => n + 1),
  };
}
export function rotuloSituacao(s: StatusDoacao) {
  return {
    EM_NEGOCIACAO: "Em negociação",
    AGUARDANDO_ENTREGA: "Aguardando entrega",
    AGUARDANDO_CONFIRMACAO: "Aguardando confirmação",
    CONCLUIDA: "Concluída",
    CANCELADA: "Cancelada",
  }[s];
}
export function resumoDoacao(d: Doacao, usuario?: string) {
  return {
    ...d,
    categoria: [...new Set(d.itens.map((i) => i.categoria))].join(", "),
    situacao: d.status,
    direcao: d.doador_id === usuario ? "realizada" : "recebida",
    participante: d.participantes.find((p) => p.id !== usuario)?.nome ?? "",
    participanteFoto: d.participantes.find((p) => p.id !== usuario)?.foto_perfil ?? null,
    quantidade: d.itens
      .map((i) => `${i.quantidade} ${i.unidade} de ${i.nome}`)
      .join(" · "),
    data: d.data_combinada
      ? d.data_combinada.split("-").reverse().join("/")
      : new Date(d.iniciada_em).toLocaleDateString("pt-BR"),
    publicacao: { id: d.publicacao_id, titulo: d.titulo, tipo: d.tipo },
    cidadeBairro: d.local,
  };
}

export function situacaoEtapaDoacao(status: StatusDoacao, etapaAtual: number, indice: number): string {
 if (status === 'CONCLUIDA' || indice < etapaAtual) return 'Concluído';
 if (status === 'CANCELADA') return 'Cancelado';
 return indice === etapaAtual ? 'Em andamento' : 'Pendente';
}
