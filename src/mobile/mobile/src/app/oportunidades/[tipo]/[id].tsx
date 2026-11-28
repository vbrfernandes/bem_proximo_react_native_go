import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { AppButton } from "@/components/ui/AppButton";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { prepararDoacaoSimulada } from "@/modules/doacoes/doacoes.mock";
import {
  abrirConversaDaPublicacao,
  ConversasServiceError,
} from "@/modules/mensagens/services/conversas";
import { consultarOportunidade } from "@/modules/oportunidades/service";
import {
  buscarDetalhesPublicacao,
  type PublicacaoDetalhadaMock,
} from "@/modules/publicacao/services/buscarDetalhesPublicacao";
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

function textoAcao(tipo: TipoOportunidade): string {
  switch (tipo) {
    case "oferta":
      return "Entrar em contato";
    case "pedido":
      return "Oferecer ajuda";
    case "campanha":
      return "Apoiar campanha";
    default:
      return "Entrar em contato";
  }
}

export default function DetalheOportunidadeScreen() {
  const { sessao } = useSessao();
  const usuarioId = sessao?.user.id;
  const params = useLocalSearchParams<{ tipo?: string; id?: string }>();
  const tipo = typeof params.tipo === "string" ? params.tipo : "";
  const id = typeof params.id === "string" ? params.id : "";
  const tipoValido = tipos.includes(tipo as TipoOportunidade);

  const idMockValido =
    /^(pedido|oferta|campanha)-\d+$/.test(id) && id.startsWith(`${tipo}-`);

  const idUuidValido =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const valido = tipoValido && (idMockValido || idUuidValido);
  const [detalhe, setDetalhe] = useState<
    Oportunidade | PublicacaoDetalhadaMock | null
  >(null);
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

      const consulta = idMockValido
        ? buscarDetalhesPublicacao(id)
        : consultarOportunidade(
            tipo as TipoOportunidade,
            id,
            controller.signal,
          );

      void consulta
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
    }, [tipo, id, valido, revisao]),
  );

  const totalNecessario =
    detalhe?.tipo === "campanha"
      ? detalhe.itens.reduce(
          (total, item) =>
            total +
            ("quantidadeNecessaria" in item &&
            typeof item.quantidadeNecessaria === "number"
              ? item.quantidadeNecessaria
              : 0),
          0,
        )
      : 0;

  const totalArrecadado =
    detalhe?.tipo === "campanha"
      ? detalhe.itens.reduce(
          (total, item) =>
            total +
            ("quantidadeArrecadada" in item &&
            typeof item.quantidadeArrecadada === "number"
              ? item.quantidadeArrecadada
              : 0),
          0,
        )
      : 0;

  const progressoGeral =
    totalNecessario > 0
      ? Math.min(totalArrecadado / totalNecessario, 1) * 100
      : 0;

  function iniciarDoacaoSimulada(oportunidade: Oportunidade) {
    if (!usuarioId) return;

    const doacao = prepararDoacaoSimulada(oportunidade, usuarioId);

    if (!doacao) {
      Alert.alert(
        "Doação indisponível",
        "Esta publicação não permite iniciar uma doação simulada.",
      );
      return;
    }

    router.push({
      pathname: "/doacao/iniciar",
      params: { publicacaoId: doacao.publicacao.id },
    });
  }

  async function entrarEmContato(publicacaoId: string) {
    if (idMockValido) {
      Alert.alert("Contato indisponível", "Ainda em implementação.");
      return;
    }

    const signal = foco.current;

    if (!signal || signal.aborted || abrindoConversa.current) return;

    abrindoConversa.current = true;
    setContatoCarregando(true);

    try {
      const conversaId = await abrirConversaDaPublicacao(publicacaoId, signal);

      if (!signal.aborted) {
        router.push({
          pathname: "/conversa/[id]",
          params: { id: conversaId },
        });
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
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            style={styles.botaoVoltar}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/principal/explorar");
            }}
          >
            <Text style={styles.voltarTexto}>‹</Text>
          </Pressable>

          <Image
            source={require("../../../../assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <View style={styles.espacoCabecalho} />
        </View>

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
            <View style={styles.imagemPlaceholder}>
              <View style={styles.conteudoPlaceholder}>
                <SymbolView
                  name={{
                    ios: "photo",
                    android: "image",
                    web: "image",
                  }}
                  size={22}
                  tintColor={UI.muted}
                />
                <Text style={styles.imagemPlaceholderTexto}>
                  Foto da publicação
                </Text>
              </View>
            </View>

            <View style={styles.resumoPublicacao}>
              <View style={styles.textoPublicacao}>
                <View style={styles.etiquetaCategoria}>
                  <SymbolView
                    name={
                      detalhe.categoria.toLowerCase().includes("roup")
                        ? {
                            ios: "tshirt",
                            android: "checkroom",
                            web: "checkroom",
                          }
                        : {
                            ios: "basket",
                            android: "shopping_basket",
                            web: "shopping_basket",
                          }
                    }
                    size={14}
                    tintColor="#9A6412"
                  />
                  <Text style={styles.textoEtiquetaCategoria}>
                    {detalhe.categoria}
                  </Text>
                </View>
                <Text style={styles.tituloPublicacao}>{detalhe.titulo}</Text>
                <Text style={styles.descricaoPublicacao}>
                  {detalhe.descricao}
                </Text>
              </View>
              <View style={styles.etiquetasPublicacao}>
                <View
                  style={[
                    styles.etiquetaPublicacao,
                    detalhe.tipo === "campanha"
                      ? styles.etiquetaCampanhaAberta
                      : detalhe.tipo === "pedido"
                        ? styles.etiquetaAberto
                        : styles.etiquetaDisponivel,
                  ]}
                >
                  <Text
                    style={[
                      styles.textoEtiqueta,
                      detalhe.tipo === "campanha"
                        ? styles.textoCampanhaAberta
                        : detalhe.tipo === "pedido"
                          ? styles.textoAberto
                          : styles.textoDisponivel,
                    ]}
                  >
                    {"criado_em" in detalhe
                      ? detalhe.status
                      : detalhe.statusDetalhe}
                  </Text>
                </View>

                {detalhe.tipo === "pedido" &&
                  detalhe.prioridade?.toUpperCase() === "URGENTE" && (
                    <View
                      style={[
                        styles.etiquetaPublicacao,
                        styles.etiquetaUrgente,
                      ]}
                    >
                      <Text style={[styles.textoEtiqueta, styles.textoUrgente]}>
                        Urgente
                      </Text>
                    </View>
                  )}
              </View>
            </View>
            {detalhe.tipo === "campanha" ? (
              <>
                {!("criado_em" in detalhe) && detalhe.campanha?.objetivo ? (
                  <View style={styles.cartao}>
                    <Text style={styles.secao}>Objetivo da campanha</Text>
                    <Text style={styles.secundario}>
                      {detalhe.campanha.objetivo}
                    </Text>
                  </View>
                ) : null}
                {totalNecessario > 0 && (
                  <View style={styles.cartao}>
                    <View style={styles.linhaItemNecessario}>
                      <Text style={styles.secao}>Arrecadado</Text>
                      <Text style={styles.itemQuantidade}>
                        {totalArrecadado} de {totalNecessario} itens
                      </Text>
                    </View>

                    <View style={styles.barraProgresso}>
                      <View
                        style={[
                          styles.barraProgressoPreenchida,
                          { width: `${progressoGeral}%` },
                        ]}
                      />
                    </View>
                  </View>
                )}
                <View style={styles.cartao}>
                  <Text style={styles.secao}>Itens Necessários</Text>

                  {detalhe.itens.length === 0 ? (
                    <Text style={styles.secundario}>
                      Nenhum item vinculado a esta publicação.
                    </Text>
                  ) : (
                    detalhe.itens.map((item, indice) => {
                      const arrecadado =
                        "quantidadeArrecadada" in item &&
                        typeof item.quantidadeArrecadada === "number"
                          ? item.quantidadeArrecadada
                          : 0;

                      const necessario =
                        "quantidadeNecessaria" in item &&
                        typeof item.quantidadeNecessaria === "number"
                          ? item.quantidadeNecessaria
                          : 0;

                      const progresso =
                        necessario > 0
                          ? Math.min(arrecadado / necessario, 1) * 100
                          : 0;

                      const detalheItem =
                        "detalhe" in item && typeof item.detalhe === "string"
                          ? item.detalhe
                          : undefined;

                      return (
                        <View
                          key={`${"id" in item ? item.id : item.nome}:${indice}`}
                          style={styles.itemNecessario}
                        >
                          <View style={styles.linhaItemNecessario}>
                            <Text style={styles.itemNome}>{item.nome}</Text>

                            <Text style={styles.itemQuantidade}>
                              {"quantidadeNecessaria" in item &&
                              typeof item.quantidadeNecessaria === "number" &&
                              "quantidadeArrecadada" in item &&
                              typeof item.quantidadeArrecadada === "number" &&
                              necessario > 0
                                ? `${arrecadado} de ${necessario}`
                                : "id" in item
                                  ? `${item.quantidade} ${item.unidade}`
                                  : item.quantidade}
                            </Text>
                          </View>

                          {detalheItem ? (
                            <Text style={styles.itemDetalhe}>
                              {detalheItem}
                            </Text>
                          ) : null}

                          {"id" in item && item.prioridade ? (
                            <Text style={styles.itemDetalhe}>
                              Prioridade: {item.prioridade}
                            </Text>
                          ) : null}

                          {"quantidadeNecessaria" in item &&
                          typeof item.quantidadeNecessaria === "number" &&
                          "quantidadeArrecadada" in item &&
                          typeof item.quantidadeArrecadada === "number" &&
                          necessario > 0 ? (
                            <View style={styles.barraProgresso}>
                              <View
                                style={[
                                  styles.barraProgressoPreenchida,
                                  { width: `${progresso}%` },
                                ]}
                              />
                            </View>
                          ) : null}
                        </View>
                      );
                    })
                  )}
                </View>

                <View style={styles.cartaoResumo}>
                  {/* Prazo */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: "calendar",
                        android: "calendar_month",
                        web: "calendar_month",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Prazo</Text>
                    <Text style={styles.valorResumo}>
                      Até{" "}
                      {"criado_em" in detalhe
                        ? detalhe.campanha
                          ? dataPublica(detalhe.campanha.fim)
                          : "Não informado"
                        : detalhe.campanha?.prazo || "Não informado"}
                    </Text>
                  </View>

                  {/* Entrega */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: "truck.box.fill",
                        android: "local_shipping",
                        web: "local_shipping",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Entrega</Text>
                    <Text style={styles.valorResumo}>
                      {"criado_em" in detalhe
                        ? detalhe.campanha?.forma_entrega || "Não informado"
                        : detalhe.campanha?.formasEntrega.join(", ") ||
                          "Não informado"}
                    </Text>
                  </View>

                  {/* Local */}
                  <View style={[styles.linhaResumo, { borderBottomWidth: 0 }]}>
                    <SymbolView
                      name={{
                        ios: "mappin.and.ellipse",
                        android: "location_on",
                        web: "location_on",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Local</Text>
                    <Text style={styles.valorResumo}>
                      {"criado_em" in detalhe
                        ? detalhe.local || "Não informado"
                        : detalhe.campanha?.localColeta || "Não informado"}
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.cartaoResumo}>
                  {/* Quantidade */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: "bag.fill",
                        android: "shopping_bag",
                        web: "shopping_bag",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Quantidade</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.itens.length > 0
                        ? detalhe.itens
                            .map((item) =>
                              "id" in item
                                ? `${item.quantidade} ${item.unidade} - ${item.nome}`
                                : item.quantidade,
                            )
                            .join(", ")
                        : "Não informado"}
                    </Text>
                  </View>

                  {/* Urgência do pedido ou condição da oferta */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios:
                          detalhe.tipo === "pedido"
                            ? "exclamationmark.triangle.fill"
                            : "shield.fill",
                        android:
                          detalhe.tipo === "pedido"
                            ? "priority_high"
                            : "shield",
                        web:
                          detalhe.tipo === "pedido"
                            ? "priority_high"
                            : "shield",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>
                      {detalhe.tipo === "pedido" ? "Urgência" : "Condição"}
                    </Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.tipo === "pedido" && "criado_em" in detalhe
                        ? detalhe.prioridade || "Não informado"
                        : "Não informado"}
                    </Text>
                  </View>

                  {/* Situação */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: "clock.fill",
                        android: "schedule",
                        web: "schedule",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Situação</Text>
                    <Text style={styles.valorResumo}>
                      {"criado_em" in detalhe
                        ? detalhe.status
                        : detalhe.statusDetalhe}
                    </Text>
                  </View>

                  {/* Cidade / Bairro */}
                  <View style={styles.linhaResumo}>
                    <SymbolView
                      name={{
                        ios: "mappin.and.ellipse",
                        android: "location_on",
                        web: "location_on",
                      }}
                      tintColor={UI.muted}
                      size={20}
                    />
                    <Text style={styles.rotuloResumo}>Cidade / Bairro</Text>
                    <Text style={styles.valorResumo}>
                      {detalhe.local || "Não informado"}
                    </Text>
                  </View>
                </View>

                <View style={styles.cartao}>
                  <Text style={styles.secao}>Contato</Text>

                  <View style={styles.opcoesContato}>
                    <View style={styles.opcaoContato}>
                      <SymbolView
                        name={{
                          ios: "message.fill",
                          android: "chat",
                          web: "chat",
                        }}
                        tintColor={UI.teal}
                        size={20}
                      />
                      <Text style={styles.textoOpcaoContato}>Chat</Text>
                    </View>

                    <View style={styles.opcaoContato}>
                      <SymbolView
                        name={{
                          ios: "phone.fill",
                          android: "call",
                          web: "call",
                        }}
                        tintColor={UI.teal}
                        size={20}
                      />
                      <Text style={styles.textoOpcaoContato}>Telefone</Text>
                    </View>

                    <View style={styles.opcaoContato}>
                      <SymbolView
                        name={{
                          ios: "envelope.fill",
                          android: "email",
                          web: "email",
                        }}
                        tintColor={UI.teal}
                        size={20}
                      />
                      <Text style={styles.textoOpcaoContato}>E-mail</Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            <View style={styles.cartaoResponsavel}>
              <View style={styles.fotoResponsavel}>
                <SymbolView
                  name={{
                    ios: "person.fill",
                    android: "person",
                    web: "person",
                  }}
                  tintColor={UI.muted}
                  size={27}
                />
              </View>

              <View style={styles.dadosResponsavel}>
                <Text style={styles.rotuloPublicado}>Publicado por</Text>

                <Text style={styles.nomeResponsavel}>
                  {"criado_em" in detalhe
                    ? detalhe.autor_publico || "Participante da plataforma"
                    : detalhe.responsavel}
                </Text>
              </View>

              <SymbolView
                name={{
                  ios: "chevron.right",
                  android: "chevron_right",
                  web: "chevron_right",
                }}
                tintColor={UI.muted}
                size={20}
              />
            </View>

            {detalhe.tipo !== "campanha" && (
              <View style={styles.balaoAjuda}>
                <SymbolView
                  name={{
                    ios: "heart.fill",
                    android: "favorite",
                    web: "favorite",
                  }}
                  tintColor="#B7791F"
                  size={25}
                />

                <View style={styles.textoBalaoAjuda}>
                  <Text style={styles.tituloBalaoAjuda}>
                    {detalhe.tipo === "oferta"
                      ? "Oferta pronta para ajudar"
                      : "Ajude com o que puder"}
                  </Text>

                  <Text style={styles.descricaoBalaoAjuda}>
                    {detalhe.tipo === "oferta"
                      ? "Confira os detalhes e entre em contato para combinar a melhor forma de entrega."
                      : "Confira os detalhes e entre em contato para combinar a melhor forma de apoio."}
                  </Text>
                </View>
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              style={styles.botaoReportar}
              onPress={() => {
                if (!("criado_em" in detalhe)) {
                  Alert.alert(
                    "Denúncia indisponível",
                    "Não é possível denunciar esta publicação simulada.",
                  );
                  return;
                }

                router.push({
                  pathname: "/oportunidades/[tipo]/[id]/denunciar",
                  params: {
                    tipo: detalhe.tipo,
                    id: detalhe.id,
                    titulo: detalhe.titulo,
                    autor: detalhe.autor_publico || "",
                    local: detalhe.local || "",
                  },
                });
              }}
            >
              <SymbolView
                name={{
                  ios: "exclamationmark.triangle",
                  android: "warning",
                  web: "warning",
                }}
                tintColor={UI.muted}
                size={15}
              />
              <Text style={styles.textoReportar}>Reportar publicação</Text>
            </Pressable>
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
              {contatoCarregando ? (
                <ActivityIndicator color={UI.navy} />
              ) : (
                <SymbolView
                  name={
                    detalhe.tipo === "campanha"
                      ? {
                          ios: "heart.fill",
                          android: "favorite",
                          web: "favorite",
                        }
                      : {
                          ios: "message.fill",
                          android: "chat",
                          web: "chat",
                        }
                  }
                  tintColor={UI.navy}
                  size={19}
                />
              )}
              <Text style={styles.botaoTexto}>
                {contatoCarregando
                  ? "Abrindo conversa…"
                  : textoAcao(detalhe.tipo)}
              </Text>
            </Pressable>
            {idMockValido && (
              <Text style={styles.aviso}>
                O contato ainda não está disponível. Nenhuma mensagem é enviada.
              </Text>
            )}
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
  cartao: {
    backgroundColor: "#f0f0f077",
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 20,
    padding: spacing.lg,
    gap: spacing.md,
  },
  secao: { color: UI.navy, fontSize: 18, fontWeight: "800" },
  secundario: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  itemNome: { color: UI.navy, fontSize: 15, fontWeight: "700" },
  estado: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  linhaItemNecessario: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  itemQuantidade: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: "700",
  },
  itemDetalhe: {
    color: UI.muted,
    fontSize: 13,
  },
  barraProgresso: {
    height: 8,
    backgroundColor: UI.border,
    borderRadius: 8,
    overflow: "hidden",
    marginTop: spacing.xs,
  },
  barraProgressoPreenchida: {
    height: "100%",
    backgroundColor: UI.orange,
    borderRadius: 8,
  },
  itemNecessario: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: UI.border,
  },
  botao: {
    backgroundColor: UI.orange,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  botaoTexto: {
    color: UI.navy,
    fontWeight: "800",
    fontSize: 15,
  },
  botaoVoltarInferior: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.navigation,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
  },
  botaoVoltarInferiorTexto: {
    color: UI.navigation,
    fontWeight: "800",
    fontSize: 15,
  },
  botaoReportar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  textoReportar: {
    color: UI.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  balaoAjuda: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#FFF2CC",
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },

  textoBalaoAjuda: {
    flex: 1,
    gap: spacing.xs,
  },

  tituloBalaoAjuda: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: "800",
  },

  descricaoBalaoAjuda: {
    color: UI.navy,
    fontSize: 12,
    lineHeight: 18,
  },

  cartaoResponsavel: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    padding: spacing.lg,
    borderRadius: 16,
    gap: spacing.md,
    marginBottom: spacing.md,
  },

  fotoResponsavel: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: UI.softBackground,
    alignItems: "center",
    justifyContent: "center",
  },

  dadosResponsavel: {
    flex: 1,
    gap: 2,
  },

  rotuloPublicado: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: "600",
  },

  nomeResponsavel: {
    color: UI.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  opcoesContato: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  opcaoContato: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    backgroundColor: UI.softBackground,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 14,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  textoOpcaoContato: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: "700",
  },
  aviso: { color: UI.muted, fontSize: 11, textAlign: "center", lineHeight: 18 },
  imagemPlaceholder: {
    minHeight: 170,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: UI.border,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  cartaoResumo: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 20,
    padding: spacing.xl,
    gap: 0,
  },
  linhaResumo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: UI.border,
  },
  rotuloResumo: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  valorResumo: {
    color: UI.navy,
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
    textAlign: "right",
  },
  conteudoPlaceholder: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  imagemPlaceholderTexto: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  cabecalho: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  botaoVoltar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: UI.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: UI.border,
  },
  voltarTexto: {
    color: UI.teal,
    fontSize: 25,
    lineHeight: 28,
  },
  logo: {
    width: 200,
    height: 46,
  },
  espacoCabecalho: {
    width: 32,
  },
  resumoPublicacao: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  textoPublicacao: {
    flex: 1,
    gap: spacing.xs,
  },
  tituloPublicacao: {
    color: UI.navy,
    fontSize: 20,
    fontWeight: "800",
  },
  etiquetaCampanhaAberta: {
    backgroundColor: "#E2F4E8",
  },
  textoCampanhaAberta: {
    color: "#237A43",
  },
  descricaoPublicacao: {
    color: UI.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  etiquetasPublicacao: {
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  etiquetaPublicacao: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  etiquetaAberto: {
    backgroundColor: "#E2F4E8",
  },
  textoAberto: {
    color: "#237A43",
  },
  etiquetaUrgente: {
    backgroundColor: "#FFF0CC",
  },
  textoUrgente: {
    color: "#9A6412",
  },
  etiquetaDisponivel: {
    backgroundColor: "#FFF0CC",
  },
  textoDisponivel: {
    color: "#9A6412",
  },
  textoEtiqueta: {
    fontSize: 11,
    fontWeight: "700",
  },
  etiquetaCategoria: {
    alignSelf: "flex-start",
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#FFF0CC",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  textoEtiquetaCategoria: {
    color: "#9A6412",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },
});
