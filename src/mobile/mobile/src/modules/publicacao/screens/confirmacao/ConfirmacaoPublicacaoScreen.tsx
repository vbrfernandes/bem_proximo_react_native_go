import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/navigation/AppHeader';
import { AppButton } from '@/components/ui/AppButton';
import { UI, spacing } from '@/styles/tokens';

export type TipoPublicacao = 'necessidade' | 'oferta' | 'campanha';

/** Tela 23: o formulário só chega aqui após a confirmação da API. */
export function ConfirmacaoPublicacaoScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader onBack={() => router.dismissTo('/principal')} />
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.mensagem}>
          <View style={styles.sucesso}>
            <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={36} tintColor={UI.navy} />
          </View>
          <Text style={styles.titulo} accessibilityRole="header">Publicação criada!</Text>
          <Text style={styles.aviso}>
            Ela já pode ser encontrada por pessoas próximas. Você acompanha a situação e as conversas em Minhas publicações.
          </Text>
        </View>
        <View style={styles.acoes}>
          <AppButton title="Ver minhas publicações" onPress={() => router.dismissTo('/publicacao/minhas')} />
          <AppButton title="Criar outra publicação" variant="outline" onPress={() => router.dismissTo('/publicar')} />
          <Pressable accessibilityRole="button" onPress={() => router.dismissTo('/principal')} style={styles.inicio}>
            <Text style={styles.inicioTexto}>Ir para o início</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  conteudo: { flexGrow: 1, padding: spacing.xl, gap: spacing.xxl },
  mensagem: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  sucesso: { width: 88, height: 88, borderRadius: 44, backgroundColor: UI.orange, alignItems: 'center', justifyContent: 'center' },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  aviso: { color: UI.muted, fontSize: 15, textAlign: 'center', maxWidth: 360 },
  acoes: { gap: spacing.md },
  inicio: { minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: spacing.sm },
  inicioTexto: { color: UI.teal, fontWeight: '700', fontSize: 15, textAlign: 'center' },
});
