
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
import { validarEmail } from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';

import { styles } from './recuperar-senha.styles';

export default function RecuperarSenhaScreen() {
  const [email, setEmail] = useState('');
  const [erroEmail, setErroEmail] = useState('');

  function atualizarEmail(valor: string) {
    setEmail(valor);
    setErroEmail('');
  }

  function voltar() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/autenticacao/login');
  }

  function voltarAoLogin() {
    router.replace('/autenticacao/login');
  }

  function enviarLink() {
    const emailNormalizado = email.trim();

    if (!emailNormalizado) {
      setErroEmail('Informe o e-mail da sua conta.');
      return;
    }

    if (!validarEmail(emailNormalizado)) {
      setErroEmail('Informe um e-mail válido.');
      return;
    }

    setErroEmail('');

    // TODO: integrar ao serviço de recuperação de senha.
    // Ainda não existe envio de e-mail nesta etapa.

    Alert.alert(
      'Recuperação de senha',
      'O e-mail foi validado, mas o envio do link ainda não está disponível.',
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Cabeçalho */}
            <View style={styles.navigationHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={voltar}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.pressed,
                ]}
              >
                <SymbolView
                  name={{
                    ios: 'chevron.left',
                    android: 'arrow_back',
                    web: 'arrow_back',
                  }}
                  size={24}
                  tintColor={UI.navy}
                />
              </Pressable>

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
                Recuperar senha
              </Text>

              <Text style={styles.subtitle}>
                Informe o e-mail da sua conta.
                Enviaremos um link para você criar
                uma nova senha.
              </Text>
            </View>

            {/* Campo de e-mail */}
            <View style={styles.fieldContainer}>
              <AuthField
                kind="email"
                value={email}
                onChangeText={atualizarEmail}
                error={erroEmail}
              />
            </View>

            {/* Aviso */}
            <View style={styles.informationCard}>
              <SymbolView
                name={{
                  ios: 'info.circle',
                  android: 'info',
                  web: 'info',
                }}
                size={30}
                tintColor={UI.teal}
              />

              <View style={styles.informationContent}>
                <Text style={styles.informationTitle}>
                  Não recebeu?
                </Text>

                <Text style={styles.informationDescription}>
                  Confira a caixa de spam ou peça
                  um novo link em alguns instantes.
                </Text>
              </View>
            </View>

            {/* Ações */}
            <View style={styles.footer}>
              <AppButton
                title="Enviar link"
                onPress={enviarLink}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar ao login"
                onPress={voltarAoLogin}
                style={({ pressed }) => [
                  styles.returnButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.returnButtonText}>
                  Voltar ao login
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
