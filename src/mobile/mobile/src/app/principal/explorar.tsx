import { useEffect, useMemo, useRef, useState } from "react";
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
import FiltrosExplorar, {
  filtrosIniciais,
  type OpcoesFiltros,
} from "@/modules/explorar/FiltrosExplorar";
import { EstadoSemConexao } from "@/modules/comum/components/EstadoSemConexao";
import {
  categoriasExplorar,
  publicacoesMock,
} from "@/modules/explorar/explorar.mock";

export default function ExplorarScreen() {
  const [filtros, setFiltros] = useState<OpcoesFiltros>(filtrosIniciais);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [busca, setBusca] = useState("");
  const [estadoCarregamento, setEstadoCarregamento] = useState<
    "carregando" | "sucesso" | "erro"
  >("carregando");

  const [tentandoNovamente, setTentandoNovamente] = useState(false);

  type ModoTeste = "normal" | "falha-uma-vez" | "falha-sempre";

  const [modoTeste, setModoTeste] = useState<ModoTeste>("normal");
  const falhaJaSimulada = useRef(false);
  useEffect(() => {
    if (estadoCarregamento !== "carregando") return;

    const temporizador = setTimeout(() => {
      const falhou =
        modoTeste === "falha-sempre" ||
        (modoTeste === "falha-uma-vez" && !falhaJaSimulada.current);

      if (modoTeste === "falha-uma-vez" && falhou) {
        falhaJaSimulada.current = true;
      }

      setTentandoNovamente(false);
      setEstadoCarregamento(falhou ? "erro" : "sucesso");
    }, 800);

    return () => clearTimeout(temporizador);
  }, [estadoCarregamento, modoTeste]);

  function tentarNovamente() {
    if (tentandoNovamente) return;

    setTentandoNovamente(true);
    setEstadoCarregamento("carregando");
  }

  function selecionarModoTeste(novoModo: ModoTeste) {
    falhaJaSimulada.current = false;
    setTentandoNovamente(false);
    setModoTeste(novoModo);
    setEstadoCarregamento("carregando");
  }

  const publicacoesFiltradas = useMemo(() => {
    const resultado = publicacoesMock.filter((publicacao) => {
      const correspondeTipo =
        filtros.tipo === "todos" || publicacao.tipo === filtros.tipo;

      const correspondeCategoria =
        filtros.categoria === "Todas" ||
        publicacao.categoria.toLowerCase() === filtros.categoria.toLowerCase();

      const correspondePrioridade =
        filtros.prioridade === "Todas" ||
        publicacao.prioridade === filtros.prioridade;

      const correspondeLocal =
        !filtros.local.trim() ||
        publicacao.local
          .toLowerCase()
          .includes(filtros.local.trim().toLowerCase());

      const distancia = Number(
        publicacao.distancia.replace(",", ".").replace(" km", ""),
      );

      const correspondeDistancia =
        filtros.distanciaMaxima === null ||
        distancia <= filtros.distanciaMaxima;

      const textoBusca = busca.trim().toLowerCase();

      const correspondeBusca =
        !textoBusca ||
        publicacao.titulo.toLowerCase().includes(textoBusca) ||
        publicacao.descricao.toLowerCase().includes(textoBusca) ||
        publicacao.categoria.toLowerCase().includes(textoBusca) ||
        publicacao.local.toLowerCase().includes(textoBusca);

      return (
        correspondeTipo &&
        correspondeCategoria &&
        correspondePrioridade &&
        correspondeLocal &&
        correspondeDistancia &&
        correspondeBusca
      );
    });

    return resultado.sort((a, b) => {
      if (filtros.ordem === "prioridade") {
        const prioridades = { Alta: 3, Média: 2, Baixa: 1 };

        return (
          (prioridades[b.prioridade ?? "Baixa"] ?? 0) -
          (prioridades[a.prioridade ?? "Baixa"] ?? 0)
        );
      }
      if (filtros.ordem === "recentes") {
        return new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime();
      }
      if (filtros.ordem === "proximidade") {
        const distanciaA = Number(
          a.distancia.replace(",", ".").replace(" km", ""),
        );
        const distanciaB = Number(
          b.distancia.replace(",", ".").replace(" km", ""),
        );

        return distanciaA - distanciaB;
      }

      if (filtros.ordem === "nome") {
        return a.titulo.localeCompare(b.titulo, "pt-BR", {
          sensitivity: "base",
        });
      }

      return 0;
    });
  }, [filtros, busca]);

  return (
    <SafeAreaView style={styles.container}>
      {estadoCarregamento === "carregando" && !tentandoNovamente ? (
        <View style={styles.estadoContainer}>
          <Text style={styles.estadoTitulo}>Carregando oportunidades...</Text>
        </View>
      ) : estadoCarregamento === "erro" || tentandoNovamente ? (
        <EstadoSemConexao
          tentando={tentandoNovamente}
          aoTentarNovamente={tentarNovamente}
        />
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
                  const selecionada = filtros.tipo === categoria.id;

                  return (
                    <Pressable
                      key={categoria.id}
                      onPress={() =>
                        setFiltros((atual) => ({
                          ...atual,
                          tipo: categoria.id,
                        }))
                      }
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
                    onPress={() => setMostrarFiltros(true)}
                    style={styles.botaoOrdenacao}
                  >
                    <Text style={styles.textoOrdenacao}>Filtros ⇅</Text>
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
      <FiltrosExplorar
        visivel={mostrarFiltros}
        filtros={filtros}
        onFechar={() => setMostrarFiltros(false)}
        onAplicar={setFiltros}
        onLimpar={() => setBusca("")}
      />

{__DEV__ && (
  <View style={styles.controlesTeste}>
    <Text style={styles.controlesTitulo}>TESTE DE CONEXÃO (MOCK)</Text>

    <View style={styles.opcoesTeste}>
      {([
        ["normal", "Normal"],
        ["falha-uma-vez", "Falha 1 vez"],
        ["falha-sempre", "Falha sempre"],
      ] as const).map(([valor, titulo]) => (
        <Pressable
          key={valor}
          accessibilityRole="button"
          accessibilityState={{ selected: modoTeste === valor }}
          onPress={() => selecionarModoTeste(valor)}
          style={[
            styles.botaoTeste,
            modoTeste === valor && styles.botaoTesteAtivo,
          ]}
        >
          <Text style={styles.textoTeste}>{titulo}</Text>
        </Pressable>
      ))}
    </View>
  </View>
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
    controlesTeste: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: UI.border,
    backgroundColor: UI.surface,
  },
  controlesTitulo: {
    color: UI.muted,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
  },
  opcoesTeste: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  botaoTeste: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: UI.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  botaoTesteAtivo: {
    backgroundColor: UI.orange,
  },
  textoTeste: {
    color: UI.navy,
    fontSize: 11,
    fontWeight: "700",
  },
});
