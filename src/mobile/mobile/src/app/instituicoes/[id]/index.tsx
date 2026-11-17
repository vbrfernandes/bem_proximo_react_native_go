import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obterPerfilPublicoInstituicao, type PerfilPublicoInstituicao } from '@/modules/instituicoes/service';
import { UI, spacing } from '@/styles/tokens';

export default function PerfilPublicoInstituicaoScreen() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id = typeof parametro === 'string' ? parametro : '';
  const [perfil, setPerfil] = useState<PerfilPublicoInstituicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);

  useFocusEffect(useCallback(() => {
    let ativo = true;
    setCarregando(true);
    setErro(null);
    void obterPerfilPublicoInstituicao(id)
      .then((resultado) => {
        if (!ativo) return;
        if (!resultado) setErro('Instituição não encontrada.');
        setPerfil(resultado);
      })
      .catch((e: unknown) => { if (ativo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar o perfil.'); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [id, revisao]));

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.voltar}>
          <Text style={styles.voltarTexto}>‹ Voltar</Text>
        </Pressable>
        {carregando ? (
          <View style={styles.estado}>
            <ActivityIndicator color={UI.teal} size="large" />
            <Text style={styles.secundario}>Carregando instituição...</Text>
          </View>
        ) : erro || !perfil ? (
          <View style={styles.estado}>
            <Text style={styles.titulo}>{erro || 'Instituição indisponível.'}</Text>
            <Pressable accessibilityRole="button" style={styles.botao} onPress={() => setRevisao((n) => n + 1)}>
              <Text style={styles.botaoTexto}>Tentar novamente</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.cabecalho}>
              <View style={styles.avatar}><Text style={styles.avatarTexto}>{perfil.nome.slice(0, 1).toUpperCase()}</Text></View>
              <Text style={styles.etiqueta}>{perfil.tipo}</Text>
              <Text style={styles.titulo} accessibilityRole="header">{perfil.nome}</Text>
              <Text style={styles.secundario}>{perfil.localidade || 'Localidade não informada'}</Text>
            </View>

            <View style={styles.cartao}>
              <Text style={styles.secao}>Sobre a instituição</Text>
              <Text style={styles.paragrafo}>{perfil.descricao || 'A instituição ainda não cadastrou uma descrição pública.'}</Text>
            </View>

            <View style={styles.cartao}>
              <Text style={styles.secao}>Publicações</Text>
              {perfil.publicacoes.length === 0 ? (
                <Text style={styles.secundario}>Esta instituição não possui publicações ativas.</Text>
              ) : perfil.publicacoes.map((p) => (
                <View style={styles.linha} key={p.id}>
                  <Text style={styles.paragrafo}>{p.titulo}</Text>
                  <Text style={styles.secundario}>{p.tipo}</Text>
                </View>
              ))}
            </View>

            <View style={styles.cartao}>
              <View style={styles.linhaTitulo}>
                <Text style={styles.secao}>Avaliações</Text>
                <Text style={styles.secundario}>{perfil.avaliacoes.length}</Text>
              </View>
              {perfil.avaliacoes.length === 0 ? (
                <Text style={styles.secundario}>Ainda não há avaliações públicas para esta instituição.</Text>
              ) : perfil.avaliacoes.map((avaliacao) => (
                <View style={styles.linha} key={avaliacao.id}>
                  <Text style={styles.estrelas}>{'★'.repeat(avaliacao.nota)}{'☆'.repeat(5 - avaliacao.nota)}</Text>
                  {avaliacao.comentario ? <Text style={styles.paragrafo}>{avaliacao.comentario}</Text> : null}
                  <Text style={styles.secundario}>{new Date(avaliacao.criada_em).toLocaleDateString('pt-BR')}</Text>
                </View>
              ))}
              <Pressable
                accessibilityRole="button"
                style={styles.botao}
                onPress={() => router.push({ pathname: '/instituicoes/[id]/avaliar', params: { id: perfil.id } })}
              >
                <Text style={styles.botaoTexto}>Avaliar instituição</Text>
              </Pressable>
            </View>

          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  voltar: { paddingVertical: spacing.md, alignSelf: 'flex-start' },
  voltarTexto: { color: UI.teal, fontWeight: '700', fontSize: 16 },
  cabecalho: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm },
  avatar: { height: 80, width: 80, borderRadius: 40, backgroundColor: UI.navigation, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { color: UI.surface, fontSize: 34, fontWeight: '800' },
  etiqueta: { color: UI.teal, backgroundColor: UI.softBackground, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 20, fontWeight: '700', overflow: 'hidden' },
  titulo: { color: UI.navy, fontSize: 25, fontWeight: '800', textAlign: 'center' },
  secundario: { color: UI.muted, fontSize: 13, lineHeight: 21 },
  cartao: { backgroundColor: UI.surface, borderWidth: 1, borderColor: UI.border, borderRadius: 20, padding: spacing.lg, gap: spacing.md },
  secao: { color: UI.navy, fontSize: 18, fontWeight: '800' },
  paragrafo: { color: UI.navy, fontSize: 14, lineHeight: 23 },
  linha: { borderTopWidth: 1, borderTopColor: UI.border, paddingTop: spacing.md, gap: spacing.xs },
  linhaTitulo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  estrelas: { color: UI.orange, fontSize: 22 },
  botao: { backgroundColor: UI.navigation, padding: spacing.lg, borderRadius: 12, alignItems: 'center', marginTop: spacing.sm },
  botaoTexto: { color: UI.surface, fontWeight: '800', fontSize: 15 },
  estado: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  aviso: { color: UI.muted, fontSize: 11, lineHeight: 18, textAlign: 'center' },
});
