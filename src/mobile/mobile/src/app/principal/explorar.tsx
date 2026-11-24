import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import FiltrosExplorar, { filtrosIniciais, type OpcoesFiltros } from '@/modules/explorar/FiltrosExplorar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EstadoSemConexao } from '@/modules/comum/components/EstadoSemConexao';
import { UI, spacing } from '@/styles/tokens';
import PublicacaoCard from '@/modules/explorar/PublicacaoCard';
import { consultarOportunidade, ErroConexaoOportunidades, listarOportunidades } from '@/modules/oportunidades/service';
import type { Oportunidade, TipoOportunidade } from '@/modules/oportunidades/types';

type Filtro = 'todos' | TipoOportunidade;
const categoriasExplorar: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'pedido', label: 'Pedidos' },
  { id: 'oferta', label: 'Ofertas' },
  { id: 'campanha', label: 'Campanhas' },
  { id: 'instituicao', label: 'Instituições' },
];

export default function ExplorarScreen() {
  const [filtros, setFiltros] = useState<OpcoesFiltros>(filtrosIniciais);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [publicacoes, setPublicacoes] = useState<Oportunidade[]>([]);
  const [proximaPagina, setProximaPagina] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erro, setErro] = useState<Error | null>(null);
  const [revisao, setRevisao] = useState(0);
  const controlador = useRef<AbortController | null>(null);
  const emPaginacao = useRef(false);

  const parametros = useCallback((pagina: number) => ({
    ...(filtros.tipo !== 'todos' ? { tipo: filtros.tipo } : {}),
    ...(filtros.categoria !== 'Todas' ? { categoria: filtros.categoria } : {}),
    ...(filtros.prioridade !== 'Todas' ? { prioridade: filtros.prioridade } : {}),
    ...(filtros.local.trim() ? { localizacao: filtros.local.trim() } : {}),
    busca: buscaAplicada,
    ordem: filtros.ordem,
    pagina,
  }), [filtros, buscaAplicada]);

  useEffect(() => {
    const timeout = setTimeout(() => setBuscaAplicada(busca.trim()), 350);
    return () => clearTimeout(timeout);
  }, [busca]);

  useEffect(() => {
    const atual = new AbortController();
    controlador.current?.abort();
    controlador.current = atual;
    emPaginacao.current = false;
    setCarregando(true);
    setCarregandoMais(false);
    setErro(null);
    setPublicacoes([]);
    setProximaPagina(null);

    listarOportunidades(parametros(1), atual.signal)
      .then((pagina) => {
        if (atual.signal.aborted) return;
        setPublicacoes(pagina.dados);
        setProximaPagina(pagina.proxima_pagina);
      })
      .catch((e: unknown) => {
        if (!atual.signal.aborted) {
          setErro(e instanceof Error ? e : new Error('Falha ao carregar oportunidades.'));
        }
      })
      .finally(() => {
        if (!atual.signal.aborted) setCarregando(false);
      });
    return () => atual.abort();
  }, [parametros, revisao]);

  const carregarMais = useCallback(async (repetir = false) => {
    if (!proximaPagina || emPaginacao.current || carregando || (erro && !repetir)) return;
    const atual = controlador.current;
    if (!atual || atual.signal.aborted) return;
    emPaginacao.current = true;
    setCarregandoMais(true);
    setErro(null);
    try {
      const pagina = await listarOportunidades(parametros(proximaPagina), atual.signal);
      if (atual.signal.aborted) return;
      setPublicacoes((anteriores) => {
        const ids = new Set(anteriores.map((item) => `${item.tipo}:${item.id}`));
        return [...anteriores, ...pagina.dados.filter((item) => !ids.has(`${item.tipo}:${item.id}`))];
      });
      setProximaPagina(pagina.proxima_pagina);
    } catch (e) {
      if (!atual.signal.aborted) {
        setErro(e instanceof Error ? e : new Error('Falha ao carregar mais oportunidades.'));
      }
    } finally {
      if (!atual.signal.aborted) {
        emPaginacao.current = false;
        setCarregandoMais(false);
      }
    }
  }, [proximaPagina, carregando, erro, parametros]);

  const abrirDetalhe = useCallback(async (item: Oportunidade) => {
    if (item.tipo === 'instituicao') {
      router.push({ pathname: '/instituicoes/[id]', params: { id: item.id } });
      return;
    }
    try {
      // Detalhes completos (#180) ainda terão rota própria.
      // Até lá, o resumo é consultado novamente no banco (nunca apresentado como mock).
      const detalhe = await consultarOportunidade(item.tipo, item.id);
      Alert.alert(detalhe.titulo, [
        detalhe.descricao,
        detalhe.categoria ? `Categoria: ${detalhe.categoria}` : '',
        detalhe.local ? `Localidade: ${detalhe.local}` : '',
        `Situação: ${detalhe.status}`,
      ].filter(Boolean).join('\n\n'));
    } catch (e) {
      Alert.alert('Não foi possível abrir', e instanceof Error ? e.message : 'Tente novamente.');
    }
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={publicacoes}
        keyExtractor={(item) => `${item.tipo}:${item.id}`}
        renderItem={({ item }) => <PublicacaoCard publicacao={item} onPress={() => void abrirDetalhe(item)} />}
        contentContainerStyle={styles.lista}
        showsVerticalScrollIndicator={false}
        onEndReached={() => void carregarMais()}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View>
            <Text style={styles.titulo} accessibilityRole="header">Explorar</Text>
            <Text style={styles.subtitulo}>Encontre oportunidades para ajudar e transformar vidas.</Text>
            <View style={styles.buscaContainer}>
              <Text style={styles.iconeBusca}>⌕</Text>
              <TextInput
                style={styles.inputBusca}
                placeholder="Buscar oportunidades..."
                placeholderTextColor={UI.muted}
                maxLength={120}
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
                    onPress={() => setFiltros((atual) => ({ ...atual, tipo: categoria.id }))}
                    style={[styles.botaoCategoria, selecionada && styles.categoriaSelecionada]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selecionada }}
                  >
                    <Text style={[styles.textoCategoria, selecionada && styles.textoCategoriaSelecionada]}>
                      {categoria.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.resultados}>
              <Text style={styles.resultadosTexto}>{publicacoes.length} oportunidades exibidas</Text>
              <View style={styles.ordenacao}>
                <Text style={styles.ordenacaoLabel}>Ordenar:</Text>
                <Pressable
                  onPress={() => setMostrarFiltros(true)}
                  style={styles.botaoOrdenacao}
                  accessibilityRole="button"
                  accessibilityLabel="Abrir painel de filtros e ordenação"
                >
                  <Text style={styles.textoOrdenacao}>Filtros ⇅</Text>
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.vazio}>
            {carregando ? (
              <Text style={styles.vazioTitulo}>Carregando oportunidades...</Text>
            ) : erro instanceof ErroConexaoOportunidades ? (
              <EstadoSemConexao descricao={erro.message} aoTentarNovamente={() => setRevisao((n) => n + 1)} />
            ) : erro ? (
              <>
                <Text style={styles.vazioTitulo}>Não foi possível carregar</Text>
                <Text style={styles.vazioTexto}>{erro.message}</Text>
                <Pressable style={styles.botaoTentarNovamente} onPress={() => setRevisao((n) => n + 1)}>
                  <Text style={styles.textoTentarNovamente}>Tentar novamente</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.vazioTitulo}>Nenhuma oportunidade encontrada</Text>
                <Text style={styles.vazioTexto}>Tente outra busca ou limpe os filtros selecionados.</Text>
              </>
            )}
          </View>
        }
        ListFooterComponent={
          carregandoMais ? <Text style={styles.vazioTexto}>Carregando mais oportunidades...</Text>
            : erro instanceof ErroConexaoOportunidades && publicacoes.length > 0
              ? <EstadoSemConexao descricao={erro.message} aoTentarNovamente={() => void carregarMais(true)} />
            : erro && publicacoes.length > 0
              ? <View>
                  <Text style={styles.vazioTexto}>{erro.message}</Text>
                  <Pressable style={styles.botaoTentarNovamente} onPress={() => void carregarMais(true)}>
                    <Text style={styles.textoTentarNovamente}>Tentar novamente</Text>
                  </Pressable>
                </View>
              : null
        }
      />
      <FiltrosExplorar
        visivel={mostrarFiltros}
        filtros={filtros}
        onFechar={() => setMostrarFiltros(false)}
        onAplicar={setFiltros}
        onLimpar={() => {
          setBusca('');
          setBuscaAplicada('');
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
