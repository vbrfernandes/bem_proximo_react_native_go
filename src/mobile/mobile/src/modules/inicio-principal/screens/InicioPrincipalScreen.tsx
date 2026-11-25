import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { EstadoSemConexao } from "@/modules/comum/components/EstadoSemConexao";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import {
  ErroConexaoOportunidades,
  listarOportunidades,
} from "@/modules/oportunidades/service";
import type { Oportunidade } from "@/modules/oportunidades/types";
import { obterPerfil } from "@/modules/perfil/services/perfil";
import { UI } from "@/styles/tokens";

import { styles } from "./inicio-principal.styles";

function abrirOportunidade(item: Oportunidade) {
  if (item.tipo === "instituicao") {
    router.push({ pathname: "/instituicoes/[id]", params: { id: item.id } });
    return;
  }
  router.push({
    pathname: "/oportunidades/[tipo]/[id]",
    params: { tipo: item.tipo, id: item.id },
  });
}

type Destaques = {
  campanha?: Oportunidade;
  necessidades: Oportunidade[];
  ofertas: Oportunidade[];
  instituicoes: Oportunidade[];
};

type EstadoDestaques =
  | { estado: "carregando" }
  | { estado: "erro"; semConexao: boolean }
  | { estado: "pronto"; dados: Destaques };

export default function InicioPrincipalScreen() {
  const [nome, setNome] = useState("");
  const [destaques, setDestaques] = useState<EstadoDestaques>({
    estado: "carregando",
  });
  const consultaAtual = useRef<AbortController | null>(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      void obterPerfil()
        .then((perfil) => {
          if (!ativo) return;
          setNome(
            perfil.tipo_conta === "CPF"
              ? perfil.dados_cpf.nome_completo.trim().split(/\s+/)[0]
              : perfil.dados_cnpj.nome_fantasia.trim(),
          );
        })
        .catch(() => {
          if (ativo) setNome("");
        });
      return () => {
        ativo = false;
      };
    }, []),
  );

  const carregarDestaques = useCallback(() => {
    consultaAtual.current?.abort();
    const consulta = new AbortController();
    consultaAtual.current = consulta;
    const { signal } = consulta;
    setDestaques({ estado: "carregando" });

    void Promise.all([
      listarOportunidades({ tipo: "campanha", limite: 1 }, signal),
      listarOportunidades({ tipo: "pedido", limite: 2 }, signal),
      listarOportunidades({ tipo: "oferta", limite: 2 }, signal),
      listarOportunidades({ tipo: "instituicao", limite: 2 }, signal),
    ])
      .then(([campanhas, necessidades, ofertas, instituicoes]) => {
        if (signal.aborted) return;
        setDestaques({
          estado: "pronto",
          dados: {
            campanha: campanhas.dados[0],
            necessidades: necessidades.dados,
            ofertas: ofertas.dados,
            instituicoes: instituicoes.dados,
          },
        });
      })
      .catch((erro: unknown) => {
        if (signal.aborted) return;
        consulta.abort();
        setDestaques({
          estado: "erro",
          semConexao: erro instanceof ErroConexaoOportunidades,
        });
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarDestaques();
      return () => consultaAtual.current?.abort();
    }, [carregarDestaques]),
  );

  const dados = destaques.estado === "pronto" ? destaques.dados : null;
  const campanha = dados?.campanha;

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

          <Text style={styles.secaoTitulo} accessibilityRole="header">
            {nome ? `Olá, ${nome}!` : "Olá!"}
          </Text>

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
                  "Você pode pesquisar oportunidades por bairro ou cidade usando os filtros de localização.",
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

          {destaques.estado === "carregando" && (
            <View style={styles.listaCompacta} accessibilityLiveRegion="polite">
              <ActivityIndicator color={UI.teal} />
              <Text style={styles.textoVazio}>Carregando oportunidades…</Text>
            </View>
          )}
          {destaques.estado === "erro" && (
            destaques.semConexao ? (
              <EstadoSemConexao aoTentarNovamente={carregarDestaques} />
            ) : (
              <View style={styles.listaCompacta} accessibilityLiveRegion="polite">
                <Text style={styles.textoVazio}>
                  Não foi possível carregar as oportunidades.
                </Text>
                <AppButton title="Tentar novamente" onPress={carregarDestaques} />
              </View>
            )
          )}

          {dados && (
            <>
              {/* Campanha em destaque */}
              <Text style={styles.secaoTitulo}>Campanhas em destaque</Text>

              {campanha ? (
                <Pressable
                  style={styles.campanhaCard}
                  onPress={() => abrirOportunidade(campanha)}
                  accessibilityRole="button"
                >
                  <View style={styles.campanhaImagem}>
                    <SymbolView
                      name={{ ios: "megaphone", android: "campaign", web: "campaign" }}
                      tintColor={UI.muted}
                      size={32}
                    />
                  </View>

                  <View style={styles.campanhaTopo}>
                    <Text style={styles.campanhaTitulo}>{campanha.titulo}</Text>
                    <View style={styles.etiquetaCampanha}>
                      <Text style={styles.etiquetaCampanhaTexto}>Campanha</Text>
                    </View>
                  </View>

                  {!!campanha.local && (
                    <Text style={styles.campanhaLocal}>{campanha.local}</Text>
                  )}
                </Pressable>
              ) : (
                <Text style={styles.textoVazio}>Nenhuma campanha disponível.</Text>
              )}

              {[
                { titulo: "Necessidades", itens: dados.necessidades, vazio: "Nenhuma necessidade disponível." },
                { titulo: "Ofertas disponíveis", itens: dados.ofertas, vazio: "Nenhuma oferta disponível." },
                { titulo: "Instituições", itens: dados.instituicoes, vazio: "Nenhuma instituição disponível." },
              ].map(({ titulo, itens, vazio }) => (
                <View key={titulo} style={styles.listaCompacta}>
                  <View style={styles.cabecalhoSecao}>
                    <Text style={styles.secaoTitulo}>{titulo}</Text>
                    {titulo === "Necessidades" && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          router.navigate({
                            pathname: "/principal/explorar",
                            params: { origem: "inicio", acesso: String(Date.now()) },
                          })
                        }
                      >
                        <Text style={styles.verTudo}>Ver tudo</Text>
                      </Pressable>
                    )}
                  </View>
                  {itens.length === 0 && <Text style={styles.textoVazio}>{vazio}</Text>}
                  {itens.map((item) => (
                    <PublicacaoCard
                      key={item.id}
                      publicacao={item}
                      compact
                      mostrarSeta
                      resumo={item.local}
                      statusTexto={
                        item.tipo === "instituicao"
                          ? "Instituição"
                          : item.prioridade ?? (item.status === "ATIVA" ? "Ativa" : item.status)
                      }
                      onPress={() => abrirOportunidade(item)}
                    />
                  ))}
                </View>
              ))}
            </>
          )}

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
