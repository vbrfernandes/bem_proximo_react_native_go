import { AppHeader } from '@/components/navigation/AppHeader';
import FiltrosExplorar, {
  alterarTipoFiltro,
  filtrosIniciais,
  type OpcoesFiltros,
} from "@/modules/explorar/FiltrosExplorar";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EstadoSemConexao } from "@/modules/comum/components/EstadoSemConexao";
import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import { CreditoGeocodificacao } from "@/modules/localizacao/CreditoGeocodificacao";
import { useLocalizacao } from "@/modules/localizacao/LocalizacaoContext";
import {
  ErroConexaoOportunidades,
  listarOportunidades,
} from "@/modules/oportunidades/service";
import type {
  Oportunidade,
  TipoOportunidade,
} from "@/modules/oportunidades/types";
import { UI, spacing } from "@/styles/tokens";

type PublicacaoExibida = Oportunidade;

const categoriasExplorar: {
  id: TipoOportunidade;
  label: string;
}[] = [
  { id: "pedido", label: "Pedidos" },
  { id: "oferta", label: "Ofertas" },
  { id: "campanha", label: "Campanhas" },
  { id: "instituicao", label: "Instituições" },
];

function rotuloSituacao(item: PublicacaoExibida): string {
  if (item.tipo === "pedido") {
    switch (item.prioridade) {
      case "URGENTE":
      case "Urgente":
        return "Urgente";
      case "ALTA":
      case "Alta":
        return "Alta";
      case "MEDIA":
      case "Média":
        return "Média";
      case "BAIXA":
      case "Baixa":
        return "Baixa";
      default:
        return "Pedido";
    }
  }

  if (item.tipo === "instituicao") {
    return "Instituição";
  }

  return item.status === "ATIVA" ? "Ativa" : (item.status ?? "");
}

export default function ExplorarScreen() {
  const { origem, abrirFiltros, acesso } = useLocalSearchParams<{
    origem?: string;
    abrirFiltros?: string;
    acesso?: string;
  }>();

  const veioDoInicio = !!acesso && (origem === 'inicio' || origem === 'proximos' || origem === 'filtros');
  return <ConsultaExplorar
    key={veioDoInicio ? JSON.stringify([origem, abrirFiltros, acesso]) : 'explorar'}
    proximidadeInicial={veioDoInicio && origem === 'proximos'}
    filtrosAbertosInicialmente={veioDoInicio && abrirFiltros === '1'}
  />;
}

function ConsultaExplorar({ proximidadeInicial, filtrosAbertosInicialmente }: {
  proximidadeInicial: boolean;
  filtrosAbertosInicialmente: boolean;
}) {
  const {
    preferencias,
    posicao,
    obterPosicao,
    erro: erroGPS,
    carregando: lendoPreferencias,
  } = useLocalizacao();
  const [filtros, setFiltros] = useState<OpcoesFiltros>(() => ({ ...filtrosIniciais, ...(proximidadeInicial ? { ordem: "proximidade" } : {}) }));
  const [mostrarFiltros, setMostrarFiltros] = useState(filtrosAbertosInicialmente);
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [publicacoes, setPublicacoes] = useState<PublicacaoExibida[]>([]);
  const [proximaPagina, setProximaPagina] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erro, setErro] = useState<Error | null>(null);
  const [revisao, setRevisao] = useState(0);
  const controlador = useRef<AbortController | null>(null);
  const emPaginacao = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setRevisao((n) => n + 1);
    }, []),
  );
  useEffect(() => {
    if (
      (filtros.ordem === "proximidade" || filtros.raioMetros) &&
      preferencias.usar_localizacao &&
      !lendoPreferencias
    )
      void obterPosicao();
  }, [
    filtros.ordem,
    filtros.raioMetros,
    preferencias.usar_localizacao,
    lendoPreferencias,
    obterPosicao,
  ]);

  const parametros = useCallback(
    (pagina: number) => ({
      ...(filtros.tipo !== "todos" ? { tipo: filtros.tipo } : {}),
      ...(filtros.categoria !== "Todas"
        ? { categoria: filtros.categoria }
        : {}),
      ...(filtros.prioridade !== "Todas"
        ? { prioridade: filtros.prioridade }
        : {}),
      ...(filtros.local.trim() ? { localizacao: filtros.local.trim() } : {}),
      busca: buscaAplicada,
      ordem:
        filtros.ordem === "proximidade" && !posicao
          ? ("recentes" as const)
          : filtros.ordem,
      ...(posicao && preferencias.usar_localizacao
        ? {
            latitude: posicao.latitude,
            longitude: posicao.longitude,
            ...(filtros.raioMetros
              ? { distancia_maxima: filtros.raioMetros }
              : {}),
          }
        : {}),
      pagina,
    }),
    [filtros, buscaAplicada, posicao, preferencias.usar_localizacao],
  );

  const [consultaAnterior, setConsultaAnterior] = useState(() => ({ parametros, revisao }));
  // A lista anterior não pertence à nova consulta. O efeito apenas sincroniza a rede.
  if (consultaAnterior.parametros !== parametros || consultaAnterior.revisao !== revisao) {
    setConsultaAnterior({ parametros, revisao });
    setCarregando(true);
    setCarregandoMais(false);
    setErro(null);
    setPublicacoes([]);
    setProximaPagina(null);
  }

  useEffect(() => {
    const timeout = setTimeout(() => setBuscaAplicada(busca.trim()), 350);
    return () => clearTimeout(timeout);
  }, [busca]);

  useEffect(() => {
    const atual = new AbortController();
    controlador.current?.abort();
    controlador.current = atual;
    emPaginacao.current = false;

    listarOportunidades(parametros(1), atual.signal)
      .then((pagina) => {
        if (atual.signal.aborted) return;

        setPublicacoes(pagina.dados);
        setProximaPagina(pagina.proxima_pagina);
      })
      .catch((e: unknown) => {
        if (atual.signal.aborted) return;

        setErro(
          e instanceof Error
            ? e
            : new Error("Falha ao carregar oportunidades."),
        );
      })
      .finally(() => {
        if (!atual.signal.aborted) setCarregando(false);
      });

    return () => atual.abort();
  }, [parametros, revisao]);

  const carregarMais = useCallback(
    async (repetir = false) => {
      if (
        !proximaPagina ||
        emPaginacao.current ||
        carregando ||
        (erro && !repetir)
      )
        return;
      const atual = controlador.current;
      if (!atual || atual.signal.aborted) return;
      emPaginacao.current = true;
      setCarregandoMais(true);
      setErro(null);
      try {
        const pagina = await listarOportunidades(
          parametros(proximaPagina),
          atual.signal,
        );
        if (atual.signal.aborted) return;
        setPublicacoes((anteriores) => {
          const ids = new Set(
            anteriores.map((item) => `${item.tipo}:${item.id}`),
          );
          return [
            ...anteriores,
            ...pagina.dados.filter(
              (item) => !ids.has(`${item.tipo}:${item.id}`),
            ),
          ];
        });
        setProximaPagina(pagina.proxima_pagina);
      } catch (e) {
        if (!atual.signal.aborted) {
          setErro(
            e instanceof Error
              ? e
              : new Error("Falha ao carregar mais oportunidades."),
          );
        }
      } finally {
        if (!atual.signal.aborted) {
          emPaginacao.current = false;
          setCarregandoMais(false);
        }
      }
    },
    [proximaPagina, carregando, erro, parametros],
  );
  const abrirDetalhe = useCallback((item: Oportunidade) => {
    if (item.tipo === "instituicao") {
      router.push({
        pathname: "/instituicoes/[id]",
        params: { id: item.id },
      });
      return;
    }

    router.push({
      pathname: "/oportunidades/[tipo]/[id]",
      params: {
        tipo: item.tipo,
        id: item.id,
      },
    });
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <AppHeader />
      <FlatList
        data={publicacoes}
        keyExtractor={(item) => `${item.tipo}:${item.id}`}
        renderItem={({ item }) => (
          <PublicacaoCard
            publicacao={item}
            compact
            mostrarSeta
            resumo={`${item.local || "Local não informado"}${item.distancia_metros !== undefined ? ` · ${(item.distancia_metros / 1000).toFixed(1)} km até o ponto público` : ""}`}
            statusTexto={rotuloSituacao(item)}
            onPress={() => abrirDetalhe(item)}
          />
        )}
        contentContainerStyle={styles.lista}
        showsVerticalScrollIndicator={false}
        onEndReached={() => void carregarMais()}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View>
            <Text style={styles.titulo} accessibilityRole="header">
              Explorar
            </Text>

            {/* Busca real pela API */}
            <View style={styles.linhaBusca}>
              <View style={styles.buscaContainer}>
                <SymbolView
                  name={{
                    ios: "magnifyingglass",
                    android: "search",
                    web: "search",
                  }}
                  size={20}
                  tintColor={UI.muted}
                />

                <TextInput
                  style={styles.inputBusca}
                  placeholder="Palavra-chave, categoria ou local"
                  placeholderTextColor={UI.muted}
                  maxLength={120}
                  value={busca}
                  onChangeText={setBusca}
                  accessibilityLabel="Pesquisar oportunidades"
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir filtros"
                onPress={() => setMostrarFiltros(true)}
                style={styles.botaoAbrirFiltros}
              >
                <SymbolView
                  name={{
                    ios: "slider.horizontal.3",
                    android: "tune",
                    web: "tune",
                  }}
                  size={22}
                  tintColor={UI.navy}
                />
              </Pressable>
            </View>

            {/* Quatro categorias do protótipo */}
            <View style={styles.faixaCategorias}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categorias}
              >
                {categoriasExplorar.map((categoria) => {
                  const selecionada = filtros.tipo === categoria.id;

                  return (
                    <Pressable
                      key={categoria.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: selecionada }}
                      onPress={() =>
                        setFiltros((atual) => alterarTipoFiltro(atual, categoria.id))
                      }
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

            {/* A busca global não exige uma quinta aba */}
            {filtros.tipo === "todos" && (
              <Text style={styles.todasCategoriasAviso}>
                Buscando em todas as categorias
              </Text>
            )}

            {(filtros.ordem === "proximidade" || filtros.raioMetros) &&
              !posicao && (
                <View style={styles.resultados}>
                  <Text style={styles.vazioTexto}>
                    {erroGPS ||
                      "Ative sua localização para ordenar por proximidade ou filtrar por raio. A busca manual continua disponível."}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (preferencias.usar_localizacao)
                        void obterPosicao({ pedirAjustes: true });
                      else router.push("/autenticacao/permissao-localizacao");
                    }}
                  >
                    <Text style={styles.textoCategoriaSelecionada}>
                      {preferencias.usar_localizacao
                        ? "Tentar localização novamente"
                        : "Autorizar localização"}
                    </Text>
                  </Pressable>
                </View>
              )}
            {/* Resultados reais e ordenação da API */}
            <View style={styles.resultados}>
              <Text style={styles.resultadosTexto}>
                {publicacoes.length} oportunidades exibidas
              </Text>

              <View style={styles.ordenacao}>
                <Text style={styles.ordenacaoLabel}>Ordenar:</Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Alterar ordenação"
                  onPress={() => setMostrarFiltros(true)}
                  style={styles.botaoOrdenacao}
                >
                  <Text style={styles.textoOrdenacao}>
                    {filtros.ordem === "proximidade" && posicao
                      ? "Mais próximos"
                      : filtros.ordem === "proximidade"
                        ? "Mais recentes (sem GPS)"
                        : filtros.ordem === "recentes"
                          ? "Mais recentes"
                          : filtros.ordem === "titulo"
                            ? "Nome A–Z"
                            : "Maior prioridade"}{" "}
                    ⌄
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.vazio}>
            {carregando ? (
              <Text style={styles.vazioTitulo}>
                Carregando oportunidades...
              </Text>
            ) : erro instanceof ErroConexaoOportunidades ? (
              <EstadoSemConexao
                descricao={erro.message}
                aoTentarNovamente={() => setRevisao((n) => n + 1)}
              />
            ) : erro ? (
              <>
                <Text style={styles.vazioTitulo}>
                  Não foi possível carregar
                </Text>
                <Text style={styles.vazioTexto}>{erro.message}</Text>
                <Pressable
                  style={styles.botaoTentarNovamente}
                  onPress={() => setRevisao((n) => n + 1)}
                >
                  <Text style={styles.textoTentarNovamente}>
                    Tentar novamente
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.vazioTitulo}>
                  Nenhuma oportunidade encontrada
                </Text>
                <Text style={styles.vazioTexto}>
                  Tente outra busca ou limpe os filtros selecionados.
                </Text>
              </>
            )}
          </View>
        }
        ListFooterComponent={
          <>
            {carregandoMais ? (
              <Text style={styles.vazioTexto}>
                Carregando mais oportunidades...
              </Text>
            ) : erro instanceof ErroConexaoOportunidades &&
              publicacoes.length > 0 ? (
              <EstadoSemConexao
                descricao={erro.message}
                aoTentarNovamente={() => void carregarMais(true)}
              />
            ) : erro && publicacoes.length > 0 ? (
              <View>
                <Text style={styles.vazioTexto}>{erro.message}</Text>
                <Pressable
                  style={styles.botaoTentarNovamente}
                  onPress={() => void carregarMais(true)}
                >
                  <Text style={styles.textoTentarNovamente}>
                    Tentar novamente
                  </Text>
                </Pressable>
              </View>
            ) : null}
            <CreditoGeocodificacao />
          </>
        }
      />
      <FiltrosExplorar
        visivel={mostrarFiltros}
        filtros={filtros}
        onFechar={() => setMostrarFiltros(false)}
        onAplicar={setFiltros}
        onLimpar={() => {
          setBusca("");
          setBuscaAplicada("");
        }}
      />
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

  linhaBusca: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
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

  inputBusca: {
    flex: 1,
    height: 50,
    color: UI.navy,
    fontSize: 14,
  },

  faixaCategorias: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 17,
    backgroundColor: UI.surface,
    marginBottom: 12,
    overflow: "hidden",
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

  todasCategoriasAviso: {
    color: UI.muted,
    fontSize: 12,
    marginBottom: 12,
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
