import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UI, spacing } from '@/styles/tokens';

export default function MensagensScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">Mensagens</Text>
        <Text style={styles.message}>Esta funcionalidade está em desenvolvimento.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: UI.background,
  },
  content: {
    flex: 1,
    padding: spacing.xl,
  },
  title: {
    color: UI.navy,
    fontSize: 28,
    fontWeight: '700',
  },
  message: {
    marginTop: spacing.md,
    color: UI.muted,
    fontSize: 15,
    lineHeight: 22,
  },
});