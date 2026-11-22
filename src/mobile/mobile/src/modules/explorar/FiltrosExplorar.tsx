import { useEffect, useState } from "react";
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
import type { CategoriaPublicacao } from "./explorar.mock";

export type OrdemExplorar = "proximidade" | "recentes" | "prioridade" | "nome";

export interface OpcoesFiltros {
  tipo: "todos" | CategoriaPublicacao;
  categoria: string;
  prioridade: "Todas" | "Alta" | "Média" | "Baixa";
  local: string;
  distanciaMaxima: number | null;
  ordem: OrdemExplorar;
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

const opcoesCategoria = [
  "Todas",
  "Alimentos",
  "Roupas",
  "Higiene",
  "Educação",
  "Brinquedos",
  "Outros",
  "Vestuário",
  "ONG",
  "Móveis",
];

const opcoesPrioridade = ["Todas", "Alta", "Média", "Baixa"] as const;

const opcoesOrdem: { id: OrdemExplorar; label: string }[] = [
  { id: "proximidade", label: "Mais próximos" },
  { id: "recentes", label: "Mais recentes" },
  { id: "prioridade", label: "Maior prioridade" },
  { id: "nome", label: "Nome A–Z" },
];

export const filtrosIniciais: OpcoesFiltros = {
  tipo: "todos",
  categoria: "Todas",
  prioridade: "Todas",
  local: "",
  distanciaMaxima: null,
  ordem: "proximidade",
};

export default function FiltrosExplorar({
  visivel,
  filtros,
  onFechar,
  onAplicar,
  onLimpar,
}: Props) {
  const [rascunho, setRascunho] = useState(filtros);
  const [limparBuscaPendente, setLimparBuscaPendente] = useState(false);

  useEffect(() => {
    if (visivel) {
      setRascunho(filtros);
      setLimparBuscaPendente(false);
    }
  }, [visivel, filtros]);

  function atualizar<K extends keyof OpcoesFiltros>(
    campo: K,
    valor: OpcoesFiltros[K],
  ) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  function limpar() {
    setRascunho(filtrosIniciais);
    setLimparBuscaPendente(true);
  }

  function aplicar() {
    onAplicar(rascunho);

    if (limparBuscaPendente) {
      onLimpar();
    }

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
      visible={visivel}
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
                opcao(item.label, rascunho.tipo === item.id, () =>
                  atualizar("tipo", item.id),
                ),
              )}
            </View>

            <Text style={styles.label}>CATEGORIA</Text>
            <View style={styles.opcoes}>
              {opcoesCategoria.map((categoria) =>
                opcao(categoria, rascunho.categoria === categoria, () =>
                  atualizar("categoria", categoria),
                ),
              )}
            </View>

            <Text style={styles.label}>PRIORIDADE</Text>
            <View style={styles.opcoes}>
              {opcoesPrioridade.map((prioridade) =>
                opcao(prioridade, rascunho.prioridade === prioridade, () =>
                  atualizar("prioridade", prioridade),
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

            <Text style={styles.distancia}>
              {rascunho.distanciaMaxima === null
                ? "Sem limite de distância"
                : `Até ${rascunho.distanciaMaxima} km`}
            </Text>

            <View style={styles.opcoes}>
              {opcao("Sem limite", rascunho.distanciaMaxima === null, () =>
                atualizar("distanciaMaxima", null),
              )}

              {[1, 2, 3, 4, 5].map((distancia) =>
                opcao(
                  `${distancia} km`,
                  rascunho.distanciaMaxima === distancia,
                  () => atualizar("distanciaMaxima", distancia),
                ),
              )}
            </View>

            <Text style={styles.ajuda}>
              Distâncias simuladas para demonstração. Não representam sua
              localização real.
            </Text>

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
