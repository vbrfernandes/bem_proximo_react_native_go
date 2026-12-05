import { useEffect, useState } from "react";
import { listarCategorias } from "@/modules/publicacao/services/publicacoes";
import type { CategoriaPublicacao, TipoInstituicao } from "@/types/api";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { UI, spacing } from "@/styles/tokens";
import { AppButton } from "@/components/ui/AppButton";
import type { TipoOportunidade, OrdemOportunidades, PrioridadeOportunidades } from "@/modules/oportunidades/types";

export type OrdemExplorar = OrdemOportunidades;

export interface OpcoesFiltros {
  tipo: "todos" | TipoOportunidade;
  categoria: string;
  prioridade: "Todas" | PrioridadeOportunidades;
  local: string;
  ordem: OrdemExplorar;
  raioMetros?: number;
}

interface Props {
  visivel: boolean;
  filtros: OpcoesFiltros;
  onFechar: () => void;
  onAplicar: (filtros: OpcoesFiltros) => void;
  onLimpar: () => void;
}

const opcoesTipo = [
  { id: "todos", label: "Todos" },
  { id: "pedido", label: "Pedidos" },
  { id: "oferta", label: "Ofertas" },
  { id: "campanha", label: "Campanhas" },
  { id: "instituicao", label: "Instituições" },
] as const;

// Valores do enum institucional do contrato da API (não são categorias de itens).
const tiposInstituicao: { id: TipoInstituicao; label: string }[] = [
  { id: "RELIGIOSA", label: "Religiosa" },
  { id: "GOVERNAMENTAL", label: "Governamental" },
  { id: "BANCO_DE_ALIMENTOS", label: "Banco de alimentos" },
  { id: "EMPRESARIAL", label: "Empresarial" },
  { id: "ONG", label: "ONG" },
  { id: "OUTRAS", label: "Outras" },
];

// Ao mudar de domínio, a categoria anterior não é aplicável.
export function alterarTipoFiltro(filtros: OpcoesFiltros, tipo: OpcoesFiltros["tipo"]): OpcoesFiltros {
  const mudouDominio = (filtros.tipo === "instituicao") !== (tipo === "instituicao");
  return { ...filtros, tipo, categoria: mudouDominio ? "Todas" : filtros.categoria };
}

type EstadoCatalogo =
  | { status: "carregando" }
  | { status: "erro" }
  | { status: "pronto"; categorias: CategoriaPublicacao[] };

const opcoesPrioridade = [
  { id: "Todas", label: "Todas" },
  { id: "URGENTE", label: "Urgente" },
  { id: "ALTA", label: "Alta" },
  { id: "MEDIA", label: "Média" },
  { id: "BAIXA", label: "Baixa" },
] as const;

const opcoesOrdem: { id: OrdemExplorar; label: string }[] = [
  { id: "recentes", label: "Mais recentes" },
  { id: "proximidade", label: "Mais próximos" },
  { id: "prioridade", label: "Maior prioridade" },
  { id: "titulo", label: "Nome A–Z" },
];

export const filtrosIniciais: OpcoesFiltros = {
  tipo: "todos",
  categoria: "Todas",
  prioridade: "Todas",
  local: "",
  ordem: "recentes",
};

export default function FiltrosExplorar(props: Props) {
 return props.visivel ? <PainelFiltros {...props} /> : null;
}
function PainelFiltros({ filtros, onFechar, onAplicar, onLimpar }: Props) {
  const [rascunho, setRascunho] = useState(filtros);
  const [limparBuscaPendente, setLimparBuscaPendente] = useState(false);
  const [catalogo, setCatalogo] = useState<EstadoCatalogo>({ status: "carregando" });
  const [tentativa, setTentativa] = useState(0);
  const institucional = rascunho.tipo === "instituicao";

  useEffect(() => {
    if (institucional) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    listarCategorias(true, controller.signal)
      .then((categorias) => {
        if (!controller.signal.aborted) setCatalogo({ status: "pronto", categorias });
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogo({ status: "erro" });
      })
      .finally(() => clearTimeout(timeout));
    const aoAbortar = () => setCatalogo({ status: "erro" });
    controller.signal.addEventListener("abort", aoAbortar, { once: true });
    return () => {
      clearTimeout(timeout);
      controller.signal.removeEventListener("abort", aoAbortar);
      controller.abort();
    };
  }, [institucional, tentativa]);

  const opcoesCategoria = institucional
    ? tiposInstituicao
    : catalogo.status === "pronto"
      ? catalogo.categorias.map((categoria) => ({ id: categoria.nome, label: categoria.nome }))
      : [];
  const categoriaAusente = rascunho.categoria !== "Todas" &&
    (institucional || catalogo.status === "pronto") &&
    !opcoesCategoria.some((categoria) => categoria.id === rascunho.categoria);


  function atualizar<K extends keyof OpcoesFiltros>(
    campo: K,
    valor: OpcoesFiltros[K],
  ) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  function limpar() {
    if (institucional) setCatalogo({ status: "carregando" });
    setRascunho(filtrosIniciais);
    setLimparBuscaPendente(true);
  }

  function aplicar() {
    onAplicar(rascunho);
    if (limparBuscaPendente) onLimpar();
    setLimparBuscaPendente(false);
    onFechar();
  }

  function opcao<T extends string>(
    valor: T,
    selecionado: boolean,
    aoSelecionar: () => void,
  ) {
    return (
      <Pressable
        key={valor}
        onPress={aoSelecionar}
        style={[styles.opcao, selecionado && styles.opcaoSelecionada]}
        accessibilityRole="button"
        accessibilityState={{ selected: selecionado }}
      >
        <Text
          style={[
            styles.textoOpcao,
            selecionado && styles.textoOpcaoSelecionada,
          ]}
        >
          {valor}
        </Text>
      </Pressable>
    );
  }

  return (
    <Modal
      visible
      animationType="slide"
      transparent
      onRequestClose={onFechar}
    >
      <View style={styles.fundo}>
        <View style={styles.painel}>
          <View style={styles.cabecalho}>
            <Text style={styles.titulo}>Filtros</Text>
            <Pressable onPress={onFechar} accessibilityLabel="Fechar filtros">
              <Text style={styles.fechar}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>TIPO DE PUBLICAÇÃO</Text>
            <View style={styles.opcoes}>
              {opcoesTipo.map((item) =>
                opcao(item.label, rascunho.tipo === item.id, () => {
                  if (institucional && item.id !== "instituicao") setCatalogo({ status: "carregando" });
                  setRascunho((atual) => alterarTipoFiltro(atual, item.id));
                },
                ),
              )}
            </View>

            <Text style={styles.label}>{institucional ? "TIPO DE INSTITUIÇÃO" : "CATEGORIA"}</Text>
            <View style={styles.opcoes}>
              {opcao("Todas", rascunho.categoria === "Todas", () => atualizar("categoria", "Todas"))}
              {opcoesCategoria.map((categoria) =>
                opcao(categoria.label, rascunho.categoria === categoria.id, () =>
                  atualizar("categoria", categoria.id),
                ),
              )}
            </View>
            {!institucional && catalogo.status === "carregando" && (
              <Text style={styles.ajuda} accessibilityLiveRegion="polite">Carregando categorias...</Text>
            )}
            {!institucional && (catalogo.status === "erro" ||
              (catalogo.status === "pronto" && catalogo.categorias.length === 0)) && (
              <View>
                <Text style={styles.ajuda} accessibilityLiveRegion="polite">
                  {catalogo.status === "erro" ? "Não foi possível carregar as categorias." : "Nenhuma categoria disponível."}
                  {" Você ainda pode pesquisar ou usar outros filtros."}
                </Text>
                <Pressable accessibilityRole="button" onPress={() => { setCatalogo({ status: "carregando" }); setTentativa((atual) => atual + 1); }}>
                  <Text style={styles.ajuda}>Tentar novamente</Text>
                </Pressable>
              </View>
            )}
            {categoriaAusente && (
              <Text style={styles.ajuda}>A categoria selecionada ({rascunho.categoria}) não está no catálogo atual. Selecione Todas ou outra opção para alterá-la.</Text>
            )}
            {!institucional && catalogo.status !== "pronto" && rascunho.categoria !== "Todas" && (
              <Text style={styles.ajuda}>Categoria selecionada: {rascunho.categoria}. A seleção será mantida até você alterá-la.</Text>
            )}

            <Text style={styles.label}>PRIORIDADE</Text>
            <View style={styles.opcoes}>
              {opcoesPrioridade.map((prioridade) =>
                opcao(prioridade.label, rascunho.prioridade === prioridade.id, () =>
                  atualizar("prioridade", prioridade.id),
                ),
              )}
            </View>

            <Text style={styles.label}>LOCALIZAÇÃO</Text>
            <TextInput
              style={styles.inputLocal}
              placeholder="Digite um bairro ou cidade"
              placeholderTextColor={UI.muted}
              value={rascunho.local}
              onChangeText={(valor) => atualizar("local", valor)}
              accessibilityLabel="Filtrar por bairro ou cidade"
            />

            <Text style={styles.ajuda}>
              Raio e proximidade usam a localização autorizada e pontos
              públicos. Sem GPS, a busca por bairro ou cidade continua
              disponível.
            </Text>

            <Text style={styles.label}>RAIO</Text>
            <View style={styles.opcoes}>
              {[5000, 10000, 20000, 50000, 100000, 200000].map((raio) =>
                opcao(`${raio / 1000} km`, rascunho.raioMetros === raio, () =>
                  atualizar("raioMetros", raio),
                ),
              )}
              {opcao("Sem limite", !rascunho.raioMetros, () =>
                atualizar("raioMetros", undefined),
              )}
            </View>
            <Text style={styles.label}>ORDENAR POR</Text>
            <View style={styles.opcoes}>
              {opcoesOrdem.map((item) =>
                opcao(item.label, rascunho.ordem === item.id, () =>
                  atualizar("ordem", item.id),
                ),
              )}
            </View>
          </ScrollView>

          <View style={styles.acoes}>
            <View style={styles.acao}>
              <AppButton title="Limpar" variant="outline" onPress={limpar} />
            </View>
            <View style={styles.acao}>
              <AppButton title="Aplicar filtros" onPress={aplicar} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  inputLocal: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    height: 48,
    color: UI.navy,
    fontSize: 14,
  },
  painel: {
    maxHeight: "90%",
    backgroundColor: UI.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
  },
  cabecalho: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  titulo: {
    fontSize: 23,
    fontWeight: "800",
    color: UI.navy,
  },
  fechar: {
    fontSize: 22,
    color: UI.navy,
    padding: spacing.xs,
  },
  label: {
    color: UI.teal,
    fontSize: 12,
    fontWeight: "800",
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  opcoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  opcao: {
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  opcaoSelecionada: {
    backgroundColor: UI.navigation,
    borderColor: UI.navigation,
  },
  textoOpcao: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: "600",
  },
  textoOpcaoSelecionada: {
    color: "#FFFFFF",
  },
  ajuda: {
    color: UI.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.sm,
  },
  distancia: {
    color: UI.navy,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  acoes: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingTop: spacing.lg,
  },
  acao: {
    flex: 1,
  },
});
