
import { router, useLocalSearchParams } from "expo-router";
import {
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { buscarMinhaPublicacao } from "@/modules/publicacao/mocks/minhasPublicacoes.mock";
import { UI } from "@/styles/tokens";

const ACOES = {
  editar: {
    titulo: "Editar publicação",
    descricao:
      "A edição desta publicação será implementada na UI-D02.",
  },
  cancelar: {
    titulo: "Cancelar publicação",
    descricao:
      "O cancelamento será implementado na UI-D03.",
  },
  acompanhar: {
    titulo: "Acompanhar publicação",
    descricao:
      "O acompanhamento será implementado na UI-D04.",
  },
} as const;

export default function AcaoPublicacaoScreen() {
  const { id, acao } = useLocalSearchParams<{
    id?: string;
    acao?: string;
  }>();

  const publicacao = buscarMinhaPublicacao(id ?? "");

  const dadosAcao =
    acao && acao in ACOES
      ? ACOES[acao as keyof typeof ACOES]
      : null;

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/publicacao/minhas");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text
          style={styles.titulo}
          accessibilityRole="header"
        >
          {dadosAcao?.titulo ?? "Ação indisponível"}
        </Text>

        <Text style={styles.subtitulo}>
          {publicacao?.titulo ?? "Publicação não encontrada"}
        </Text>

        <Text style={styles.descricao}>
          {publicacao && dadosAcao
            ? dadosAcao.descricao
            : "Não foi possível identificar a publicação ou a ação solicitada."}
        </Text>

        <Text style={styles.aviso}>
          Nenhuma alteração foi realizada.
          Esta é apenas uma demonstração de navegação.
        </Text>

        <AppButton
          title="Voltar aos detalhes"
          onPress={voltar}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    justifyContent: "center",
    padding: 24,
    gap: 20,
  },
  titulo: {
    color: UI.navy,
    fontSize: 27,
    fontWeight: "800",
  },
  subtitulo: {
    color: UI.teal,
    fontSize: 18,
    fontWeight: "700",
  },
  descricao: {
    color: UI.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  aviso: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
  },
});
