import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import {
  CODIGOS_TESTE,
  ConfirmacaoEmailError,
  confirmarCodigo,
  reenviarCodigo,
} from '@/modules/autenticacao/services/confirmacaoEmail';
import {
  codigoCompleto,
  ESPERA_REENVIO_SEGUNDOS,
  limparCodigo,
  mensagemErroConfirmacao,
  TAMANHO_CODIGO,
} from '@/modules/autenticacao/utils/codigoConfirmacao';
import { UI } from '@/styles/tokens';

import { styles } from './confirmar-email.styles';

type Status = 'parado' | 'verificando' | 'reenviando' | 'confirmado';

type Feedback = {
  tipo: 'sucesso' | 'erro' | 'info';
  texto: string;
} | null;

function mensagemDoErro(erro: unknown): string {
  if (erro instanceof ConfirmacaoEmailError) {
    return mensagemErroConfirmacao(erro.motivo);
  }

  return mensagemErroConfirmacao('falha_conexao');
}

export default function ConfirmarEmailScreen() {
  // O cadastro (RF01-T07) abre esta tela passando o e-mail informado.
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const email = typeof emailParam === 'string' ? emailParam.trim() : '';

  const [codigo, setCodigo] = useState('');
  const [status, setStatus] = useState<Status>('parado');
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [segundosParaReenviar, setSegundosParaReenviar] = useState(0);

  const ocupado = status !== 'parado';

  // Contagem regressiva do botão de reenvio.
  useEffect(() => {
    if (segundosParaReenviar <= 0) {
      return;
    }

    const timer = setTimeout(
      () => setSegundosParaReenviar((segundos) => segundos - 1),
      1000,
    );

    return () => clearTimeout(timer);
  }, [segundosParaReenviar]);

  // Depois de confirmar, mostra o sucesso por um instante e segue o fluxo.
  useEffect(() => {
    if (status !== 'confirmado') {
      return;
    }

    const timer = setTimeout(
      () => router.replace('/autenticacao/permissao-localizacao'),
      1500,
    );

    return () => clearTimeout(timer);
  }, [status]);

  function alterarCodigo(valor: string) {
    setCodigo(limparCodigo(valor));

    if (feedback?.tipo === 'erro') {
      setFeedback(null);
    }
  }

  async function verificarCodigo() {
    if (!codigoCompleto(codigo) || ocupado) {
      return;
    }

    setStatus('verificando');
    setFeedback(null);

    try {
      await confirmarCodigo(email, codigo);

      setStatus('confirmado');
      setFeedback({
        tipo: 'sucesso',
        texto: 'E-mail confirmado! Sua conta está ativa.',
      });
    } catch (erro) {
      setStatus('parado');
      setFeedback({ tipo: 'erro', texto: mensagemDoErro(erro) });
    }
  }

  async function reenviarEmail() {
    if (ocupado || segundosParaReenviar > 0) {
      return;
    }

    setStatus('reenviando');
    setFeedback(null);

    try {
      await reenviarCodigo(email);

      setCodigo('');
      setSegundosParaReenviar(ESPERA_REENVIO_SEGUNDOS);
      setFeedback({
        tipo: 'info',
        texto: 'Enviamos um novo código. Confira também a caixa de spam.',
      });
    } catch (erro) {
      setFeedback({ tipo: 'erro', texto: mensagemDoErro(erro) });
    } finally {
      setStatus('parado');
    }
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

  const tituloConfirmar =
    status === 'verificando' ? 'Confirmando…' : 'Confirmar código';

  const tituloReenviar =
    status === 'reenviando'
      ? 'Reenviando…'
      : segundosParaReenviar > 0
        ? `Reenviar código (${segundosParaReenviar}s)`
        : 'Reenviar código';

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={styles.scroll}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
                Enviamos um código de {TAMANHO_CODIGO} dígitos para{' '}
                {email ? (
                  <Text style={styles.emailText}>{email}</Text>
                ) : (
                  'o e-mail informado no cadastro'
                )}
                . Digite o código abaixo para ativar sua conta.
              </Text>

              {/* Campo do código */}
              <TextInput
                value={codigo}
                onChangeText={alterarCodigo}
                onSubmitEditing={verificarCodigo}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                returnKeyType="done"
                placeholder={'0'.repeat(TAMANHO_CODIGO)}
                placeholderTextColor={UI.border}
                editable={!ocupado}
                accessibilityLabel="Código de confirmação"
                accessibilityHint={`Digite o código de ${TAMANHO_CODIGO} dígitos enviado para o seu e-mail`}
                style={[
                  styles.codeInput,
                  feedback?.tipo === 'erro' && styles.codeInputError,
                ]}
              />

              <Text style={styles.codeHint}>
                O código vale por 1 hora.
              </Text>

              {/* Mensagem de retorno das ações */}
              {feedback ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={[
                    styles.feedbackCard,
                    feedback.tipo === 'erro' && styles.feedbackCardError,
                  ]}
                >
                  <Text
                    style={[
                      styles.feedbackText,
                      feedback.tipo === 'erro' && styles.feedbackTextError,
                    ]}
                  >
                    {feedback.texto}
                  </Text>
                </View>
              ) : null}

              {/* Alterar e-mail */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Alterar e-mail"
                onPress={alterarEmail}
                disabled={ocupado}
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

              {/* Modo de teste: remover na integração com o Supabase Auth */}
              {__DEV__ ? (
                <Text style={styles.devHint}>
                  Modo de teste: {CODIGOS_TESTE.valido} confirma,{' '}
                  {CODIGOS_TESTE.limiteTentativas} simula muitas tentativas e{' '}
                  {CODIGOS_TESTE.falhaConexao} simula falta de conexão.
                  Qualquer outro código é tratado como incorreto.
                </Text>
              ) : null}
            </View>

            {/* Botões inferiores */}
            <View style={styles.footer}>
              <AppButton
                title={tituloConfirmar}
                onPress={verificarCodigo}
                disabled={!codigoCompleto(codigo) || ocupado}
              />

              <AppButton
                title={tituloReenviar}
                variant="outline"
                onPress={reenviarEmail}
                disabled={ocupado || segundosParaReenviar > 0}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}