import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';
import type { ConversaResumo } from '@/types/api';

import { ConversaCard } from '../../components/ConversaCard';
import {
  ConversasServiceError,
  listarConversas,
  usuarioAtualId,
  type Simulacao,
} from '../../services/conversas';
import { styles } from './mensagens.styles';

/**
 * UI-E01 (#188) — tela 28, aba Mensagens.
 * Dados mockados. Para ver os outros estados:
 * /principal/mensagens?simular=vazio ou ?simular=erro
 */
export default function MensagensScreen() {
  const { simular } = useLocalSearchParams<{ simular?: string }>();
  const simulacao: Simulacao = simular === 'vazio' || simular === 'erro' ? simular : undefined;

  const [conversas, setConversas] = useState<ConversaResumo[] | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const requisicaoAtual = useRef(0);
  const eu = usuarioAtualId();

  const carregar = useCallback(
    async (puxouParaAtualizar = false) => {
      const requisicao = ++requisicaoAtual.current;
      if (puxouParaAtualizar) setAtualizando(true);
      else setCarregando(true);
      setErro(null);

      try {
        const lista = await listarConversas(simulacao);
        if (requisicao === requisicaoAtual.current) setConversas(lista);
      } catch (e) {
        if (requisicao === requisicaoAtual.current) {
          setErro(
            e instanceof ConversasServiceError
              ? e.message
              : 'Não foi possível carregar suas conversas.',
          );
        }
      } finally {
        if (requisicao === requisicaoAtual.current) {
          setCarregando(false);
          setAtualizando(false);
        }
      }
    },
    [simulacao],
  );

  // Recarrega ao voltar do chat (última mensagem e não lidas mudam).
  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  function abrir(conversa: ConversaResumo) {
    router.push({ pathname: '/conversa/[id]', params: { id: conversa.id } });
  }

  function renderConteudo() {
    if (carregando && !conversas) {
      return (
        <View style={styles.centro}>
          <ActivityIndicator size="large" color={UI.teal} accessibilityLabel="Carregando conversas" />
        </View>
      );
    }

    if (erro && !conversas?.length) {
      return (
        <View style={[styles.estado, styles.estadoForaDaLista]}>
          <SymbolView
            name={{ ios: 'exclamationmark.bubble', android: 'error', web: 'error' }}
            size={40}
            tintColor={UI.error}
          />
          <Text style={styles.estadoTitulo}>{erro}</Text>
          <Text style={styles.estadoTexto}>Verifique sua conexão e tente novamente.</Text>
          <View style={styles.estadoAcao}>
            <AppButton title="Tentar novamente" variant="outline" onPress={() => void carregar()} />
          </View>
        </View>
      );
    }

    return (
      <FlatList
        data={conversas ?? []}
        ListHeaderComponent={
          // Já havia conversas e a atualização falhou: avisa sem esconder a lista.
          erro ? (
            <Text style={styles.avisoErro} accessibilityLiveRegion="polite">
              {erro} Puxe para atualizar de novo.
            </Text>
          ) : null
        }
        keyExtractor={(conversa) => conversa.id}
        contentContainerStyle={styles.lista}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => void carregar(true)}
            tintColor={UI.teal}
          />
        }
        renderItem={({ item }) => (
          <ConversaCard
            conversa={item}
            souRemetenteDaUltima={item.ultima_mensagem?.usuario_remetente_id === eu}
            onPress={() => abrir(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.estado}>
            <SymbolView
              name={{ ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' }}
              size={40}
              tintColor={UI.muted}
            />
            <Text style={styles.estadoTitulo}>Nenhuma conversa ainda</Text>
            <Text style={styles.estadoTexto}>
              Quando você entrar em contato sobre uma publicação, a conversa aparece aqui.
            </Text>
            <View style={styles.estadoAcao}>
              <AppButton
                title="Explorar publicações"
                variant="outline"
                onPress={() => router.navigate('/principal/explorar')}
              />
            </View>
          </View>
        }
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.cabecalho}>
        <Image
          source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Bem Próximo"
        />
        <Text style={styles.titulo} accessibilityRole="header">
          Mensagens
        </Text>
      </View>

      {renderConteudo()}
    </SafeAreaView>
  );
}
