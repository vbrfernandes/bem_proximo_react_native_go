import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { validarEmail } from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';

import { AvisoPerfil } from '../../components/AvisoPerfil';
import { AlteracaoEmailError, solicitarAlteracaoEmail } from '../../services/alteracaoEmail';
import { styles as base } from '../alterar-senha/alterar-senha.styles';
import { styles } from './alterar-email.styles';

/**
 * RF03-T10 (#146) — Alterar e-mail.
 * A pessoa informa o novo e-mail; o Supabase Auth envia um código para o
 * e-mail atual e outro para o novo (#145). A confirmação fica na próxima tela.
 */
export default function AlterarEmailScreen() {
  const [emailAtual, setEmailAtual] = useState<string | null>(null);
  const [novoEmail, setNovoEmail] = useState('');
  const [erroCampo, setErroCampo] = useState<string | undefined>();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false);

  // O e-mail atual vem da sessão do Supabase Auth, a fonte do e-mail da conta.
  useEffect(() => {
    let ativo = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (ativo) setEmailAtual(data.user?.email ?? '');
    });
    return () => {
      ativo = false;
    };
  }, []);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/perfil');
  }

  async function enviar() {
    if (enviandoRef.current || emailAtual === null) return;

    const novo = novoEmail.trim();
    if (!validarEmail(novo)) {
      setErroCampo('Informe um e-mail válido.');
      return;
    }
    if (novo.toLowerCase() === emailAtual.toLowerCase()) {
      setErroCampo('O novo e-mail deve ser diferente do atual.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErroGeral(null);
    try {
      await solicitarAlteracaoEmail(emailAtual, novo);
      router.push({
        pathname: '/conta/confirmar-alteracao-email',
        params: { atual: emailAtual, novo },
      });
    } catch (e) {
      if (e instanceof AlteracaoEmailError) {
        if (['email_em_uso', 'email_invalido', 'mesmo_email'].includes(e.motivo)) {
          setErroCampo(e.message);
        } else {
          setErroGeral(e.message);
        }
      } else {
        setErroGeral('Não foi possível enviar os códigos. Tente de novo.');
      }
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={base.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={base.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={base.flex}
          contentContainerStyle={base.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={base.content}>
            <View style={base.navigationHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar ao perfil"
                onPress={voltar}
                disabled={enviando}
                hitSlop={8}
                style={({ pressed }) => [base.backButton, pressed && base.pressed]}
              >
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                  size={24}
                  tintColor={UI.navy}
                />
              </Pressable>
              <Image
                source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
                style={base.logo}
                resizeMode="contain"
                accessibilityLabel="Bem Próximo"
              />
            </View>

            <View style={base.header}>
              <Text style={base.title} accessibilityRole="header">
                Alterar e-mail
              </Text>
              <Text style={base.subtitle}>
                Vamos enviar um código para o seu e-mail atual e outro para o novo. A troca só
                acontece depois de você confirmar os dois.
              </Text>
            </View>

            <View style={styles.emailAtual}>
              <Text style={styles.emailAtualRotulo}>E-mail atual</Text>
              {emailAtual === null ? (
                <ActivityIndicator color={UI.teal} accessibilityLabel="Carregando e-mail atual" />
              ) : (
                <Text style={styles.emailAtualValor}>{emailAtual || 'Não encontrado'}</Text>
              )}
            </View>

            {erroGeral && (
              <View style={styles.aviso}>
                <AvisoPerfil tipo="erro" mensagem={erroGeral} />
              </View>
            )}

            <View style={base.fields}>
              <AuthField
                kind="email"
                placeholder="Novo e-mail"
                value={novoEmail}
                onChangeText={(valor) => {
                  setNovoEmail(valor);
                  setErroCampo(undefined);
                  setErroGeral(null);
                }}
                error={erroCampo}
              />
            </View>

            <View style={styles.semAcesso}>
              <SymbolView
                name={{ ios: 'info.circle', android: 'info', web: 'info' }}
                size={20}
                tintColor={UI.muted}
              />
              <Text style={styles.semAcessoTexto}>
                Não tem mais acesso ao e-mail atual? Por segurança, a troca precisa da confirmação
                nos dois e-mails. Fale com o suporte do Bem Próximo para recuperar sua conta.
              </Text>
            </View>

            <View style={base.actions}>
              <AppButton
                title={enviando ? 'Enviando códigos…' : 'Enviar códigos'}
                onPress={() => void enviar()}
                disabled={enviando || emailAtual === null}
              />
              <AppButton title="Cancelar" variant="outline" onPress={voltar} disabled={enviando} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
