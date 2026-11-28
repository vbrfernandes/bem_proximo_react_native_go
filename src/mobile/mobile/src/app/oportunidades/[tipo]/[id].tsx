import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { consultarOportunidade } from '@/modules/oportunidades/service';
import { AppButton } from '@/components/ui/AppButton';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { prepararDoacaoSimulada } from '@/modules/doacoes/doacoes.mock';
import {
  abrirConversaDaPublicacao,
  ConversasServiceError,
} from '@/modules/mensagens/services/conversas';
import type {
  Oportunidade,
  TipoOportunidade,
} from '@/modules/oportunidades/types';
import { UI, spacing } from '@/styles/tokens';

const tipos: TipoOportunidade[] = ['pedido', 'oferta', 'campanha'];

function dataPublica(valor: string): string {
  const partes = valor.slice(0, 10).split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : valor;
}

function textoAcao(tipo: TipoOportunidade): string {
  switch (tipo) {
    case 'oferta':
      return 'Entrar em contato';
    case 'pedido':
      return 'Oferecer ajuda';
    case 'campanha':
      return 'Apoiar campanha';
    default:
      return 'Entrar em contato';
  }
}

export default function DetalheOportunidadeScreen() {
  const { sessao } = useSessao();
  const usuarioId = sessao?.user.id;
  const params = useLocalSearchParams<{ tipo?: string; id?: string }>();
  const tipo = typeof params.tipo === 'string' ? params.tipo : '';
  const id = typeof params.id === 'string' ? params.id : '';
  const tipoValido = tipos.includes(tipo as TipoOportunidade);

  const idUuidValido =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const valido = tipoValido && idUuidValido;
  const [detalhe, setDetalhe] = useState<Oportunidade | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);

  const foco = useRef<AbortSignal | null>(null);
  const tentativa = useRef<AbortSignal | null>(null);
  const [contatoCarregando, setContatoCarregando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      foco.current = controller.signal;
      tentativa.current = null;
      setContatoCarregando(false);
      setDetalhe(null);
      setErro(null);
      if (!valido) {
        setCarregando(false);
        setErro('Identificador ou tipo de publicação inválido.');
        return () => controller.abort();
      }

      setCarregando(true);

      void consultarOportunidade(
        tipo as TipoOportunidade,
        id,
        controller.signal,
      )
        .then((registro) => {
          if (!controller.signal.aborted) setDetalhe(registro);
        })
        .catch((e: unknown) => {
          if (!controller.signal.aborted) {
            setErro(
              e instanceof Error
                ? e.message
                : 'Não foi possível consultar esta publicação.',
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setCarregando(false);
        });

      return () => controller.abort();
      // Revisão e identidade reiniciam a consulta e cancelam o contato anterior.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tipo, id, valido, revisao, usuarioId]),
  );

  function iniciarDoacaoSimulada(oportunidade: Oportunidade) {
    if (!usuarioId) return;

    const doacao = prepararDoacaoSimulada(oportunidade, usuarioId);

    if (!doacao) {
      Alert.alert(
        'Doação indisponível',
        'Esta publicação não permite iniciar uma doação simulada.',
      );

      return;
    }

    router.push({
      pathname: '/doacao/iniciar',
      params: {
        publicacaoId: doacao.publicacao.id,
      },
    });
  }
  async function entrarEmContato(publicacaoId: string) {
    const signal = foco.current;
    if (!signal || signal.aborted || tentativa.current) return;
    tentativa.current = signal;
    setContatoCarregando(true);
    try {
      const conversaId = await abrirConversaDaPublicacao(publicacaoId, signal);
      if (!signal.aborted) {
        router.push({ pathname: '/conversa/[id]', params: { id: conversaId } });
      }
    } catch (falha) {
      if (!signal.aborted) {
        Alert.alert(
          'Não foi possível abrir a conversa',
          falha instanceof ConversasServiceError
            ? falha.message
            : 'Tente novamente.',
        );
      }
    } finally {
      // Uma resposta antiga não libera o bloqueio de uma tentativa mais recente.
      if (tentativa.current === signal) {
        tentativa.current = null;
        if (!signal.aborted) setContatoCarregando(false);
      }
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            style={styles.botaoVoltar}
            accessibilityLabel="Voltar a Explorar"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/principal/explorar');
            }}
          >
            <Text style={styles.voltarTexto}>‹</Text>
          </Pressable>

          <Image
            source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          <View style={styles.espacoCabecalho} />
        </View>

        {carregando ? (
          <View style={styles.estado}>
            <ActivityIndicator color={UI.teal} size="large" />
            <Text style={styles.secundario}>Carregando detalhes...</Text>
          </View>
        ) : erro || !detalhe ? (
          <View style={styles.estado}>
            <Text style={styles.secao} accessibilityRole="header">
              Publicação indisponível
            </Text>
            <Text style={styles.secundario}>
              {erro || 'Esta publicação não está mais disponível.'}
            </Text>
            {valido && (
              <Pressable
                accessibilityRole="button"
                style={styles.botao}
                onPress={() => setRevisao((n) => n + 1)}
              >
                <Text style={styles.botaoTexto}>Tentar novamente</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            <View style={styles.imagemPlaceholder}>
              <View style={styles.conteudoPlaceholder}>
                <SymbolView
                  name={{
                    ios: 'photo',
                    android: 'image',
                    web: 'image',
                  }}
                  size={22}
                  tintColor={UI.muted}
                />
                <Text style={styles.imagemPlaceholderTexto}>
                  Foto da publicação
                </Text>
              </View>
            </View>

            <View style={styles.resumoPublicacao}>
              <View style={styles.textoPublicacao}>
                <View style={styles.etiquetaCategoria}>
                  <SymbolView
                    name={
                      detalhe.categoria.toLowerCase().includes('roup')
                        ? {
                            ios: 'tshirt',
                            android: 'checkroom',
                            web: 'checkroom',
                          }
                        : {
                            ios: 'basket',
                            android: 'shopping_basket',
                            web: 'shopping_basket',
                          }
                    }
                    size={14}
                    tintColor="#9A6412"
                  />
                  <Text style={styles.textoEtiquetaCategoria}>
                    {detalhe.categoria}
                  </Text>
                </View>
                <Text
                  style={styles.tituloPublicacao}
                  accessibilityRole="header"
                >
                  {detalhe.titulo}
                </Text>
                <Text style={styles.descricaoPublicacao}>
                  {detalhe.descricao?.trim() || 'Descrição não informada.'}
                </Text>
              </View>
              <View style={styles.etiquetasPublicacao}>
                <View
                  style={[
                    styles.etiquetaPublicacao,
                    detalhe.tipo === 'campanha'
                      ? styles.etiquetaCampanhaAberta
                      : detalhe.tipo === 'pedido'
                        ? styles.etiquetaAberto
                        : styles.etiquetaDisponivel,
                  ]}
                >
                  <Text
                    style={[
                      styles.textoEtiqueta,
                      detalhe.tipo === 'campanha'
                        ? styles.textoCampanhaAberta
                        : detalhe.tipo === 'pedido'
                          ? styles.textoAberto
                          : styles.textoDisponivel,
                    ]}
                  >
                    {detalhe.status}
                  </Text>
                </View>

                {detalhe.tipo === 'pedido' &&
                  detalhe.prioridade?.toUpperCase() === 'URGENTE' && (
                    <View
                      style={[
                        styles.etiquetaPublicacao,
                        styles.etiquetaUrgente,
                      ]}
                    >
                      <Text style={[styles.textoEtiqueta, styles.textoUrgente]}>
                        Urgente
                      </Text>
                    </View>
                  )}
              </View>
            </View>
            {detalhe.tipo === 'campanha' ? (
              <>
                <View style={styles.cartao}>
                  <Text style={styles.secao}>Itens necessários</Text>
                  {detalhe.itens.length === 0 ? (
                    <Text style={styles.secundario}>
                      Nenhum item vinculado a esta publicação.
                    </Text>
                  ) : (
                    detalhe.itens.map((item) => (
                      <View key={item.id} style={styles.itemNecessario}>
                        <Text style={styles.itemNome}>{item.nome}</Text>
                        <Text style={styles.itemDetalhe}>
                          {item.quantidade} {item.unidade} · {item.categoria}
                        </Text>
                        {item.prioridade && (
                          <Text style={styles.itemDetalhe}>
                            Prioridade: {item.prioridade}
                          </Text>
                        )}
                      </View>
                    ))
                  )}
                </View>

                <View style={styles.cartaoResumo}>
                  <View style={styles.linhaResumo}>
                    <Text style={styles.rotuloResumo}>Início</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.campanha
                        ? dataPublica(detalhe.campanha.inicio)
                        : 'Não informado'}
                    </Text>
                  </View>
                  {/* Prazo */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: 'calendar',
                        android: 'calendar_month',
                        web: 'calendar_month',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Prazo</Text>
                    <Text style={styles.valorResumo}>
                      Até{' '}
                      {detalhe.campanha
                        ? dataPublica(detalhe.campanha.fim)
                        : 'Não informado'}
                    </Text>
                  </View>

                  {/* Entrega */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: 'truck.box.fill',
                        android: 'local_shipping',
                        web: 'local_shipping',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Entrega</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.campanha?.forma_entrega || 'Não informado'}
                    </Text>
                  </View>

                  {/* Local */}
                  <View style={[styles.linhaResumo, { borderBottomWidth: 0 }]}>
                    <SymbolView
                      name={{
                        ios: 'mappin.and.ellipse',
                        android: 'location_on',
                        web: 'location_on',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Local</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.local || 'Não informado'}
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.cartao}>\n                  <Text style={styles.secao}>Itens e quantidades</Text>\n                  {detalhe.itens.length === 0 ? (\n                    <Text style={styles.secundario}>Nenhum item vinculado a esta publicação.</Text>\n                  ) : detalhe.itens.map((item, indice) => (\n                    <View key={`${item.id}:${indice}`} style={styles.itemNecessario}>\n                      <Text style={styles.itemNome}>{item.nome}</Text>\n                      <Text style={styles.itemDetalhe}>{item.quantidade} {item.unidade} · {item.categoria || 'Categoria não informada'}</Text>\n                      {item.prioridade ? (\n                        <Text style={styles.itemDetalhe}>Prioridade: {item.prioridade}</Text>\n                      ) : null}\n                    </View>\n                  ))}\n                </View>\n                <View style={styles.cartaoResumo}>
                  {/* Quantidade */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: 'bag.fill',
                        android: 'shopping_bag',
                        web: 'shopping_bag',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Quantidade</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.itens.length > 0
                        ? detalhe.itens
                            .map(
                              (item) =>
                                `${item.quantidade} ${item.unidade} - ${item.nome}`,
                            )
                            .join(', ')
                        : 'Não informado'}
                    </Text>
                  </View>

                  {/* Urgência do pedido ou condição da oferta */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios:
                          detalhe.tipo === 'pedido'
                            ? 'exclamationmark.triangle.fill'
                            : 'shield.fill',
                        android:
                          detalhe.tipo === 'pedido'
                            ? 'priority_high'
                            : 'shield',
                        web:
                          detalhe.tipo === 'pedido'
                            ? 'priority_high'
                            : 'shield',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>
                      {detalhe.tipo === 'pedido' ? 'Urgência' : 'Condição'}
                    </Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.tipo === 'pedido'
                        ? detalhe.prioridade || 'Não informado'
                        : 'Não informado'}
                    </Text>
                  </View>

                  {/* Situação */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: 'clock.fill',
                        android: 'schedule',
                        web: 'schedule',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Situação</Text>
                    <Text style={styles.valorResumo}>{detalhe.status}</Text>
                  </View>

                  {/* Cidade / Bairro */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: 'mappin.and.ellipse',
                        android: 'location_on',
                        web: 'location_on',
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Cidade / Bairro</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.local || 'Não informado'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cartao}>
                  <Text style={styles.secao}>Contato</Text>

                  <View style={styles.opcoesContato}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Abrir chat da publicação" accessibilityState={{ disabled: contatoCarregando, busy: contatoCarregando }} disabled={contatoCarregando} onPress={() => void entrarEmContato(detalhe.id)} style={styles.opcaoContato}>
                      <SymbolView
                        name={{
                          ios: 'message.fill',
                          android: 'chat',
                          web: 'chat',
                        }}
                        tintColor={UI.teal}
                        size={20}
                      />
                      <Text style={styles.textoOpcaoContato}>Chat</Text>
                    </Pressable>
                  </View>
                </View>
              </>
            )}

            <View style={styles.cartaoResponsavel}>
              <View style={styles.fotoResponsavel}>
                <SymbolView
                  name={{
                    ios: 'person.fill',
                    android: 'person',
                    web: 'person',
                  }}
                  tintColor={UI.muted}
                  size={27}
                />
              </View>

              <View style={styles.dadosResponsavel}>
                <Text style={styles.rotuloPublicado}>Publicado por</Text>

                <Text style={styles.nomeResponsavel}>
                  {detalhe.autor_publico || 'Participante da plataforma'}
                </Text>
              </View>
            </View>

            {detalhe.tipo !== 'campanha' && (
              <View style={styles.balaoAjuda}>
                <SymbolView
                  name={{
                    ios: 'heart.fill',
                    android: 'favorite',
                    web: 'favorite',
                  }}
                  tintColor="#B7791F"
                  size={25}
                />

                <View style={styles.textoBalaoAjuda}>
                  <Text style={styles.tituloBalaoAjuda}>
                    {detalhe.tipo === 'oferta'
                      ? 'Oferta pronta para ajudar'
                      : 'Ajude com o que puder'}
                  </Text>

                  <Text style={styles.descricaoBalaoAjuda}>
                    {detalhe.tipo === 'oferta'
                      ? 'Confira os detalhes e entre em contato para combinar a melhor forma de entrega.'
                      : 'Confira os detalhes e entre em contato para combinar a melhor forma de apoio.'}
                  </Text>
                </View>
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              style={styles.botaoReportar}
              onPress={() =>
                router.push({
                  pathname: '/oportunidades/[tipo]/[id]/denunciar',
                  params: {
                    tipo,
                    id,
                    titulo: detalhe.titulo,
                    autor: detalhe.autor_publico || '',
                    local: detalhe.local || '',
                  },
                })
              }
            >
              <SymbolView
                name={{
                  ios: 'exclamationmark.triangle',
                  android: 'warning',
                  web: 'warning',
                }}
                tintColor={UI.muted}
                size={15}
              />
              <Text style={styles.textoReportar}>Reportar publicação</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              style={styles.botao}
              accessibilityState={{
                disabled: contatoCarregando,
                busy: contatoCarregando,
              }}
              disabled={contatoCarregando}
              onPress={() => void entrarEmContato(detalhe.id)}
            >
              <SymbolView
                name={
                  detalhe.tipo === 'campanha'
                    ? {
                        ios: 'heart.fill',
                        android: 'favorite',
                        web: 'favorite',
                      }
                    : {
                        ios: 'message.fill',
                        android: 'chat',
                        web: 'chat',
                      }
                }
                tintColor={UI.navy}
                size={19}
              />
              {contatoCarregando && <ActivityIndicator color={UI.navy} />}
              <Text style={styles.botaoTexto}>
                {contatoCarregando
                  ? 'Abrindo conversa…'
                  : textoAcao(detalhe.tipo)}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              style={styles.botaoVoltarInferior}
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/principal/explorar');
              }}
            >
              <Text style={styles.botaoVoltarInferiorTexto}>Voltar</Text>
            </Pressable>

            {(detalhe.tipo === 'pedido' || detalhe.tipo === 'oferta') && (
              <AppButton
                title="Iniciar doação simulada"
                onPress={() => iniciarDoacaoSimulada(detalhe)}
              />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  cartao: {
    backgroundColor: '#f0f0f077',
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 20,
    padding: spacing.lg,
    gap: spacing.md,
  },
  secao: { color: UI.navy, fontSize: 18, fontWeight: '800' },
  secundario: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  itemNome: { color: UI.navy, fontSize: 15, fontWeight: '700' },
  estado: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  itemDetalhe: {
    color: UI.muted,
    fontSize: 13,
  },
  itemNecessario: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: UI.border,
  },
  botao: {
    backgroundColor: UI.orange,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  botaoTexto: {
    color: UI.navy,
    fontWeight: '800',
    fontSize: 15,
  },
  botaoVoltarInferior: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.navigation,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  botaoVoltarInferiorTexto: {
    color: UI.navigation,
    fontWeight: '800',
    fontSize: 15,
  },
  botaoReportar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  textoReportar: {
    color: UI.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  balaoAjuda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: '#FFF2CC',
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },

  textoBalaoAjuda: {
    flex: 1,
    gap: spacing.xs,
  },

  tituloBalaoAjuda: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: '800',
  },

  descricaoBalaoAjuda: {
    color: UI.navy,
    fontSize: 12,
    lineHeight: 18,
  },

  cartaoResponsavel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    padding: spacing.lg,
    borderRadius: 16,
    gap: spacing.md,
    marginBottom: spacing.md,
  },

  fotoResponsavel: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: UI.softBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dadosResponsavel: {
    flex: 1,
    gap: 2,
  },

  rotuloPublicado: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: '600',
  },

  nomeResponsavel: {
    color: UI.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  opcoesContato: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  opcaoContato: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: UI.softBackground,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 14,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  textoOpcaoContato: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  cartaoResumo: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 20,
    padding: spacing.xl,
    gap: 0,
  },
  linhaResumo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: UI.border,
  },
  rotuloResumo: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  valorResumo: {
    color: UI.navy,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  imagemPlaceholder: {
    minHeight: 170,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: UI.border,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  conteudoPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  imagemPlaceholderTexto: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  cabecalho: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  botaoVoltar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: UI.border,
  },
  voltarTexto: {
    color: UI.teal,
    fontSize: 25,
    lineHeight: 28,
  },
  logo: {
    width: 200,
    height: 46,
  },
  espacoCabecalho: {
    width: 32,
  },
  resumoPublicacao: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  textoPublicacao: {
    flex: 1,
    gap: spacing.xs,
  },
  tituloPublicacao: {
    color: UI.navy,
    fontSize: 20,
    fontWeight: '800',
  },
  etiquetaCampanhaAberta: {
    backgroundColor: '#E2F4E8',
  },
  textoCampanhaAberta: {
    color: '#237A43',
  },
  descricaoPublicacao: {
    color: UI.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  etiquetasPublicacao: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  etiquetaPublicacao: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  etiquetaAberto: {
    backgroundColor: '#E2F4E8',
  },
  textoAberto: {
    color: '#237A43',
  },
  etiquetaUrgente: {
    backgroundColor: '#FFF0CC',
  },
  textoUrgente: {
    color: '#9A6412',
  },
  etiquetaDisponivel: {
    backgroundColor: '#FFF0CC',
  },
  textoDisponivel: {
    color: '#9A6412',
  },
  textoEtiqueta: {
    fontSize: 11,
    fontWeight: '700',
  },
  etiquetaCategoria: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FFF0CC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  textoEtiquetaCategoria: {
    color: '#9A6412',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
