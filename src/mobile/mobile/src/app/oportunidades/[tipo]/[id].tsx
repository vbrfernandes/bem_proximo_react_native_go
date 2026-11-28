import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import {
  abrirConversaDaPublicacao,
  ConversasServiceError,
} from "@/modules/mensagens/services/conversas";
import { consultarOportunidade } from "@/modules/oportunidades/service";
import type {
  Oportunidade,
  TipoOportunidade,
} from "@/modules/oportunidades/types";
import { UI, spacing } from "@/styles/tokens";

const tipos: TipoOportunidade[] = ["pedido", "oferta", "campanha"];
const titulos: Record<string, string> = {
  pedido: "Detalhes do pedido",
  oferta: "Detalhes da oferta",
  campanha: "Detalhes da campanha",
};

function dataPublica(valor: string): string {
  const partes = valor.slice(0, 10).split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : valor;
}

export default function DetalheOportunidadeScreen() {
  const { sessao } = useSessao();
  const usuarioId = sessao?.user.id;
  const params = useLocalSearchParams<{ tipo?: string; id?: string }>();
  const tipo = typeof params.tipo === "string" ? params.tipo : "";
  const id = typeof params.id === "string" ? params.id : "";
  const valido =
    tipos.includes(tipo as TipoOportunidade) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const [detalhe, setDetalhe] = useState<Oportunidade | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);

  const foco = useRef<AbortSignal | null>(null);
  const abrindoConversa = useRef(false);
  const [contatoCarregando, setContatoCarregando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      foco.current = controller.signal;
      setDetalhe(null);
      setErro(null);
      if (!valido) {
        setCarregando(false);
        setErro("Identificador ou tipo de publicação inválido.");
        return () => controller.abort();
      }

      setCarregando(true);
      void consultarOportunidade(
        tipo as TipoOportunidade,
        id,
        controller.signal,
      )
        .then((registro) => {
          if (!controller.signal.aborted) setDetalhe(registro);
        })
        .catch((e: unknown) => {
          if (!controller.signal.aborted) {
            setErro(
              e instanceof Error
                ? e.message
                : "Não foi possível consultar esta publicação.",
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setCarregando(false);
        });
      return () => controller.abort();
      // A revisão reinicia a consulta quando o usuário toca em Tentar novamente.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tipo, id, valido, revisao]),
  );

  function iniciarDoacaoReal(oportunidade: Oportunidade) {
    if (!usuarioId) return;
    router.push({
      pathname: "/doacao/iniciar",
      params: { publicacaoId: oportunidade.id },
    });
  }
  async function entrarEmContato(publicacaoId: string) {
    const signal = foco.current;
    if (!signal || signal.aborted || abrindoConversa.current) return;
    abrindoConversa.current = true;
    setContatoCarregando(true);
    try {
      const conversaId = await abrirConversaDaPublicacao(publicacaoId, signal);
      if (!signal.aborted) {
        router.push({ pathname: "/conversa/[id]", params: { id: conversaId } });
      }
    } catch (falha) {
      if (!signal.aborted) {
        Alert.alert(
          "Não foi possível abrir a conversa",
          falha instanceof ConversasServiceError
            ? falha.message
            : "Tente novamente.",
        );
      }
    } finally {
      abrindoConversa.current = false;
      setContatoCarregando(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Pressable
          accessibilityRole="button"
          style={styles.voltar}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/principal/explorar");
          }}
        >
          <Text style={styles.voltarTexto}>‹ Voltar a Explorar</Text>
        </Pressable>

        {carregando ? (
          <View style={styles.estado}>
            <ActivityIndicator color={UI.teal} size="large" />
            <Text style={styles.secundario}>Carregando detalhes...</Text>
          </View>
        ) : erro || !detalhe ? (
          <View style={styles.estado}>
            <Text style={styles.secao} accessibilityRole="header">
              Publicação indisponível
            </Text>
            <Text style={styles.secundario}>
              {erro || "Esta publicação não está mais disponível."}
            </Text>
            {valido && (
              <Pressable
                accessibilityRole="button"
                style={styles.botao}
                onPress={() => setRevisao((n) => n + 1)}
              >
                <Text style={styles.botaoTexto}>Tentar novamente</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            <Text style={styles.identificacao}>
              {titulos[detalhe.tipo] || "Publicação"}
            </Text>
            <Text style={styles.titulo} accessibilityRole="header">
              {detalhe.titulo}
            </Text>
            <Text style={styles.estadoEtiqueta}>{detalhe.status}</Text>
            <View style={styles.cartao}>
              <Text style={styles.secao}>Sobre esta oportunidade</Text>
              <Text style={styles.paragrafo}>
                {detalhe.descricao?.trim() || "Descrição não informada."}
              </Text>
              <Text style={styles.rotulo}>Categoria</Text>
              <Text style={styles.paragrafo}>
                {detalhe.categoria || "Não informada"}
              </Text>
              <Text style={styles.rotulo}>Publicado por</Text>
              <Text style={styles.paragrafo}>
                {detalhe.autor_publico || "Participante da plataforma"}
              </Text>
              <Text style={styles.rotulo}>Localidade aproximada</Text>
              <Text style={styles.paragrafo}>
                {detalhe.local || "Não informada"}
              </Text>
              {detalhe.prioridade ? (
                <>
                  <Text style={styles.rotulo}>Prioridade</Text>
                  <Text style={styles.paragrafo}>{detalhe.prioridade}</Text>
                </>
              ) : null}
            </View>

            <View style={styles.cartao}>
              <Text style={styles.secao}>Itens e quantidades</Text>
              {detalhe.itens.length === 0 ? (
                <Text style={styles.secundario}>
                  Nenhum item vinculado a esta publicação.
                </Text>
              ) : (
                detalhe.itens.map((item, indice) => (
                  <View key={`${item.id}:${indice}`} style={styles.item}>
                    <Text style={styles.itemNome}>{item.nome}</Text>
                    <Text style={styles.paragrafo}>
                      {item.quantidade} {item.unidade} · {item.categoria}
                      {item.disponivel !== undefined
                        ? ` · ${item.disponivel} disponíveis`
                        : ""}
                      {detalhe.tipo === "campanha" &&
                      item.arrecadado !== undefined
                        ? ` · ${item.arrecadado} arrecadados`
                        : ""}
                    </Text>
                    {item.prioridade ? (
                      <Text style={styles.secundario}>
                        Prioridade: {item.prioridade}
                      </Text>
                    ) : null}
                  </View>
                ))
              )}
            </View>

            {detalhe.tipo === "campanha" ? (
              <View style={styles.cartao}>
                <Text style={styles.secao}>Informações da campanha</Text>
                {detalhe.campanha ? (
                  <>
                    <Text style={styles.rotulo}>Início</Text>
                    <Text style={styles.paragrafo}>
                      {dataPublica(detalhe.campanha.inicio)}
                    </Text>
                    <Text style={styles.rotulo}>Término</Text>
                    <Text style={styles.paragrafo}>
                      {dataPublica(detalhe.campanha.fim)}
                    </Text>
                    <Text style={styles.rotulo}>Forma de entrega</Text>
                    <Text style={styles.paragrafo}>
                      {detalhe.campanha.forma_entrega}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.secundario}>
                    Informações adicionais indisponíveis.
                  </Text>
                )}
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                disabled: contatoCarregando,
                busy: contatoCarregando,
              }}
              disabled={contatoCarregando}
              style={styles.botao}
              onPress={() => void entrarEmContato(detalhe.id)}
            >
              {contatoCarregando && <ActivityIndicator color={UI.surface} />}
              <Text style={styles.botaoTexto}>
                {contatoCarregando ? "Abrindo conversa…" : "Entrar em contato"}
              </Text>
            </Pressable>
            {(detalhe.tipo === "pedido" ||
              detalhe.tipo === "oferta" ||
              detalhe.tipo === "campanha") && (
              <AppButton
                title="Iniciar ou retomar doação"
                onPress={() => iniciarDoacaoReal(detalhe)}
              />
            )}
            <AppButton
              title="Reportar publicação"
              variant="outline"
              onPress={() =>
                router.push({
                  pathname: "/oportunidades/[tipo]/[id]/denunciar",
                  params: {
                    tipo,
                    id,
                    titulo: detalhe.titulo,
                    autor: detalhe.autor_publico || "",
                    local: detalhe.local || "",
                  },
                })
              }
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: UI.background },
  conteudo: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  voltar: { alignSelf: "flex-start", paddingVertical: spacing.md },
  voltarTexto: { color: UI.teal, fontSize: 16, fontWeight: "700" },
  identificacao: { color: UI.teal, fontSize: 13, fontWeight: "800" },
  titulo: { color: UI.navy, fontSize: 27, fontWeight: "800" },
  estadoEtiqueta: { color: UI.teal, fontSize: 12, fontWeight: "700" },
  cartao: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 20,
    padding: spacing.lg,
    gap: spacing.md,
  },
  secao: { color: UI.navy, fontSize: 18, fontWeight: "800" },
  rotulo: { color: UI.muted, fontSize: 12, fontWeight: "700" },
  paragrafo: { color: UI.navy, fontSize: 14, lineHeight: 22 },
  secundario: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  item: {
    borderTopWidth: 1,
    borderTopColor: UI.border,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  itemNome: { color: UI.navy, fontSize: 15, fontWeight: "700" },
  estado: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  botao: {
    backgroundColor: UI.navigation,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  botaoTexto: { color: UI.surface, fontWeight: "800", fontSize: 15 },
});
