import { AppHeader } from '@/components/navigation/AppHeader';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TituloPublicacao } from '@/modules/publicacao/components/TituloPublicacao';
import { radius, spacing, UI } from '@/styles/tokens';

type Props = {
  titulo: string;
  subtitulo: string;
  erro?: string;
  sucesso?: string;
  voltar: () => void;
  rodape: ReactNode;
  children: ReactNode;
};

export function FormularioFeedback({
  titulo, subtitulo, erro, sucesso, voltar, rodape, children,
}: Props) {
  return (
    <SafeAreaView style={estilos.tela}>
      <AppHeader onBack={voltar} />
      <KeyboardAvoidingView style={estilos.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
          <TituloPublicacao titulo={titulo} subtitulo={subtitulo} compacto />
          {children}
          {erro ? <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text> : null}
          {sucesso ? <Text style={estilosFeedback.rotulo} accessibilityRole="alert">{sucesso}</Text> : null}
        </ScrollView>
        <View style={estilos.rodape}>{rodape}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function CampoFeedback({
  rotulo, placeholder, valor, onChangeText, editable = true,
}: {
  rotulo: string;
  placeholder: string;
  valor: string;
  editable?: boolean;
  onChangeText: (valor: string) => void;
}) {
  return (
    <View style={estilos.campo}>
      <SymbolView
        name={{ ios: 'bubble.left', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
        size={18}
        tintColor={UI.muted}
      />
      <View style={estilos.campoConteudo}>
        <Text style={estilosFeedback.rotulo}>{rotulo}</Text>
        <TextInput
          accessibilityLabel={rotulo}
          placeholder={placeholder}
          placeholderTextColor={UI.muted}
          style={estilos.input}
          multiline
          maxLength={500}
          textAlignVertical="top"
          value={valor}
          editable={editable}
          onChangeText={onChangeText}
        />
      </View>
    </View>
  );
}

export const estilosFeedback = StyleSheet.create({
  rotulo: { color: UI.navy, fontSize: 15, fontWeight: '700' },
  ajuda: { color: UI.muted, fontSize: 14 },
  acaoTexto: { color: UI.teal, fontSize: 16, fontWeight: '700' },
  acaoSecundaria: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: spacing.md },
  rodape: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
  erro: { color: UI.error, fontSize: 14 },
  campo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: 94,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    backgroundColor: UI.surface,
  },
  campoConteudo: { flex: 1, gap: spacing.xs },
  input: { padding: 0, minHeight: 45, color: UI.navy, fontSize: 15 },
});
