/**
 * RF03-T02 — Tela de perfil e edição (#84).
 *
 * Os dados vêm de `modules/perfil/services/perfil.ts`, que por enquanto usa
 * os mocks da BASE-T04. A integração com a API Go fica para a RF03-T03.
 */

import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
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
import { UI } from '@/styles/tokens';
import type { PerfilUsuario } from '@/types/api';

import { AvisoPerfil } from '../../components/AvisoPerfil';
import { ConfirmarDescarteModal } from '../../components/ConfirmarDescarteModal';
import { PerfilEdicao } from '../../components/PerfilEdicao';
import { PerfilVisualizacao } from '../../components/PerfilVisualizacao';
import {
  atualizarPerfil,
  obterPerfil,
  PerfilServiceError,
  simulacao,
  type PerfilMock,
} from '../../services/perfil';
import {
  criarFormulario,
  montarAtualizacao,
  validarFormulario,
  type CampoFormulario,
  type ErrosFormulario,
  type FormularioPerfil,
} from '../../utils/perfil';
import { styles } from './perfil.styles';

type Modo = 'visualizacao' | 'edicao';
type Mensagem = { tipo: 'sucesso' | 'erro'; texto: string } | null;

export default function PerfilScreen() {
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const [modo, setModo] = useState<Modo>('visualizacao');
  const [formulario, setFormulario] = useState<FormularioPerfil | null>(null);
  const [erros, setErros] = useState<ErrosFormulario>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);

  const scrollRef = useRef<ScrollView>(null);

  const alterado = !!perfil && !!formulario && montarAtualizacao(perfil, formulario) !== null;

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento(null);
    try {
      setPerfil(await obterPerfil());
    } catch (e) {
      setErroCarregamento(
        e instanceof PerfilServiceError ? e.message : 'Erro inesperado ao carregar o perfil.',
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // A mensagem de sucesso some sozinha.
  useEffect(() => {
    if (mensagem?.tipo !== 'sucesso') return;
    const timer = setTimeout(() => setMensagem(null), 4000);
    return () => clearTimeout(timer);
  }, [mensagem]);

  function rolarParaTopo() {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  function iniciarEdicao() {
    if (!perfil) return;
    setFormulario(criarFormulario(perfil));
    setErros({});
    setMensagem(null);
    setModo('edicao');
    rolarParaTopo();
  }

  function sairDaEdicao() {
    setModo('visualizacao');
    setFormulario(null);
    setErros({});
    setConfirmarDescarte(false);
    rolarParaTopo();
  }

  const pedirCancelamento = useCallback(() => {
    if (salvando) return;
    if (alterado) setConfirmarDescarte(true);
    else sairDaEdicao();
  }, [alterado, salvando]);

  // Botão "voltar" do Android durante a edição funciona como Cancelar.
  useEffect(() => {
    if (modo !== 'edicao') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      pedirCancelamento();
      return true;
    });
    return () => sub.remove();
  }, [modo, pedirCancelamento]);

  function voltar() {
    if (modo === 'edicao') {
      pedirCancelamento();
    } else if (router.canGoBack()) {
      router.back();
    }
  }

  function alterarCampo(campo: CampoFormulario, valor: string) {
    setFormulario((atual) => (atual ? { ...atual, [campo]: valor } : atual));
    setErros((anterior) => ({ ...anterior, [campo]: undefined }));
  }

  async function salvar() {
    if (!perfil || !formulario) return;

    const errosValidacao = validarFormulario(perfil, formulario);
    if (Object.keys(errosValidacao).length > 0) {
      setErros(errosValidacao);
      setMensagem({ tipo: 'erro', texto: 'Corrija os campos destacados antes de salvar.' });
      rolarParaTopo();
      return;
    }

    const atualizacao = montarAtualizacao(perfil, formulario);
    if (!atualizacao) return;

    setSalvando(true);
    setMensagem(null);
    try {
      const atualizado = await atualizarPerfil(atualizacao);
      setPerfil(atualizado);
      sairDaEdicao();
      setMensagem({ tipo: 'sucesso', texto: 'Perfil atualizado com sucesso.' });
    } catch (e) {
      if (e instanceof PerfilServiceError && e.apiError.error.fields) {
        setErros(e.apiError.error.fields as ErrosFormulario);
      }
      setMensagem({
        tipo: 'erro',
        texto: e instanceof PerfilServiceError ? e.message : 'Erro inesperado ao salvar.',
      });
      rolarParaTopo();
    } finally {
      setSalvando(false);
    }
  }

  /** Recarrega do zero, descartando a edição em andamento. */
  function recarregar() {
    sairDaEdicao();
    setMensagem(null);
    void carregar();
  }

  function trocarMock(perfilMock: PerfilMock) {
    simulacao.perfil = perfilMock;
    recarregar();
  }

  const mostrarVoltar = modo === 'edicao' || router.canGoBack();

  return (
    <>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              {/* Cabeçalho */}
              <View style={styles.navigationHeader}>
                {mostrarVoltar && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Voltar"
                    onPress={voltar}
                    style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
                  >
                    <SymbolView
                      name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                      size={24}
                      tintColor={UI.navy}
                    />
                  </Pressable>
                )}

                <Image
                  source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                  accessibilityLabel="Bem Próximo"
                />
              </View>

              <View style={styles.header}>
                <Text style={styles.title} accessibilityRole="header">
                  {modo === 'edicao' ? 'Editar perfil' : 'Meu perfil'}
                </Text>
                <Text style={styles.subtitle}>
                  {modo === 'edicao'
                    ? 'Atualize seus dados de contato e identificação.'
                    : 'Acompanhe e mantenha seus dados atualizados.'}
                </Text>
              </View>

              {mensagem && (
                <View style={styles.feedback}>
                  <AvisoPerfil
                    tipo={mensagem.tipo}
                    mensagem={mensagem.texto}
                    onFechar={() => setMensagem(null)}
                  />
                </View>
              )}

              {carregando ? (
                <View style={styles.state} accessibilityLiveRegion="polite">
                  <ActivityIndicator size="large" color={UI.teal} />
                  <Text style={styles.stateText}>Carregando perfil…</Text>
                </View>
              ) : erroCarregamento ? (
                <View style={styles.state}>
                  <AvisoPerfil tipo="erro" mensagem={erroCarregamento} />
                  <View style={styles.stateAction}>
                    <AppButton title="Tentar novamente" onPress={() => void carregar()} />
                  </View>
                </View>
              ) : perfil && modo === 'edicao' && formulario ? (
                <PerfilEdicao
                  perfil={perfil}
                  formulario={formulario}
                  erros={erros}
                  alterado={alterado}
                  salvando={salvando}
                  onAlterarCampo={alterarCampo}
                  onSalvar={() => void salvar()}
                  onCancelar={pedirCancelamento}
                />
              ) : perfil ? (
                <PerfilVisualizacao
                  perfil={perfil}
                  onEditar={iniciarEdicao}
                  onAlterarSenha={() => router.push('/conta/alterar-senha')}
                />
              ) : null}

              {__DEV__ && <PainelMock onTrocarPerfil={trocarMock} onRecarregar={recarregar} />}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ConfirmarDescarteModal
        visivel={confirmarDescarte}
        onDescartar={sairDaEdicao}
        onContinuar={() => setConfirmarDescarte(false)}
      />
    </>
  );
}

const OPCOES_MOCK: { id: PerfilMock; rotulo: string }[] = [
  { id: 'cpf', rotulo: 'Pessoa física' },
  { id: 'cnpj', rotulo: 'Empresa' },
  { id: 'instituicao', rotulo: 'ONG' },
];

/**
 * Painel só de desenvolvimento (__DEV__) para testar os cenários da issue:
 * tipos de conta e falhas. Remover na integração (RF03-T03).
 */
function PainelMock({
  onTrocarPerfil,
  onRecarregar,
}: {
  onTrocarPerfil: (perfil: PerfilMock) => void;
  onRecarregar: () => void;
}) {
  const [perfilAtivo, setPerfilAtivo] = useState<PerfilMock>(simulacao.perfil);
  const [falharCarregamento, setFalharCarregamento] = useState(simulacao.falharCarregamento);
  const [falharSalvamento, setFalharSalvamento] = useState(simulacao.falharSalvamento);

  return (
    <View style={styles.devPanel}>
      <Text style={styles.devTitle}>Modo de teste (dados mock)</Text>

      <Text style={styles.devLabel}>Perfil exibido</Text>
      <View style={styles.devRow}>
        {OPCOES_MOCK.map((opcao) => (
          <Chip
            key={opcao.id}
            rotulo={opcao.rotulo}
            ativo={perfilAtivo === opcao.id}
            tipo="opcao"
            onPress={() => {
              setPerfilAtivo(opcao.id);
              onTrocarPerfil(opcao.id);
            }}
          />
        ))}
      </View>

      <Text style={styles.devLabel}>Simular falhas (toque para ligar/desligar)</Text>
      <View style={styles.devRow}>
        <Chip
          rotulo="Falhar ao carregar"
          ativo={falharCarregamento}
          onPress={() => {
            simulacao.falharCarregamento = !falharCarregamento;
            setFalharCarregamento(!falharCarregamento);
            onRecarregar();
          }}
        />
        <Chip
          rotulo="Falhar ao salvar"
          ativo={falharSalvamento}
          desabilitado={falharCarregamento}
          onPress={() => {
            simulacao.falharSalvamento = !falharSalvamento;
            setFalharSalvamento(!falharSalvamento);
          }}
        />
      </View>

      {falharCarregamento ? (
        <Text style={styles.devHint}>
          Desligue &quot;Falhar ao carregar&quot; para conseguir editar e testar a falha ao salvar.
        </Text>
      ) : falharSalvamento ? (
        <Text style={styles.devHint}>
          A falha aparece ao tocar em &quot;Salvar alterações&quot; no modo de edição.
        </Text>
      ) : null}
    </View>
  );
}

function Chip({
  rotulo,
  ativo,
  onPress,
  tipo = 'interruptor',
  desabilitado = false,
}: {
  rotulo: string;
  ativo: boolean;
  onPress: () => void;
  tipo?: 'opcao' | 'interruptor';
  desabilitado?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={tipo === 'opcao' ? 'radio' : 'switch'}
      accessibilityLabel={rotulo}
      accessibilityState={tipo === 'opcao' ? { selected: ativo, disabled: desabilitado } : { checked: ativo, disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[styles.chip, ativo && styles.chipActive, desabilitado && styles.chipDisabled]}
    >
      <Text style={[styles.chipText, ativo && styles.chipTextActive]}>
        {tipo === 'interruptor' ? `${ativo ? 'Ligado' : 'Desligado'} · ${rotulo}` : rotulo}
      </Text>
    </Pressable>
  );
}
