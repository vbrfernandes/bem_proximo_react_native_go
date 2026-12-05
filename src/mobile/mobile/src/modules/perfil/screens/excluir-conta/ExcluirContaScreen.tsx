
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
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
import { bloquearAcesso } from '@/modules/autenticacao/services/controleAcesso';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { confirmarSenhaExclusao } from '@/modules/perfil/services/confirmacaoExclusao';
import {
  excluirContaHttp,
  ExclusaoContaHttpError,
} from '@/modules/perfil/services/exclusaoContaHttp';
import { UI } from '@/styles/tokens';

import { styles } from './excluir-conta.styles';



const EXCLUSAO_REAL_HABILITADA =
  process.env.EXPO_PUBLIC_ACCOUNT_DELETION_ENABLED === 'true';


export default function ExcluirContaScreen() {

  const [senha, setSenha] = useState('');
  const [confirmado, setConfirmado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erroSenha, setErroSenha] = useState<string | undefined>();
  const [verificando, setVerificando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);



  const podeConfirmar =
    EXCLUSAO_REAL_HABILITADA &&
    senha.trim().length > 0 &&
    confirmado &&
    !verificando &&
    !excluindo;


  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/principal/perfil');
    }
  }




  async function concluirExclusao(token: string) {
    if (excluindo || !EXCLUSAO_REAL_HABILITADA) return;

    setExcluindo(true);
    setAviso(null);

    try {
      // Somente a API Go pode concluir a exclusão.
      await excluirContaHttp(token);
    } catch (erro) {
      if (erro instanceof ExclusaoContaHttpError) {
        setAviso(erro.message);
      } else {
        setAviso('Não foi possível concluir a exclusão.');
      }

      setExcluindo(false);
      return;
    }

    // A partir daqui, a API confirmou HTTP 204.
    // Mesmo que o logout falhe, o usuário não
    // deve continuar acessando as telas privadas.
    bloquearAcesso();

    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // O acesso já foi bloqueado localmente.
    } finally {
      setExcluindo(false);
      router.replace('/autenticacao/login');
    }
  }

  async function solicitarExclusao() {
    if (!EXCLUSAO_REAL_HABILITADA || !podeConfirmar) {
      return;
    }
    setVerificando(true);
    setErroSenha(undefined);
    setAviso(null);

    try {
      const resultado = await confirmarSenhaExclusao(senha);

      if (resultado.status === 'senha_incorreta') {
        setErroSenha(
          'Senha incorreta. Verifique e tente novamente.',
        );
        return;
      }

      if (resultado.status === 'sessao_invalida') {
        setAviso(
          'Sua sessão não pôde ser confirmada. Entre novamente.',
        );
        return;
      }

      if (resultado.status === 'reautenticacao_nao_comprovada') {
        setAviso(
          'A senha foi validada, mas o Supabase não comprovou ' +
          'uma autenticação recente. Nenhuma exclusão foi realizada.',
        );
        return;
      }


      if (resultado.status !== 'confirmada') {
        setAviso(
          'Não foi possível verificar sua senha. Tente novamente.',
        );
        return;
      }



      // Confirmação final antes de uma ação destrutiva.
      Alert.alert(
        'Excluir conta permanentemente?',
        'Esta ação não pode ser desfeita. Deseja continuar?',
        [
          {
            text: 'Cancelar',
            style: 'cancel',
          },
          {
            text: 'Excluir minha conta',
            style: 'destructive',
            onPress: () => {
              void concluirExclusao(resultado.token);
            },
          },
        ],
      );
    } catch {
      setAviso('Não foi possível confirmar sua identidade.');
    } finally {
      setSenha('');
      setVerificando(false);
    }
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
            {/* Cabeçalho e navegação */}
            <View style={styles.navigationHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar ao perfil"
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
                source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="Bem Próximo"
              />
            </View>

            {/* Aviso principal */}
            <View style={styles.header}>
              <View style={styles.warningCircle}>
                <SymbolView
                  name={{
                    ios: 'exclamationmark.triangle',
                    android: 'warning',
                    web: 'warning',
                  }}
                  size={43}
                  tintColor={UI.error}
                />
              </View>

              <Text style={styles.title} accessibilityRole="header">
                Excluir conta
              </Text>

              <Text style={styles.subtitle}>
                {EXCLUSAO_REAL_HABILITADA
                  ? 'Esta ação não pode ser desfeita. Suas publicações ativas deixarão de aparecer e você perderá o acesso ao histórico.'
                  : 'A exclusão de conta não está habilitada neste ambiente.'}
              </Text>
            </View>

            {/* Confirmação de identidade */}
            {EXCLUSAO_REAL_HABILITADA && (
              <View style={styles.form}>
                <AuthField
                  kind="password"
                  placeholder="Digite sua senha para confirmar"
                  passwordAutoComplete="current-password"
                  value={senha}
                  error={erroSenha}
                  editable={!verificando && !excluindo}
                  onChangeText={(valor) => {
                    setSenha(valor);
                    setErroSenha(undefined);
                    setAviso(null);
                  }}
                />

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel="Entendo que esta ação é permanente"
                  accessibilityState={{
                    checked: confirmado,
                    disabled: verificando || excluindo,
                  }}
                  disabled={verificando || excluindo}
                  onPress={() => {
                    setConfirmado((atual) => !atual);
                    setAviso(null);
                  }}
                  style={styles.checkboxRow}
                >
                  <View
                    style={[
                      styles.checkbox,
                      confirmado && styles.checkboxChecked,
                    ]}
                  >
                    {confirmado && (
                      <Text style={styles.checkboxMark}>✓</Text>
                    )}
                  </View>

                  <Text style={styles.checkboxLabel}>
                    Entendo que esta ação é permanente
                  </Text>
                </Pressable>

                {aviso && (
                  <Text
                    style={styles.infoText}
                    accessibilityRole="alert"
                  >
                    {aviso}
                  </Text>
                )}
              </View>
            )}

            {/* Ações */}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Excluir minha conta"
                accessibilityState={{
                  disabled: !podeConfirmar,
                }}
                disabled={!podeConfirmar}
                onPress={solicitarExclusao}
                style={({ pressed }) => [
                  styles.deleteButton,
                  !podeConfirmar && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >

                <Text style={styles.deleteButtonText}>
                  {excluindo
                    ? 'Excluindo conta...'
                    : verificando
                      ? 'Verificando senha...'
                      : 'Excluir minha conta'}
                </Text>

              </Pressable>

              <AppButton
                title="Manter minha conta"
                variant="outline"
                onPress={voltar}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
