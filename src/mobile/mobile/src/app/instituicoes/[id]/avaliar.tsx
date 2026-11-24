import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { obterPerfilPublicoInstituicao, type PerfilPublicoInstituicao } from '@/modules/instituicoes/service';
import { UI, spacing } from '@/styles/tokens';

const opcoesFeedback = ['Atendimento cordial', 'Informações claras', 'Boa organização'] as const;
type OpcaoFeedback = (typeof opcoesFeedback)[number];

export default function AvaliarInstituicaoScreen() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id = typeof parametro === 'string' ? parametro : '';
  const [perfil, setPerfil] = useState<PerfilPublicoInstituicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [feedback, setFeedback] = useState<OpcaoFeedback[]>([]);

  function alternarFeedback(opcao: OpcaoFeedback) {
    setFeedback((atual) => atual.includes(opcao)
      ? atual.filter((item) => item !== opcao)
      : [...atual, opcao]);
  }
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    void obterPerfilPublicoInstituicao(id).then((p) => {
      if (ativo) { setPerfil(p); setCarregando(false); }
    }).catch((e: unknown) => {
      if (ativo) { setErro(e instanceof Error ? e.message : 'Não foi possível carregar a instituição.'); setCarregando(false); }
    });
    return () => { ativo = false; };
  }, [id]);


  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" style={styles.voltar} onPress={() => router.back()}>
          <Text style={styles.voltarTexto}>‹ Voltar ao perfil</Text>
        </Pressable>
        <Text style={styles.titulo} accessibilityRole="header">Avaliar instituição</Text>
        {carregando ? <ActivityIndicator color={UI.teal} size="large" />
          : !perfil ? (
            <View style={styles.cartao}>
              <Text style={styles.erro}>{erro || 'Instituição não encontrada.'}</Text>
            </View>
          ) : (
            <>
              <View style={styles.cartao}>
                <Text style={styles.rotulo}>Instituição selecionada</Text>
                <Text style={styles.instituicao}>{perfil.nome}</Text>
                <Text style={styles.ajuda}>{perfil.localidade}</Text>
              </View>
              <View style={styles.cartao}>
                <Text style={styles.rotulo}>Como foi sua experiência?</Text>
                <Text style={styles.ajuda}>Selecione de 1 a 5 estrelas.</Text>
                <View style={styles.estrelas} accessibilityRole="radiogroup">
                  {[1, 2, 3, 4, 5].map((numero) => (
                    <Pressable
                      key={numero}
                      accessibilityRole="radio"
                      accessibilityLabel={`${numero} ${numero === 1 ? 'estrela' : 'estrelas'}`}
                      accessibilityState={{ checked: nota === numero }}
                      onPress={() => { setNota(numero); setErro(null); }}
                      style={styles.estrelaBotao}
                    >
                      <Text style={[styles.estrela, numero <= nota ? styles.selecionada : null]}>
                        {numero <= nota ? '★' : '☆'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.rotulo}>Feedback rápido (opcional)</Text>
                <View style={styles.opcoesFeedback}>
                  {opcoesFeedback.map((opcao) => {
                    const selecionado = feedback.includes(opcao);
                    return (
                      <Pressable
                        key={opcao}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selecionado }}
                        onPress={() => alternarFeedback(opcao)}
                        style={[styles.opcaoFeedback, selecionado && styles.opcaoFeedbackSelecionada]}
                      >
                        <Text style={[styles.opcaoFeedbackTexto, selecionado && styles.opcaoFeedbackTextoSelecionado]}>
                          {opcao}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.rotulo}>Comentário (opcional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Conte como foi sua experiência..."
                  placeholderTextColor={UI.muted}
                  multiline
                  maxLength={500}
                  textAlignVertical="top"
                  value={comentario}
                  onChangeText={setComentario}
                  accessibilityLabel="Comentário opcional sobre a instituição"
                />
                <Text style={styles.ajuda}>{comentario.length}/500 caracteres</Text>
                {erro ? <Text style={styles.erro} accessibilityRole="alert">{erro}</Text> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: true }}
                  disabled
                  style={[styles.botao, styles.desabilitado]}
                >
                  <Text style={styles.botaoTexto}>Envio ainda não disponível</Text>
                </Pressable>
                <Pressable accessibilityRole="button" style={styles.pular} onPress={() => router.back()}>
                  <Text style={styles.pularTexto}>Pular / Voltar sem avaliar</Text>
                </Pressable>
                <Text style={styles.aviso}>A instituição e suas avaliações são consultadas no servidor. O envio de novas avaliações será disponibilizado com a issue #226.</Text>
              </View>
            </>
          )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  voltar: { alignSelf: 'flex-start', paddingVertical: spacing.sm },
  voltarTexto: { color: UI.teal, fontSize: 16, fontWeight: '700' },
  titulo: { color: UI.navy, fontSize: 27, fontWeight: '800' },
  cartao: { backgroundColor: UI.surface, borderWidth: 1, borderColor: UI.border, borderRadius: 20, padding: spacing.lg, gap: spacing.md },
  rotulo: { color: UI.navy, fontWeight: '800', fontSize: 16 },
  instituicao: { color: UI.navy, fontSize: 19, fontWeight: '700' },
  ajuda: { color: UI.muted, fontSize: 13 },
  estrelas: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: spacing.md },
  estrelaBotao: { padding: spacing.xs, minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  estrela: { color: UI.muted, fontSize: 40 },
  selecionada: { color: UI.orange },
  opcoesFeedback: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  opcaoFeedback: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, borderWidth: 1, borderColor: UI.border, borderRadius: 20 },
  opcaoFeedbackSelecionada: { backgroundColor: UI.teal, borderColor: UI.teal },
  opcaoFeedbackTexto: { color: UI.navy, fontWeight: '600' },
  opcaoFeedbackTextoSelecionado: { color: UI.surface },
  input: { borderWidth: 1, borderColor: UI.border, backgroundColor: UI.background, color: UI.navy, minHeight: 120, padding: spacing.md, borderRadius: 12, fontSize: 14 },
  botao: { backgroundColor: UI.navigation, borderRadius: 12, paddingVertical: spacing.lg, alignItems: 'center' },
  botaoTexto: { color: UI.surface, fontWeight: '800', fontSize: 15 },
  desabilitado: { opacity: 0.65 },
  pular: { padding: spacing.sm, alignItems: 'center' },
  pularTexto: { color: UI.teal, fontWeight: '700' },
  erro: { color: UI.error, fontSize: 13 },
  aviso: { color: UI.muted, fontSize: 11, textAlign: 'center', lineHeight: 18 },
});
