import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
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
import type { ConversaResumo, Mensagem } from '@/types/api';

import { Avatar } from '../../components/Avatar';
import { BolhaMensagem, type EstadoEnvio } from '../../components/BolhaMensagem';
import {
  buscarConversa,
  conversaEmCache,
  ConversasServiceError,
  enviarMensagem,
  listarMensagens,
  marcarComoLidas,
  novoIdMensagem,
  usuarioAtualId,
} from '../../services/conversas';
import { styles } from './chat.styles';

const LIMITE_MENSAGEM = 1000;
/** De quanto em quanto tempo o chat aberto busca mensagens novas. */
const INTERVALO_ATUALIZACAO_MS = 5000;

type Pendente = {
  mensagem: Mensagem;
  estado: EstadoEnvio;
  /** A API disse que o id já era de outra mensagem: tentar com outro. */
  trocarId: boolean;
};

function mensagemDeErro(e: unknown, padrao: string): string {
  return e instanceof ConversasServiceError ? e.message : padrao;
}

/**
 * Tela 29, chat de uma conversa (#188 telas, #224 integração).
 * O histórico vem da API e é consultado de novo a cada poucos segundos
 * enquanto a tela está aberta. A mensagem aparece na hora como "Enviando…"
 * e, se falhar, pode ser reenviada sem duplicar.
 */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ConversaScreen key={id ?? ''} id={id} />;
}

function ConversaScreen({ id }: { id?: string }) {
  const [conversa, setConversa] = useState<ConversaResumo | null>(() =>
    id ? (conversaEmCache(id) ?? null) : null,
  );
  const [naoEncontrada, setNaoEncontrada] = useState(!id);
  const [eu, setEu] = useState<string | null>(() => usuarioAtualId());

  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [pendentes, setPendentes] = useState<Pendente[]>([]);
  const [erroConversa, setErroConversa] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const montado = useRef(false);
  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);
  const buscando = useRef(false);
  const marcando = useRef(false);
  const temHistorico = useRef(false);
  // Enviadas agora há pouco: uma consulta que saiu antes do envio terminar
  // pode voltar sem elas, e elas não podem sumir da tela.
  const recemEnviadas = useRef(new Map<string, Mensagem>());

  // Cabeçalho (pessoa e publicação).
  useEffect(() => {
    if (!id) return;
    let ativo = true;
    buscarConversa(id)
      .then((dados) => {
        if (!ativo) return;
        setConversa(dados);
        setEu(usuarioAtualId());
      })
      .catch((e) => {
        if (!ativo) return;
        if (e instanceof ConversasServiceError && e.motivo === 'nao_encontrada') setNaoEncontrada(true);
        else setErroConversa(mensagemDeErro(e, 'Não foi possível abrir a conversa.'));
      });
    return () => {
      ativo = false;
    };
  }, [id, tentativa]);

  const atualizar = useCallback(async () => {
    if (!id || buscando.current) return;
    buscando.current = true;
    try {
      const lista = await listarMensagens(id);
      if (!montado.current) return;
      const meuId = usuarioAtualId();
      setEu(meuId);
      const ids = new Set(lista.map((m) => m.id));
      const faltando: Mensagem[] = [];
      recemEnviadas.current.forEach((mensagem, mensagemId) => {
        if (ids.has(mensagemId)) recemEnviadas.current.delete(mensagemId);
        else faltando.push(mensagem);
      });
      setMensagens(faltando.length ? [...lista, ...faltando] : lista);
      temHistorico.current = true;
      setErro(null);
      setAviso(null);

      const temNaoLidas = lista.some((m) => !m.lida && m.usuario_remetente_id !== meuId);
      if (temNaoLidas && !marcando.current) {
        marcando.current = true;
        // Se falhar, a próxima consulta tenta de novo.
        marcarComoLidas(id)
          .catch(() => undefined)
          .finally(() => {
            marcando.current = false;
          });
      }
    } catch (e) {
      if (!montado.current) return;
      if (e instanceof ConversasServiceError && e.motivo === 'nao_encontrada') {
        setNaoEncontrada(true);
        return;
      }
      // Sem histórico ainda: erro na tela. Com histórico: só um aviso.
      if (temHistorico.current) {
        setAviso('Sem conexão. As mensagens novas aparecem quando a conexão voltar.');
      } else {
        setErro(mensagemDeErro(e, 'Não foi possível carregar as mensagens.'));
      }
    } finally {
      buscando.current = false;
    }
  }, [id]);

  // Busca ao abrir e a cada poucos segundos enquanto a tela está visível e o
  // app está em primeiro plano.
  useFocusEffect(
    useCallback(() => {
      void atualizar();
      const intervalo = setInterval(() => {
        if (AppState.currentState === 'active') void atualizar();
      }, INTERVALO_ATUALIZACAO_MS);
      const assinatura = AppState.addEventListener('change', (estado) => {
        if (estado === 'active') void atualizar();
      });
      return () => {
        clearInterval(intervalo);
        assinatura.remove();
      };
    }, [atualizar]),
  );

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/mensagens');
  }

  async function enviarPendente(pendente: Pendente) {
    if (!id) return;
    const mensagem = pendente.trocarId
      ? { ...pendente.mensagem, id: novoIdMensagem() }
      : pendente.mensagem;
    const idAnterior = pendente.mensagem.id;

    setPendentes((lista) =>
      lista.map((p) =>
        p.mensagem.id === idAnterior ? { mensagem, estado: 'enviando', trocarId: false } : p,
      ),
    );

    try {
      const salva = await enviarMensagem(id, mensagem.id, mensagem.conteudo);
      recemEnviadas.current.set(salva.id, salva);
      setMensagens((atual) =>
        atual?.some((m) => m.id === salva.id) ? atual : [...(atual ?? []), salva],
      );
      setPendentes((lista) => lista.filter((p) => p.mensagem.id !== mensagem.id));
      setAviso(null);
    } catch (e) {
      const conflito = e instanceof ConversasServiceError && e.motivo === 'conflito';
      setPendentes((lista) =>
        lista.map((p) =>
          p.mensagem.id === mensagem.id ? { ...p, estado: 'falhou', trocarId: conflito } : p,
        ),
      );
      setAviso(mensagemDeErro(e, 'Não foi possível enviar a mensagem.'));
    }
  }

  function enviar() {
    const conteudo = texto.trim();
    if (!id || !conteudo) return;
    const pendente: Pendente = {
      mensagem: {
        id: novoIdMensagem(),
        conversa_id: id,
        usuario_remetente_id: eu ?? '',
        conteudo,
        enviada_em: new Date().toISOString(),
        lida: false,
      },
      estado: 'enviando',
      trocarId: false,
    };
    setPendentes((lista) => [...lista, pendente]);
    setTexto('');
    void enviarPendente(pendente);
  }

  if (naoEncontrada) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.naoEncontrada}>
          <Text style={styles.estadoTitulo}>Conversa não encontrada.</Text>
          <AppButton title="Voltar para mensagens" variant="outline" onPress={voltar} />
        </View>
      </SafeAreaView>
    );
  }

  if (!conversa) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centro}>
          {erroConversa ? (
            <>
              <Text style={styles.estadoTitulo}>{erroConversa}</Text>
              <AppButton
                title="Tentar novamente"
                variant="outline"
                onPress={() => {
                  setErroConversa(null);
                  setTentativa((valor) => valor + 1);
                }}
              />
              <AppButton title="Voltar para mensagens" variant="outline" onPress={voltar} />
            </>
          ) : (
            <ActivityIndicator size="large" color={UI.teal} accessibilityLabel="Carregando conversa" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const podeEnviar = texto.trim().length > 0 && mensagens !== null;
  // Pendentes que o servidor já devolveu no histórico não aparecem duas vezes.
  const salvas = new Set((mensagens ?? []).map((m) => m.id));
  const exibidas: { mensagem: Mensagem; pendente?: Pendente }[] = [
    ...(mensagens ?? []).map((mensagem) => ({ mensagem })),
    ...pendentes
      .filter((p) => !salvas.has(p.mensagem.id))
      .map((pendente) => ({ mensagem: pendente.mensagem, pendente })),
  ];
  // A lista é invertida: a mensagem mais recente fica embaixo, perto do campo.
  const invertidas = [...exibidas].reverse();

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
          accessibilityLabel={`Conversa sobre ${conversa.publicacao.titulo}${
            conversa.publicacao.local ? `, ${conversa.publicacao.local}` : ''
          }`}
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
            {!!conversa.publicacao.local && (
              <Text style={styles.publicacaoLocal} numberOfLines={1}>
                {conversa.publicacao.local}
              </Text>
            )}
          </View>
        </View>

        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/doacao/iniciar', params: { conversaId: conversa.id } })} style={styles.publicacao}>
          <Text style={styles.publicacaoTitulo}>Combinar doação</Text>
        </Pressable>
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
              onPress={() => {
              setErro(null);
              void atualizar();
            }}
            />
          </View>
        ) : (
          <FlatList
            style={styles.flex}
            data={invertidas}
            inverted
            keyExtractor={(item) => item.mensagem.id}
            contentContainerStyle={styles.historico}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <BolhaMensagem
                mensagem={item.mensagem}
                minha={!!item.pendente || item.mensagem.usuario_remetente_id === eu}
                nomeDoOutro={conversa.participante.nome}
                estado={item.pendente?.estado}
                aoTentarDeNovo={
                  item.pendente ? () => void enviarPendente(item.pendente as Pendente) : undefined
                }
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

        {aviso && mensagens !== null && (
          <Text style={styles.erroEnvio} accessibilityLiveRegion="polite">
            {aviso}
          </Text>
        )}

        {/* Campo de texto */}
        <View style={styles.campoLinha}>
          <TextInput
            value={texto}
            onChangeText={setTexto}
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
            onPress={enviar}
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
