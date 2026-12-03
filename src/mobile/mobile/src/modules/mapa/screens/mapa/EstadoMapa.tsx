import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { UI } from "@/styles/tokens";
import { styles } from "./mapa.styles";

export function EstadoMapa({
  titulo,
  descricao,
  carregando = false,
  aoTentarNovamente,
  aoAbrirLista,
}: {
  titulo: string;
  descricao: string;
  carregando?: boolean;
  aoTentarNovamente?: () => void;
  aoAbrirLista?: () => void;
}) {
  return (
    <View style={styles.estadoMapa} accessibilityLiveRegion="polite">
      <View style={styles.malha} pointerEvents="none" accessible={false}>
        <View style={[styles.ruaVertical, { left: "18%" }]} />
        <View style={[styles.ruaVertical, { left: "70%" }]} />
        <View style={[styles.ruaHorizontal, { top: "24%" }]} />
        <View style={[styles.ruaHorizontal, { top: "72%" }]} />
      </View>
      <View style={styles.cartaoEstado}>
        <View style={styles.iconeEstado}>
          {carregando ? (
            <ActivityIndicator size="large" color={UI.teal} />
          ) : (
            <SymbolView
              name={{ ios: "map", android: "map", web: "map" }}
              tintColor={UI.teal}
              size={32}
            />
          )}
        </View>
        <Text style={styles.tituloEstado} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={styles.descricaoEstado}>{descricao}</Text>
        {aoTentarNovamente && (
          <View style={styles.acaoEstado}>
            <AppButton title="Tentar novamente" onPress={aoTentarNovamente} />
          </View>
        )}
        {aoAbrirLista && (
          <Pressable
            accessibilityRole="button"
            style={styles.linkEstado}
            onPress={aoAbrirLista}
          >
            <Text style={styles.textoLink}>Ver oportunidades em lista</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
