import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Image as Foto } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { abrirConversaDaPublicacao, ConversasServiceError } from '@/modules/mensagens/services/conversas';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { fonteFotoInstituicao, obterPerfilPublicoInstituicao, type PerfilPublicoInstituicao } from '@/modules/instituicoes/service';
import { UI } from '@/styles/tokens';
import { rotuloTipoInstituicao } from '@/modules/instituicoes/rotulos';


const tipoPublicacao = { pedido: 'Pedido', oferta: 'Oferta', campanha: 'Campanha' } as const;
const cores = { avatar: '#E8E3D3', etiqueta: '#DCEBF2', amarelo: '#FFF0C7', verde: '#176B38', estrelaVazia: '#C9C4B4', azul: '#003750' };

function AvatarInstituicao({ tamanho, id, versao }: { tamanho: number; id?: string; versao?: string | null }) {
  const [fonte, setFonte] = useState<Awaited<ReturnType<typeof fonteFotoInstituicao>>>();
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let atual = true;
    if (id && versao) void fonteFotoInstituicao(id).then(f => { if (atual) setFonte(f); })
      .catch(() => { if (atual) setFalhou(true); });
    return () => { atual = false; };
  }, [id, versao]);
  if (fonte && !falhou) return <Foto source={fonte} cachePolicy="none" recyclingKey={id + (versao ?? '')}
    accessibilityLabel="Foto da instituição" contentFit="cover" onError={() => setFalhou(true)}
    style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} />;
  return <View style={[styles.avatar, { width: tamanho, height: tamanho, borderRadius: tamanho / 2 }]}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <SymbolView name={{ ios: 'person', android: 'person_outline', web: 'person_outline' }} size={tamanho * 0.5} tintColor={UI.muted} />
  </View>;
}

export default function PerfilPublicoInstituicaoScreen() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id = typeof parametro === 'string' ? parametro : '';
  const { sessao } = useSessao();
  const [perfil, setPerfil] = useState<PerfilPublicoInstituicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);
  const [escolherPublicacao, setEscolherPublicacao] = useState(false);
  const [contatoCarregando, setContatoCarregando] = useState(false);
  const foco = useRef<AbortSignal | null>(null);
  const abrindoConversa = useRef(false);

  const consulta = useMemo(() => ({ id, revisao, usuarioId: sessao?.user.id, token: sessao?.access_token }), [id, revisao, sessao?.user.id, sessao?.access_token]);
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    foco.current = controller.signal;
    setPerfil(null);
    setCarregando(true);
    setErro(null);
    setEscolherPublicacao(false);
    void obterPerfilPublicoInstituicao(consulta.id, controller.signal)
      .then((resultado) => { if (!controller.signal.aborted) setPerfil(resultado); })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setErro(e instanceof Error ? e.message : 'Não foi possível carregar o perfil.');
      })
      .finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
    // Reconsulta após falha ou troca de sessão, sem reaproveitar o perfil anterior.
  }, [consulta]));

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/explorar');
  }

  async function abrirContato(publicacaoId: string) {
    const signal = foco.current;
    if (!signal || signal.aborted || abrindoConversa.current) return;
    if (!perfil?.publicacoes.some((p) => p.id === publicacaoId) || perfil.id === sessao?.user.id) return;
    abrindoConversa.current = true;
    setEscolherPublicacao(false);
    setContatoCarregando(true);
    try {
      const conversaId = await abrirConversaDaPublicacao(publicacaoId, signal);
      if (!signal.aborted) router.push({ pathname: '/conversa/[id]', params: { id: conversaId } });
    } catch (falha) {
      if (!signal.aborted) Alert.alert('Não foi possível abrir a conversa',
        falha instanceof ConversasServiceError ? falha.message : 'Tente novamente.');
    } finally {
      abrindoConversa.current = false;
      setContatoCarregando(false);
    }
  }

  function entrarEmContato() {
    if (!perfil || contatoCarregando) return;
    if (perfil.publicacoes.length === 1) void abrirContato(perfil.publicacoes[0].id);
    else if (perfil.publicacoes.length > 1) setEscolherPublicacao(true);
  }

  const pronto = !carregando && !erro && !!perfil;
  const media = perfil?.media_avaliacoes ?? null;
  const contatoIndisponivel = !perfil?.publicacoes.length || perfil.id === sessao?.user.id || contatoCarregando;

  return (
    <SafeAreaView style={styles.tela}>
      <View style={styles.navegacao}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar} style={styles.voltar}>
          <SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} size={22} tintColor={UI.navy} />
        </Pressable>
        <Image source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
          resizeMode="contain" style={styles.logo} accessibilityLabel="Bem Próximo" />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        {carregando ? (
          <View style={styles.estado}>
            <ActivityIndicator color={UI.teal} size="large" />
            <Text style={styles.secundario}>Carregando instituição...</Text>
          </View>
        ) : erro || !perfil ? (
          <View style={styles.estado}>
            <Text accessibilityRole="alert" style={styles.titulo}>{erro || 'Instituição indisponível.'}</Text>
            <Pressable accessibilityRole="button" style={styles.botaoContorno} onPress={() => setRevisao((n) => n + 1)}>
              <Text style={styles.textoContorno}>Tentar novamente</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.identidade}>
              <AvatarInstituicao key={id + (perfil.foto_perfil ?? "") + sessao?.access_token} tamanho={88} id={id} versao={perfil.foto_perfil} />
              <Text style={styles.titulo} accessibilityRole="header">{perfil.nome}</Text>
              <View style={styles.identificadores}>
                <Text style={styles.etiqueta}>{rotuloTipoInstituicao(perfil.tipo)}</Text>
                {/* Conforme o contrato 6.8, conta com cadastro institucional é perfil verificado. */}
                <View style={styles.verificado}>
                  <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={14} tintColor={cores.verde} />
                  <Text style={styles.verificadoTexto}>Perfil verificado</Text>
                </View>
              </View>
              <Text style={styles.descricao}>{perfil.descricao?.trim() || 'Descrição pública não informada.'}</Text>
              <Text style={styles.secundario}>{perfil.localidade || 'Localidade não informada'}</Text>
            </View>

            <View style={styles.media} accessible accessibilityLabel={media === null ? 'Sem avaliações públicas' : `Média das avaliações: ${media.toFixed(1).replace('.', ',')} de 5`}>
              <View style={styles.estrelas}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Text key={n} style={[styles.estrela, { color: media !== null && n <= Math.round(media) ? UI.orange : cores.estrelaVazia }]}>☆</Text>
                ))}
              </View>
              <Text style={styles.mediaTexto}>{media === null ? 'Sem avaliações' : `Média das avaliações: ${media.toFixed(1).replace('.', ',')}/5`}</Text>
            </View>

            <Text style={styles.secundario}>{perfil.total_avaliacoes} {perfil.total_avaliacoes === 1 ? 'avaliação' : 'avaliações'}</Text>
            <Text style={styles.secao} accessibilityRole="header">Publicações ativas</Text>
            {perfil.publicacoes.length === 0 ? (
              <View style={styles.cartao}><Text style={styles.secundario}>Esta instituição não possui publicações ativas.</Text></View>
            ) : perfil.publicacoes.map((p) => (
              <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.titulo + ', ' + tipoPublicacao[p.tipo]}
                style={({ pressed }) => [styles.cartao, styles.publicacao, pressed && styles.pressionado]}
                onPress={() => router.push({ pathname: '/oportunidades/[tipo]/[id]', params: { tipo: p.tipo, id: p.id } })}>
                <View style={styles.iconePublicacao}>
                  <SymbolView name={p.tipo === 'campanha'
                    ? { ios: 'tshirt', android: 'checkroom', web: 'checkroom' }
                    : { ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' }}
                    size={24} tintColor={UI.muted} />
                </View>
                <View style={styles.publicacaoTexto}>
                  <Text style={styles.nomePublicacao}>{p.titulo}</Text>
                </View>
                <Text style={styles.etiqueta}>{tipoPublicacao[p.tipo] ?? 'Publicação'}</Text>
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={18} tintColor={UI.muted} />
              </Pressable>
            ))}

            <Text style={styles.secao} accessibilityRole="header">Avaliações recentes</Text>
            {perfil.avaliacoes.length === 0 ? (
              <View style={styles.cartao}><Text style={styles.secundario}>Ainda não há avaliações públicas.</Text></View>
            ) : perfil.avaliacoes.map((avaliacao) => (
              <View style={[styles.cartao, styles.avaliacao]} key={avaliacao.id}>
                <AvatarInstituicao tamanho={40} />
                <View style={styles.publicacaoTexto}>
                  <Text style={styles.nomePublicacao}>Avaliação · {avaliacao.nota}/5</Text>
                  <Text style={styles.secundario}>{avaliacao.comentario?.trim() || 'Sem comentário.'}</Text>
                  {avaliacao.feedback?.length ? <Text style={styles.secundario}>{avaliacao.feedback.join(' · ')}</Text> : null}
                  <Text style={styles.data}>{new Date(avaliacao.criada_em).toLocaleDateString('pt-BR')}</Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
      {pronto && perfil ? (
        <View style={styles.rodape}>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: contatoIndisponivel, busy: contatoCarregando }}
            disabled={contatoIndisponivel} onPress={entrarEmContato}
            style={({ pressed }) => [styles.botaoPrincipal, contatoIndisponivel && styles.desabilitado, pressed && styles.pressionado]}>
            {contatoCarregando ? <ActivityIndicator color={UI.navy} /> :
              <SymbolView name={{ ios: 'paperplane', android: 'send', web: 'send' }} size={20} tintColor={UI.navy} />}
            <Text style={styles.textoPrincipal}>{contatoCarregando ? 'Abrindo conversa…' : 'Entrar em contato'}</Text>
          </Pressable>
          {perfil.id !== sessao?.user.id && perfil.publicacoes.length === 0 ? <Text style={styles.aviso}>Contato disponível quando houver uma publicação ativa.</Text> : null}
          {perfil.id === sessao?.user.id ? <Text style={styles.aviso}>Você está visualizando sua própria instituição.</Text> : null}
          {perfil.id !== sessao?.user.id && <Pressable accessibilityRole="button" style={({ pressed }) => [styles.botaoContorno, pressed && styles.pressionado]}
            onPress={() => router.push({ pathname: '/instituicoes/[id]/avaliar', params: { id: perfil.id } })}>
            <SymbolView name={{ ios: 'star', android: 'star_border', web: 'star_border' }} size={20} tintColor={cores.azul} />
            <Text style={styles.textoContorno}>Avaliar instituição</Text>
          </Pressable>}
        </View>
      ) : null}
      <Modal visible={escolherPublicacao && pronto} transparent animationType="fade" onRequestClose={() => setEscolherPublicacao(false)}>
        <View style={styles.modalFundo}>
          <View style={styles.modal}>
            <Text accessibilityRole="header" style={styles.secao}>Sobre qual publicação deseja conversar?</Text>
            <ScrollView style={styles.listaModal}>
              {perfil?.publicacoes.map((p) => (
                <Pressable key={p.id} accessibilityRole="button" style={styles.opcaoModal} onPress={() => void abrirContato(p.id)}>
                  <Text style={styles.nomePublicacao}>{p.titulo}</Text>
                  <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={18} tintColor={UI.muted} />
                </Pressable>
              ))}
            </ScrollView>
            <Pressable accessibilityRole="button" style={styles.botaoContorno} onPress={() => setEscolherPublicacao(false)}>
              <Text style={styles.textoContorno}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  navegacao: { marginHorizontal: 20, height: 70, alignItems: 'center', justifyContent: 'center' },
  voltar: { position: 'absolute', left: 0, width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: UI.border, backgroundColor: UI.surface, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 130, height: 48 },
  scroll: { flex: 1 },
  conteudo: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  identidade: { backgroundColor: UI.surface, borderWidth: 1, borderColor: UI.border, borderRadius: 16, alignItems: 'center', padding: 16, gap: 8 },
  avatar: { backgroundColor: cores.avatar, alignItems: 'center', justifyContent: 'center' },
  titulo: { color: UI.navy, fontSize: 23, lineHeight: 28, fontWeight: '800', textAlign: 'center' },
  identificadores: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 },
  etiqueta: { color: cores.azul, backgroundColor: cores.etiqueta, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16, overflow: 'hidden', fontSize: 12, fontWeight: '700' },
  verificado: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verificadoTexto: { color: cores.verde, fontSize: 12, fontWeight: '600' },
  descricao: { color: UI.muted, fontSize: 15, lineHeight: 19, textAlign: 'center' },
  secundario: { color: UI.muted, fontSize: 14, lineHeight: 18 },
  media: { minHeight: 50, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: UI.border, backgroundColor: UI.surface, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 },
  estrelas: { flexDirection: 'row' },
  estrela: { fontSize: 23, lineHeight: 27 },
  mediaTexto: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: UI.navy },
  secao: { color: UI.navy, fontSize: 18, lineHeight: 22, fontWeight: '800' },
  cartao: { backgroundColor: UI.surface, borderWidth: 1, borderColor: UI.border, borderRadius: 16, padding: 12 },
  publicacao: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 85 },
  iconePublicacao: { width: 52, height: 52, borderRadius: 13, backgroundColor: cores.avatar, alignItems: 'center', justifyContent: 'center' },
  publicacaoTexto: { flex: 1, gap: 3 },
  nomePublicacao: { color: UI.navy, fontSize: 15, lineHeight: 20, fontWeight: '700', flexShrink: 1 },
  avaliacao: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66 },
  data: { fontSize: 11, color: UI.muted },
  rodape: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 12 },
  botaoPrincipal: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 15, backgroundColor: UI.orange, paddingHorizontal: 12 },
  botaoContorno: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 15, backgroundColor: UI.surface, borderWidth: 1, borderColor: cores.azul, paddingHorizontal: 12 },
  textoPrincipal: { color: UI.navy, fontSize: 16, fontWeight: '700' },
  textoContorno: { color: cores.azul, fontSize: 16, fontWeight: '700' },
  desabilitado: { opacity: 0.5 },
  pressionado: { opacity: 0.75 },
  estado: { alignItems: 'center', paddingVertical: 32, gap: 16 },
  aviso: { color: UI.muted, fontSize: 12, textAlign: 'center' },
  modalFundo: { flex: 1, justifyContent: 'center', backgroundColor: '#00000055', padding: 20 },
  modal: { backgroundColor: UI.surface, borderRadius: 16, padding: 16, maxHeight: '80%', gap: 12 },
  listaModal: { flexGrow: 0 },
  opcaoModal: { minHeight: 52, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: UI.border, paddingVertical: 12 },
});
