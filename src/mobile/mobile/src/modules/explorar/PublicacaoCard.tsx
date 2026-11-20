import { Pressable, StyleSheet, Text, View } from "react-native";
import { UI, spacing } from "@/styles/tokens";
import type { Oportunidade } from "@/modules/oportunidades/types";

interface Props {
  publicacao: Oportunidade;
  onPress?: () => void;
}

const coresTipo = {
  pedido: "#FEAA01",
  oferta: "#0A715C",
  campanha: "#315D91",
  instituicao: "#7653A6",
};

const nomesTipo = {
  pedido: "PEDIDO",
  oferta: "OFERTA",
  campanha: "CAMPANHA",
  instituicao: "INSTITUIÇÃO",
};

export default function PublicacaoCard({ publicacao, onPress }: Props) {
  const cor = coresTipo[publicacao.tipo];
  const tiposDeItem = new Set(publicacao.itens.map((item) => item.nome)).size;
  let resumoItens = "Sem itens informados";

  if (publicacao.tipo === "instituicao") {
    resumoItens = "Instituição cadastrada";
  } else if (tiposDeItem === 1) {
    resumoItens = "1 tipo de item";
  } else if (tiposDeItem > 1) {
    resumoItens = `${tiposDeItem} tipos de item`;
  }

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.topo}>
        <View style={[styles.etiqueta, { backgroundColor: `${cor}18` }]}>
          <Text style={[styles.etiquetaTexto, { color: cor }]}>
            {nomesTipo[publicacao.tipo]}
          </Text>
        </View>

        {publicacao.prioridade ? (
          <Text style={styles.prioridade}>
            Prioridade {publicacao.prioridade}
          </Text>
        ) : null}
      </View>

      <Text style={styles.titulo}>{publicacao.titulo}</Text>

      <Text style={styles.categoria}>{publicacao.categoria}</Text>

      <Text style={styles.descricao}>{publicacao.descricao}</Text>

      <Text style={styles.quantidade}>{resumoItens}</Text>

      <View style={styles.rodape}>
        <Text style={styles.local}>{publicacao.local}</Text>

        
      </View>

      {publicacao.status ? (
        <Text style={styles.status}>{publicacao.status}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: UI.surface,
    borderRadius: 18,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: UI.border,
  },
  topo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  categoria: {
    color: UI.teal,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  etiqueta: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  etiquetaTexto: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  prioridade: {
    color: UI.error,
    fontSize: 11,
    fontWeight: "700",
  },
  titulo: {
    color: UI.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  descricao: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  quantidade: {
    color: UI.teal,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  rodape: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  local: {
    color: UI.muted,
    fontSize: 11,
    flex: 1,
  },
  distancia: {
    color: UI.navy,
    fontSize: 11,
    fontWeight: "700",
  },
  status: {
    color: UI.teal,
    fontSize: 11,
    fontWeight: "700",
    marginTop: spacing.sm,
  },
});
