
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

import { useEnvioCadastro } from '@/modules/autenticacao/hooks/useEnvioCadastro';
import { camposParaFormulario } from '@/modules/autenticacao/services/cadastro';
import {
  CAMPOS_ENDERECO,
  ENDERECO_VAZIO,
} from '@/modules/autenticacao/utils/enderecoCampos';
import {
  EnderecoFormulario,
  formatarCNPJ,
  formatarTelefone,
  LIMITES,
  MENSAGEM_SENHA_INVALIDA,
  validarCNPJ,
  validarEmail,
  validarEnderecoFormulario,
  validarNomeCompleto,
  validarSenha,
  validarTelefone,
  validarTexto,
} from '@/modules/autenticacao/utils/validacoes';
import { useBuscaCep } from '@/modules/enderecos/hooks/useBuscaCep';
import { formatarCEP } from '@/modules/enderecos/utils/endereco';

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

// Campos de erro vindos da API, na tela de organização (docs/15, seção 7).
const MAPA_CAMPOS_ORGANIZACAO: Record<string, string> = {
  razao_social: 'organizacao',
  nome_fantasia: 'nomeFantasia',
  cnpj: 'cnpj',
  'instituicao.tipo_instituicao': 'tipo',
  'instituicao.nome_responsavel': 'responsavel',
  email: 'email',
  telefone: 'telefone',
  endereco: 'localizacao',
};

// Classificação enviada ao contrato para cada tipo escolhido na interface (docs/15, seção 4).
const TIPO_INSTITUICAO = {
  empresa: 'EMPRESARIAL',
  ong: 'ONG',
  'instituicao-religiosa': 'RELIGIOSA',
} as const;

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

  // Uma tentativa de cadastro por vez, com tempo limite (#229).
  const { enviando, enviar } = useEnvioCadastro();

  const [endereco, setEndereco] = useState<EnderecoFormulario>(ENDERECO_VAZIO);
  const [rascunhoEndereco, setRascunhoEndereco] =
    useState<EnderecoFormulario>(ENDERECO_VAZIO);
  // Ao terminar de digitar o CEP, preenche rua, bairro, cidade e UF (#227).
  const buscaCep = useBuscaCep((dadosCep) =>
    setRascunhoEndereco((anterior) => ({ ...anterior, ...dadosCep })),
  );

  const [modal, setModal] = useState<
    'tipo' | 'localizacao' | null
  >(null);

  const [erroModal, setErroModal] = useState('');

  const nomeTipo =
    TIPOS_ORGANIZACAO.find((item) => item.id === tipo)?.nome ??
    'Selecione';

  const localizacao =
    endereco.cidade && endereco.bairro
      ? `${endereco.cidade} / ${endereco.bairro}`
      : 'Selecione';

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
    setRascunhoEndereco(endereco);
    buscaCep.limpar();
    setErroModal('');
    setModal('localizacao');
  }

  function confirmarLocalizacao() {
    const mensagem = validarEnderecoFormulario(rascunhoEndereco);

    if (mensagem) {
      setErroModal(mensagem);
      return;
    }

    setEndereco({
      cep: rascunhoEndereco.cep.trim(),
      logradouro: rascunhoEndereco.logradouro.trim(),
      numero: rascunhoEndereco.numero.trim(),
      complemento: rascunhoEndereco.complemento.trim(),
      bairro: rascunhoEndereco.bairro.trim(),
      cidade: rascunhoEndereco.cidade.trim(),
      estado: rascunhoEndereco.estado.trim().toUpperCase(),
    });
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

  async function criarConta() {
    if (enviando) {
      return;
    }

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

    const erroEndereco = validarEnderecoFormulario(endereco);
    if (erroEndereco) {
      novosErros.localizacao = erroEndereco;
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

    if (!tipo) {
      return;
    }

    const resultado = await enviar({
      tipo: 'CNPJ',
      email: dados.email.trim(),
      senha: dados.senha,
      telefone: dados.telefone,
      razaoSocial: dados.organizacao,
      nomeFantasia: dados.nomeFantasia,
      cnpj: dados.cnpj,
      tipoInstituicao: TIPO_INSTITUICAO[tipo],
      nomeResponsavel: dados.responsavel,
      endereco,
    });

    // null: já havia uma tentativa em andamento (toque repetido).
    if (!resultado) {
      return;
    }

    if (resultado.status === 'concluido') {
      Alert.alert('Conta criada', 'Seu cadastro foi concluído.');
      router.replace('/principal');
      return;
    }

    if (resultado.status === 'confirmacao_pendente') {
      router.push({
        pathname: '/autenticacao/confirmar-email',
        params: { email: resultado.email },
      });
      return;
    }

    if (resultado.campos) {
      setErros((anterior) => ({
        ...anterior,
        ...(camposParaFormulario(resultado.campos, MAPA_CAMPOS_ORGANIZACAO) as Erros),
      }));
    }
    Alert.alert('Não foi possível criar a conta', resultado.mensagem);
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
                  disabled={enviando}
                  accessibilityRole="button"
                  accessibilityLabel="Voltar"
                  accessibilityState={{ disabled: enviando }}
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
                <View style={styles.termsRow}>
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
                    hitSlop={12}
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
                  </Pressable>

                  <Text style={styles.termsText}>
                    Aceito os{' '}
                    <Text
                      style={styles.termsBold}
                      accessibilityRole="link"
                      onPress={() => router.push('/documentos/termos')}
                    >
                      termos de uso
                    </Text>{' '}
                    e a{' '}
                    <Text
                      style={styles.termsBold}
                      accessibilityRole="link"
                      onPress={() => router.push('/documentos/privacidade')}
                    >
                      política de privacidade
                    </Text>
                  </Text>
                </View>

                {erros.termos && (
                  <Text style={styles.errorText}>
                    {erros.termos}
                  </Text>
                )}
              </View>

              {/* Ações */}
              <View style={styles.footer}>
                <AppButton
                  title={enviando ? 'Criando conta…' : 'Criar conta'}
                  onPress={criarConta}
                  disabled={enviando}
                />

                <AppButton
                  title="Já tenho conta"
                  variant="outline"
                  disabled={enviando}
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
                    Endereço
                  </Text>

                  <Text style={styles.modalDescription}>
                    Informe o endereço da organização.
                  </Text>

                  <ScrollView
                    style={{ maxHeight: 360 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    {CAMPOS_ENDERECO.map((campo) => (
                      <TextInput
                        key={campo.chave}
                        style={styles.modalInput}
                        placeholder={campo.rotulo}
                        placeholderTextColor={UI.muted}
                        accessibilityLabel={campo.rotulo}
                        autoCapitalize={campo.capitalizacao}
                        keyboardType={campo.teclado}
                        maxLength={campo.maximo}
                        value={rascunhoEndereco[campo.chave]}
                        onChangeText={(valor) => {
                          const valorTratado =
                            campo.chave === 'cep' ? formatarCEP(valor) : valor;

                          setRascunhoEndereco((anterior) => ({
                            ...anterior,
                            [campo.chave]: valorTratado,
                          }));

                          if (campo.chave === 'cep') {
                            buscaCep.aoDigitarCep(valorTratado, rascunhoEndereco.cep);
                          } else {
                            buscaCep.aoEditarCampo(campo.chave);
                          }

                          setErroModal('');
                        }}
                      />
                    ))}
                  </ScrollView>

                  {buscaCep.mensagem ? (
                    <Text
                      accessibilityLiveRegion="polite"
                      style={buscaCep.erro ? styles.errorText : styles.modalDescription}
                    >
                      {buscaCep.mensagem}
                    </Text>
                  ) : null}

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
