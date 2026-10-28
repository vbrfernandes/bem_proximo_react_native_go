
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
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

import {
  ehTipoOrganizacao,
  TIPOS_ORGANIZACAO,
  type TipoOrganizacao,
} from '@/modules/autenticacao/utils/organizacao';

import {
  formatarCNPJ,
  formatarTelefone,
  LIMITES,
  MENSAGEM_SENHA_INVALIDA,
  validarCNPJ,
  validarEmail,
  validarNomeCompleto,
  validarSenha,
  validarTelefone,
  validarTexto,
} from '@/modules/autenticacao/utils/validacoes';

import { UI } from '@/styles/tokens';

import { styles } from './cadastro-organizacao.styles';

const INICIAL = {
  organizacao: '',
  nomeFantasia: '',
  cnpj: '',
  responsavel: '',
  email: '',
  telefone: '',
  senha: '',
  confirmacao: '',
};

type Campo = keyof typeof INICIAL;

type Erros = Partial<
  Record<Campo | 'tipo' | 'localizacao' | 'termos', string>
>;

export default function CadastroOrganizacaoScreen() {
  const parametros = useLocalSearchParams<{ tipo?: string }>();

  const [tipo, setTipo] = useState<TipoOrganizacao | null>(
    ehTipoOrganizacao(parametros.tipo)
      ? parametros.tipo
      : null,
  );

  const [dados, setDados] = useState(INICIAL);
  const [erros, setErros] = useState<Erros>({});
  const [aceitouTermos, setAceitouTermos] = useState(false);

  const [cidade, setCidade] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidadeRascunho, setCidadeRascunho] = useState('');
  const [bairroRascunho, setBairroRascunho] = useState('');

  const [modal, setModal] = useState<
    'tipo' | 'localizacao' | null
  >(null);

  const [erroModal, setErroModal] = useState('');

  const nomeTipo =
    TIPOS_ORGANIZACAO.find((item) => item.id === tipo)?.nome ??
    'Selecione';

  const localizacao =
    cidade && bairro ? `${cidade} / ${bairro}` : 'Selecione';

  function atualizarCampo(campo: Campo, valor: string) {
    setDados((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));

    setErros((anterior) => ({
      ...anterior,
      [campo]: undefined,
    }));
  }

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/autenticacao/cadastro');
    }
  }

  function abrirLocalizacao() {
    setCidadeRascunho(cidade);
    setBairroRascunho(bairro);
    setErroModal('');
    setModal('localizacao');
  }

  function confirmarLocalizacao() {
    if (!cidadeRascunho.trim() || !bairroRascunho.trim()) {
      setErroModal('Informe a cidade e o bairro.');
      return;
    }

    setCidade(cidadeRascunho.trim());
    setBairro(bairroRascunho.trim());
    setErros((anterior) => ({
      ...anterior,
      localizacao: undefined,
    }));
    setModal(null);
  }

  function selecionarTipo(valor: TipoOrganizacao) {
    setTipo(valor);
    setErros((anterior) => ({
      ...anterior,
      tipo: undefined,
    }));
    setModal(null);
  }

  function criarConta() {
    const novosErros: Erros = {};

    if (
      dados.organizacao.trim().length < 2 ||
      !validarTexto(dados.organizacao, LIMITES.razaoSocial)
    ) {
      novosErros.organizacao =
        'Informe a razão social da organização, com até 200 caracteres.';
    }

    if (!validarTexto(dados.nomeFantasia, LIMITES.nomeFantasia)) {
      novosErros.nomeFantasia =
        'Informe o nome fantasia, com até 200 caracteres.';
    }

    if (!validarCNPJ(dados.cnpj)) {
      novosErros.cnpj = 'Informe um CNPJ válido.';
    }

    if (!tipo) {
      novosErros.tipo = 'Selecione o tipo de organização.';
    }

    if (!validarNomeCompleto(dados.responsavel)) {
      novosErros.responsavel =
        'Informe o nome completo do responsável.';
    }

    if (!validarEmail(dados.email)) {
      novosErros.email = 'Informe um e-mail válido.';
    }

    // Telefone é opcional no contrato; só valida quando preenchido.
    if (
      dados.telefone.trim() !== '' &&
      !validarTelefone(dados.telefone)
    ) {
      novosErros.telefone =
        'Informe um telefone válido com DDD.';
    }

    if (!validarSenha(dados.senha)) {
      novosErros.senha = MENSAGEM_SENHA_INVALIDA;
    }

    if (
      !dados.confirmacao ||
      dados.confirmacao !== dados.senha
    ) {
      novosErros.confirmacao = 'As senhas não coincidem.';
    }

    if (!cidade.trim() || !bairro.trim()) {
      novosErros.localizacao =
        'Informe a cidade e o bairro.';
    }

    if (!aceitouTermos) {
      novosErros.termos =
        'É necessário aceitar os termos para continuar.';
    }

    setErros(novosErros);

    if (Object.keys(novosErros).length > 0) {
      Alert.alert(
        'Verifique os dados',
        'Corrija os campos destacados antes de continuar.',
      );
      return;
    }

    // Integração com o serviço de autenticação será posterior.
    // Nenhum dado é enviado ou persistido neste momento.
    Alert.alert(
      'Formulário validado',
      'Os dados da organização foram validados. O cadastro real será integrado em uma próxima etapa.',
    );
  }

  return (
    <>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              {/* Cabeçalho */}
              <View style={styles.navigationHeader}>
                <Pressable
                  onPress={voltar}
                  accessibilityRole="button"
                  accessibilityLabel="Voltar"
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
                  Criar conta da{'\n'}organização
                </Text>

                <Text style={styles.subtitle}>
                  Cadastre sua ONG, instituição ou empresa para
                  publicar necessidades, ofertas e campanhas.
                </Text>
              </View>

              {/* Formulário */}
              <View style={styles.formCard}>
                <AuthField
                  kind="organization-name"
                  value={dados.organizacao}
                  onChangeText={(valor) =>
                    atualizarCampo('organizacao', valor)
                  }
                  error={erros.organizacao}
                />

                <AuthField
                  kind="fantasy-name"
                  value={dados.nomeFantasia}
                  onChangeText={(valor) =>
                    atualizarCampo('nomeFantasia', valor)
                  }
                  error={erros.nomeFantasia}
                />

                <AuthField
                  kind="cnpj"
                  value={dados.cnpj}
                  onChangeText={(valor) =>
                    atualizarCampo('cnpj', formatarCNPJ(valor))
                  }
                  error={erros.cnpj}
                />

                {/* Tipo da organização */}
                <View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Selecionar tipo de organização"
                    onPress={() => setModal('tipo')}
                    style={({ pressed }) => [
                      styles.selectField,
                      erros.tipo && styles.selectError,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: 'tag',
                        android: 'sell',
                        web: 'sell',
                      }}
                      size={24}
                      tintColor={UI.muted}
                    />

                    <View style={styles.selectContent}>
                      <Text style={styles.selectLabel}>
                        Tipo de organização
                      </Text>
                      <Text style={styles.selectValue}>
                        {nomeTipo}
                      </Text>
                    </View>

                    <SymbolView
                      name={{
                        ios: 'chevron.down',
                        android: 'keyboard_arrow_down',
                        web: 'keyboard_arrow_down',
                      }}
                      size={22}
                      tintColor={UI.muted}
                    />
                  </Pressable>

                  {erros.tipo && (
                    <Text style={styles.errorText}>
                      {erros.tipo}
                    </Text>
                  )}
                </View>

                <AuthField
                  kind="responsible-name"
                  value={dados.responsavel}
                  onChangeText={(valor) =>
                    atualizarCampo('responsavel', valor)
                  }
                  error={erros.responsavel}
                />

                <AuthField
                  kind="email"
                  value={dados.email}
                  onChangeText={(valor) =>
                    atualizarCampo('email', valor)
                  }
                  error={erros.email}
                />

                <AuthField
                  kind="phone"
                  value={dados.telefone}
                  onChangeText={(valor) =>
                    atualizarCampo(
                      'telefone',
                      formatarTelefone(valor),
                    )
                  }
                  error={erros.telefone}
                />

                <AuthField
                  kind="password"
                  passwordAutoComplete="new-password"
                  value={dados.senha}
                  onChangeText={(valor) =>
                    atualizarCampo('senha', valor)
                  }
                  error={erros.senha}
                />

                <AuthField
                  kind="confirm-password"
                  passwordAutoComplete="new-password"
                  value={dados.confirmacao}
                  onChangeText={(valor) =>
                    atualizarCampo('confirmacao', valor)
                  }
                  error={erros.confirmacao}
                />

                {/* Cidade / Bairro */}
                <View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Selecionar cidade e bairro"
                    onPress={abrirLocalizacao}
                    style={({ pressed }) => [
                      styles.selectField,
                      erros.localizacao && styles.selectError,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: 'mappin.circle',
                        android: 'location_on',
                        web: 'location_on',
                      }}
                      size={24}
                      tintColor={UI.muted}
                    />

                    <View style={styles.selectContent}>
                      <Text style={styles.selectLabel}>
                        Cidade / Bairro
                      </Text>
                      <Text style={styles.selectValue}>
                        {localizacao}
                      </Text>
                    </View>

                    <SymbolView
                      name={{
                        ios: 'chevron.down',
                        android: 'keyboard_arrow_down',
                        web: 'keyboard_arrow_down',
                      }}
                      size={22}
                      tintColor={UI.muted}
                    />
                  </Pressable>

                  {erros.localizacao && (
                    <Text style={styles.errorText}>
                      {erros.localizacao}
                    </Text>
                  )}
                </View>
              </View>

              {/* Termos */}
              <View>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel="Aceitar os termos de uso e política de privacidade"
                  accessibilityState={{
                    checked: aceitouTermos,
                  }}
                  onPress={() => {
                    setAceitouTermos((anterior) => !anterior);
                    setErros((anterior) => ({
                      ...anterior,
                      termos: undefined,
                    }));
                  }}
                  style={styles.termsRow}
                >
                  <View
                    style={[
                      styles.checkbox,
                      aceitouTermos && styles.checkboxChecked,
                    ]}
                  >
                    {aceitouTermos && (
                      <Text style={styles.checkmark}>
                        ✓
                      </Text>
                    )}
                  </View>

                  <Text style={styles.termsText}>
                    Aceito os{' '}
                    <Text style={styles.termsBold}>
                      termos de uso
                    </Text>{' '}
                    e a{' '}
                    <Text style={styles.termsBold}>
                      política de privacidade
                    </Text>
                  </Text>
                </Pressable>

                {erros.termos && (
                  <Text style={styles.errorText}>
                    {erros.termos}
                  </Text>
                )}
              </View>

              {/* Ações */}
              <View style={styles.footer}>
                <AppButton
                  title="Criar conta"
                  onPress={criarConta}
                />

                <AppButton
                  title="Já tenho conta"
                  variant="outline"
                  onPress={() =>
                    router.push('/autenticacao/login')
                  }
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Janelas de seleção */}
      <Modal
        visible={modal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setModal(null)}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              {modal === 'tipo' ? (
                <>
                  <Text style={styles.modalTitle}>
                    Tipo de organização
                  </Text>

                  <Text style={styles.modalDescription}>
                    Selecione o tipo de conta que deseja criar.
                  </Text>

                  {TIPOS_ORGANIZACAO.map((opcao) => (
                    <Pressable
                      key={opcao.id}
                      accessibilityRole="button"
                      accessibilityLabel={opcao.nome}
                      onPress={() => selecionarTipo(opcao.id)}
                      style={({ pressed }) => [
                        styles.typeOption,
                        tipo === opcao.id &&
                          styles.typeOptionSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.typeOptionText}>
                        {opcao.nome}
                      </Text>
                    </Pressable>
                  ))}
                </>
              ) : (
                <>
                  <Text style={styles.modalTitle}>
                    Cidade e bairro
                  </Text>

                  <Text style={styles.modalDescription}>
                    Informe a localização da organização.
                  </Text>

                  <TextInput
                    style={styles.modalInput}
                    placeholder="Cidade"
                    placeholderTextColor={UI.muted}
                    accessibilityLabel="Cidade"
                    autoCapitalize="words"
                    maxLength={100}
                    value={cidadeRascunho}
                    onChangeText={(valor) => {
                      setCidadeRascunho(valor);
                      setErroModal('');
                    }}
                  />

                  <TextInput
                    style={styles.modalInput}
                    placeholder="Bairro"
                    placeholderTextColor={UI.muted}
                    accessibilityLabel="Bairro"
                    autoCapitalize="words"
                    maxLength={100}
                    value={bairroRascunho}
                    onChangeText={(valor) => {
                      setBairroRascunho(valor);
                      setErroModal('');
                    }}
                  />

                  {erroModal ? (
                    <Text style={styles.errorText}>
                      {erroModal}
                    </Text>
                  ) : null}

                  <AppButton
                    title="Confirmar localização"
                    onPress={confirmarLocalizacao}
                  />
                </>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancelar"
                onPress={() => setModal(null)}
                style={styles.modalCancel}
              >
                <Text style={styles.modalCancelText}>
                  Cancelar
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
