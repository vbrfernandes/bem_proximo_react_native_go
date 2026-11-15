import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { UI, spacing } from "@/styles/tokens";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import {
  categoriasExplorar,
  publicacoesMock,
  type CategoriaPublicacao,
} from "@/modules/explorar/explorar.mock";

type Filtro = "todos" | CategoriaPublicacao;

export default function ExplorarScreen() {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"proximidade" | "titulo">("proximidade");
  const [estadoCarregamento, setEstadoCarregamento] = useState<
    "carregando" | "sucesso" | "erro"
  >("carregando");

  const SIMULAR_FALHA = false;

  useEffect(() => {
    if (estadoCarregamento !== "carregando") return;

    const temporizador = setTimeout(() => {
      setEstadoCarregamento(SIMULAR_FALHA ? "erro" : "sucesso");
    }, 800);

    return () => clearTimeout(temporizador);
  }, [estadoCarregamento]);

  const publicacoesFiltradas = useMemo(() => {
    const resultado = publicacoesMock.filter((publicacao) => {
      const correspondeCategoria =
        filtro === "todos" || publicacao.tipo === filtro;

      const textoBusca = busca.trim().toLowerCase();

      const correspondeBusca =
        !textoBusca ||
        publicacao.titulo.toLowerCase().includes(textoBusca) ||
        publicacao.descricao.toLowerCase().includes(textoBusca) ||
        publicacao.categoria.toLowerCase().includes(textoBusca) ||
        publicacao.local.toLowerCase().includes(textoBusca);

      return correspondeCategoria && correspondeBusca;
    });

    return resultado.sort((a, b) => {
      if (ordem === "titulo") {
        return a.titulo.localeCompare(b.titulo);
      }

      const distanciaA = Number(
        a.distancia.replace(",", ".").replace(" km", ""),
      );
      const distanciaB = Number(
        b.distancia.replace(",", ".").replace(" km", ""),
      );

      return distanciaA - distanciaB;
    });
  }, [filtro, busca, ordem]);

  return (
    <SafeAreaView style={styles.container}>
      {estadoCarregamento === "carregando" ? (
        <View style={styles.estadoContainer}>
          <Text style={styles.estadoTitulo}>Carregando oportunidades...</Text>
        </View>
      ) : estadoCarregamento === "erro" ? (
        <View style={styles.estadoContainer}>
          <Text style={styles.estadoTitulo}>
            Não foi possível carregar a página.
          </Text>
          <Text style={styles.estadoDescricao}>
            Verifique sua conexão e tente novamente.
          </Text>
          <Pressable
            style={styles.botaoTentarNovamente}
            onPress={() => setEstadoCarregamento("carregando")}
          >
            <Text style={styles.textoTentarNovamente}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={publicacoesFiltradas}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PublicacaoCard
              publicacao={item}
              onPress={() => {
                Alert.alert(
                  item.titulo,
                  `${item.descricao}\n\nCategoria: ${item.categoria}\nLocal: ${item.local}`,
                  [{ text: "Fechar" }],
                );
              }}
            />
          )}
          contentContainerStyle={styles.lista}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              <Text style={styles.titulo} accessibilityRole="header">
                Explorar
              </Text>

              <Text style={styles.subtitulo}>
                Encontre oportunidades para ajudar e transformar vidas.
              </Text>

              <View style={styles.buscaContainer}>
                <Text style={styles.iconeBusca}>⌕</Text>
                <TextInput
                  style={styles.inputBusca}
                  placeholder="Buscar oportunidades..."
                  placeholderTextColor={UI.muted}
                  value={busca}
                  onChangeText={setBusca}
                  accessibilityLabel="Buscar oportunidades"
                />
              </View>

              <Text style={styles.labelCategorias}>CATEGORIAS</Text>

              <View style={styles.categorias}>
                {categoriasExplorar.map((categoria) => {
                  const selecionada = filtro === categoria.id;

                  return (
                    <Pressable
                      key={categoria.id}
                      onPress={() => setFiltro(categoria.id)}
                      style={[
                        styles.botaoCategoria,
                        selecionada && styles.categoriaSelecionada,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: selecionada }}
                    >
                      <Text
                        style={[
                          styles.textoCategoria,
                          selecionada && styles.textoCategoriaSelecionada,
                        ]}
                      >
                        {categoria.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.resultados}>
                <Text style={styles.resultadosTexto}>
                  {publicacoesFiltradas.length}{" "}
                  {publicacoesFiltradas.length === 1
                    ? "oportunidade encontrada"
                    : "oportunidades encontradas"}
                </Text>

                <View style={styles.ordenacao}>
                  <Text style={styles.ordenacaoLabel}>Ordenar:</Text>

                  <Pressable
                    onPress={() =>
                      setOrdem(
                        ordem === "proximidade" ? "titulo" : "proximidade",
                      )
                    }
                    style={styles.botaoOrdenacao}
                  >
                    <Text style={styles.textoOrdenacao}>
                      {ordem === "proximidade" ? "Mais próximos" : "Nome A–Z"} ⇅
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.vazio}>
              <Text style={styles.vazioTitulo}>
                Nenhuma oportunidade encontrada
              </Text>
              <Text style={styles.vazioTexto}>
                Tente outra busca ou selecione uma categoria diferente.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  estadoContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  estadoTitulo: {
    color: UI.navy,
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  estadoDescricao: {
    color: UI.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
  botaoTentarNovamente: {
    backgroundColor: UI.navigation,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
    marginTop: spacing.lg,
  },
  textoTentarNovamente: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  container: {
    flex: 1,
    backgroundColor: UI.background,
  },
  lista: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  titulo: {
    color: UI.navy,
    fontSize: 29,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  subtitulo: {
    color: UI.muted,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: spacing.lg,
  },
  buscaContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 15,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  iconeBusca: {
    fontSize: 25,
    color: UI.muted,
    marginRight: spacing.sm,
  },
  inputBusca: {
    flex: 1,
    height: 50,
    color: UI.navy,
    fontSize: 14,
  },
  labelCategorias: {
    color: UI.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  categorias: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  botaoCategoria: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
  },
  categoriaSelecionada: {
    backgroundColor: UI.navigation,
    borderColor: UI.navigation,
  },
  textoCategoria: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: "700",
  },
  textoCategoriaSelecionada: {
    color: "#FFFFFF",
  },
  resultados: {
    marginBottom: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  ordenacao: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  ordenacaoLabel: {
    color: UI.muted,
    fontSize: 11,
  },
  botaoOrdenacao: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textoOrdenacao: {
    color: UI.navy,
    fontSize: 11,
    fontWeight: "700",
  },

  resultadosTexto: {
    color: UI.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  vazio: {
    alignItems: "center",
    padding: spacing.xl,
    backgroundColor: UI.surface,
    borderRadius: 18,
    marginTop: spacing.md,
  },
  vazioTitulo: {
    color: UI.navy,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  vazioTexto: {
    color: UI.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
});
