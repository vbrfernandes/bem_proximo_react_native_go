import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppButton } from "@/components/ui/AppButton";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { abrirConversaDaPublicacao } from "@/modules/mensagens/services/conversas";
import {
  contextoDoacao,
  iniciarDoacao,
  type ContextoDoacao,
} from "@/modules/doacoes/service";
import { styles } from "./doacoes.styles";
export default function InicioDoacaoScreen() {
  const { sessao } = useSessao();
  const { publicacaoId, conversaId } = useLocalSearchParams<{
    publicacaoId?: string;
    conversaId?: string;
  }>();
  return <InicioDoacaoContexto key={`${sessao?.user.id ?? ''}:${publicacaoId ?? ''}:${conversaId ?? ''}`} />;
}
function InicioDoacaoContexto() {
 const { sessao } = useSessao();
 const { publicacaoId, conversaId } = useLocalSearchParams<{ publicacaoId?: string; conversaId?: string }>();
  const [contexto, setContexto] = useState<ContextoDoacao | null>(null);
  const [conversa, setConversa] = useState("");
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const chave = useRef("");
  const trava = useRef(false);
  const foco = useRef<AbortSignal | null>(null);
  const usuario = sessao?.user.id;
  const requisicao = useMemo(() => ({ usuario, publicacaoId, conversaId, tentativa }), [usuario, publicacaoId, conversaId, tentativa]);
  useFocusEffect(
    useCallback(() => {
      const { usuario, publicacaoId, conversaId } = requisicao;
      let ativo = true;
      const controller = new AbortController();
      foco.current = controller.signal;
      trava.current = false;
      setOcupado(false);
      setCarregando(true);
      setContexto(null);
      async function carregar() {
        try {
          if (!usuario || (!publicacaoId && !conversaId))
            throw new Error("Publicação ou sessão indisponível.");
          const id =
            conversaId ||
            (await abrirConversaDaPublicacao(publicacaoId!, controller.signal));
          const dados = await contextoDoacao(id);
          if (!ativo) return;
          if (dados.doacao_id) {
            router.replace({
              pathname: "/doacao/[id]",
              params: { id: dados.doacao_id },
            });
            return;
          }
          setConversa(id);
          setContexto(dados);
          setQuantidades({});
          setErro("");
          setCarregando(false);
        } catch (e) {
          if (ativo) {
            setErro(
              e instanceof Error
                ? e.message
                : "Não foi possível consultar a publicação.",
            );
            setCarregando(false);
          }
        }
      }
      void carregar();
      return () => {
        ativo = false;
        controller.abort();
      };
      // A tentativa reinicia a consulta solicitada no botão Recarregar.
    }, [requisicao]),
  );
  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace("/principal/explorar");
  }
  async function iniciar() {
    const signal = foco.current;
    if (trava.current || !contexto || !signal || signal.aborted) return;
    const itens = contexto.itens
      .map((i) => ({
        item_publicacao_id: i.item_publicacao_id,
        quantidade: Number(quantidades[i.item_publicacao_id] || 0),
      }))
      .filter((i) => i.quantidade !== 0);
    if (
      !itens.length ||
      itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade < 1)
    ) {
      setErro("Informe uma quantidade inteira positiva para ao menos um item.");
      return;
    }
    trava.current = true;
    setOcupado(true);
    if (!chave.current) chave.current = randomUUID();
    try {
      const d = await iniciarDoacao(chave.current, conversa, itens);
      if (!signal.aborted) router.replace({ pathname: "/doacao/[id]", params: { id: d.id } });
    } catch (e) {
      if (!signal.aborted) setErro(e instanceof Error ? e.message : "Não foi possível iniciar.");
    } finally {
      if (foco.current === signal && !signal.aborted) {
        trava.current = false;
        setOcupado(false);
      }
    }
  }
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={voltar}
            style={styles.botaoVoltar}
          >
            <Text style={styles.setaVoltar}>‹</Text>
          </Pressable>
          <Image
            source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Bem Próximo"
          />
        </View>
        <Text style={styles.tituloTela}>Iniciar doação</Text>
        <Text style={styles.subtituloTela}>
          Selecione os itens e quantidades para combinar com a outra pessoa.
        </Text>
        {carregando && <Text>Carregando publicação…</Text>}
        {!!erro && <Text accessibilityRole="alert">{erro}</Text>}
        {contexto && (
          <View style={styles.cartao}>
            <Text style={styles.tituloDoacao}>{contexto.titulo}</Text>
            <Text style={styles.descricao}>{contexto.descricao}</Text>
            {contexto.itens.map((i) => (
              <View key={i.item_publicacao_id} style={styles.linhaDetalhe}>
                <Text style={styles.rotuloDetalhe}>
                  {i.nome} · {i.quantidade} {i.unidade} disponíveis
                </Text>
                <TextInput
                  accessibilityLabel={`Quantidade de ${i.nome}`}
                  style={styles.campoData}
                  keyboardType="number-pad"
                  value={quantidades[i.item_publicacao_id] ?? ""}
                  editable={!ocupado && i.quantidade > 0}
                  maxLength={4}
                  onChangeText={(v) => {
                    chave.current = "";
                    setQuantidades((q) => ({
                      ...q,
                      [i.item_publicacao_id]: v.replace(/[^0-9]/g, ""),
                    }));
                  }}
                  placeholder="0"
                />
              </View>
            ))}
            <AppButton
              title={ocupado ? "Iniciando…" : "Iniciar doação"}
              onPress={() => void iniciar()}
              disabled={ocupado}
            />
          </View>
        )}
        {!!erro && (
          <AppButton
            title="Recarregar"
            onPress={() => setTentativa((n) => n + 1)}
            disabled={ocupado}
          />
        )}
        <AppButton title="Voltar" variant="outline" onPress={voltar} />
      </ScrollView>
    </SafeAreaView>
  );
}
