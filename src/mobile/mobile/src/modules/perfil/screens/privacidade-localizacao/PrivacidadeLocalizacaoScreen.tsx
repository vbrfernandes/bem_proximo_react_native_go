import { useState } from "react";
import { router } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useLocalizacao } from "@/modules/localizacao/LocalizacaoContext";
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { UI } from "@/styles/tokens";
import { styles } from "./privacidade-localizacao.styles";

type Icone = SymbolViewProps["name"];

const ICONES = {
  voltar: { ios: "chevron.left", android: "arrow_back", web: "arrow_back" },
  localizacao: { ios: "location", android: "my_location", web: "my_location" },
  mapa: { ios: "mappin", android: "location_on", web: "location_on" },
  termos: { ios: "doc.text", android: "description", web: "description" },
  privacidade: { ios: "shield", android: "shield", web: "shield" },
  proximo: {
    ios: "chevron.right",
    android: "chevron_right",
    web: "chevron_right",
  },
} satisfies Record<string, Icone>;

type PreferenciaProps = {
  titulo: string;
  descricao: string;
  icone: Icone;
  valor: boolean;
  aoAlterar: (novoValor: boolean) => void;
  desabilitada: boolean;
};

function Preferencia({
  titulo,
  descricao,
  icone,
  valor,
  aoAlterar,
  desabilitada,
}: PreferenciaProps) {
  return (
    <View style={styles.card}>
      <SymbolView name={icone} size={23} tintColor={UI.teal} />
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{titulo}</Text>
        <Text style={styles.cardDescription}>{descricao}</Text>
      </View>
      <Switch
        value={valor}
        onValueChange={aoAlterar}
        disabled={desabilitada}
        trackColor={{ false: UI.border, true: UI.orange }}
        thumbColor={UI.surface}
        ios_backgroundColor={UI.border}
        accessibilityLabel={titulo}
        accessibilityHint="Preferência salva na sua conta."
      />
    </View>
  );
}

type DocumentoProps = {
  titulo: string;
  descricao: string;
  icone: Icone;
  aoAbrir: () => void;
};

function Documento({ titulo, descricao, icone, aoAbrir }: DocumentoProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={aoAbrir}
      style={({ pressed }) => [
        styles.card,
        styles.documentCard,
        pressed && styles.pressed,
      ]}
    >
      <SymbolView name={icone} size={23} tintColor={UI.teal} />
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{titulo}</Text>
        <Text style={styles.cardDescription}>{descricao}</Text>
      </View>
      <SymbolView name={ICONES.proximo} size={17} tintColor={UI.muted} />
    </Pressable>
  );
}

/** Tela 38 — consentimento independente da visibilidade pública. */
export default function PrivacidadeLocalizacaoScreen() {
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);
  const {
    preferencias,
    alterarUso,
    alterarMapa,
    carregando,
    salvando,
    erro,
    atualizar,
  } = useLocalizacao();
  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace("/principal/perfil");
  }

  function documentoIndisponivel(nome: string) {
    Alert.alert(
      nome,
      "O documento ainda não está disponível no aplicativo. Nenhum link externo foi aberto.",
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.navigationHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar ao perfil"
              onPress={voltar}
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView name={ICONES.voltar} size={24} tintColor={UI.navy} />
            </Pressable>
            <Image
              source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Bem Próximo"
            />
          </View>

          <Text style={styles.screenTitle} accessibilityRole="header">
            Privacidade e{"\n"}localização
          </Text>

          <View style={styles.cardsGroup}>
            <Preferencia
              titulo="Usar minha localização"
              descricao="Mostra itens e campanhas perto de você."
              icone={ICONES.localizacao}
              valor={preferencias.usar_localizacao}
              aoAlterar={(v) => void alterarUso(v)}
              desabilitada={carregando || salvando}
            />
            <Preferencia
              titulo="Aparecer no mapa"
              descricao="Ponto aproximado para pessoas; exato para instituições."
              icone={ICONES.mapa}
              valor={preferencias.aparecer_mapa}
              aoAlterar={(v) => void alterarMapa(v)}
              desabilitada={carregando || salvando}
            />
            <Documento
              titulo="Termos de uso"
              descricao="Leia as regras da plataforma."
              icone={ICONES.termos}
              aoAbrir={() => documentoIndisponivel("Termos de uso")}
            />
            <Documento
              titulo="Política de privacidade"
              descricao="Veja como tratamos seus dados."
              icone={ICONES.privacidade}
              aoAbrir={() => documentoIndisponivel("Política de privacidade")}
            />
          </View>

          {erro && (
            <View style={styles.feedback} accessibilityRole="alert">
              <Text style={styles.feedbackText}>{erro}</Text>
              <Pressable
                onPress={() => void atualizar()}
                accessibilityRole="button"
                style={styles.retryButton}
              >
                <Text style={styles.detailLink}>Tentar novamente</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.details}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: mostrarDetalhes }}
              onPress={() => setMostrarDetalhes((valor) => !valor)}
              style={styles.detailsHeader}
            >
              <SymbolView
                name={ICONES.privacidade}
                size={18}
                tintColor={UI.muted}
              />
              <Text style={styles.detailsTitle}>
                Como usamos sua localização
              </Text>
              <SymbolView
                name={
                  mostrarDetalhes
                    ? {
                        ios: "chevron.up",
                        android: "expand_less",
                        web: "expand_less",
                      }
                    : {
                        ios: "chevron.down",
                        android: "expand_more",
                        web: "expand_more",
                      }
                }
                size={14}
                tintColor={UI.muted}
              />
            </Pressable>
            {mostrarDetalhes && (
              <View style={styles.detailsContent}>
                <Text style={styles.detailText}>
                  As opções são independentes. O mapa usa o endereço cadastrado,
                  nunca a posição do aparelho. Ao desativar a visibilidade, suas
                  publicações continuam na busca por localidade, sem pontos ou
                  distâncias.
                </Text>
                <Text style={styles.detailText}>
                  Para localizar endereços, enviamos ao Geoapify somente o
                  endereço, sem nome, documento, complemento ou posição do
                  aparelho. O processamento ocorre na União Europeia; o provedor
                  informa que registros de consultas bem-sucedidas geralmente
                  são mantidos por até 24 horas.
                </Text>
                <Pressable
                  accessibilityRole="link"
                  onPress={() =>
                    void Linking.openURL(
                      "https://www.geoapify.com/privacy-policy/",
                    )
                  }
                  style={styles.providerLink}
                >
                  <Text style={styles.detailLink}>Privacidade do Geoapify</Text>
                  <SymbolView
                    name={ICONES.proximo}
                    size={13}
                    tintColor={UI.teal}
                  />
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
