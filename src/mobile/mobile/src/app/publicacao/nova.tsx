
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { UI } from "@/styles/tokens";

export default function NovaPublicacaoScreen() {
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
          Nova publicação
        </Text>

        <Text style={styles.descricao}>
          Escolha o tipo de publicação que deseja criar.
        </Text>

        <View style={styles.opcoes}>
          <AppButton
            title="Publicar necessidade (em breve)"
            disabled
            onPress={() => {}}
          />

          <AppButton
            title="Publicar oferta"
            onPress={() => router.push("/publicacao/oferta")}
          />

          <AppButton
            title="Criar campanha"
            onPress={() => router.push("/publicacao/campanha")}
          />
        </View>

        <AppButton
          title="Voltar"
          variant="outline"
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
    paddingHorizontal: 24,
    gap: 20,
  },
  titulo: {
    color: UI.navy,
    fontSize: 28,
    fontWeight: "800",
  },
  descricao: {
    color: UI.muted,
    fontSize: 15,
    lineHeight: 23,
  },
  opcoes: {
    gap: 12,
    marginVertical: 16,
  },
});
