import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { UI, spacing } from "@/styles/tokens";

/** Atribuição exigida pelo plano gratuito, próxima aos dados geocodificados. */
export function CreditoGeocodificacao() {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Powered by Geoapify: fonte da geocodificação"
      onPress={() => void Linking.openURL("https://www.geoapify.com/")}
      style={styles.link}
    >
      <Text style={styles.texto}>
        Powered by Geoapify · © OpenStreetMap contributors
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  link: { paddingVertical: spacing.sm },
  texto: { color: UI.muted, fontSize: 12, textAlign: "center" },
});
