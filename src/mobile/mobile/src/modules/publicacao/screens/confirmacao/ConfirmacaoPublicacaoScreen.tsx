import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI, radius, spacing } from '@/styles/tokens';

export type TipoPublicacao = 'necessidade' | 'oferta' | 'campanha';

const ROTULO_TIPO: Record<TipoPublicacao, string> = {
  necessidade: 'Necessidade',
  oferta: 'Oferta',
  campanha: 'Campanha',
};

type Props = {
  tipo: TipoPublicacao;
  titulo: string;
  resumo: string[];
};

/**
 * Confirmação reutilizável de publicação (#183). Serve às necessidades, ofertas
 * e campanhas. Só exibe o resultado simulado; não confirma gravação real.
 */
export function ConfirmacaoPublicacaoScreen({ tipo, titulo, resumo }: Props) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.conteudo}>
        <Text style={styles.selo}>{ROTULO_TIPO[tipo]} enviada</Text>
        <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text>

        <View style={styles.resumo}>
          {resumo.map((linha) => (
            <Text key={linha} style={styles.linha}>{linha}</Text>
          ))}
        </View>

        <Text style={styles.aviso}>
          Envio simulado. A publicação real será integrada em outra etapa.
        </Text>

        <AppButton title="Voltar às publicações" onPress={() => router.replace('/principal')} />
      </View>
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
