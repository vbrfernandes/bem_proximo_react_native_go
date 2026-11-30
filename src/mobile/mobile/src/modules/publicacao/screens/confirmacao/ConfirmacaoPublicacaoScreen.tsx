import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI, radius, spacing } from '@/styles/tokens';

export type TipoPublicacao = 'necessidade' | 'oferta' | 'campanha';

const ROTULO_TIPO: Record<TipoPublicacao, string> = {
  necessidade: 'Necessidade publicada',
  oferta: 'Oferta publicada',
  campanha: 'Campanha publicada',
};

type Props = {
  tipo: TipoPublicacao;
  titulo: string;
  resumo: string[];
};

/**
 * Tela 23 — Publicação enviada (#183, integrada na #222). Serve às
 * necessidades, ofertas e campanhas e só abre depois que a API gravou.
 */
export function ConfirmacaoPublicacaoScreen({ tipo, titulo, resumo }: Props) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.selo}>{ROTULO_TIPO[tipo]}</Text>
        <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text>

        <View style={styles.resumo}>
          {resumo.map((linha) => (
            <Text key={linha} style={styles.linha}>{linha}</Text>
          ))}
        </View>

        <Text style={styles.aviso}>
          Sua publicação já está ativa e pode ser encontrada por outras pessoas.
        </Text>

        <AppButton title="Voltar ao início" onPress={() => router.dismissTo('/principal')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  conteudo: { flex: 1, padding: spacing.xl, justifyContent: 'center', gap: spacing.md },
  selo: { color: UI.teal, fontWeight: '700', fontSize: 14 },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: '700' },
  resumo: {
    backgroundColor: UI.surface,
    borderRadius: radius.card,
    borderColor: UI.border,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  linha: { color: UI.navy, fontSize: 15, lineHeight: 22 },
  aviso: { color: UI.muted, fontSize: 13, lineHeight: 18 },
});
