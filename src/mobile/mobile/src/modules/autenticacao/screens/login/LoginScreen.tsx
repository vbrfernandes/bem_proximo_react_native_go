
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { AuthField } from '@/modules/autenticacao/components/AuthField';
import { UI } from '@/styles/tokens';

import { styles } from './login.styles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrarDeMim, setLembrarDeMim] = useState(false);
  const [tentouEntrar, setTentouEntrar] = useState(false);

  const emailValido = EMAIL_REGEX.test(email.trim());

  const erroEmail =
    tentouEntrar && !emailValido
      ? 'Informe um e-mail válido.'
      : undefined;

  const erroSenha =
    tentouEntrar && senha.length === 0
      ? 'Informe sua senha.'
      : undefined;

  function handleEntrar() {
    setTentouEntrar(true);

    if (!emailValido || senha.length === 0) {
      return;
    }

    // Futuramente chamaremos o serviço do Supabase Auth.
    // Nenhuma sessão é criada artificialmente aqui.
    Alert.alert(
      'Login',
      'A interface está pronta. A autenticação com o Supabase ainda será integrada.',
    );
  }

  function handleEsqueciSenha() {
    Alert.alert(
      'Recuperação de senha',
      'O fluxo de recuperação será implementado em uma próxima etapa.',
    );
  }

  function handleGoogle() {
    Alert.alert(
      'Entrar com Google',
      'A autenticação Google ainda não está configurada.',
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Identidade visual */}
            <View style={styles.logoContainer}>
              <Image
                source={require(
                  '@/assets/images/bem_proximo_imagens/logo_bem_proximo.png'
                )}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="Bem Próximo"
              />
            </View>

            {/* Apresentação */}
            <View style={styles.header}>
              <Text style={styles.title}>
                Entrar na sua conta
              </Text>

              <Text style={styles.subtitle}>
                Acesse para acompanhar doações, pedidos e
                conversas de forma simples e segura.
              </Text>
            </View>

            {/* Formulário de acesso */}
            <View style={styles.formCard}>
              <AuthField
                kind="email"
                value={email}
                onChangeText={setEmail}
                error={erroEmail}
              />

              <AuthField
                kind="password"
                value={senha}
                onChangeText={setSenha}
                error={erroSenha}
              />

              <View style={styles.optionsRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel="Lembrar de mim"
                  accessibilityState={{
                    checked: lembrarDeMim,
                  }}
                  onPress={() =>
                    setLembrarDeMim((previous) => !previous)
                  }
                  style={styles.rememberButton}
                >
                  <View
                    style={[
                      styles.checkbox,
                      lembrarDeMim && styles.checkboxChecked,
                    ]}
                  >
                    {lembrarDeMim && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </View>

                  <Text style={styles.rememberText}>
                    Lembrar de mim
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleEsqueciSenha}
                  hitSlop={8}
                >
                  <Text style={styles.forgotText}>
                    Esqueci minha senha
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Ações de acesso */}
            <View style={styles.buttons}>
              <AppButton
                title="Entrar"
                onPress={handleEntrar}
              />

              <AppButton
                title="Criar conta"
                variant="outline"
                onPress={() => router.push('/autenticacao/cadastro')}
              />

              <View style={styles.separator}>
                <View style={styles.separatorLine} />
                <Text style={styles.separatorText}>ou</Text>
                <View style={styles.separatorLine} />
              </View>

              <AppButton
                title="Entrar com Google"
                variant="outline"
                onPress={handleGoogle}
              />
            </View>

            {/* Mensagem de segurança */}
            <View style={styles.securityCard}>
              <SymbolView
                name={{
                  ios: 'shield',
                  android: 'shield',
                  web: 'shield',
                }}
                size={32}
                tintColor={UI.teal}
              />

              <View style={styles.securityTextWrapper}>
                <Text style={styles.securityTitle}>
                  Seguro e confiável
                </Text>

                <Text style={styles.securityDescription}>
                  Seus dados são protegidos com carinho e
                  não compartilhamos suas informações.
                </Text>
              </View>
            </View>

            {/* Rodapé */}
            <Text style={styles.legalText}>
              Ao continuar, você concorda com nossos Termos de
              {'\n'}uso e Política de privacidade.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
