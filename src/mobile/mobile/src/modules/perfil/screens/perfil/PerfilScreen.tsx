/**
 * RF03-T03 — Integração da tela de perfil com a API Go (#85).
 *
 * Consulta e atualiza os dados do usuário autenticado.
 * Utiliza o Supabase Auth para obter a sessão.
 *
 * GET /usuarios/me
 * PATCH /usuarios/me
 *
 * Mantém as validações, os estados de carregamento,
 * as mensagens de erro e a confirmação de descarte.
 */

import { SymbolView } from "expo-symbols";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { AppButton } from "@/components/ui/AppButton";
import { UI } from "@/styles/tokens";
import type { PerfilUsuario } from "@/types/api";

import { AvisoPerfil } from "../../components/AvisoPerfil";
import { ConfirmarDescarteModal } from "../../components/ConfirmarDescarteModal";
import { PerfilEdicao } from "../../components/PerfilEdicao";
import { PerfilVisualizacao } from "../../components/PerfilVisualizacao";
import {
  atualizarPerfil,
  obterPerfil,
  PerfilServiceError,
} from "../../services/perfil";
import {
  criarFormulario,
  montarAtualizacao,
  validarFormulario,
  type CampoFormulario,
  type ErrosFormulario,
  type FormularioPerfil,
} from "../../utils/perfil";
import { styles } from "./perfil.styles";

type Modo = "visualizacao" | "edicao";
type Mensagem = { tipo: "sucesso" | "erro"; texto: string } | null;

type PerfilScreenProps = {
  onSair?: () => void;
  saindo?: boolean;
};

export default function PerfilScreen(props: PerfilScreenProps) {
  const { sessao } = useSessao();
  return sessao ? <ConteudoPerfil key={sessao.user.id} {...props} /> : null;
}

function ConteudoPerfil({
  onSair,
  saindo = false,
}: PerfilScreenProps) {
  // Volta da alteração de e-mail (#145/#146) com ?emailAlterado=1.
  const { emailAlterado } = useLocalSearchParams<{ emailAlterado?: string }>();
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const [modo, setModo] = useState<Modo>("visualizacao");
  const [formulario, setFormulario] = useState<FormularioPerfil | null>(null);
  const [erros, setErros] = useState<ErrosFormulario>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);

  const scrollRef = useRef<ScrollView>(null);

  const alterado =
    !!perfil && !!formulario && montarAtualizacao(perfil, formulario) !== null;

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento(null);
    try {
      setPerfil(await obterPerfil());
    } catch (e) {
      setErroCarregamento(
        e instanceof PerfilServiceError
          ? e.message
          : "Erro inesperado ao carregar o perfil.",
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  // O perfil permanece montado ao abrir endereços; consulta novamente ao retornar.
  useFocusEffect(useCallback(() => {
    void carregar();
  }, [carregar]));

  // E-mail alterado: recarrega o perfil (o banco já recebeu o e-mail novo pelo
  // trigger de auth.users) e avisa uma vez.
  useFocusEffect(useCallback(() => {
    if (emailAlterado !== "1") return;
    setMensagem({ tipo: "sucesso", texto: "E-mail alterado com sucesso." });
    void carregar();
    router.setParams({ emailAlterado: undefined });
  }, [emailAlterado, carregar]));

  // A mensagem de sucesso some sozinha.
  useEffect(() => {
    if (mensagem?.tipo !== "sucesso") return;
    const timer = setTimeout(() => setMensagem(null), 4000);
    return () => clearTimeout(timer);
  }, [mensagem]);

  const rolarParaTopo = useCallback(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  function iniciarEdicao() {
    if (!perfil) return;
    setFormulario(criarFormulario(perfil));
    setErros({});
    setMensagem(null);
    setModo("edicao");
    rolarParaTopo();
  }

  const sairDaEdicao = useCallback(() => {
    setModo("visualizacao");
    setFormulario(null);
    setErros({});
    setConfirmarDescarte(false);
    rolarParaTopo();
  }, [rolarParaTopo]);

  const pedirCancelamento = useCallback(() => {
    if (salvando) return;
    if (alterado) setConfirmarDescarte(true);
    else sairDaEdicao();
  }, [alterado, salvando, sairDaEdicao]);

  // Botão "voltar" do Android durante a edição funciona como Cancelar.
  useEffect(() => {
    if (modo !== "edicao") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      pedirCancelamento();
      return true;
    });
    return () => sub.remove();
  }, [modo, pedirCancelamento]);

  function voltar() {
    if (modo === "edicao") {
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
      setMensagem({
        tipo: "erro",
        texto: "Corrija os campos destacados antes de salvar.",
      });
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
      setMensagem({ tipo: "sucesso", texto: "Perfil atualizado com sucesso." });
    } catch (e) {
      if (e instanceof PerfilServiceError && e.apiError.error.fields) {
        setErros(e.apiError.error.fields as ErrosFormulario);
      }
      setMensagem({
        tipo: "erro",
        texto:
          e instanceof PerfilServiceError
            ? e.message
            : "Erro inesperado ao salvar.",
      });
      rolarParaTopo();
    } finally {
      setSalvando(false);
    }
  }

  const mostrarVoltar = modo === "edicao" || router.canGoBack();

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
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
                    style={({ pressed }) => [
                      styles.backButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: "chevron.left",
                        android: "arrow_back",
                        web: "arrow_back",
                      }}
                      size={24}
                      tintColor={UI.navy}
                    />
                  </Pressable>
                )}

                <Image
                  source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
                  style={styles.logo}
                  resizeMode="contain"
                  accessibilityLabel="Bem Próximo"
                />
              </View>

              <View style={styles.header}>
                <Text style={styles.title} accessibilityRole="header">
                  {modo === "edicao" ? "Editar perfil" : "Meu perfil"}
                </Text>
                <Text style={styles.subtitle}>
                  {modo === "edicao"
                    ? "Atualize seus dados de contato e identificação."
                    : "Acompanhe e mantenha seus dados atualizados."}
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
                    <AppButton
                      title="Tentar novamente"
                      onPress={() => void carregar()}
                    />
                  </View>
                </View>
              ) : perfil && modo === "edicao" && formulario ? (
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
                  onFotoAlterada={versao => setPerfil(atual => atual?.id === perfil.id ? { ...atual, foto_perfil: versao } : atual)}
                  onEditar={iniciarEdicao}
                  onMinhasPublicacoes={() => router.push("/publicacao/minhas")}
                  onAlterarSenha={() => router.push("/conta/alterar-senha")}
                  onEnderecos={() => router.push("/conta/enderecos")}
                  onAlterarEmail={() => router.push("/conta/alterar-email")}
                  onMensagens={() => router.push("/principal/mensagens")}
                  onPrivacidade={() =>
                    router.push("/conta/privacidade-localizacao")
                  }
                  onExcluirConta={() => router.push("/conta/excluir-conta")}
                />
              ) : null}

              {/* Logout independente do carregamento do perfil */}
              {onSair && modo === "visualizacao" && (
                <View style={styles.logoutContainer}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sair da conta"
                    accessibilityState={{ disabled: saindo }}
                    disabled={saindo}
                    onPress={onSair}
                    style={({ pressed }) => [
                      styles.logoutButton,
                      pressed && styles.pressed,
                      saindo && styles.logoutDisabled,
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: "rectangle.portrait.and.arrow.right",
                        android: "logout",
                        web: "logout",
                      }}
                      size={20}
                      tintColor={UI.teal}
                    />

                    <Text style={styles.logoutText}>
                      {saindo ? "Saindo…" : "Sair da conta"}
                    </Text>
                  </Pressable>
                </View>
              )}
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
