
import { SymbolView } from 'expo-symbols';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Alert,
  BackHandler,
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
import { AuthField } from '@/modules/autenticacao/components/AuthField';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { styles as estilosCodigo } from '@/modules/autenticacao/screens/confirmar-email/confirmar-email.styles';
import {
  atingiuLimiteRecuperacao,
  criarRecuperacaoSenha,
  mensagemErroRecuperacao,
} from '@/modules/autenticacao/services/recuperarSenha';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import {
  codigoCompleto,
  ESPERA_REENVIO_SEGUNDOS,
  limparCodigo,
  TAMANHO_CODIGO,
} from '@/modules/autenticacao/utils/codigoConfirmacao';
import { MENSAGEM_SENHA_INVALIDA, validarEmail, validarSenha } from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';

import { styles } from './recuperar-senha.styles';

type Etapa = 'email' | 'codigo' | 'senha';
type Recuperacao = ReturnType<typeof criarRecuperacaoSenha>;

const apresentacao = {
  email: ['Recuperar senha', 'Informe o e-mail da sua conta para receber um código.'],
  codigo: ['Digite o código', 'Se houver uma conta com esse e-mail, você receberá um código de 6 dígitos para criar uma nova senha.'],
  senha: ['Crie uma nova senha', 'Use uma senha forte que só você conheça. Depois, entre com ela no app.'],
};

export default function RecuperarSenhaScreen() {
  const { sessao } = useSessao();
  const cliente = useRef<Recuperacao | null>(null);
  const operacao = useRef<Promise<void> | null>(null);
  const ativo = useRef(false);
  const [etapa, setEtapa] = useState<Etapa>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [reenviarEm, setReenviarEm] = useState(0);
  const [segundos, setSegundos] = useState(0);

  useEffect(() => {
    ativo.current = true;
    return () => {
      ativo.current = false;
      const auth = cliente.current;
      cliente.current = null;
      if (auth) {
        // Aguarda uma verificação em trânsito antes de descartar sua sessão.
        void Promise.resolve(operacao.current)
          .finally(() => auth.encerrar())
          .catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!reenviarEm) return;
    const intervalo = setInterval(() => {
      const restantes = Math.max(0, Math.ceil((reenviarEm - Date.now()) / 1000));
      setSegundos(restantes);
      if (!restantes) clearInterval(intervalo);
    }, 1000);
    return () => clearInterval(intervalo);
  }, [reenviarEm]);

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android' || etapa !== 'senha') return;
    const inscricao = BackHandler.addEventListener('hardwareBackPress', () => !!operacao.current);
    return () => inscricao.remove();
  }, [etapa]));

  function iniciarEsperaReenvio() {
    setSegundos(ESPERA_REENVIO_SEGUNDOS);
    setReenviarEm(Date.now() + ESPERA_REENVIO_SEGUNDOS * 1000);
  }

  function cancelar() {
    if (operacao.current) return;
    if (sessao) {
      if (router.canGoBack()) router.back();
      else router.replace('/principal');
      return;
    }
    router.dismissTo('/autenticacao/login');
  }

  async function executar(
    acao: (recuperacao: Recuperacao) => Promise<void>,
    mensagemPadrao: string,
    mensagemConexao?: string,
  ) {
    if (operacao.current) return;
    const auth = cliente.current ??= criarRecuperacaoSenha();
    setErro('');
    setEnviando(true);
    const pendente = acao(auth);
    operacao.current = pendente;
    try {
      await pendente;
    } catch (falha) {
      if (ativo.current) setErro(mensagemErroRecuperacao(falha, mensagemPadrao, mensagemConexao));
    } finally {
      operacao.current = null;
      if (ativo.current) setEnviando(false);
    }
  }

  function enviarCodigo() {
    const normalizado = email.trim().toLowerCase();
    if (!validarEmail(normalizado)) {
      setErro(normalizado ? 'Informe um e-mail válido.' : 'Informe o e-mail da sua conta.');
      return;
    }
    if (Date.now() < reenviarEm) return;

    void executar(async (auth) => {
      try {
        await auth.enviar(normalizado);
      } catch (falha) {
        if (ativo.current && atingiuLimiteRecuperacao(falha)) iniciarEsperaReenvio();
        throw falha;
      }
      if (!ativo.current) return;
      setEmail(normalizado);
      setCodigo('');
      iniciarEsperaReenvio();
      setEtapa('codigo');
    }, 'Não foi possível solicitar o código. Tente novamente.');
  }

  function confirmarCodigo() {
    if (!codigoCompleto(codigo)) {
      setErro(`Digite os ${TAMANHO_CODIGO} dígitos do código.`);
      return;
    }

    void executar(async (auth) => {
      const validado = await auth.verificar(email, codigo);
      if (!ativo.current) return;
      setCodigo('');
      if (!validado) {
        setErro('Código incorreto, expirado ou já utilizado. Confira o e-mail ou peça um novo código.');
        return;
      }
      setEtapa('senha');
    }, 'Não foi possível verificar o código. Tente novamente.');
  }

  function salvarSenha() {
    if (!validarSenha(senha)) {
      setErro(MENSAGEM_SENHA_INVALIDA);
      return;
    }
    if (senha !== confirmacao) {
      setErro('As senhas não coincidem.');
      return;
    }

    void executar(
      async (auth) => {
        const resultado = await auth.salvar(senha);
        if (resultado !== 'senha_rejeitada') {
          cliente.current = null;
          void auth.encerrar().catch(() => {});
        }
        if (resultado === 'salva' && sessao) {
          // A sessão local é removida pelo SDK antes da revogação no servidor.
          // O layout redireciona ao login mesmo se a tela já tiver saído.
          void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        }

        if (!ativo.current) return;
        if (resultado === 'senha_rejeitada') {
          setErro('Escolha uma senha forte e diferente da anterior.');
          return;
        }
        setSenha('');
        setConfirmacao('');
        if (resultado === 'sessao_expirada') {
          setEtapa('codigo');
          setErro('A sessão de recuperação expirou. Peça um novo código.');
          return;
        }

        if (!sessao) router.dismissTo('/autenticacao/login');
        Alert.alert('Senha redefinida', 'Entre com a sua nova senha.');
      },
      'Não foi possível confirmar a redefinição. Antes de repetir, tente entrar com a nova senha.',
      'A conexão falhou ou a solicitação demorou demais. Antes de repetir, tente entrar com a nova senha.',
    );
  }

  function usarOutroEmail() {
    if (operacao.current) return;
    setCodigo('');
    setSenha('');
    setConfirmacao('');
    setErro('');
    setEtapa('email');
    // Mantém o intervalo de reenvio, inclusive ao trocar o endereço.
    const auth = cliente.current;
    cliente.current = null;
    if (auth) void auth.encerrar().catch(() => {});
  }

  const requisitos = [
    { texto: 'Pelo menos 8 caracteres', cumprido: senha.length >= 8 },
    { texto: 'Letra maiúscula e minúscula', cumprido: /[A-Z]/.test(senha) && /[a-z]/.test(senha) },
    { texto: 'Pelo menos um número', cumprido: /\d/.test(senha) },
    { texto: 'As duas senhas iguais', cumprido: !!senha && senha === confirmacao },
  ];
  const [titulo, descricao] = apresentacao[etapa];

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <Stack.Screen options={{ gestureEnabled: etapa !== 'senha' || !enviando }} />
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
            <View style={[styles.navigationHeader, etapa === 'codigo' && styles.navigationHeaderCodigo]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={cancelar}
                disabled={enviando}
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

            {etapa !== 'codigo' && (
              <View style={styles.header}>
                <Text accessibilityRole="header" style={styles.title}>{titulo}</Text>
                <Text style={styles.subtitle}>{descricao}</Text>
              </View>
            )}

            {etapa === 'email' && (
              <View key="recuperacao-email" style={styles.fieldContainer}>
                <AuthField
                  kind="email"
                  value={email}
                  onChangeText={(valor) => { setEmail(valor); setErro(''); }}
                  editable={!enviando}
                  error={erro}
                />
              </View>
            )}

            {etapa === 'codigo' && (
              <View key="recuperacao-codigo" style={styles.codigoPrincipal}>
                <View style={estilosCodigo.iconCircle}>
                  <SymbolView name={{ ios: 'envelope', android: 'mail_outline', web: 'mail_outline' }} size={40} tintColor={UI.navy} />
                </View>
                <Text accessibilityRole="header" style={estilosCodigo.title}>{titulo}</Text>
                <Text style={estilosCodigo.description}>{descricao}{' '}
                  <Text style={estilosCodigo.emailText}>{email}</Text>
                </Text>
                <TextInput
                  accessibilityLabel={`Código de recuperação de ${TAMANHO_CODIGO} dígitos`}
                  placeholder={'0'.repeat(TAMANHO_CODIGO)}
                  placeholderTextColor={UI.border}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  value={codigo}
                  onChangeText={(valor) => { setCodigo(limparCodigo(valor)); setErro(''); }}
                  editable={!enviando}
                  style={estilosCodigo.codeInput}
                />
                <Text style={estilosCodigo.codeHint}>Use o código mais recente antes que ele expire. Confira também o spam.</Text>
                <Pressable accessibilityRole="button" onPress={usarOutroEmail} disabled={enviando} style={estilosCodigo.changeEmailButton}>
                  <Text style={estilosCodigo.changeEmailText}>Usar outro e-mail</Text>
                </Pressable>
              </View>
            )}

            {etapa === 'senha' && (
              <View key="recuperacao-senha" style={styles.fields}>
                <AuthField
                  kind="password"
                  placeholder="Nova senha"
                  passwordAutoComplete="new-password"
                  value={senha}
                  onChangeText={(valor) => { setSenha(valor); setErro(''); }}
                  editable={!enviando}
                />
                <AuthField
                  kind="confirm-password"
                  placeholder="Confirmar nova senha"
                  passwordAutoComplete="new-password"
                  value={confirmacao}
                  onChangeText={(valor) => { setConfirmacao(valor); setErro(''); }}
                  editable={!enviando}
                />
                <View style={styles.requisitos}>
                  {requisitos.map(({ texto, cumprido }) => (
                    <View key={texto} style={styles.requisito} accessible accessibilityLabel={texto + (cumprido ? ', atendido' : ', pendente')}>
                      <SymbolView name={cumprido
                        ? { ios: 'checkmark', android: 'check', web: 'check' }
                        : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }}
                        size={15} tintColor={cumprido ? '#176B38' : UI.muted} />
                      <Text style={[styles.requisitoTexto, cumprido && styles.requisitoCumprido]}>{texto}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {etapa !== 'email' && !!erro && (
              <Text accessibilityRole="alert" style={styles.error}>{erro}</Text>
            )}

            <View style={styles.footer}>
              {etapa === 'email' && (
                <AppButton
                  title={enviando ? 'Solicitando…' : segundos ? `Enviar código (${segundos}s)` : 'Enviar código'}
                  onPress={enviarCodigo}
                  disabled={enviando || segundos > 0}
                />
              )}
              {etapa === 'codigo' && (
                <>
                  <AppButton title={enviando ? 'Aguarde…' : 'Confirmar código'} onPress={confirmarCodigo} disabled={enviando || !codigoCompleto(codigo)} />
                  <AppButton
                    title={segundos ? `Reenviar código (${segundos}s)` : 'Reenviar código'}
                    onPress={enviarCodigo}
                    disabled={enviando || segundos > 0}
                    variant="outline"
                  />
                </>
              )}
              {etapa === 'senha' && (
                <AppButton title={enviando ? 'Salvando…' : 'Salvar nova senha'} onPress={salvarSenha} disabled={enviando} />
              )}
              {etapa !== 'codigo' && (
                <Pressable
                  accessibilityRole="button"
                  onPress={cancelar}
                  disabled={enviando}
                  style={({ pressed }) => [styles.returnButton, pressed && styles.pressed]}
                >
                  <Text style={styles.returnButtonText}>{sessao ? 'Cancelar' : 'Voltar ao login'}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
