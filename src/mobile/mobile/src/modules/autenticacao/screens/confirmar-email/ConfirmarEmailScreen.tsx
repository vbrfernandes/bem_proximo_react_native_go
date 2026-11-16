import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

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
import { concluirCadastroPendente } from '@/modules/autenticacao/services/cadastro';
import { consultarMeuPerfil } from '@/modules/autenticacao/services/apiPerfil';
import { autorizarSessaoAtual } from '@/modules/autenticacao/services/controleAcesso';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import {
  ConfirmacaoEmailError,
  confirmarCodigo,
  reenviarCodigo,
} from '@/modules/autenticacao/services/confirmacaoEmail';
import {
  apagarRascunho,
  lerRascunho,
} from '@/modules/autenticacao/services/rascunhoCadastro';
import {
  codigoCompleto,
  ESPERA_REENVIO_SEGUNDOS,
  limparCodigo,
  mensagemErroConfirmacao,
  TAMANHO_CODIGO,
} from '@/modules/autenticacao/utils/codigoConfirmacao';
import { UI } from '@/styles/tokens';

import { styles } from './confirmar-email.styles';

type Status =
  | 'parado'
  | 'verificando'
  | 'reenviando'
  | 'concluindo'
  | 'perfil_pendente'
  | 'cancelado'
  | 'confirmado';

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
  // Sem o parâmetro (ex.: app reaberto), usa o e-mail do rascunho do cadastro.
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const emailDaRota = typeof emailParam === 'string' ? emailParam.trim() : '';
  const [emailDoRascunho, setEmailDoRascunho] = useState('');
  const email = emailDaRota || emailDoRascunho;

  const [codigo, setCodigo] = useState('');
  const [status, setStatus] = useState<Status>('parado');
  const [feedback, setFeedback] = useState<Feedback>(null);
  // O cadastro acabou de enviar o código: espera antes de liberar o reenvio.
  const [segundosParaReenviar, setSegundosParaReenviar] = useState(
    ESPERA_REENVIO_SEGUNDOS,
  );

  const ocupado = status !== 'parado';

  // Trava imediata: o `status` só muda no próximo render, então toques rápidos
  // poderiam disparar duas verificações ou dois reenvios (#229).
  const acaoEmAndamento = useRef(false);

  async function comTrava(acao: () => Promise<void>) {
    if (acaoEmAndamento.current) {
      return;
    }

    acaoEmAndamento.current = true;
    try {
      await acao();
    } finally {
      acaoEmAndamento.current = false;
    }
  }

  useEffect(() => {
    if (emailDaRota) {
      return;
    }

    let ativo = true;
    void lerRascunho().then((rascunho) => {
      if (ativo && rascunho) {
        setEmailDoRascunho(rascunho.email);
      }
    });

    return () => {
      ativo = false;
    };
  }, [emailDaRota]);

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
      () => router.replace('/principal'),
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
    } catch (erro) {
      setStatus('parado');
      setFeedback({ tipo: 'erro', texto: mensagemDoErro(erro) });
      return;
    }

    await concluirPerfil();
  }

  // Com o e-mail confirmado já existe sessão: envia o perfil guardado no
  // rascunho do cadastro (RF01-T07). Sem rascunho, não há nada a enviar.
  async function concluirPerfil() {
    setStatus('concluindo');
    setFeedback(null);

    const resultado = await concluirCadastroPendente();

    // Sem rascunho, exige que o perfil já exista na API antes de liberar o acesso.
    if (resultado === null) {
      const { data } = await supabase.auth.getSession();
      const perfil = data.session
        ? await consultarMeuPerfil(data.session.access_token)
        : null;
      if (perfil?.ok) await autorizarSessaoAtual();
      else {
        setStatus('perfil_pendente');
        setFeedback({ tipo: 'erro', texto: 'Não foi possível verificar seu cadastro. Entre novamente.' });
        return;
      }
    }

    if (resultado === null || resultado.status === 'concluido') {
      setStatus('confirmado');
      setFeedback({
        tipo: 'sucesso',
        texto: 'E-mail confirmado! Sua conta está ativa.',
      });
      return;
    }

    // #214: CPF/CNPJ de outra conta. A conta deste e-mail foi apagada,
    // então não há como tentar de novo: só resta voltar ao cadastro.
    if (resultado.status === 'erro' && resultado.cadastroCancelado) {
      setStatus('cancelado');
      setFeedback({ tipo: 'erro', texto: resultado.mensagem });
      return;
    }

    setStatus('perfil_pendente');
    setFeedback({
      tipo: 'erro',
      texto:
        resultado.status === 'erro'
          ? `E-mail confirmado, mas não foi possível concluir o cadastro. ${resultado.mensagem}`
          : mensagemErroConfirmacao('erro_inesperado'),
    });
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

  // Quando a API recusa o perfil (ex.: CPF já cadastrado), descarta o rascunho
  // e volta ao cadastro. A conta no Supabase Auth já está confirmada: ao refazer
  // o cadastro com o mesmo e-mail e senha, o fluxo entra na conta e envia o
  // perfil corrigido (RF01-T07).
  async function corrigirCadastro() {
    await apagarRascunho();
    router.replace('/autenticacao/cadastro');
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

  // Só faz sentido antes de confirmar o código; depois, o e-mail já está confirmado.
  const podeAlterarEmail =
    status === 'parado' || status === 'verificando' || status === 'reenviando';

  const tituloConfirmar =
    status === 'verificando'
      ? 'Confirmando…'
      : status === 'concluindo'
        ? 'Concluindo cadastro…'
        : status === 'perfil_pendente'
          ? 'Tentar novamente'
          : 'Confirmar código';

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
                onSubmitEditing={() => void comTrava(verificarCodigo)}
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

              {/* Alterar e-mail (só antes da confirmação) */}
              {podeAlterarEmail && (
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
              )}

            </View>

            {/* Botões inferiores */}
            <View style={styles.footer}>
              {status === 'cancelado' ? (
                <AppButton
                  title="Voltar ao cadastro"
                  onPress={() => router.replace('/autenticacao/cadastro')}
                />
              ) : (
                <>
                  <AppButton
                    title={tituloConfirmar}
                    onPress={
                      status === 'perfil_pendente'
                        ? () => void comTrava(concluirPerfil)
                        : () => void comTrava(verificarCodigo)
                    }
                    disabled={
                      status === 'perfil_pendente'
                        ? false
                        : !codigoCompleto(codigo) || ocupado
                    }
                  />

                  {status === 'perfil_pendente' ? (
                    <AppButton
                      title="Corrigir dados do cadastro"
                      variant="outline"
                      onPress={() => void comTrava(corrigirCadastro)}
                    />
                  ) : (
                    <AppButton
                      title={tituloReenviar}
                      variant="outline"
                      onPress={() => void comTrava(reenviarEmail)}
                      disabled={ocupado || segundosParaReenviar > 0}
                    />
                  )}
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
