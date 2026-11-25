import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import {
  publicacoesMock,
  type PublicacaoMock,
} from "@/modules/explorar/explorar.mock";
import { UI } from "@/styles/tokens";

import { styles } from "./inicio-principal.styles";

function abrirResumo(item: PublicacaoMock) {
  Alert.alert(
    item.titulo,
    `${item.descricao}\n\nLocal informado no exemplo: ${item.local}\n\nDados de exemplo. Esta publicação não foi consultada na API.`,
    [{ text: "Fechar" }],
  );
}

export default function InicioPrincipalScreen() {
  const campanha = publicacoesMock.find((item) => item.tipo === "campanha");

  const necessidades = publicacoesMock
    .filter((item) => item.tipo === "pedido")
    .slice(0, 2);

  const ofertas = publicacoesMock
    .filter((item) => item.tipo === "oferta")
    .slice(0, 2);

  const instituicoes = publicacoesMock
    .filter((item) => item.tipo === "instituicao")
    .slice(0, 2);

  const percentualCampanha =
    campanha?.progressoAtual != null && campanha.progressoMeta
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              (campanha.progressoAtual / campanha.progressoMeta) * 100,
            ),
          ),
        )
      : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.brandRow}>
            <Image
              source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Bem Próximo"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir meu perfil"
              onPress={() => router.navigate("/principal/perfil")}
              style={({ pressed }) => [
                styles.perfilAtalho,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name={{ ios: "person.fill", android: "person", web: "person" }}
                size={23}
                tintColor={UI.teal}
              />
            </Pressable>
          </View>

          {/* Pesquisa */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pesquisar oportunidades"
            onPress={() =>
              router.navigate({
                pathname: "/principal/explorar",
                params: {
                  origem: "inicio",
                  acesso: String(Date.now()),
                },
              })
            }
            style={styles.busca}
          >
            <SymbolView
              name={{
                ios: "magnifyingglass",
                android: "search",
                web: "search",
              }}
              tintColor={UI.muted}
              size={21}
            />
            <Text style={styles.buscaTexto}>
              Pesquisar pedidos, instituições ou locais...
            </Text>
          </Pressable>

          {/* Ações de localização e filtros */}
          <View style={styles.acoesBusca}>
            <Pressable
              style={styles.acaoBusca}
              accessibilityRole="button"
              accessibilityLabel="Próximos: opções de localização"
              onPress={() =>
                Alert.alert(
                  "Proximidade em desenvolvimento",
                  "A ordenação por distância real depende da integração de localização (#220). Por enquanto, você pode pesquisar oportunidades por bairro ou cidade.",
                  [
                    {
                      text: "Cancelar",
                      style: "cancel",
                    },
                    {
                      text: "Filtrar por local",
                      onPress: () =>
                        router.navigate({
                          pathname: "/principal/explorar",
                          params: {
                            origem: "proximos",
                            abrirFiltros: "1",
                            acesso: String(Date.now()),
                          },
                        }),
                    },
                  ],
                )
              }
            >
              <SymbolView
                name={{
                  ios: "mappin",
                  android: "location_on",
                  web: "location_on",
                }}
                tintColor={UI.navy}
                size={19}
              />
              <Text style={styles.acaoBuscaTexto}>Próximos</Text>
            </Pressable>

            <Pressable
              style={styles.acaoBusca}
              onPress={() =>
                router.navigate({
                  pathname: "/principal/explorar",
                  params: {
                    origem: "filtros",
                    abrirFiltros: "1",
                    acesso: String(Date.now()),
                  },
                })
              }
              accessibilityRole="button"
            >
              <SymbolView
                name={{
                  ios: "slider.horizontal.3",
                  android: "tune",
                  web: "tune",
                }}
                tintColor={UI.navy}
                size={19}
              />
              <Text style={styles.acaoBuscaTexto}>Filtros</Text>
            </Pressable>
          </View>

          {/* Campanha em destaque */}
          <Text style={styles.secaoTitulo}>Campanhas em destaque</Text>

          {campanha ? (
            <Pressable
              style={styles.campanhaCard}
              onPress={() => abrirResumo(campanha)}
              accessibilityRole="button"
            >
              <Text style={styles.dadosExemplo}>DADOS DE EXEMPLO</Text>

              <View style={styles.campanhaImagem}>
                <SymbolView
                  name={{
                    ios: "photo",
                    android: "image",
                    web: "image",
                  }}
                  tintColor={UI.muted}
                  size={23}
                />
                <Text style={styles.campanhaImagemTexto}>
                  Imagem da campanha
                </Text>
              </View>

              <View style={styles.campanhaTopo}>
                <Text style={styles.campanhaTitulo}>{campanha.titulo}</Text>
                <View style={styles.etiquetaCampanha}>
                  <Text style={styles.etiquetaCampanhaTexto}>Campanha</Text>
                </View>
              </View>

              <Text style={styles.campanhaLocal}>
                {campanha.instituicao ? `${campanha.instituicao} · ` : ""}
                {campanha.local}
              </Text>

              {percentualCampanha !== null && (
                <View>
                  <View style={styles.barraProgresso}>
                    <View
                      style={[
                        styles.preenchimentoProgresso,
                        {
                          width: `${percentualCampanha}%` as `${number}%`,
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.campanhaProgressoTexto}>
                    {campanha.quantidade}
                    {campanha.prazo ? ` · até ${campanha.prazo}` : ""}
                  </Text>
                </View>
              )}
            </Pressable>
          ) : (
            <Text style={styles.textoVazio}>Nenhuma campanha disponível.</Text>
          )}

          {/* Necessidades */}
          <View style={styles.cabecalhoSecao}>
            <Text style={styles.secaoTitulo}>Necessidades perto de você</Text>

            <Pressable
              onPress={() =>
                router.navigate({
                  pathname: "/principal/explorar",
                  params: {
                    origem: "inicio",
                    acesso: String(Date.now()),
                  },
                })
              }
              accessibilityRole="button"
            >
              <Text style={styles.verTudo}>Ver tudo</Text>
            </Pressable>
          </View>

          {/* Identificação dos dados demonstrativos */}
          <Text style={styles.dadosExemplo}>DADOS DE EXEMPLO</Text>

          <View style={styles.listaCompacta}>
            {necessidades.map((item) => (
              <PublicacaoCard
                key={item.id}
                publicacao={item}
                compact
                mostrarSeta
                resumo={item.local}
                statusTexto={item.prioridade ?? "Pedido"}
                onPress={() => abrirResumo(item)}
              />
            ))}
          </View>

          {/* Ofertas */}
          <Text style={styles.secaoTitulo}>Ofertas disponíveis</Text>

          {/* Identificação dos dados demonstrativos */}
          <Text style={styles.dadosExemplo}>DADOS DE EXEMPLO</Text>

          <View style={styles.listaCompacta}>
            {ofertas.map((item) => (
              <PublicacaoCard
                key={item.id}
                publicacao={item}
                compact
                mostrarSeta
                resumo={item.local}
                statusTexto={item.status ?? "Exemplo"}
                onPress={() => abrirResumo(item)}
              />
            ))}
          </View>

          {/* Instituições */}
          <Text style={styles.secaoTitulo}>Instituições</Text>

          {/* Identificação dos dados demonstrativos */}
          <Text style={styles.dadosExemplo}>DADOS DE EXEMPLO</Text>

          <View style={styles.listaCompacta}>
            {instituicoes.map((item) => (
              <PublicacaoCard
                key={item.id}
                publicacao={item}
                compact
                mostrarSeta
                resumo={item.local}
                statusTexto="Instituição"
                onPress={() => abrirResumo(item)}
              />
            ))}
          </View>

          {/* Identificação dos dados de demonstração */}
          <View style={styles.aviso}>
            <Text style={styles.avisoTitulo}>Conteúdo de demonstração</Text>

            <Text style={styles.avisoTexto}>
              Os cards, a campanha e os indicadores desta tela são exemplos
              ilustrativos. A tela Explorar consulta oportunidades reais pela
              API. A proximidade real depende da integração de localização
              (#220).
            </Text>
          </View>

          {/* Fluxos existentes preservados */}
          <View style={styles.rodapeAcoes}>
            <AppButton
              title="Doar ou receber"
              onPress={() => router.push("/publicar")}
            />

            <AppButton
              title="Criar campanha"
              variant="outline"
              onPress={() => router.navigate("/publicacao/campanha")}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
