import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  Image,
  Pressable,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  rotuloSituacao,
  useDoacoes,
  resumoDoacao,
} from "@/modules/doacoes/service";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { spacing, UI } from "@/styles/tokens";

const abas = ["Em andamento", "Realizadas", "Recebidas", "Canceladas"] as const;

export default function HistoricoDoacoesScreen() {
  const { sessao } = useSessao();
  const { doacoes: registros, erro, carregando, recarregar } = useDoacoes();
  const doacoes = registros.map((d) => resumoDoacao(d, sessao?.user.id));
  const [aba, setAba] = useState<(typeof abas)[number]>("Em andamento");
  const itens = doacoes.filter((d) =>
    aba === "Em andamento"
      ? d.situacao !== "CONCLUIDA" && d.situacao !== "CANCELADA"
      : aba === "Canceladas"
        ? d.situacao === "CANCELADA"
        : d.situacao === "CONCLUIDA" &&
          d.direcao === (aba === "Realizadas" ? "realizada" : "recebida"),
  );
  return (
    <SafeAreaView style={styles.tela} edges={["top", "left", "right"]}>
      <FlatList
        data={itens}
        keyExtractor={(d) => d.id}
        contentContainerStyle={styles.conteudo}
        ListHeaderComponent={
          <View style={{ gap: spacing.md }}>
            <View style={styles.cabecalho}>
              <Pressable
                style={styles.voltar}
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={() => {
                  if (router.canGoBack()) router.back();
                  else router.replace("/principal/perfil");
                }}
              >
                <SymbolView
                  name={{
                    ios: "chevron.left",
                    android: "arrow_back",
                    web: "arrow_back",
                  }}
                  size={24}
                  tintColor={UI.navy}
                />
              </Pressable>
              <Image
                source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
                resizeMode="contain"
                style={styles.logo}
                accessibilityLabel="Bem Próximo"
              />
            </View>
            <Text accessibilityRole="header" style={styles.titulo}>
              Histórico
            </Text>
            <View style={styles.abas}>
              {abas.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aba === item }}
                  onPress={() => setAba(item)}
                  style={[styles.aba, aba === item && styles.abaAtiva]}
                >
                  <Text style={styles.abaTexto}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        refreshing={carregando}
        onRefresh={recarregar}
        ListEmptyComponent={
          <Pressable onPress={recarregar}>
            <Text style={styles.vazio}>
              {carregando
                ? "Carregando doações…"
                : erro || "Nenhuma doação nesta categoria."}
              {erro ? " Toque para tentar novamente." : ""}
            </Text>
          </Pressable>
        }
        renderItem={({ item: d }) => (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: "/doacao/[id]", params: { id: d.id } })
            }
            style={styles.cartao}
          >
            <View style={styles.icone}>
              <SymbolView
                name={{
                  ios: "shippingbox",
                  android: "inventory_2",
                  web: "inventory_2",
                }}
                size={24}
                tintColor={UI.muted}
              />
            </View>
            <View style={styles.dados}>
              <Text style={styles.nome}>{d.titulo}</Text>
              <Text style={styles.contexto}>
                Publicação: {d.publicacao.titulo}
              </Text>
              <Text style={styles.contexto}>{d.quantidade}</Text>
              <Text style={styles.contexto}>
                {d.participante} · {d.local}
              </Text>
              <Text style={styles.contexto}>{d.data}</Text>
            </View>
            <Text
              style={[
                styles.etiqueta,
                d.situacao === "CONCLUIDA" && styles.concluida,
                d.situacao === "CANCELADA" && styles.cancelada,
              ]}
            >
              {rotuloSituacao(d.situacao)}
            </Text>
            <SymbolView
              name={{
                ios: "chevron.right",
                android: "chevron_right",
                web: "chevron_right",
              }}
              size={18}
              tintColor={UI.muted}
            />
          </Pressable>
        )}
        ListFooterComponent={
          <Text style={styles.aviso}>Doações registradas na sua conta</Text>
        }
      />
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  cabecalho: { height: 52, alignItems: "center", justifyContent: "center" },
  voltar: {
    position: "absolute",
    left: 0,
    height: 44,
    width: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: UI.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: UI.surface,
  },
  logo: { width: 130, height: 45 },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: "800" },
  abas: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 4,
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: 12,
  },
  aba: {
    flex: 1,
    minWidth: 70,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 9,
    padding: 4,
    borderWidth: 1,
    borderColor: "transparent",
  },
  abaAtiva: { backgroundColor: "#FFF2CF", borderColor: UI.orange },
  abaTexto: {
    color: UI.navy,
    fontWeight: "700",
    textAlign: "center",
    fontSize: 13,
  },
  cartao: {
    minHeight: 104,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 15,
    padding: spacing.md,
  },
  icone: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: UI.softBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  dados: { flex: 1, gap: 3 },
  nome: { fontSize: 15, fontWeight: "800", color: UI.navy },
  contexto: { fontSize: 12, color: UI.muted },
  etiqueta: {
    backgroundColor: "#FFF0C5",
    color: "#754900",
    fontWeight: "700",
    fontSize: 11,
    padding: 5,
    borderRadius: 12,
    overflow: "hidden",
    maxWidth: 85,
    textAlign: "center",
  },
  concluida: { backgroundColor: "#E2F3E5", color: "#176B38" },
  cancelada: { backgroundColor: "#FCE5E1", color: UI.error },
  vazio: { padding: spacing.xl, textAlign: "center", color: UI.muted },
  aviso: { textAlign: "center", color: UI.muted, fontSize: 12 },
});
