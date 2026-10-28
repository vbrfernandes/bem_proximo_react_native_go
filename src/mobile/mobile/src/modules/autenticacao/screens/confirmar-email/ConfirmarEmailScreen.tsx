
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useState } from 'react';

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { styles } from './confirmar-email.styles';

export default function ConfirmarEmailScreen() {
  const [feedback, setFeedback] = useState<string | null>(
    null,
  );

  function verificarConfirmacao() {
    // TODO: consultar o estado de confirmação da conta.
    // A verificação real depende do serviço de autenticação.

    setFeedback(
      'A verificação da confirmação de e-mail ainda não está disponível.',
    );
  }

  function reenviarEmail() {
    // TODO: solicitar o reenvio ao serviço de autenticação.
    // Nenhum e-mail é enviado nesta implementação.

    setFeedback(
      'O reenvio ainda não está disponível. Nenhum e-mail foi enviado.',
    );
  }

  function alterarEmail() {
    // Retorna ao cadastro quando a tela foi aberta
    // a partir do fluxo de registro.

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/autenticacao/cadastro');
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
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

          {/* Conteúdo central */}
          <View style={styles.main}>
            <View style={styles.iconCircle}>
              <SymbolView
                name={{
                  ios: 'envelope',
                  android: 'mail',
                  web: 'mail',
                }}
                size={54}
                tintColor={UI.teal}
              />
            </View>

            <Text style={styles.title}>
              Confirme seu e-mail
            </Text>

            <Text style={styles.description}>
              Quando a confirmação estiver habilitada,
              você receberá um link no e-mail informado
              no cadastro. Abra a mensagem e toque no
              link para ativar sua conta.
            </Text>

            {/* Alterar e-mail */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Alterar e-mail"
              onPress={alterarEmail}
              hitSlop={8}
              style={({ pressed }) => [
                styles.changeEmailButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.changeEmailText}>
                Alterar e-mail
              </Text>
            </Pressable>

            {/* Mensagem de retorno das ações */}
            {feedback ? (
              <View style={styles.feedbackCard}>
                <Text style={styles.feedbackText}>
                  {feedback}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Botões inferiores */}
          <View style={styles.footer}>
            <AppButton
              title="Já confirmei"
              onPress={verificarConfirmacao}
            />

            <AppButton
              title="Reenviar e-mail"
              variant="outline"
              onPress={reenviarEmail}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
