import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';
import type { Mensagem } from '@/types/api';

import { Avatar } from '../../components/Avatar';
import { BolhaMensagem } from '../../components/BolhaMensagem';
import {
  buscarConversa,
  ConversasServiceError,
  enviarMensagem,
  listarMensagens,
  marcarComoLidas,
  usuarioAtualId,
} from '../../services/conversas';
import { styles } from './chat.styles';

const LIMITE_MENSAGEM = 1000;

/**
 * UI-E01 (#188) — tela 29, chat de uma conversa.
 * O envio é local (mock): a mensagem entra no histórico sem servidor.
 */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversa = useMemo(() => (id ? buscarConversa(id) : undefined), [id]);
  const eu = usuarioAtualId();

  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!id || !conversa) return;
    let ativo = true;
    setErro(null);

    listarMensagens(id)
      .then((lista) => {
        if (!ativo) return;
        setMensagens(lista);
        marcarComoLidas(id);
      })
      .catch((e) => {
        if (ativo) {
          setErro(e instanceof ConversasServiceError ? e.message : 'Não foi possível carregar as mensagens.');
        }
      });

    return () => {
      ativo = false;
    };
  }, [id, conversa, tentativa]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/mensagens');
  }

  async function enviar() {
    if (!id || enviandoRef.current || !texto.trim()) return;
    enviandoRef.current = true;
    setEnviando(true);
    try {
      const nova = await enviarMensagem(id, texto);
      setMensagens((anteriores) => [...(anteriores ?? []), nova]);
      setTexto('');
    } catch (e) {
      setErro(e instanceof ConversasServiceError ? e.message : 'Não foi possível enviar a mensagem.');
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  if (!conversa) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.naoEncontrada}>
          <Text style={styles.estadoTitulo}>Conversa não encontrada.</Text>
          <AppButton title="Voltar para mensagens" variant="outline" onPress={voltar} />
        </View>
      </SafeAreaView>
    );
  }

  const podeEnviar = texto.trim().length > 0 && !enviando;
  // A lista é invertida: a mensagem mais recente fica embaixo, perto do campo.
  const invertidas = mensagens ? [...mensagens].reverse() : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Cabeçalho: voltar e participante */}
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para mensagens"
            onPress={voltar}
            hitSlop={8}
            style={({ pressed }) => [styles.botaoVoltar, pressed && styles.pressed]}
          >
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor={UI.navy}
            />
          </Pressable>
          <Avatar tamanho={40} />
          <View style={styles.participante}>
            <Text style={styles.nome} numberOfLines={1} accessibilityRole="header">
              {conversa.participante.nome}
            </Text>
            {conversa.participante.perfil_verificado && (
              <Text style={styles.verificado}>✓ Perfil verificado</Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reportar publicação"
            style={({ pressed }) => [styles.botaoVoltar, pressed && styles.pressed]}
            onPress={() => router.push({
              pathname: '/oportunidades/[tipo]/[id]/denunciar',
              params: { tipo: 'conversa', id: conversa.publicacao.id, conversaId: conversa.id },
            })}
          >
            <SymbolView
              name={{ ios: 'exclamationmark.triangle', android: 'warning_amber', web: 'warning_amber' }}
              size={20}
              tintColor={UI.teal}
            />
          </Pressable>
        </View>

        {/* Publicação vinculada à conversa */}
        <View
          style={styles.publicacao}
          accessible
          accessibilityLabel={`Conversa sobre ${conversa.publicacao.titulo}, ${conversa.publicacao.local}`}
        >
          <View style={styles.publicacaoIcone}>
            <SymbolView
              name={{ ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' }}
              size={20}
              tintColor={UI.teal}
            />
          </View>
          <View style={styles.flex}>
            <Text style={styles.publicacaoTitulo} numberOfLines={1}>
              {conversa.publicacao.titulo}
            </Text>
            <Text style={styles.publicacaoLocal} numberOfLines={1}>
              {conversa.publicacao.local}
            </Text>
          </View>
        </View>

        {/* Histórico */}
        {mensagens === null && !erro ? (
          <View style={styles.centro}>
            <ActivityIndicator size="large" color={UI.teal} accessibilityLabel="Carregando mensagens" />
          </View>
        ) : erro && mensagens === null ? (
          <View style={styles.centro}>
            <Text style={styles.estadoTitulo}>{erro}</Text>
            <AppButton
              title="Tentar novamente"
              variant="outline"
              onPress={() => setTentativa((valor) => valor + 1)}
            />
          </View>
        ) : (
          <FlatList
            style={styles.flex}
            data={invertidas}
            inverted
            keyExtractor={(mensagem) => mensagem.id}
            contentContainerStyle={styles.historico}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <BolhaMensagem
                mensagem={item}
                minha={item.usuario_remetente_id === eu}
                nomeDoOutro={conversa.participante.nome}
              />
            )}
            ListEmptyComponent={
              <View style={styles.vazio}>
                <Text style={styles.vazioTexto}>
                  Nenhuma mensagem ainda. Diga olá para {conversa.participante.nome}!
                </Text>
              </View>
            }
          />
        )}

        {erro && mensagens !== null && <Text style={styles.erroEnvio}>{erro}</Text>}

        {/* Campo de texto */}
        <View style={styles.campoLinha}>
          <TextInput
            value={texto}
            onChangeText={(valor) => {
              setTexto(valor);
              if (erro && mensagens !== null) setErro(null);
            }}
            placeholder="Escreva uma mensagem"
            placeholderTextColor={UI.muted}
            multiline
            maxLength={LIMITE_MENSAGEM}
            style={styles.campo}
            accessibilityLabel="Mensagem"
            editable={mensagens !== null}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar mensagem"
            accessibilityState={{ disabled: !podeEnviar }}
            disabled={!podeEnviar}
            onPress={() => void enviar()}
            style={({ pressed }) => [
              styles.botaoEnviar,
              !podeEnviar && styles.botaoEnviarDesabilitado,
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }}
              size={20}
              tintColor={UI.navy}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
