import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { styles as base } from '@/modules/autenticacao/screens/confirmar-email/confirmar-email.styles';
import {
  codigoCompleto,
  ESPERA_REENVIO_SEGUNDOS,
  limparCodigo,
  TAMANHO_CODIGO,
} from '@/modules/autenticacao/utils/codigoConfirmacao';
import { UI } from '@/styles/tokens';

import {
  AlteracaoEmailError,
  confirmarCodigoAlteracao,
  solicitarAlteracaoEmail,
} from '../../services/alteracaoEmail';
import { styles } from './confirmar-alteracao-email.styles';

type Caixa = 'atual' | 'novo';
type Status = 'parado' | 'verificando' | 'reenviando' | 'concluido';
type Feedback = { tipo: 'sucesso' | 'erro' | 'info'; texto: string } | null;

/**
 * RF03-T10 (#146) — Confirmar a alteração de e-mail com os dois códigos.
 * Um código chega no e-mail atual e outro no novo (Secure email change, #145).
 * Cada código é conferido no Supabase Auth; a troca termina com os dois.
 */
export default function ConfirmarAlteracaoEmailScreen() {
  const params = useLocalSearchParams<{ atual?: string; novo?: string }>();
  const emailAtual = typeof params.atual === 'string' ? params.atual : '';
  const novoEmail = typeof params.novo === 'string' ? params.novo : '';

  const [codigos, setCodigos] = useState<Record<Caixa, string>>({ atual: '', novo: '' });
  const [confirmados, setConfirmados] = useState<Record<Caixa, boolean>>({
    atual: false,
    novo: false,
  });
  const [erroCaixa, setErroCaixa] = useState<Caixa | null>(null);
  const [status, setStatus] = useState<Status>('parado');
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [segundosParaReenviar, setSegundosParaReenviar] = useState(ESPERA_REENVIO_SEGUNDOS);

  const ocupado = status !== 'parado';
  // Trava imediata contra toques repetidos (mesmo padrão da confirmação do cadastro, #229).
  const acaoEmAndamento = useRef(false);

  async function comTrava(acao: () => Promise<void>) {
    if (acaoEmAndamento.current) return;
    acaoEmAndamento.current = true;
    try {
      await acao();
    } finally {
      acaoEmAndamento.current = false;
    }
  }

  useEffect(() => {
    if (segundosParaReenviar <= 0) return;
    const timer = setTimeout(() => setSegundosParaReenviar((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [segundosParaReenviar]);

  // Troca concluída: mostra o sucesso por um instante e volta ao perfil.
  useEffect(() => {
    if (status !== 'concluido') return;
    const timer = setTimeout(
      () => router.navigate({ pathname: '/principal/perfil', params: { emailAlterado: '1' } }),
      1500,
    );
    return () => clearTimeout(timer);
  }, [status]);

  const emailDa: Record<Caixa, string> = { atual: emailAtual, novo: novoEmail };
  const pendentes = (['atual', 'novo'] as Caixa[]).filter((caixa) => !confirmados[caixa]);
  const podeConfirmar = !ocupado && pendentes.some((caixa) => codigoCompleto(codigos[caixa]));

  function alterarCodigo(caixa: Caixa, valor: string) {
    setCodigos((anterior) => ({ ...anterior, [caixa]: limparCodigo(valor) }));
    if (erroCaixa === caixa) setErroCaixa(null);
    if (feedback?.tipo === 'erro') setFeedback(null);
  }

  async function confirmar() {
    if (!emailAtual || !novoEmail) {
      setFeedback({ tipo: 'erro', texto: 'Não encontramos os dados da alteração. Comece de novo pelo perfil.' });
      return;
    }

    setStatus('verificando');
    setFeedback(null);
    try {
      for (const caixa of pendentes) {
        if (!codigoCompleto(codigos[caixa])) continue;
        const outra: Caixa = caixa === 'atual' ? 'novo' : 'atual';

        let resultado: 'pendente' | 'concluida';
        try {
          resultado = await confirmarCodigoAlteracao(
            emailDa[caixa],
            emailDa[outra],
            novoEmail,
            codigos[caixa],
          );
        } catch (e) {
          setErroCaixa(caixa);
          const texto = e instanceof AlteracaoEmailError ? e.message : 'Não foi possível confirmar agora.';
          setFeedback({ tipo: 'erro', texto: `${texto} (código enviado para ${emailDa[caixa]})` });
          setStatus('parado');
          return;
        }

        if (resultado === 'concluida') {
          setConfirmados({ atual: true, novo: true });
          setFeedback({ tipo: 'sucesso', texto: `E-mail alterado para ${novoEmail}.` });
          setStatus('concluido');
          return;
        }
        setConfirmados((anterior) => ({ ...anterior, [caixa]: true }));
        setFeedback({
          tipo: 'info',
          texto: `Código de ${emailDa[caixa]} confirmado. Falta o código enviado para ${emailDa[outra]}.`,
        });
      }
      setStatus('parado');
    } catch {
      setFeedback({ tipo: 'erro', texto: 'Não foi possível confirmar agora. Tente de novo.' });
      setStatus('parado');
    }
  }

  async function reenviar() {
    setStatus('reenviando');
    setFeedback(null);
    try {
      await solicitarAlteracaoEmail(emailAtual, novoEmail);
      // Códigos novos invalidam os anteriores, inclusive um já confirmado.
      setCodigos({ atual: '', novo: '' });
      setConfirmados({ atual: false, novo: false });
      setErroCaixa(null);
      setSegundosParaReenviar(ESPERA_REENVIO_SEGUNDOS);
      setFeedback({
        tipo: 'sucesso',
        texto: 'Enviamos novos códigos para os dois e-mails. Os anteriores deixaram de valer.',
      });
    } catch (e) {
      setFeedback({
        tipo: 'erro',
        texto: e instanceof AlteracaoEmailError ? e.message : 'Não foi possível reenviar os códigos.',
      });
    } finally {
      setStatus('parado');
    }
  }

  function cancelar() {
    // Nada muda na conta: o e-mail continua o atual e os códigos expiram sozinhos.
    router.navigate('/principal/perfil');
  }

  const tituloConfirmar =
    status === 'verificando'
      ? 'Confirmando…'
      : status === 'concluido'
        ? 'E-mail alterado'
        : 'Confirmar';
  const tituloReenviar =
    status === 'reenviando'
      ? 'Reenviando…'
      : segundosParaReenviar > 0
        ? `Reenviar códigos (${segundosParaReenviar}s)`
        : 'Reenviar códigos';

  function campoCodigo(caixa: Caixa, rotulo: string) {
    const confirmado = confirmados[caixa];
    return (
      <View style={styles.campo}>
        <View style={styles.rotuloLinha}>
          <Text style={styles.rotulo}>
            {rotulo} <Text style={styles.rotuloEmail}>{emailDa[caixa]}</Text>
          </Text>
          {confirmado && (
            <SymbolView
              name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
              size={22}
              tintColor={UI.teal}
              accessibilityLabel="Código confirmado"
            />
          )}
        </View>
        <TextInput
          value={confirmado ? '✓'.repeat(TAMANHO_CODIGO) : codigos[caixa]}
          onChangeText={(valor) => alterarCodigo(caixa, valor)}
          onSubmitEditing={() => void comTrava(confirmar)}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          placeholder={'0'.repeat(TAMANHO_CODIGO)}
          placeholderTextColor={UI.border}
          editable={!ocupado && !confirmado}
          accessibilityLabel={`${rotulo} ${emailDa[caixa]}`}
          accessibilityHint={`Digite o código de ${TAMANHO_CODIGO} dígitos`}
          style={[
            base.codeInput,
            styles.codigo,
            confirmado && styles.codigoConfirmado,
            erroCaixa === caixa && base.codeInputError,
          ]}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={base.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={base.scroll}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={base.scroll}
          contentContainerStyle={base.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={base.content}>
            <View style={base.logoContainer}>
              <Image
                source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
                style={base.logo}
                resizeMode="contain"
                accessibilityLabel="Bem Próximo"
              />
            </View>

            <View style={base.main}>
              <View style={base.iconCircle}>
                <SymbolView
                  name={{ ios: 'envelope.badge', android: 'mark_email_read', web: 'mark_email_read' }}
                  size={54}
                  tintColor={UI.teal}
                />
              </View>

              <Text style={base.title} accessibilityRole="header">
                Confirme a alteração
              </Text>
              <Text style={base.description}>
                Enviamos um código de {TAMANHO_CODIGO} dígitos para cada e-mail. Digite os dois para
                trocar o e-mail da sua conta.
              </Text>

              {campoCodigo('atual', 'Código enviado para o e-mail atual,')}
              {campoCodigo('novo', 'Código enviado para o novo e-mail,')}

              <Text style={base.codeHint}>Não recebeu? Confira a caixa de spam.</Text>

              {feedback ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={[base.feedbackCard, feedback.tipo === 'erro' && base.feedbackCardError]}
                >
                  <Text
                    style={[base.feedbackText, feedback.tipo === 'erro' && base.feedbackTextError]}
                  >
                    {feedback.texto}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={base.footer}>
              <AppButton
                title={tituloConfirmar}
                onPress={() => void comTrava(confirmar)}
                disabled={!podeConfirmar}
              />
              {status !== 'concluido' && (
                <>
                  <AppButton
                    title={tituloReenviar}
                    variant="outline"
                    onPress={() => void comTrava(reenviar)}
                    disabled={ocupado || segundosParaReenviar > 0}
                  />
                  <AppButton
                    title="Cancelar alteração"
                    variant="outline"
                    onPress={cancelar}
                    disabled={ocupado}
                  />
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
