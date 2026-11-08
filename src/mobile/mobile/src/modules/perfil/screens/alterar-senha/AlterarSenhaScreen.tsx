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
import {
  MENSAGEM_SENHA_INVALIDA,
  validarSenha,
} from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';

import { styles } from './alterar-senha.styles';

type ErrosSenha = {
  atual?: string;
  nova?: string;
  confirmacao?: string;
};

/**
 * Tela 37 — Alterar senha (RF03-T05).
 * A integração com Supabase Auth e a verificação da senha atual pertencem à #86.
 * Não persistir senhas nem exibir sucesso até a atualização real ser confirmada.
 */
export default function AlterarSenhaScreen() {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<ErrosSenha>({});

  function limparErro(campo: keyof ErrosSenha) {
    setErros((anterior) => ({ ...anterior, [campo]: undefined }));
  }

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/principal/perfil');
    }
  }

  function salvar() {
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

    // Não simular uma troca de senha: o serviço real será implementado na #86.
    Alert.alert(
      'Alteração de senha',
      'A tela está pronta. A alteração da senha pelo Supabase Auth será integrada na issue #86.',
    );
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
                error={erros.confirmacao}
              />
            </View>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Esqueci minha senha"
              onPress={() => router.push('/autenticacao/recuperar-senha')}
              style={styles.forgotPassword}
            >
              <Text style={styles.forgotPasswordText}>Esqueci minha senha</Text>
            </Pressable>

            <View style={styles.actions}>
              <AppButton title="Salvar nova senha" onPress={salvar} />
              <AppButton title="Cancelar" variant="outline" onPress={voltar} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
