import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback, useRef, useState, type ReactNode } from 'react';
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

import { AppButton } from '@/components/ui/AppButton';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import {
  abrirConversaDaPublicacao,
  ConversasServiceError,
} from '@/modules/mensagens/services/conversas';
import { consultarOportunidade } from '@/modules/oportunidades/service';
import type {
  Oportunidade,
  TipoOportunidade,
} from '@/modules/oportunidades/types';
import {
  condicaoOferta,
  dataPublica,
  prioridadePublica,
  situacaoPublica,
} from '@/modules/oportunidades/apresentacao';
import { radius, spacing, UI } from '@/styles/tokens';

type Icone = SymbolViewProps['name'];
const icones = {
  voltar: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  foto: { ios: 'photo', android: 'image', web: 'image' },
  alimentos: {
    ios: 'basket',
    android: 'shopping_basket',
    web: 'shopping_basket',
  },
  roupas: { ios: 'tshirt', android: 'checkroom', web: 'checkroom' },
  quantidade: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' },
  condicao: { ios: 'shield', android: 'shield', web: 'shield' },
  urgencia: {
    ios: 'exclamationmark.triangle',
    android: 'warning',
    web: 'warning',
  },
  situacao: { ios: 'clock', android: 'schedule', web: 'schedule' },
  local: {
    ios: 'mappin.and.ellipse',
    android: 'location_on',
    web: 'location_on',
  },
  chat: { ios: 'message', android: 'chat_bubble', web: 'chat_bubble' },
  telefone: { ios: 'phone', android: 'call', web: 'call' },
  email: { ios: 'envelope', android: 'mail', web: 'mail' },
  pessoa: { ios: 'person', android: 'person', web: 'person' },
  seta: {
    ios: 'chevron.right',
    android: 'chevron_right',
    web: 'chevron_right',
  },
  coracao: { ios: 'heart', android: 'favorite', web: 'favorite' },
  enviar: { ios: 'paperplane', android: 'send', web: 'send' },
  prazo: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  entrega: {
    ios: 'truck.box',
    android: 'local_shipping',
    web: 'local_shipping',
  },
} satisfies Record<string, Icone>;

function Linha({
  icone,
  rotulo,
  valor,
  ultima = false,
}: {
  icone: Icone;
  rotulo: string;
  valor: string;
  ultima?: boolean;
}) {
  return (
    <View style={[styles.linha, ultima && styles.ultimaLinha]}>
      <SymbolView name={icone} size={20} tintColor={UI.muted} />
      <Text style={styles.rotulo}>{rotulo}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

function Acao({
  titulo,
  icone,
  onPress,
  carregando = false,
  outline = false,
}: {
  titulo: string;
  icone?: Icone;
  onPress: () => void;
  carregando?: boolean;
  outline?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: carregando, busy: carregando }}
      disabled={carregando}
      onPress={onPress}
      style={({ pressed }) => [
        styles.acao,
        outline && styles.acaoOutline,
        pressed && styles.pressionado,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={UI.navy} />
      ) : (
        icone && <SymbolView name={icone} size={20} tintColor={UI.navy} />
      )}
      <Text style={[styles.acaoTexto, outline && styles.acaoOutlineTexto]}>
        {carregando ? 'Abrindo conversa…' : titulo}
      </Text>
    </Pressable>
  );
}

function Cartao({ children }: { children: ReactNode }) {
  return <View style={styles.cartao}>{children}</View>;
}

export default function DetalheOportunidadeScreen() {
  const { sessao } = useSessao();
  const usuarioId = sessao?.user.id;
  const params = useLocalSearchParams<{ tipo?: string; id?: string }>();
  const tipo = typeof params.tipo === 'string' ? params.tipo : '';
  const id = typeof params.id === 'string' ? params.id : '';
  const valido =
    ['pedido', 'oferta', 'campanha'].includes(tipo) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const [detalhe, setDetalhe] = useState<Oportunidade | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);
  const [contatoCarregando, setContatoCarregando] = useState(false);
  const foco = useRef<AbortController | null>(null);
  const tentativa = useRef<AbortSignal | null>(null);

  useFocusEffect(
    useCallback(() => {
      const atual = new AbortController();
      foco.current = atual;
      tentativa.current = null;
      setContatoCarregando(false);
      setDetalhe(null);
      setErro(null);
      setCarregando(valido);
      if (!valido) {
        setErro('Identificador ou tipo de publicação inválido.');
        return () => atual.abort();
      }
      void consultarOportunidade(tipo as TipoOportunidade, id, atual.signal)
        .then((registro) => {
          if (!atual.signal.aborted) setDetalhe(registro);
        })
        .catch((falha: unknown) => {
          if (!atual.signal.aborted)
            setErro(
              falha instanceof Error
                ? falha.message
                : 'Não foi possível consultar esta publicação.',
            );
        })
        .finally(() => {
          if (!atual.signal.aborted) setCarregando(false);
        });
      return () => atual.abort();
      // Nova tentativa ou troca de conta precisa reiniciar a consulta no mesmo endereço.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tipo, id, valido, revisao, usuarioId]),
  );

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/explorar');
  }

  async function entrarEmContato() {
    const signal = foco.current?.signal;
    if (!detalhe || !signal || signal.aborted || tentativa.current === signal)
      return;
    tentativa.current = signal;
    setContatoCarregando(true);
    try {
      const conversaId = await abrirConversaDaPublicacao(detalhe.id, signal);
      if (!signal.aborted)
        router.push({ pathname: '/conversa/[id]', params: { id: conversaId } });
    } catch (falha) {
      if (!signal.aborted)
        Alert.alert(
          'Não foi possível abrir a conversa',
          falha instanceof ConversasServiceError
            ? falha.message
            : 'Tente novamente.',
        );
    } finally {
      if (tentativa.current === signal) {
        tentativa.current = null;
        if (!signal.aborted) setContatoCarregando(false);
      }
    }
  }

  const campanha = detalhe?.tipo === 'campanha';
  const pedido = detalhe?.tipo === 'pedido';
  const tituloAcao = campanha
    ? 'Apoiar campanha'
    : pedido
      ? 'Oferecer ajuda'
      : 'Entrar em contato';

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={voltar}
            style={styles.voltar}
          >
            <SymbolView name={icones.voltar} size={20} tintColor={UI.navy} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
            accessibilityLabel="Bem Próximo"
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={styles.espacoCabecalho} />
        </View>
        {carregando ? (
          <View style={styles.estado}>
            <ActivityIndicator color={UI.teal} size="large" />
            <Text style={styles.descricao}>Carregando detalhes...</Text>
          </View>
        ) : erro || !detalhe ? (
          <View style={styles.estado}>
            <Text style={styles.secao} accessibilityRole="header">
              Publicação indisponível
            </Text>
            <Text style={styles.descricao}>
              {erro || 'Esta publicação não está mais disponível.'}
            </Text>
            {valido && (
              <AppButton
                title="Tentar novamente"
                onPress={() => setRevisao((n) => n + 1)}
              />
            )}
            <AppButton title="Voltar" variant="outline" onPress={voltar} />
          </View>
        ) : (
          <>
            <View style={[styles.foto, campanha && styles.fotoCampanha]}>
              <SymbolView name={icones.foto} size={20} tintColor={UI.muted} />
              <Text style={styles.fotoTexto}>
                {campanha
                  ? 'imagem da campanha'
                  : pedido
                    ? 'foto do pedido'
                    : 'foto da oferta'}
              </Text>
            </View>
            <View style={styles.categoria}>
              <SymbolView
                name={
                  detalhe.categoria.toLowerCase().includes('roup')
                    ? icones.roupas
                    : icones.alimentos
                }
                size={16}
                tintColor={UI.amberText}
              />
              <Text style={styles.categoriaTexto}>
                {detalhe.categoria || 'Outros'}
              </Text>
            </View>
            <View style={styles.resumo}>
              <Text style={styles.titulo} accessibilityRole="header">
                {detalhe.titulo}
              </Text>
              <View style={styles.etiquetas}>
                <View style={[styles.etiqueta, pedido && styles.etiquetaVerde]}>
                  <Text
                    style={[
                      styles.etiquetaTexto,
                      pedido && styles.etiquetaTextoVerde,
                    ]}
                  >
                    {situacaoPublica(detalhe)}
                  </Text>
                </View>
                {pedido && detalhe.prioridade === 'URGENTE' && (
                  <View style={styles.etiqueta}>
                    <Text style={styles.etiquetaTexto}>Urgente</Text>
                  </View>
                )}
                {detalhe.doacoes_em_andamento && (
                  <View style={styles.etiqueta}>
                    <Text style={styles.etiquetaTexto}>
                      Doação em andamento
                    </Text>
                  </View>
                )}
              </View>
            </View>
            <Text style={styles.descricao}>
              {detalhe.descricao?.trim() || 'Descrição não informada.'}
            </Text>
            {campanha ? (
              <>
                {/* Contadores derivados das doações persistidas, por item e unidade. */}
                <Cartao>
                  <Text style={styles.secao}>Itens necessários</Text>
                  {detalhe.itens.length === 0 ? (
                    <Text style={styles.descricao}>
                      Nenhum item vinculado a esta publicação.
                    </Text>
                  ) : (
                    detalhe.itens.map((item, indice) => (
                      <View key={`${item.id}:${indice}`} style={styles.item}>
                        <View style={styles.itemLinha}>
                          <Text style={styles.itemNome}>{item.nome}</Text>
                          <Text style={styles.itemQuantidade}>
                            {item.arrecadado} de {item.quantidade} {item.unidade} arrecadados
                          </Text>
                        </View>
                        <Text style={styles.itemDetalhe}>{item.disponivel} {item.unidade} disponíveis para combinar</Text>
                        {item.tamanho && (
                          <Text style={styles.itemDetalhe}>{item.tamanho}</Text>
                        )}
                      </View>
                    ))
                  )}
                </Cartao>
                <Cartao>
                  <Linha
                    icone={icones.prazo}
                    rotulo="Prazo"
                    valor={
                      detalhe.campanha
                        ? `até ${dataPublica(detalhe.campanha.fim)}`
                        : 'Não informado'
                    }
                  />
                  <Linha
                    icone={icones.entrega}
                    rotulo="Entrega"
                    valor={detalhe.campanha?.forma_entrega || 'Não informado'}
                  />
                  <Linha
                    icone={icones.local}
                    rotulo="Local"
                    valor={detalhe.local || 'Não informado'}
                    ultima
                  />
                </Cartao>
              </>
            ) : (
              <>
                <Cartao>
                  <Linha
                    icone={icones.quantidade}
                    rotulo="Quantidade"
                    valor={
                      detalhe.itens
                        .map(
                          (item) =>
                            `${item.quantidade} ${item.unidade}${detalhe.itens.length > 1 ? ` — ${item.nome}` : ''}`,
                        )
                        .join('\n') || 'Não informado'
                    }
                  />
                  <Linha
                    icone={pedido ? icones.urgencia : icones.condicao}
                    rotulo={pedido ? 'Urgência' : 'Condição'}
                    valor={
                      pedido
                        ? prioridadePublica(detalhe.prioridade)
                        : condicaoOferta(detalhe.itens)
                    }
                  />
                  {pedido && (
                    <Linha
                      icone={icones.situacao}
                      rotulo="Situação"
                      valor={situacaoPublica(detalhe)}
                    />
                  )}
                  <Linha
                    icone={icones.local}
                    rotulo="Cidade / Bairro"
                    valor={detalhe.local || 'Não informado'}
                    ultima
                  />
                </Cartao>
                <Cartao>
                  <Text style={styles.contatoTitulo}>Contato</Text>
                  <View style={styles.contatos}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Abrir chat"
                      disabled={contatoCarregando}
                      accessibilityState={{
                        disabled: contatoCarregando,
                        busy: contatoCarregando,
                      }}
                      onPress={() => void entrarEmContato()}
                      style={[styles.contato, styles.chat]}
                    >
                      {contatoCarregando ? (
                        <ActivityIndicator size="small" color={UI.teal} />
                      ) : (
                        <SymbolView
                          name={icones.chat}
                          size={17}
                          tintColor={UI.navy}
                        />
                      )}
                      <Text style={styles.contatoTexto}>Chat</Text>
                    </Pressable>
                    {/* A consulta pública não expõe contatos privados. */}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Telefone indisponível. Use o chat."
                      accessibilityState={{ disabled: true }}
                      disabled
                      style={styles.contato}
                    >
                      <SymbolView
                        name={icones.telefone}
                        size={17}
                        tintColor={UI.muted}
                      />
                      <Text
                        style={[
                          styles.contatoTexto,
                          styles.contatoIndisponivel,
                        ]}
                      >
                        Telefone
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="E-mail indisponível. Use o chat."
                      accessibilityState={{ disabled: true }}
                      disabled
                      style={styles.contato}
                    >
                      <SymbolView
                        name={icones.email}
                        size={17}
                        tintColor={UI.muted}
                      />
                      <Text
                        style={[
                          styles.contatoTexto,
                          styles.contatoIndisponivel,
                        ]}
                      >
                        E-mail
                      </Text>
                    </Pressable>
                  </View>
                </Cartao>
              </>
            )}
            {detalhe.instituicao_id ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver perfil de ${detalhe.autor_publico || 'instituição'}`}
                onPress={() =>
                  router.push({
                    pathname: '/instituicoes/[id]',
                    params: { id: detalhe.instituicao_id! },
                  })
                }
                style={({ pressed }) => [
                  styles.responsavel,
                  pressed && styles.pressionado,
                ]}
              >
                <View style={styles.avatar}>
                  <SymbolView
                    name={icones.pessoa}
                    size={28}
                    tintColor={UI.muted}
                  />
                </View>
                <View style={styles.responsavelDados}>
                  <Text style={styles.publicadoPor}>Publicado por</Text>
                  <Text style={styles.nome}>
                    {detalhe.autor_publico || 'Instituição'}
                  </Text>
                  <Text style={styles.papel}>Instituição</Text>
                </View>
                <SymbolView name={icones.seta} size={18} tintColor={UI.muted} />
              </Pressable>
            ) : (
              <View style={styles.responsavel}>
                <View style={styles.avatar}>
                  <SymbolView
                    name={icones.pessoa}
                    size={28}
                    tintColor={UI.muted}
                  />
                </View>
                <View style={styles.responsavelDados}>
                  <Text style={styles.publicadoPor}>Publicado por</Text>
                  <Text style={styles.nome}>
                    {detalhe.autor_publico || 'Pessoa participante'}
                  </Text>
                  <Text style={styles.papel}>
                    {pedido ? 'Donatária' : 'Doadora'}
                  </Text>
                </View>
              </View>
            )}
            {!campanha && (
              <View style={styles.incentivo}>
                <SymbolView
                  name={icones.coracao}
                  size={28}
                  tintColor={UI.teal}
                />
                <View style={styles.incentivoTextos}>
                  <Text style={styles.incentivoTitulo}>
                    {pedido
                      ? 'Ajude com o que puder'
                      : 'Oferta pronta para ajudar'}
                  </Text>
                  <Text style={styles.incentivoDescricao}>
                    {pedido
                      ? 'Confira os detalhes e entre em contato para combinar a melhor forma de apoio.'
                      : 'Confira os detalhes e entre em contato para combinar a melhor forma de entrega.'}
                  </Text>
                </View>
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/oportunidades/[tipo]/[id]/denunciar',
                  params: {
                    tipo: detalhe.tipo,
                    id: detalhe.id,
                    titulo: detalhe.titulo,
                    autor: detalhe.autor_publico || '',
                    local: detalhe.local || '',
                  },
                })
              }
              style={styles.reportar}
            >
              <SymbolView
                name={icones.urgencia}
                size={17}
                tintColor={UI.muted}
              />
              <Text style={styles.reportarTexto}>Reportar publicação</Text>
            </Pressable>
            <Acao
              titulo={tituloAcao}
              icone={campanha ? icones.coracao : icones.enviar}
              onPress={() => void entrarEmContato()}
              carregando={contatoCarregando}
            />
            <Acao titulo="Iniciar doação" onPress={() => router.push({ pathname: '/doacao/iniciar', params: { publicacaoId: detalhe.id } })} outline />
            <Acao titulo="Voltar" onPress={voltar} outline />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  cabecalho: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voltar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 140, height: 48 },
  espacoCabecalho: { width: 44 },
  foto: {
    height: 190,
    backgroundColor: UI.imagePlaceholder,
    borderRadius: radius.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  fotoCampanha: { height: 170 },
  fotoTexto: { fontSize: 14, fontWeight: '700', color: UI.muted },
  categoria: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    backgroundColor: UI.amberSurface,
  },
  categoriaTexto: { fontSize: 13, fontWeight: '700', color: UI.amberText },
  resumo: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  titulo: {
    flex: 1,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: UI.navy,
  },
  etiquetas: { alignItems: 'flex-end', gap: spacing.xs },
  etiqueta: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: spacing.xs,
    backgroundColor: UI.amberSurface,
  },
  etiquetaVerde: { backgroundColor: UI.successSurface },
  etiquetaTexto: { color: UI.amberText, fontSize: 12, fontWeight: '700' },
  etiquetaTextoVerde: { color: UI.success },
  descricao: { color: UI.muted, fontSize: 15, lineHeight: 21 },
  cartao: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  secao: {
    color: UI.navy,
    fontSize: 17,
    fontWeight: '800',
    paddingVertical: spacing.sm,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderColor: UI.border,
  },
  ultimaLinha: { borderBottomWidth: 0 },
  rotulo: { flex: 1, color: UI.muted, fontSize: 14, fontWeight: '700' },
  valor: {
    flex: 1,
    color: UI.navy,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  item: { paddingVertical: spacing.md, gap: spacing.xs },
  itemLinha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  itemNome: { flex: 1, color: UI.navy, fontSize: 15, fontWeight: '800' },
  itemQuantidade: {
    flexShrink: 1,
    textAlign: 'right',
    color: UI.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  itemDetalhe: { color: UI.muted, fontSize: 13, lineHeight: 19 },
  contatoTitulo: {
    fontSize: 14,
    fontWeight: '800',
    color: UI.navy,
    paddingVertical: spacing.sm,
  },
  contatos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  contato: {
    minHeight: 44,
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 24,
    paddingHorizontal: spacing.sm,
  },
  chat: { borderColor: UI.orange, backgroundColor: UI.amberSurface },
  contatoTexto: { color: UI.navy, fontSize: 14, fontWeight: '700' },
  contatoIndisponivel: { color: UI.muted },
  responsavel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    padding: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.imagePlaceholder,
  },
  responsavelDados: { flex: 1, gap: 2 },
  publicadoPor: { color: UI.muted, fontSize: 12, fontWeight: '700' },
  nome: { color: UI.navy, fontSize: 16, fontWeight: '800' },
  papel: { color: UI.muted, fontSize: 13 },
  incentivo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: UI.amberSurface,
    borderRadius: radius.input,
    padding: spacing.md,
  },
  incentivoTextos: { flex: 1, gap: spacing.xs },
  incentivoTitulo: { color: UI.navy, fontSize: 14, fontWeight: '800' },
  incentivoDescricao: { color: UI.muted, fontSize: 13, lineHeight: 19 },
  reportar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  reportarTexto: { color: UI.muted, fontSize: 14, fontWeight: '700' },
  acao: {
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.button,
    backgroundColor: UI.orange,
  },
  acaoOutline: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.teal,
  },
  acaoTexto: { color: UI.navy, fontSize: 17, fontWeight: '800' },
  acaoOutlineTexto: { color: UI.teal },
  pressionado: { opacity: 0.78 },
  estado: { gap: spacing.lg, paddingVertical: spacing.xl },
});
