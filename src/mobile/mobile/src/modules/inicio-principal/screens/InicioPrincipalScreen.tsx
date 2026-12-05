import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import {
  ErroConexaoOportunidades,
  listarOportunidades,
} from "@/modules/oportunidades/service";
import type {
  Oportunidade,
  TipoOportunidade,
} from "@/modules/oportunidades/types";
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

const secoes = [
  {
    tipo: "campanha",
    titulo: "Campanhas em destaque",
    vazio: "Nenhuma campanha disponível.",
    limite: 1,
  },
  {
    tipo: "pedido",
    titulo: "Necessidades",
    vazio: "Nenhuma necessidade disponível.",
    limite: 2,
  },
  {
    tipo: "oferta",
    titulo: "Ofertas disponíveis",
    vazio: "Nenhuma oferta disponível.",
    limite: 2,
  },
  {
    tipo: "instituicao",
    titulo: "Instituições",
    vazio: "Nenhuma instituição disponível.",
    limite: 2,
  },
] as const;

type EstadoSecao =
  | { estado: "carregando" }
  | { estado: "erro"; mensagem: string }
  | { estado: "pronto"; itens: Oportunidade[] };

export default function InicioPrincipalScreen() {
  const [nome, setNome] = useState("");
  const [destaques, setDestaques] = useState<
    Partial<Record<TipoOportunidade, EstadoSecao>>
  >({});
  const consultas = useRef<Partial<Record<TipoOportunidade, AbortController>>>(
    {},
  );
  const consultaPerfil = useRef<AbortController | null>(null);

  const atualizarPerfil = useCallback(() => {
    consultaPerfil.current?.abort();
    const consulta = new AbortController();
    consultaPerfil.current = consulta;

    void obterPerfil()
      .then((perfil) => {
        if (consulta.signal.aborted) return;
        setNome(
          perfil.tipo_conta === "CPF"
            ? perfil.dados_cpf.nome_completo.trim().split(/\s+/)[0]
            : perfil.dados_cnpj.nome_fantasia.trim(),
        );
      })
      .catch(() => {
        if (!consulta.signal.aborted) setNome("");
      });
  }, []);

  const carregarSecao = useCallback(
    ({ tipo, limite }: (typeof secoes)[number]) => {
      consultas.current[tipo]?.abort();
      const consulta = new AbortController();
      consultas.current[tipo] = consulta;

      function atualizar(estado: EstadoSecao) {
        if (consulta.signal.aborted) return;
        setDestaques((anteriores) => ({ ...anteriores, [tipo]: estado }));
      }

      atualizar({ estado: "carregando" });
      void listarOportunidades({ tipo, limite }, consulta.signal)
        .then(({ dados }) => atualizar({ estado: "pronto", itens: dados }))
        .catch((erro: unknown) =>
          atualizar({
            estado: "erro",
            mensagem:
              erro instanceof ErroConexaoOportunidades
                ? erro.message
                : "Não foi possível carregar esta seção.",
          }),
        );
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      atualizarPerfil();
      secoes.forEach(carregarSecao);

      return () => {
        consultaPerfil.current?.abort();
        Object.values(consultas.current).forEach((consulta) =>
          consulta.abort(),
        );
      };
    }, [atualizarPerfil, carregarSecao]),
  );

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
                router.navigate({
                  pathname: "/principal/explorar",
                  params: { origem: "proximos", acesso: String(Date.now()) },
                })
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

          {secoes.map((secao) => {
            const { tipo, titulo, vazio } = secao;
            const resultado = destaques[tipo];

            return (
              <View key={tipo} style={styles.listaCompacta}>
                <View style={styles.cabecalhoSecao}>
                  <Text style={styles.secaoTitulo} accessibilityRole="header">
                    {titulo}
                  </Text>
                  {tipo === "pedido" && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        router.navigate({
                          pathname: "/principal/explorar",
                          params: {
                            origem: "inicio",
                            acesso: String(Date.now()),
                          },
                        })
                      }
                    >
                      <Text style={styles.verTudo}>Ver tudo</Text>
                    </Pressable>
                  )}
                </View>

                {(!resultado || resultado.estado === "carregando") && (
                  <View accessibilityLiveRegion="polite">
                    <ActivityIndicator color={UI.teal} />
                    <Text style={styles.textoVazio}>Carregando…</Text>
                  </View>
                )}

                {resultado?.estado === "erro" && (
                  <View accessibilityLiveRegion="polite">
                    <Text style={styles.textoVazio}>{resultado.mensagem}</Text>
                    <AppButton
                      title={`Tentar novamente: ${titulo}`}
                      onPress={() => {
                        carregarSecao(secao);
                        atualizarPerfil();
                      }}
                    />
                  </View>
                )}

                {resultado?.estado === "pronto" &&
                  (resultado.itens.length === 0 ? (
                    <Text style={styles.textoVazio}>{vazio}</Text>
                  ) : (
                    resultado.itens.map((item) =>
                      item.tipo === "campanha" ? (
                        <Pressable
                          key={item.id}
                          style={styles.campanhaCard}
                          onPress={() => abrirOportunidade(item)}
                          accessibilityRole="button"
                        >
                          <View style={styles.campanhaImagem}>
                            <SymbolView
                              name={{
                                ios: "megaphone",
                                android: "campaign",
                                web: "campaign",
                              }}
                              tintColor={UI.muted}
                              size={32}
                            />
                          </View>

                          <View style={styles.campanhaTopo}>
                            <Text style={styles.campanhaTitulo}>
                              {item.titulo}
                            </Text>
                            <View style={styles.etiquetaCampanha}>
                              <Text style={styles.etiquetaCampanhaTexto}>
                                Campanha
                              </Text>
                            </View>
                          </View>

                          {!!item.local && (
                            <Text style={styles.campanhaLocal}>
                              {item.local}
                            </Text>
                          )}
                        </Pressable>
                      ) : (
                        <PublicacaoCard
                          key={item.id}
                          publicacao={item}
                          compact
                          mostrarSeta
                          resumo={item.local}
                          statusTexto={
                            item.tipo === "instituicao"
                              ? "Instituição"
                              : (item.prioridade ??
                                (item.status === "ATIVA"
                                  ? "Ativa"
                                  : item.status))
                          }
                          onPress={() => abrirOportunidade(item)}
                        />
                      ),
                    )
                  ))}
              </View>
            );
          })}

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
