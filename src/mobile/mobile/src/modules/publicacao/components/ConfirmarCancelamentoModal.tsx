
import { useRef, useState } from 'react';

import { SymbolView } from 'expo-symbols';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { UI } from '@/styles/tokens';

import {
  MOTIVOS_CANCELAMENTO,
  simularCancelarPublicacao,
} from '../services/cancelamentoSimulado';

import { styles } from './ConfirmarCancelamentoModal.styles';

type ConfirmarCancelamentoModalProps = {
  publicacaoId: string;
  onFechar: () => void;
  onConcluir: () => void;
  alteracoesNaoSalvas?: boolean;
};

export function ConfirmarCancelamentoModal({
  publicacaoId,
  onFechar,
  onConcluir,
  alteracoesNaoSalvas = false,
}: ConfirmarCancelamentoModalProps) {
  const [motivo, setMotivo] =
    useState<string | null>(null);

  const [listaAberta, setListaAberta] =
    useState(false);

  const [cancelando, setCancelando] =
    useState(false);

  const [cancelado, setCancelado] =
    useState(false);

  const [erro, setErro] =
    useState<string | null>(null);

  const executandoRef = useRef(false);


  function fechar() {
    if (executandoRef.current) return;

    if (cancelado) {
      onConcluir();
      return;
    }

    onFechar();
  }


  async function confirmar() {
    if (executandoRef.current || cancelado) {
      return;
    }

    executandoRef.current = true;

    setCancelando(true);
    setListaAberta(false);
    setErro(null);

    try {
      await simularCancelarPublicacao(
        publicacaoId,
        motivo,
      );

      setCancelado(true);
    } catch {
      setErro(
        'Não foi possível cancelar a publicação. Tente novamente.',
      );
    } finally {
      executandoRef.current = false;
      setCancelando(false);
    }
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={fechar}
    >
      <SafeAreaView style={styles.fundo}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.centralizar}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={styles.modal}
            accessibilityViewIsModal
          >
            <View
              style={[
                styles.iconeAlerta,

                cancelado &&
                styles.iconeSucesso,
              ]}
            >
              <SymbolView
                name={
                  cancelado
                    ? {
                      ios: 'checkmark.circle',
                      android: 'check_circle',
                      web: 'check_circle',
                    }
                    : {
                      ios: 'exclamationmark.triangle',
                      android: 'warning',
                      web: 'warning',
                    }
                }
                size={32}
                tintColor={
                  cancelado
                    ? '#237A45'
                    : UI.error
                }
              />
            </View>

            {cancelado ? (
              <>
                <Text
                  style={styles.titulo}
                  accessibilityRole="header"
                >
                  Publicação cancelada
                </Text>

                <Text style={styles.descricao}>
                  Ela deixará de aparecer para outras
                  pessoas. Essa ação não pode ser
                  desfeita neste fluxo.

                  {alteracoesNaoSalvas
                    ? '\n\nAs alterações não salvas também serão descartadas.'
                    : ''}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={fechar}
                  style={({ pressed }) => [
                    styles.manter,
                    pressed && styles.pressionado,
                  ]}
                >
                  <Text style={styles.manterTexto}>
                    Entendido
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text
                  style={styles.titulo}
                  accessibilityRole="header"
                >
                  Cancelar esta publicação?
                </Text>

                <Text style={styles.descricao}>
                  Ela deixará de aparecer para outras
                  pessoas. Essa ação não pode ser
                  desfeita neste fluxo.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Motivo opcional"
                  accessibilityState={{
                    expanded: listaAberta,
                    disabled: cancelando,
                  }}
                  disabled={cancelando}
                  onPress={() =>
                    setListaAberta(
                      (atual) => !atual,
                    )
                  }
                  style={styles.motivo}
                >
                  <SymbolView
                    name={{
                      ios: 'bubble.left',
                      android: 'chat_bubble_outline',
                      web: 'chat_bubble_outline',
                    }}
                    size={20}
                    tintColor={UI.muted}
                  />

                  <View style={styles.motivoConteudo}>
                    <Text style={styles.motivoRotulo}>
                      Motivo (opcional)
                    </Text>

                    <Text
                      style={[
                        styles.motivoValor,

                        !motivo &&
                        styles.motivoPlaceholder,
                      ]}
                    >
                      {motivo ?? 'Selecione'}
                    </Text>
                  </View>

                  <SymbolView
                    name={{
                      ios: listaAberta
                        ? 'chevron.up'
                        : 'chevron.down',

                      android: listaAberta
                        ? 'expand_less'
                        : 'expand_more',

                      web: listaAberta
                        ? 'expand_less'
                        : 'expand_more',
                    }}
                    size={18}
                    tintColor={UI.muted}
                  />
                </Pressable>

                {listaAberta ? (
                  <View style={styles.opcoes}>
                    {[null, ...MOTIVOS_CANCELAMENTO].map(
                      (opcao) => {
                        const selecionado =
                          motivo === opcao;

                        return (
                          <Pressable
                            key={opcao ?? 'sem-motivo'}
                            accessibilityRole="radio"
                            accessibilityState={{
                              selected: selecionado,
                            }}
                            onPress={() => {
                              setMotivo(opcao);
                              setListaAberta(false);
                            }}
                            style={[
                              styles.opcao,

                              selecionado &&
                              styles.opcaoAtiva,
                            ]}
                          >
                            <Text
                              style={styles.opcaoTexto}
                            >
                              {opcao ?? 'Não informar'}
                            </Text>

                            {selecionado ? (
                              <SymbolView
                                name={{
                                  ios: 'checkmark',
                                  android: 'check',
                                  web: 'check',
                                }}
                                size={18}
                                tintColor={UI.teal}
                              />
                            ) : null}
                          </Pressable>
                        );
                      },
                    )}
                  </View>
                ) : null}

                {erro ? (
                  <Text
                    style={styles.erro}
                    accessibilityLiveRegion="polite"
                  >
                    {erro}
                  </Text>
                ) : null}

                <View style={styles.acoes}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      disabled: cancelando,
                    }}
                    disabled={cancelando}
                    onPress={() => void confirmar()}
                    style={({ pressed }) => [
                      styles.confirmar,

                      cancelando &&
                      styles.desabilitado,

                      pressed &&
                      styles.pressionado,
                    ]}
                  >
                    {cancelando ? (
                      <ActivityIndicator
                        color="#FFFFFF"
                      />
                    ) : (
                      <Text
                        style={styles.confirmarTexto}
                      >
                        Cancelar publicação
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      disabled: cancelando,
                    }}
                    disabled={cancelando}
                    onPress={fechar}
                    style={({ pressed }) => [
                      styles.manter,

                      cancelando &&
                      styles.desabilitado,

                      pressed &&
                      styles.pressionado,
                    ]}
                  >
                    <Text style={styles.manterTexto}>
                      Manter publicação
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
