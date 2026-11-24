import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { radius, spacing, UI } from '@/styles/tokens';

type Props = {
  titulo: string;
  contexto?: string;
  erro?: string;
  sucesso?: string;
  voltar: () => void;
  rotuloVoltar: string;
  children?: ReactNode;
};

export function FormularioFeedback({
  titulo, contexto, erro, sucesso, voltar, rotuloVoltar, children,
}: Props) {
  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={estilos.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
          <Text style={estilos.titulo} accessibilityRole="header">{titulo}</Text>
          <View style={estilos.cartao}>
            {contexto && <Text style={estilos.rotulo}>{contexto}</Text>}
            {sucesso ? (
              <Text style={estilos.rotulo} accessibilityRole="alert">{sucesso}</Text>
            ) : children}
            {erro && <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text>}
          </View>
          <AppButton title={rotuloVoltar} variant="outline" onPress={voltar} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const estilosFeedback = StyleSheet.create({
  rotulo: { color: UI.navy, fontSize: 16, fontWeight: '700' },
  ajuda: { color: UI.muted, fontSize: 14 },
  campo: {
    minHeight: 112,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    backgroundColor: UI.background,
    color: UI.navy,
    padding: spacing.md,
    fontSize: 16,
  },
  erro: { color: UI.error, fontSize: 14 },
});

const estilos = StyleSheet.create({
  ...estilosFeedback,
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  titulo: { color: UI.navy, fontSize: 27, fontWeight: '800' },
  cartao: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
