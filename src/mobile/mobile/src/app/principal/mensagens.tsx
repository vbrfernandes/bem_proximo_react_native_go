import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UI, spacing } from '@/styles/tokens';

export default function MensagensScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Mensagens</Text>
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
});