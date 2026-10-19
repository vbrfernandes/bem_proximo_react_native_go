
import { router } from 'expo-router';
import {
  Image,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';

import { styles } from './inicio-bem-proximo.styles';

export default function InicioBemProximoScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Image
            source={require(
              '@/assets/images/bem_proximo_imagens/logo_bem_proximo.png'
            )}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Bem Próximo"
          />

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
