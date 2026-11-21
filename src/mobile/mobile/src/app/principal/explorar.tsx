import { useEffect, useMemo, useRef, useState } from "react";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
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

type Filtro = "todos" | CategoriaPublicacao;
type ModoTeste = "normal" | "falha-uma-vez" | "falha-sempre";

export default function ExplorarScreen() {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"proximidade" | "titulo">("proximidade");
  const [estadoCarregamento, setEstadoCarregamento] = useState<
    "carregando" | "sucesso" | "erro"
  >("carregando");

  // Controle visível somente em desenvolvimento. Nenhum acesso real à rede.
  const [modoTeste, setModoTeste] = useState<ModoTeste>("normal");
  const [tentandoNovamente, setTentandoNovamente] = useState(false);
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
                const permiteDoacao =
                  item.tipo === "pedido" || item.tipo === "oferta";

                Alert.alert(
                  item.titulo,
                  `${item.descricao}\n\nCategoria: ${item.categoria}\nLocal: ${item.local}`,
                  permiteDoacao
                    ? [
                        {
                          text: "Fechar",
                          style: "cancel",
                        },
                        {
                          text: "Simular doação",
                          onPress: () => {
                            router.push({
                              pathname: "/doacao/iniciar",
                              params: {
                                publicacaoId: item.id,
                              },
                            });
                          },
                        },
                      ]
                    : [
                        {
                          text: "Fechar",
                        },
                      ],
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
      {__DEV__ && (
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
