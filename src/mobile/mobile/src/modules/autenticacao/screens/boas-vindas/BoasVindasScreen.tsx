import { AppHeader } from '@/components/navigation/AppHeader';

import { router } from 'expo-router';
import {
  ScrollView,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';

import { styles } from './boas-vindas.styles';

export default function BoasVindasScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>

          <Text style={styles.slogan}>
            Conectando doações com{'\n'}quem precisa.
          </Text>
        </View>

        <View style={styles.footer}>
          <AppButton
            title="Criar conta"
            onPress={() => router.push('/autenticacao/cadastro')}
          />

          <AppButton
            title="Entrar"
            variant="outline"
            onPress={() => router.push('/autenticacao/login')}
          />

          <Text style={styles.legalText}>
            Ao continuar, você concorda com os Termos de uso
            {'\n'}e a Política de privacidade.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
