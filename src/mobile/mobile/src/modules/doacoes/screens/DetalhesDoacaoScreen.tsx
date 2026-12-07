import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FotoPublicacaoImagem } from "@/modules/publicacao/components/FotoPublicacaoImagem";
import { AppButton } from "@/components/ui/AppButton";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import {
  alterarDoacao,
  type Doacao,
  situacaoEtapaDoacao,
  useDoacoes,
  resumoDoacao,
  rotuloSituacao,
} from "@/modules/doacoes/service";
import { styles } from "./doacoes.styles";

const ETAPAS_DOACAO = [
  { id: "EM_NEGOCIACAO", titulo: "Contato iniciado" },
  { id: "AGUARDANDO_ENTREGA", titulo: "Doação combinada" },
  { id: "AGUARDANDO_CONFIRMACAO", titulo: "Entrega informada" },
  { id: "CONCLUIDA", titulo: "Concluída" },
];
type FormaEntrega = "Retirada combinada" | "Entrega combinada";

export default function DetalhesDoacaoScreen() {
  const { sessao } = useSessao();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { doacoes, erro, carregando, recarregar } = useDoacoes(id);
  const registro = doacoes[0];
  const doacao = registro ? resumoDoacao(registro, sessao?.user.id) : null;
  const status = registro?.status ?? "EM_NEGOCIACAO";
  const finalizada = status === "CONCLUIDA" || status === "CANCELADA";
  const etapaAtual = ETAPAS_DOACAO.findIndex((e) => e.id === status);
  const combinacao = registro?.data_combinada
    ? {
        formaEntrega: registro.forma_entrega,
        dataCombinada: registro.data_combinada.split("-").reverse().join("/"),
      }
    : null;
  const [combinacaoAberta, setCombinacaoAberta] = useState(false);
  const [formaSelecionada, setFormaSelecionada] = useState<FormaEntrega | null>(
    null,
  );
  const [dataSelecionada, setDataSelecionada] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const trava = useRef(false);
  const [original, setOriginal] = useState<Doacao | null>(null);
  const acordoDesatualizado = combinacaoAberta && !!original && !!registro && original.versao !== registro.versao;
  async function executar(acao: () => Promise<unknown>) {
    if (trava.current) return;
    trava.current = true;
    setOcupado(true);
    try {
      await acao();
      setCombinacaoAberta(false);
      recarregar();
    } catch (e) {
      Alert.alert(
        "Não foi possível atualizar",
        e instanceof Error ? e.message : "Tente novamente.",
      );
      recarregar();
    } finally {
      trava.current = false;
      setOcupado(false);
    }
  }
  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/principal/explorar");
    }
  }
  function abrirCombinacao() {
    if (finalizada || status === "AGUARDANDO_CONFIRMACAO") return;
    setOriginal(registro ?? null);
    setFormaSelecionada((combinacao?.formaEntrega as FormaEntrega) ?? null);

    setDataSelecionada(combinacao?.dataCombinada ?? "");

    setCombinacaoAberta(true);
  }

  function revisarRascunho() {
    if (!registro || original?.id !== registro.id || ocupado || finalizada || status === "AGUARDANDO_CONFIRMACAO") return;
    const atual = registro;
    const dataAtual = atual.data_combinada ? atual.data_combinada.split("-").reverse().join("/") : "A combinar";
    Alert.alert(
      "Revisar combinação atualizada",
      `Combinação atual: ${atual.forma_entrega || "A combinar"}, ${dataAtual}.\nSeu rascunho: ${formaSelecionada || "A combinar"}, ${dataSelecionada || "A combinar"}.\nReaplicar mantém o que você digitou. Confira e salve para enviar.`,
      [
        { text: "Voltar", style: "cancel" },
        { text: "Reaplicar rascunho", onPress: () => setOriginal(atual) },
      ],
    );
  }

  function salvarCombinacao() {
    if (!registro || finalizada) return;

    if (!formaSelecionada) {
      Alert.alert(
        "Forma de entrega",
        "Selecione retirada ou entrega combinada.",
      );

      return;
    }

    const data = dataSelecionada.trim();

    // Valida o formato DD/MM/AAAA.
    if (!/^\d{2}\/\d{2}\/[1-9]\d{3}$/.test(data)) {
      Alert.alert("Data inválida", "Informe a data no formato DD/MM/AAAA.");

      return;
    }

    const [dia, mes, ano] = data.split("/").map(Number);

    const dataValidada = new Date(Date.UTC(ano, mes - 1, dia));

    // Impede datas inexistentes, como 31/02/2026.
    if (
      dataValidada.getUTCFullYear() !== ano ||
      dataValidada.getUTCMonth() !== mes - 1 ||
      dataValidada.getUTCDate() !== dia
    ) {
      Alert.alert("Data inválida", "Informe uma data válida.");

      return;
    }

    const base = original;
    if (!base || base.id !== registro.id || acordoDesatualizado) return;
    void executar(() =>
      alterarDoacao(base, base.status, {
        forma_entrega: formaSelecionada,
        data_combinada: data.split("/").reverse().join("-"),
      }),
    );
  }
  function atualizarSituacao() {
    if (!registro || finalizada) return;
    if (status === "AGUARDANDO_CONFIRMACAO") {
      router.push({
        pathname: "/doacoes/[id]/confirmar",
        params: { id: registro.id },
      });
      return;
    }
    const novo =
      status === "EM_NEGOCIACAO"
        ? "AGUARDANDO_ENTREGA"
        : "AGUARDANDO_CONFIRMACAO";
    Alert.alert(
      "Atualizar situação",
      novo === "AGUARDANDO_ENTREGA"
        ? "Confirmar a combinação de entrega?"
        : "Informar que os itens foram entregues?",
      [
        { text: "Voltar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: () => void executar(() => alterarDoacao(registro, novo)),
        },
      ],
    );
  }
  function continuarContato() {
    if (registro?.conversa_id)
      router.push({
        pathname: "/conversa/[id]",
        params: { id: registro.conversa_id },
      });
  }
  function cancelar() {
    if (!registro || finalizada) return;
    Alert.alert("Cancelar doação", "A reserva dos itens será liberada.", [
      { text: "Voltar", style: "cancel" },
      {
        text: "Cancelar doação",
        style: "destructive",
        onPress: () =>
          void executar(() => alterarDoacao(registro, "CANCELADA")),
      },
    ]);
  }
  // Enquanto a primeira consulta não termina, mostra só o carregamento.
  // A mensagem de erro e as ações só aparecem quando a consulta acaba sem a doação.
  if (!doacao && carregando) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View
          style={styles.estadoVazio}
          accessibilityRole="progressbar"
          accessibilityLabel="Carregando doação"
        >
          <ActivityIndicator size="large" color="#05182C" />
          <Text style={styles.tituloTela}>Carregando doação…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!doacao) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.estadoVazio}>
          <Text style={styles.tituloTela}>Doação indisponível</Text>

          <Text style={styles.subtituloTela}>
            {erro || "Não foi possível consultar esta doação."}
          </Text>

          <AppButton
            title="Tentar novamente"
            variant="outline"
            onPress={recarregar}
          />
          <AppButton title="Voltar" variant="outline" onPress={voltar} />
        </View>
      </SafeAreaView>
    );
  }

  const situacao = rotuloSituacao(status);

  const detalhes = [
    {
      icone: {
        ios: "shippingbox",
        android: "inventory_2",
        web: "inventory_2",
      },
      rotulo: "Quantidade",
      valor: doacao.quantidade,
    },
    {
      icone: {
        ios: "clock",
        android: "schedule",
        web: "schedule",
      },
      rotulo: "Situação",
      valor: situacao,
    },
    {
      icone: {
        ios: "mappin.and.ellipse",
        android: "location_on",
        web: "location_on",
      },
      rotulo: "Cidade / Bairro",
      valor: doacao.cidadeBairro,
    },
    {
      icone: {
        ios: "calendar",
        android: "calendar_today",
        web: "calendar_today",
      },
      rotulo: "Data combinada",
      valor: combinacao?.dataCombinada ?? "A combinar",
    },
    {
      icone: {
        ios: "truck.box",
        android: "local_shipping",
        web: "local_shipping",
      },
      rotulo: "Forma de entrega",
      valor: combinacao?.formaEntrega ?? "A combinar",
    },
  ] as const;

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <KeyboardAvoidingView
        style={styles.scroll}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* CABEÇALHO */}
          <View style={styles.cabecalho}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={voltar}
              style={styles.botaoVoltar}
            >
              <SymbolView
                name={{
                  ios: "chevron.left",
                  android: "arrow_back_ios_new",
                  web: "arrow_back_ios_new",
                }}
                size={23}
                tintColor="#05182C"
              />
            </Pressable>

            <Image
              source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Bem Próximo"
            />
          </View>

          <Text style={styles.tituloTela} accessibilityRole="header">
            Detalhes da doação
          </Text>

          <Text style={styles.subtituloTela}>
            Acompanhe o status, os participantes e as informações desta doação.
          </Text>

          {/* Foto atual da publicação vinculada à doação. */}
          <View style={styles.capa}>
            <View style={styles.situacaoBadge}>
              <SymbolView
                name={{
                  ios: "clock",
                  android: "schedule",
                  web: "schedule",
                }}
                size={17}
                tintColor="#795000"
              />

              <Text style={styles.situacaoBadgeTexto}>{situacao}</Text>
            </View>

            <FotoPublicacaoImagem
              publicacaoId={registro.publicacao_id}
              fotoId={registro.foto_capa_id ?? undefined}
              metadadosDisponiveis={registro.foto_capa_id !== undefined}
              rotulo="Foto da publicação vinculada à doação"
              permitirNovaTentativa
              style={{ width: '100%', height: '100%' }}
            />
          </View>

          {/* INFORMAÇÕES DA DOAÇÃO */}
          <View style={styles.cartao}>
            <View style={styles.etiqueta}>
              <SymbolView
                name={{
                  ios: "basket",
                  android: "shopping_basket",
                  web: "shopping_basket",
                }}
                size={19}
                tintColor="#754B00"
              />

              <Text style={styles.etiquetaTexto}>{doacao.categoria}</Text>
            </View>

            <Text style={styles.tituloDoacao}>{doacao.titulo}</Text>

            <Text style={styles.descricao}>{doacao.descricao}</Text>

            {detalhes.map((detalhe) => (
              <View key={detalhe.rotulo} style={styles.linhaDetalhe}>
                <View style={styles.detalheRotulo}>
                  <SymbolView
                    name={detalhe.icone}
                    size={22}
                    tintColor="#5B6F80"
                  />

                  <Text style={styles.rotuloDetalhe}>{detalhe.rotulo}</Text>
                </View>

                <Text
                  style={[
                    styles.valorDetalhe,
                    detalhe.rotulo === "Situação" && styles.textoAtual,
                  ]}
                >
                  {detalhe.valor}
                </Text>
              </View>
            ))}
          </View>

          {/* COMBINAÇÃO DE RETIRADA OU ENTREGA */}
          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Retirada ou entrega</Text>

            <Text style={styles.descricao}>
              Combine a forma e a data de entrega dos itens com a outra pessoa.
            </Text>

            {status === "CANCELADA" ? (
              <Text style={styles.descricao}>
                Doação cancelada. Não é possível alterar a combinação.
              </Text>
            ) : status === "CONCLUIDA" || status === "AGUARDANDO_CONFIRMACAO" ? (
              <Text style={styles.descricao}>
                Entrega registrada. A combinação está preservada no histórico.
              </Text>
            ) : !combinacaoAberta ? (
              <AppButton
                title={
                  combinacao
                    ? "Alterar combinação"
                    : "Combinar retirada ou entrega"
                }
                variant="outline"
                onPress={abrirCombinacao}
              />
            ) : (
              <View style={styles.espacoBotoes}>
                {acordoDesatualizado && (
                  <View>
                    <Text accessibilityRole="alert" style={styles.descricao}>
                      A combinação foi atualizada. Seu rascunho está preservado. Revise os dados atuais antes de salvar novamente.
                    </Text>
                    <AppButton title="Revisar dados atualizados" variant="outline" onPress={revisarRascunho} disabled={ocupado || carregando || !!erro} />
                  </View>
                )}
                <Text style={styles.rotuloDetalhe}>Forma de entrega</Text>

                <AppButton
                  title="Retirada combinada"
                  variant={
                    formaSelecionada === "Retirada combinada"
                      ? undefined
                      : "outline"
                  }
                  onPress={() => setFormaSelecionada("Retirada combinada")}
                />

                <AppButton
                  title="Entrega combinada"
                  variant={
                    formaSelecionada === "Entrega combinada"
                      ? undefined
                      : "outline"
                  }
                  onPress={() => setFormaSelecionada("Entrega combinada")}
                />

                <Text style={styles.rotuloDetalhe}>Data combinada</Text>

                <TextInput
                  style={styles.campoData}
                  placeholder="DD/MM/AAAA"
                  accessibilityLabel="Data combinada"
                  editable={!ocupado}
                  value={dataSelecionada}
                  onChangeText={setDataSelecionada}
                  maxLength={10}
                />

                <AppButton
                  title={ocupado ? "Salvando…" : "Salvar combinação"}
                  disabled={ocupado || acordoDesatualizado || carregando || !!erro}
                  onPress={salvarCombinacao}
                />

                <AppButton
                  title="Cancelar"
                  variant="outline"
                  onPress={() => setCombinacaoAberta(false)}
                />
              </View>
            )}
          </View>

          {/* PARTICIPANTES */}
          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Participantes</Text>

            {doacao.participantes.map((participante) => (
              <Pressable
                key={participante.id}
                style={styles.participanteLinha}
                accessibilityRole="button"
                accessibilityLabel={`Ver participante ${participante.nome}`}
                onPress={() =>
                  Alert.alert(participante.nome, participante.papel)
                }
              >
                <View style={styles.avatar}>
                  <SymbolView
                    name={{
                      ios: "person",
                      android: "person_outline",
                      web: "person_outline",
                    }}
                    size={27}
                    tintColor="#5B6F80"
                  />
                </View>

                <View style={styles.participanteInfo}>
                  <Text style={styles.participanteNome}>
                    {participante.nome}
                  </Text>

                  <Text style={styles.participantePapel}>
                    {participante.papel}
                  </Text>

                  {false && (
                    <Text style={styles.verificado}>✓ Perfil verificado</Text>
                  )}
                </View>

                <SymbolView
                  name={{
                    ios: "chevron.right",
                    android: "chevron_right",
                    web: "chevron_right",
                  }}
                  size={21}
                  tintColor="#5B6F80"
                />
              </Pressable>
            ))}
          </View>

          {/* ANDAMENTO */}
          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Andamento</Text>

            {status === "CANCELADA" ? (
              <Text style={styles.descricao}>
                Doação cancelada. A etapa anterior ao cancelamento não está disponível no histórico.
              </Text>
            ) : ETAPAS_DOACAO.map((etapa, indice) => {
              const textoSituacao = situacaoEtapaDoacao(status, etapaAtual, indice);
              const concluida = textoSituacao === "Concluído";
              const atual = textoSituacao === "Em andamento";

              return (
                <View key={etapa.id} style={styles.etapaLinha}>
                  <View
                    style={[
                      styles.indicadorEtapa,
                      concluida && styles.indicadorConcluido,
                      atual && styles.indicadorAtual,
                    ]}
                  >
                    {concluida && (
                      <SymbolView
                        name={{
                          ios: "checkmark",
                          android: "check",
                          web: "check",
                        }}
                        size={18}
                        tintColor="#FFFFFF"
                      />
                    )}
                  </View>

                  <Text style={styles.etapaTitulo}>
                    {indice + 1}. {etapa.titulo}
                  </Text>

                  <Text
                    style={[
                      styles.etapaSituacao,
                      concluida && styles.textoConcluido,
                      atual && styles.textoAtual,
                    ]}
                  >
                    {textoSituacao}
                  </Text>
                </View>
              );
            })}
          </View>
          {/* CONTATO */}
          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Contato</Text>

            <Text style={styles.descricao}>
              Continue a conversa sobre os itens e a combinação da entrega.
            </Text>

            <AppButton
              title="Continuar contato"
              variant="outline"
              onPress={continuarContato}
              disabled={!registro?.conversa_id}
            />
          </View>
        </ScrollView>

        {/* BOTÕES FIXOS */}
        <View style={styles.footer}>
          <AppButton
            title={finalizada ? "Doação finalizada" : "Atualizar situação"}
            onPress={atualizarSituacao}
            disabled={
              finalizada ||
              ocupado ||
              (status === "AGUARDANDO_ENTREGA" &&
                registro?.doador_id !== sessao?.user.id)
            }
          />

          {status === "CONCLUIDA" && registro && (
            <AppButton
              title="Avaliar doação"
              onPress={() =>
                router.push({
                  pathname: "/doacoes/[id]/avaliar",
                  params: { id: registro.id, origem: "historico" },
                })
              }
            />
          )}
          {!finalizada && (
            <AppButton
              title="Cancelar doação"
              variant="outline"
              onPress={cancelar}
              disabled={ocupado}
            />
          )}
          <AppButton
            title="Ver histórico"
            variant="outline"
            onPress={() => router.push("/principal/perfil/historico")}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
