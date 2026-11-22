import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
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

import { bloquearAcesso } from '@/modules/autenticacao/services/controleAcesso';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { AppButton } from '@/components/ui/AppButton';
import { AuthField } from '@/modules/autenticacao/components/AuthField';
import {
  MENSAGEM_SENHA_INVALIDA,
  validarSenha,
} from '@/modules/autenticacao/utils/validacoes';
import { alterarSenha, type IdentidadeSessao } from '@/modules/perfil/services/alterarSenha';
import { styles as estilosConfirmacao } from '@/modules/autenticacao/screens/confirmar-email/confirmar-email.styles';
import { codigoCompleto, limparCodigo, TAMANHO_CODIGO } from '@/modules/autenticacao/utils/codigoConfirmacao';
import { UI } from '@/styles/tokens';

import { styles } from './alterar-senha.styles';

type ErrosSenha = {
  atual?: string;
  nova?: string;
  confirmacao?: string;
};

export default function AlterarSenhaScreen() {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<ErrosSenha>({});
  const [enviando, setEnviando] = useState(false);
  const [sessaoDesafio, setSessaoDesafio] = useState<IdentidadeSessao>();
  const [codigo, setCodigo] = useState('');
  const envio = useRef<AbortController | null>(null);

  useEffect(() => () => envio.current?.abort(), []);


  function limparErro(campo: keyof ErrosSenha) {
    setErros((anterior) => ({ ...anterior, [campo]: undefined }));
  }

  function limparFormulario() {
    setSenhaAtual('');
    setNovaSenha('');
    setConfirmacao('');
    setSessaoDesafio(undefined);
    setCodigo('');
  }

  async function encerrarSessaoExpirada() {
    limparFormulario();
    bloquearAcesso();
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } finally {
      router.replace('/autenticacao/login');
    }
    Alert.alert('Sessão encerrada', 'Entre novamente para alterar a senha.');
  }

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/principal/perfil');
    }
  }

  function cancelar() {
    const controle = envio.current;
    if (!controle) {
      voltar();
      return;
    }
    controle.abort();
    envio.current = null;
    setEnviando(false);
    limparFormulario();
    setErros({});
    Alert.alert(
      'Espera cancelada',
      'Se a solicitação já chegou ao servidor, a senha pode ter sido alterada. Confira seu acesso antes de tentar novamente.',
    );
  }

  async function salvar() {
    if (envio.current) return;

    const proximosErros: ErrosSenha = {};

    if (!senhaAtual) {
      proximosErros.atual = 'Informe sua senha atual.';
    }
    if (!validarSenha(novaSenha)) {
      proximosErros.nova = MENSAGEM_SENHA_INVALIDA;
    } else if (novaSenha === senhaAtual) {
      proximosErros.nova = 'A nova senha deve ser diferente da atual.';
    }
    if (!confirmacao) {
      proximosErros.confirmacao = 'Confirme a nova senha.';
    } else if (confirmacao !== novaSenha) {
      proximosErros.confirmacao = 'As senhas não coincidem.';
    }

    setErros(proximosErros);
    if (Object.keys(proximosErros).length > 0) return;

    if (sessaoDesafio && !codigoCompleto(codigo)) {
      Alert.alert('Alteração de senha', `Informe o código de ${TAMANHO_CODIGO} dígitos enviado para o seu e-mail.`);
      return;
    }

    const controle = new AbortController();
    envio.current = controle;
    setEnviando(true);
    try {
      const resultado = await alterarSenha(
        senhaAtual,
        novaSenha,
        sessaoDesafio ? { sessao: sessaoDesafio, valor: codigo.trim() } : undefined,
        controle.signal,
      );
      if (controle.signal.aborted) return;

      switch (resultado.status) {
        case 'alterada':
          limparFormulario();
          Alert.alert('Senha alterada', 'Sua nova senha foi salva com sucesso.', [
            { text: 'OK', onPress: voltar },
          ]);
          break;
        case 'senha_atual_incorreta':
          setErros({ atual: 'A senha atual está incorreta.' });
          break;
        case 'nova_senha_rejeitada':
          setErros({ nova: 'Escolha uma senha forte e diferente da atual.' });
          break;
        case 'sessao_expirada':
          await encerrarSessaoExpirada();
          break;
        case 'codigo_enviado':
          setSessaoDesafio(resultado.sessao);
          setCodigo('');
          Alert.alert('Confirme sua identidade', 'Digite o código enviado para o seu e-mail.');
          break;
        case 'codigo_invalido':
          setSessaoDesafio(undefined);
          setCodigo('');
          Alert.alert('Código inválido ou expirado', 'Toque em salvar para solicitar um novo código.');
          break;
        case 'limite':
          Alert.alert('Alteração de senha', 'Aguarde alguns instantes e tente novamente.');
          break;
        case 'tempo_limite':
          Alert.alert(
            'Tempo de espera esgotado',
            'Não foi possível confirmar a alteração. Verifique sua conexão e tente entrar com a nova senha antes de repetir a troca.',
          );
          break;
        case 'conexao':
          Alert.alert(
            'Falha de conexão',
            'Não foi possível confirmar a alteração. Verifique a conexão antes de tentar novamente.',
          );
          break;
        case 'erro':
          Alert.alert('Alteração de senha', 'Não foi possível alterar a senha. Tente novamente.');
          break;
      }
    } catch {
      if (!controle.signal.aborted) {
        Alert.alert('Alteração de senha', 'Não foi possível alterar a senha. Tente novamente.');
      }
    } finally {
      if (envio.current === controle) envio.current = null;
      if (!controle.signal.aborted) setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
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
            <View style={styles.navigationHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar ao perfil"
                onPress={voltar}
                disabled={enviando}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.pressed,
                ]}
              >
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                  size={24}
                  tintColor={UI.navy}
                />
              </Pressable>
              <Image
                source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="Bem Próximo"
              />
            </View>

            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">Alterar senha</Text>
              <Text style={styles.subtitle}>
                Use uma senha forte que só você conheça.
              </Text>
            </View>

            <View style={styles.fields}>
              <AuthField
                kind="password"
                placeholder="Senha atual"
                passwordAutoComplete="current-password"
                value={senhaAtual}
                onChangeText={(valor) => {
                  setSenhaAtual(valor);
                  limparErro('atual');
                }}
                editable={!enviando}
                error={erros.atual}
              />
              <AuthField
                kind="password"
                placeholder="Nova senha"
                passwordAutoComplete="new-password"
                value={novaSenha}
                onChangeText={(valor) => {
                  setNovaSenha(valor);
                  limparErro('nova');
                }}
                editable={!enviando}
                error={erros.nova}
              />
              <AuthField
                kind="confirm-password"
                placeholder="Confirmar nova senha"
                passwordAutoComplete="new-password"
                value={confirmacao}
                onChangeText={(valor) => {
                  setConfirmacao(valor);
                  limparErro('confirmacao');
                }}
                editable={!enviando}
                error={erros.confirmacao}
              />
              {sessaoDesafio && (
                <View style={styles.confirmacaoCodigo}>
                  <Text style={styles.rotuloCodigo}>Confirme sua identidade</Text>
                  <TextInput
                    accessibilityLabel="Código de reautenticação"
                    accessibilityHint={`Digite o código de ${TAMANHO_CODIGO} dígitos enviado para o seu e-mail`}
                    placeholder={'0'.repeat(TAMANHO_CODIGO)}
                    placeholderTextColor={UI.border}
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="one-time-code"
                    returnKeyType="done"
                    value={codigo}
                    onChangeText={(valor) => setCodigo(limparCodigo(valor))}
                    onSubmitEditing={() => void salvar()}
                    editable={!enviando}
                    style={[estilosConfirmacao.codeInput, styles.codigo]}
                  />
                  <Text style={styles.ajudaCodigo}>
                    Digite os {TAMANHO_CODIGO} dígitos enviados para seu e-mail.
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Esqueci minha senha"
              disabled={enviando}
              onPress={() => router.push('/autenticacao/recuperar-senha')}
              style={styles.forgotPassword}
            >
              <Text style={styles.forgotPasswordText}>Esqueci minha senha</Text>
            </Pressable>

            <View style={styles.actions}>
              <AppButton
                title={enviando ? 'Salvando…' : 'Salvar nova senha'}
                onPress={salvar}
                disabled={enviando || (!!sessaoDesafio && !codigoCompleto(codigo))}
              />
              <AppButton title={enviando ? "Cancelar espera" : "Cancelar"} variant="outline" onPress={cancelar} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
