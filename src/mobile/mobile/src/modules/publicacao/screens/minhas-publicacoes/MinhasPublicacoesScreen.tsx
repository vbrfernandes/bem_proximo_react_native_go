import {
  router,
  useLocalSearchParams,
  useFocusEffect,
} from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import {
  buscarMinhaPublicacao,
  listarMinhasPublicacoes,
  type SituacaoPublicacao,
} from "@/modules/publicacao/mocks/minhasPublicacoes.mock";
import { situacaoPublicacao } from "@/modules/publicacao/utils/acompanhamento";
import { UI } from "@/styles/tokens";

import { styles } from "./minhas-publicacoes.styles";

type EstadoTela = "carregando" | "pronto" | "erro";
type ModoDemo = "normal" | "vazio" | "erro";

const abas: {
  valor: SituacaoPublicacao;
  titulo: string;
}[] = [
    { valor: "ativa", titulo: "Ativas" },
    { valor: "concluida", titulo: "Concluídas" },
    { valor: "cancelada", titulo: "Canceladas" },
  ];

export default function MinhasPublicacoesScreen() {
  const { demo } = useLocalSearchParams<{ demo?: string }>();

  const modoDemo: ModoDemo =
    demo === "erro" ? "erro" : demo === "vazio" ? "vazio" : "normal";

  const [abaAtiva, setAbaAtiva] = useState<SituacaoPublicacao>("ativa");

  const [estado, setEstado] = useState<EstadoTela>("carregando");

  const [tentativa, setTentativa] = useState(0);

  const [, atualizar] = useState(0);

  useFocusEffect(
    useCallback(() => {
      atualizar((atual) => atual + 1);
    }, []),
  );

  // Simulação local. Nenhuma requisição HTTP é executada.
  useEffect(() => {
    setEstado("carregando");

    const temporizador = setTimeout(() => {
      setEstado(modoDemo === "erro" ? "erro" : "pronto");
    }, 500);

    return () => clearTimeout(temporizador);
  }, [modoDemo, tentativa]);

  const publicacoes =
    modoDemo === "vazio" ? [] : listarMinhasPublicacoes(abaAtiva);

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/principal/perfil");
    }
  }

  function abrirDetalhes(id: string) {
    router.push({
      pathname: "/publicacao/detalhes/[id]",
      params: { id },
    });
  }

  function abrirEdicao(id: string) {
    const publicacao = buscarMinhaPublicacao(id);

    if (!publicacao || publicacao.status !== "ATIVA") {
      return;
    }

    if (
      publicacao.tipo === "oferta" ||
      publicacao.tipo === "pedido" ||
      publicacao.tipo === "campanha"
    ) {
      router.push({
        pathname: "/publicacao/editar/[id]",
        params: { id },
      });

      return;
    }

    router.push({
      pathname: "/publicacao/acao",
      params: { id, acao: "editar" },
    });
  }

  function novaPublicacao() {
    router.push("/publicar");
  }

  function tentarNovamente() {
    setTentativa((anterior) => anterior + 1);
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.container}>
        {/* Cabeçalho */}
        <View style={styles.navigationHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar ao perfil"
            onPress={voltar}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              name={{
                ios: "chevron.left",
                android: "arrow_back",
                web: "arrow_back",
              }}
              size={23}
              tintColor={UI.navy}
            />
          </Pressable>

          <Image
            source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Bem Próximo"
          />
        </View>

        <Text style={styles.titulo} accessibilityRole="header">
          Minhas publicações
        </Text>

        {/* Filtros */}
        <View style={styles.tabs}>
          {abas.map((aba) => {
            const selecionada = abaAtiva === aba.valor;

            return (
              <Pressable
                key={aba.valor}
                accessibilityRole="button"
                accessibilityLabel={aba.titulo}
                accessibilityState={{
                  selected: selecionada,
                }}
                onPress={() => setAbaAtiva(aba.valor)}
                style={[styles.tab, selecionada && styles.tabAtiva]}
              >
                <Text
                  style={[styles.tabTexto, selecionada && styles.tabTextoAtivo]}
                >
                  {aba.titulo}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Estado de carregamento */}
        {estado === "carregando" ? (
          <View style={styles.estado}>
            <ActivityIndicator size="large" color={UI.orange} />
            <Text style={styles.estadoDescricao}>
              Carregando publicações...
            </Text>
          </View>
        ) : estado === "erro" ? (
          <View style={styles.estado}>
            <Text style={styles.estadoTitulo}>
              Não foi possível carregar as publicações
            </Text>

            <Text style={styles.estadoDescricao}>
              Ocorreu um erro simulado no carregamento.
            </Text>

            <View style={styles.botaoRepetir}>
              <AppButton title="Tentar novamente" onPress={tentarNovamente} />
            </View>
          </View>
        ) : (
          <FlatList
            style={{ flex: 1 }}
            data={publicacoes}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.lista}
            renderItem={({ item }) => (
              <PublicacaoCard
                publicacao={item}
                statusTexto={situacaoPublicacao(item)}
                compact
                resumo={item.resumo}
                onPress={() => abrirDetalhes(item.id)}
                onEditar={
                  item.status === "ATIVA"
                    ? () => abrirEdicao(item.id)
                    : undefined
                }
              />
            )}
            ListEmptyComponent={
              <View style={styles.estado}>
                <Text style={styles.estadoTitulo}>
                  Nenhuma publicação encontrada
                </Text>

                <Text style={styles.estadoDescricao}>
                  Você ainda não possui publicações nesta categoria.
                </Text>
              </View>
            }
          />
        )}

        {/* Ação principal */}
        <View style={styles.footer}>
          <AppButton title="+  Nova publicação" onPress={novaPublicacao} />
        </View>
      </View>
    </SafeAreaView>
  );
}
