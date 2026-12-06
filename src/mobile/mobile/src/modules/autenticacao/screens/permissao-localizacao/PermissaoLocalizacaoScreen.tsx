import { AppHeader } from '@/components/navigation/AppHeader';
import { useLocalizacao } from "@/modules/localizacao/LocalizacaoContext";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";

import { ScrollView, Text, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { UI } from "@/styles/tokens";

import { styles } from "./permissao-localizacao.styles";

export default function PermissaoLocalizacaoScreen() {
  const { alterarUso, erro, salvando, carregando } = useLocalizacao();
  async function permitirLocalizacao() {
    if (await alterarUso(true)) router.replace("/principal");
  }
  async function continuarSemLocalizacao() {
    await alterarUso(false);
    router.replace("/principal");
  }
  const mensagemFeedback = erro;

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <AppHeader onBack={() => { if(router.canGoBack()) router.back(); else router.replace('/principal'); }} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Conteúdo principal */}
          <View style={styles.main}>
            {/* Ícone de localização */}
            <View style={styles.iconCircle}>
              <SymbolView
                name={{
                  ios: "mappin",
                  android: "location_on",
                  web: "location_on",
                }}
                size={55}
                tintColor={UI.teal}
              />
            </View>

            {/* Título */}
            <Text style={styles.title}>
              Encontre doações{"\n"}perto de você
            </Text>

            {/* Explicação */}
            <Text style={styles.description}>
              Usamos sua localização apenas para mostrar necessidades, ofertas e
              campanhas próximas. O uso é opcional e depende da sua autorização.
              A posição é enviada à API do Bem Próximo para calcular distâncias;
              não é incluída no mapa externo.
            </Text>

            {/* Informação de privacidade */}
            <View style={styles.informationCard}>
              <SymbolView
                name={{
                  ios: "shield",
                  android: "shield",
                  web: "shield",
                }}
                size={30}
                tintColor={UI.teal}
              />

              <View style={styles.informationContent}>
                <Text style={styles.informationTitle}>Você no controle</Text>

                <Text style={styles.informationDescription}>
                  Dá para desativar a localização quando quiser, em Privacidade.
                </Text>
              </View>
            </View>

            {/* Retorno das ações nesta etapa */}
            {mensagemFeedback ? (
              <View
                style={styles.feedbackCard}
                accessibilityLiveRegion="polite"
              >
                <Text style={styles.feedbackText}>{mensagemFeedback}</Text>
              </View>
            ) : null}
          </View>

          {/* Botões inferiores */}
          <View style={styles.footer}>
            <AppButton
              title="Permitir localização"
              onPress={() => void permitirLocalizacao()}
              disabled={salvando || carregando}
            />

            <AppButton
              title="Agora não"
              variant="outline"
              onPress={() => void continuarSemLocalizacao()}
              disabled={salvando || carregando}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
