import { useEffect, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { UI, spacing } from "@/styles/tokens";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import { EstadoSemConexao } from "@/modules/comum/components/EstadoSemConexao";
import {
  categoriasExplorar,
  publicacoesMock,
  type CategoriaPublicacao,
} from "@/modules/explorar/explorar.mock";

type Filtro = CategoriaPublicacao;
type ModoTeste = "normal" | "falha-uma-vez" | "falha-sempre";

type PrioridadeFiltro = "todas" | "Urgente" | "Alta" | "Média" | "Baixa";

const prioridades: PrioridadeFiltro[] = [
  "todas",
  "Urgente",
  "Alta",
  "Média",
  "Baixa",
];

// Normaliza distâncias dos mocks para ordenação.
// Aceita, por exemplo, "800 m" e "1,2 km".
function distanciaEmKm(valor: string): number {
  const numero = Number.parseFloat(valor.replace(",", "."));

  if (!Number.isFinite(numero)) {
    return Number.POSITIVE_INFINITY;
  }

  if (/\bkm\b/i.test(valor)) {
    return numero;
  }

  if (/\bm\b/i.test(valor)) {
    return numero / 1000;
  }

  return Number.POSITIVE_INFINITY;
}

export default function ExplorarScreen() {
  const { abrirFiltros } = useLocalSearchParams<{ abrirFiltros?: string }>();

  const [filtro, setFiltro] = useState<Filtro>("pedido");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"proximidade" | "titulo">("proximidade");

  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [prioridade, setPrioridade] = useState<PrioridadeFiltro>("todas");

  const [estadoCarregamento, setEstadoCarregamento] = useState<
    "carregando" | "sucesso" | "erro"
  >("carregando");

  // Controle visível somente em desenvolvimento. Nenhum acesso real à rede.
  const [modoTeste, setModoTeste] = useState<ModoTeste>("normal");
  const [tentandoNovamente, setTentandoNovamente] = useState(false);
  const falhaJaSimulada = useRef(false);

  // Abre os filtros ao receber o parâmetro da tela Início.
  useEffect(() => {
    if (abrirFiltros === "1") {
      setMostrarFiltros(true);
    }
  }, [abrirFiltros]);

  // Simula o carregamento e os erros de conexão.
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
    const textoBusca = busca.trim().toLowerCase();

    const resultado = publicacoesMock.filter((publicacao) => {
      const correspondeCategoria = publicacao.tipo === filtro;

      const correspondeBusca =
        !textoBusca ||
        publicacao.titulo.toLowerCase().includes(textoBusca) ||
        publicacao.descricao.toLowerCase().includes(textoBusca) ||
        publicacao.categoria.toLowerCase().includes(textoBusca) ||
        publicacao.local.toLowerCase().includes(textoBusca);

      const correspondePrioridade =
        filtro !== "pedido" ||
        prioridade === "todas" ||
        publicacao.prioridade === prioridade;

      return correspondeCategoria && correspondeBusca && correspondePrioridade;
    });

    return resultado.sort((a, b) => {
      if (ordem === "titulo") {
        return a.titulo.localeCompare(b.titulo, "pt-BR");
      }

      return distanciaEmKm(a.distancia) - distanciaEmKm(b.distancia);
    });
  }, [filtro, busca, ordem, prioridade]);

  return (
    <SafeAreaView style={styles.container}>
      {estadoCarregamento === "carregando" && !tentandoNovamente ? (
        <View style={styles.estadoContainer}>
          <Text style={styles.estadoTitulo}>Carregando oportunidades...</Text>
        </View>
      ) : estadoCarregamento === "erro" || tentandoNovamente ? (
        <View style={styles.telaFalha}>
          <View style={styles.cabecalhoFalha}>
            <Image
              source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
              style={styles.logoFalha}
              resizeMode="contain"
              accessibilityLabel="Bem Próximo"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir meu perfil"
              onPress={() => router.navigate("/principal/perfil")}
              style={styles.atalhoPerfil}
            >
              <SymbolView
                name={{ ios: "person.fill", android: "person", web: "person" }}
                size={23}
                tintColor={UI.teal}
              />
            </Pressable>
          </View>
          <EstadoSemConexao
            aoTentarNovamente={tentarNovamente}
            tentando={tentandoNovamente}
          />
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

              {/* Pesquisa e filtros */}
              <View style={styles.linhaBusca}>
                <View style={styles.buscaContainer}>
                  <SymbolView
                    name={{
                      ios: "magnifyingglass",
                      android: "search",
                      web: "search",
                    }}
                    tintColor={UI.muted}
                    size={20}
                  />

                  <TextInput
                    style={styles.inputBusca}
                    placeholder="Palavra-chave, categoria ou local"
                    placeholderTextColor={UI.muted}
                    value={busca}
                    onChangeText={setBusca}
                    accessibilityLabel="Pesquisar oportunidades"
                  />
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Abrir filtros"
                  accessibilityState={{ expanded: mostrarFiltros }}
                  onPress={() => setMostrarFiltros((atual) => !atual)}
                  style={styles.botaoAbrirFiltros}
                >
                  <SymbolView
                    name={{
                      ios: "slider.horizontal.3",
                      android: "tune",
                      web: "tune",
                    }}
                    tintColor={UI.navy}
                    size={22}
                  />
                </Pressable>
              </View>

              {/* Categorias do protótipo */}
              <View style={styles.faixaCategorias}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categorias}
                >
                  {categoriasExplorar.map((categoria) => {
                    const selecionada = filtro === categoria.id;

                    return (
                      <Pressable
                        key={categoria.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: selecionada }}
                        onPress={() => {
                          setFiltro(categoria.id);
                          setPrioridade("todas");
                        }}
                        style={[
                          styles.botaoCategoria,
                          selecionada && styles.categoriaSelecionada,
                        ]}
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
                </ScrollView>
              </View>

              {/* Painel de filtros */}
              {mostrarFiltros && (
                <View style={styles.painelFiltros}>
                  {filtro === "pedido" ? (
                    <>
                      <Text style={styles.painelTitulo}>
                        Filtrar por prioridade
                      </Text>

                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filtrosPrioridade}
                      >
                        {prioridades.map((opcao) => (
                          <Pressable
                            key={opcao}
                            accessibilityRole="button"
                            accessibilityState={{
                              selected: prioridade === opcao,
                            }}
                            onPress={() => setPrioridade(opcao)}
                            style={[
                              styles.botaoPrioridade,
                              prioridade === opcao &&
                                styles.prioridadeSelecionada,
                            ]}
                          >
                            <Text style={styles.textoPrioridade}>
                              {opcao === "todas" ? "Todas" : opcao}
                            </Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    </>
                  ) : (
                    <Text style={styles.textoAuxiliar}>
                      Não há filtros adicionais de demonstração para esta
                      categoria.
                    </Text>
                  )}

                  {/* Controles de teste preservados, apenas em DEV */}
                  {__DEV__ && (
                    <View style={styles.controlesTeste}>
                      <Text style={styles.controlesTitulo}>
                        TESTE DE CONEXÃO (MOCK)
                      </Text>

                      <View style={styles.opcoesTeste}>
                        {(
                          [
                            ["normal", "Normal"],
                            ["falha-uma-vez", "Falha 1 vez"],
                            ["falha-sempre", "Falha sempre"],
                          ] as const
                        ).map(([valor, titulo]) => (
                          <Pressable
                            key={valor}
                            accessibilityRole="button"
                            accessibilityState={{
                              selected: modoTeste === valor,
                            }}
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
                </View>
              )}

              {/* Resultados e ordenação */}
              <View style={styles.resultados}>
                <Text style={styles.resultadosTexto}>
                  {publicacoesFiltradas.length} resultados
                </Text>

                <View style={styles.ordenacao}>
                  <Text style={styles.ordenacaoLabel}>Ordenar:</Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Alterar ordenação"
                    onPress={() =>
                      setOrdem((atual) =>
                        atual === "proximidade" ? "titulo" : "proximidade",
                      )
                    }
                    style={styles.botaoOrdenacao}
                  >
                    <Text style={styles.textoOrdenacao}>
                      {ordem === "proximidade" ? "Mais próximos" : "Nome A–Z"} ⌄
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

      {__DEV__ && estadoCarregamento === "erro" && (
        <View style={styles.controlesTeste}>
          <Text style={styles.controlesTitulo}>TESTE DE CONEXÃO (MOCK)</Text>

          <View style={styles.opcoesTeste}>
            {(
              [
                ["normal", "Normal"],
                ["falha-uma-vez", "Falha 1 vez"],
                ["falha-sempre", "Falha sempre"],
              ] as const
            ).map(([valor, titulo]) => (
              <Pressable
                key={valor}
                accessibilityRole="button"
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
  telaFalha: {
    flex: 1,
  },
  cabecalhoFalha: {
    minHeight: 76,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoFalha: {
    width: 158,
    height: 62,
  },
  atalhoPerfil: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: UI.softBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  controlesTeste: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: UI.border,
    backgroundColor: UI.softBackground,
  },
  controlesTitulo: {
    fontSize: 10,
    color: UI.muted,
    textAlign: "center",
    fontWeight: "700",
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
    flex: 1,
    minWidth: 0,
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 28,
    paddingHorizontal: 14,
    gap: 10,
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
    alignItems: "center",
    gap: 3,
    padding: 4,
  },
  botaoCategoria: {
    paddingHorizontal: 11,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "transparent",
  },
  categoriaSelecionada: {
    backgroundColor: "#FFF2CA",
    borderColor: UI.orange,
  },
  textoCategoria: {
    color: UI.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  textoCategoriaSelecionada: {
    color: UI.navy,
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

  linhaBusca: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },

  botaoAbrirFiltros: {
    width: 49,
    height: 49,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  faixaCategorias: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 17,
    backgroundColor: UI.surface,
    marginBottom: 22,
    overflow: "hidden",
  },

  painelFiltros: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 14,
    backgroundColor: UI.surface,
    padding: 12,
    marginBottom: 18,
  },

  painelTitulo: {
    color: UI.navy,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },

  filtrosPrioridade: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },

  botaoPrioridade: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  prioridadeSelecionada: {
    borderColor: UI.orange,
    backgroundColor: "#FFF2CA",
  },

  textoPrioridade: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: "700",
  },

  textoAuxiliar: {
    color: UI.muted,
    fontSize: 12,
    lineHeight: 18,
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
