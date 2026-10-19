
import { router } from 'expo-router';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CadastroScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← Voltar</Text>
      </Pressable>

      <View style={styles.content}>
        <Text style={styles.title}>Criar conta</Text>
        <Text style={styles.description}>
          O fluxo de cadastro será desenvolvido
          seguindo o protótipo oficial do Bem Próximo.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF9F3',
    padding: 24,
  },
  back: {
    fontSize: 16,
    color: '#0B425D',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#071C32',
  },
  description: {
    fontSize: 16,
    color: '#53677B',
    textAlign: 'center',
    lineHeight: 24,
  },
});
