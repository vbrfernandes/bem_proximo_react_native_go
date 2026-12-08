import { AppHeader } from '@/components/navigation/AppHeader';
import {
  router,
  useFocusEffect,
} from "expo-router";
import {
  useCallback,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import {
  listarProprias, pertenceAba, rotuloStatusPublicacao,
  type PublicacaoPropria,
  type SituacaoPublicacao,
} from "@/modules/publicacao/services/proprias";
import { UI } from "@/styles/tokens";

import { styles } from "./minhas-publicacoes.styles";

type EstadoTela = "carregando" | "pronto" | "erro";

const abas: {
  valor: SituacaoPublicacao;
  titulo: string;
}[] = [
    { valor: "ativa", titulo: "Ativas" },
    { valor: "concluida", titulo: "Concluídas" },
    { valor: "cancelada", titulo: "Canceladas" },
  ];

export default function MinhasPublicacoesScreen() {
  const [abaAtiva,setAbaAtiva]=useState<SituacaoPublicacao>("ativa");
  const [estado,setEstado]=useState<EstadoTela>("carregando");
  const [lista,setLista]=useState<PublicacaoPropria[]>([]);
  const [consulta, setConsulta] = useState(() => ({ carregar: listarProprias }));
  useFocusEffect(useCallback(()=>{
    let ativo=true;
    setEstado("carregando");setLista([]);
    consulta.carregar().then(dados=>{if(ativo){setLista(dados);setEstado("pronto");}},()=>{if(ativo)setEstado("erro");});
    return ()=>{ativo=false;};
  },[consulta]));
  const publicacoes=lista.filter(p=>pertenceAba(p,abaAtiva));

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
    const publicacao = lista.find(p=>p.id===id);

    if (!publicacao || publicacao.status !== "ATIVA" || publicacao.doacoesVinculadas) {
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
    setConsulta({ carregar: listarProprias });
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <AppHeader onBack={voltar} backLabel="Voltar ao perfil" />
      <View style={styles.container}>
        {/* Cabeçalho */}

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
              Não foi possível consultar suas publicações. Tente novamente.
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
                statusTexto={rotuloStatusPublicacao(item)}
                compact
                resumo={item.resumo}
                onPress={() => abrirDetalhes(item.id)}
                onEditar={
                  item.status === "ATIVA" && !item.doacoesVinculadas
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
