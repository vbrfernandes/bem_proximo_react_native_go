import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import {
  ETAPAS_DOACAO,
  obterDoacaoMock,
  obterEtapaSimulada,
  salvarEtapaSimulada,
  obterMensagensSimuladas,
  adicionarMensagemSimulada,
  limparMensagensSimuladas,
  chaveSimulacao,
  obterCombinacaoSimulada,
  salvarCombinacaoSimulada,
  limparCombinacaoSimulada,
  type FormaEntregaSimulada,
} from "@/modules/doacoes/doacoes.mock";

import { styles } from "./doacoes.styles";

// A confirmação final pertence à UI-E03 (#190).
const ULTIMA_ETAPA_SIMULADA = 2;

export default function DetalhesDoacaoScreen() {
  const { sessao } = useSessao();

  if (!sessao) return null;

  return (
    <DetalhesDoacaoConteudo key={sessao.user.id} usuarioId={sessao.user.id} />
  );
}

function DetalhesDoacaoConteudo({ usuarioId }: { usuarioId: string }) {
  const { id, publicacaoId } = useLocalSearchParams<{
    id: string;
    publicacaoId?: string;
  }>();

  const dados =
    typeof publicacaoId === "string"
      ? obterDoacaoMock(publicacaoId, usuarioId)
      : null;

  const doacao = dados?.id === id ? dados : null;

  const doacaoId = doacao
    ? chaveSimulacao(usuarioId, doacao.id)
    : undefined;

  // Recupera a etapa armazenada ou inicia
  // uma nova negociação na primeira etapa.
  const [etapaAtual, setEtapaAtual] = useState(() =>
    doacaoId ? obterEtapaSimulada(doacaoId) : 0,
  );

  useFocusEffect(
    useCallback(() => {
      setEtapaAtual(doacaoId ? obterEtapaSimulada(doacaoId) : 0);
    }, [doacaoId]),
  );

  const [historicoAberto, setHistoricoAberto] = useState(false);

  const [combinacao, setCombinacao] = useState(
    () => doacaoId
      ? obterCombinacaoSimulada(doacaoId)
      : null,
  );

  const [combinacaoAberta, setCombinacaoAberta] =
    useState(false);

  const [formaSelecionada, setFormaSelecionada] =
    useState<FormaEntregaSimulada | null>(null);

  const [dataSelecionada, setDataSelecionada] =
    useState("");

  useFocusEffect(
    useCallback(() => {
      setCombinacao(
        doacaoId
          ? obterCombinacaoSimulada(doacaoId)
          : null,
      );
    }, [doacaoId]),
  );

  const [contatoAberto, setContatoAberto] = useState(false);

  const [mensagemContato, setMensagemContato] = useState("");

  const [mensagensSimuladas, setMensagensSimuladas] = useState<string[]>(() =>
    doacaoId ? obterMensagensSimuladas(doacaoId) : [],
  );

  useFocusEffect(
    useCallback(() => {
      setMensagensSimuladas(doacaoId ? obterMensagensSimuladas(doacaoId) : []);
    }, [doacaoId]),
  );

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/principal/explorar");
    }
  }
  function abrirCombinacao() {
    setFormaSelecionada(
      combinacao?.formaEntrega ?? null,
    );

    setDataSelecionada(
      combinacao?.dataCombinada ?? "",
    );

    setCombinacaoAberta(true);
  }

  function salvarCombinacao() {
    if (!doacaoId) return;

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
      Alert.alert(
        "Data inválida",
        "Informe a data no formato DD/MM/AAAA.",
      );

      return;
    }

    const [dia, mes, ano] =
      data.split("/").map(Number);

    const dataValidada =
      new Date(Date.UTC(ano, mes - 1, dia));

    // Impede datas inexistentes, como 31/02/2026.
    if (
      dataValidada.getUTCFullYear() !== ano ||
      dataValidada.getUTCMonth() !== mes - 1 ||
      dataValidada.getUTCDate() !== dia
    ) {
      Alert.alert(
        "Data inválida",
        "Informe uma data válida.",
      );

      return;
    }

    const novaCombinacao = {
      formaEntrega: formaSelecionada,
      dataCombinada: data,
    };

    salvarCombinacaoSimulada(
      doacaoId,
      novaCombinacao,
    );

    setCombinacao(novaCombinacao);

    setCombinacaoAberta(false);

    Alert.alert(
      "Combinação registrada",
      "As informações foram salvas somente nesta simulação.",
    );
  }
  function alterarEtapa(novaEtapa: number) {
    if (!doacaoId) return;

    salvarEtapaSimulada(
      doacaoId,
      novaEtapa,
    );

    setEtapaAtual(novaEtapa);
  }
  function reiniciarSimulacao() {
    if (!doacaoId) return;

    alterarEtapa(0);

    limparMensagensSimuladas(doacaoId);

    limparCombinacaoSimulada(doacaoId);

    setMensagensSimuladas([]);

    setMensagemContato("");

    setContatoAberto(false);

    setCombinacao(null);

    setCombinacaoAberta(false);

    setFormaSelecionada(null);

    setDataSelecionada("");
  }
  function atualizarSituacao() {
    if (etapaAtual >= ULTIMA_ETAPA_SIMULADA) {
      Alert.alert(
        "Entrega em andamento",
        "A confirmação final pertence à UI-E03 (#190). Você pode reiniciar a simulação para testar as etapas.",
        [
          {
            text: "Cancelar",
            style: "cancel",
          },
          {
            text: "Reiniciar simulação",
            onPress: reiniciarSimulacao,
          },
        ],
      );
      return;
    }

    const proximaEtapa = ETAPAS_DOACAO[etapaAtual + 1];

    Alert.alert(
      "Atualizar situação",
      `Avançar para "${proximaEtapa.titulo}" nesta simulação?`,
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Avançar",
          onPress: () => {
            alterarEtapa(Math.min(etapaAtual + 1, ULTIMA_ETAPA_SIMULADA));
          },
        },
      ],
    );
  }

  function continuarContato() {
    if (!doacao) return;

    setContatoAberto(true);
  }

  function enviarMensagemSimulada() {
    if (!doacaoId) return;

    const texto = mensagemContato.trim();

    if (!texto) return;

    const mensagensAtualizadas =
      adicionarMensagemSimulada(
        doacaoId,
        texto,
      );

    setMensagensSimuladas(
      mensagensAtualizadas,
    );

    setMensagemContato("");
  }

  if (!doacao) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.estadoVazio}>
          <Text style={styles.tituloTela}>Doação não encontrada</Text>

          <Text style={styles.subtituloTela}>
            Esta negociação simulada não está disponível.
          </Text>

          <AppButton
            title="Voltar para explorar"
            variant="outline"
            onPress={voltar}
          />
        </View>
      </SafeAreaView>
    );
  }

  const etapaSelecionada =
    ETAPAS_DOACAO[etapaAtual] ??
    ETAPAS_DOACAO[0];

  const situacao =
    etapaSelecionada.rotuloSituacao;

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

          <View style={styles.avisoMock}>
            <Text style={styles.avisoMockTexto}>
              Negociação simulada. As etapas, mensagens e
              combinações de entrega não alteram registros reais.
            </Text>
          </View>

          {/* FOTO ILUSTRATIVA */}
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

            <View style={styles.capaCentro}>
              <SymbolView
                name={{
                  ios: "photo",
                  android: "image",
                  web: "image",
                }}
                size={23}
                tintColor="#5B6F80"
              />

              <Text style={styles.capaTexto}>foto da doação</Text>
            </View>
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
            <Text style={styles.tituloSecao}>
              Retirada ou entrega
            </Text>

            <Text style={styles.descricao}>
              Combine a forma e a data de entrega dos itens
              nesta negociação simulada.
            </Text>

            {!combinacaoAberta ? (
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
                <Text style={styles.rotuloDetalhe}>
                  Forma de entrega
                </Text>

                <AppButton
                  title="Retirada combinada"
                  variant={
                    formaSelecionada === "Retirada combinada"
                      ? undefined
                      : "outline"
                  }
                  onPress={() =>
                    setFormaSelecionada("Retirada combinada")
                  }
                />

                <AppButton
                  title="Entrega combinada"
                  variant={
                    formaSelecionada === "Entrega combinada"
                      ? undefined
                      : "outline"
                  }
                  onPress={() =>
                    setFormaSelecionada("Entrega combinada")
                  }
                />

                <Text style={styles.rotuloDetalhe}>
                  Data combinada
                </Text>

                <TextInput
                  style={styles.campoData}
                  placeholder="DD/MM/AAAA"
                  accessibilityLabel="Data combinada"
                  value={dataSelecionada}
                  onChangeText={setDataSelecionada}
                  maxLength={10}
                />

                <AppButton
                  title="Salvar combinação"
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
                  Alert.alert(
                    participante.nome,
                    `${participante.papel} fictícia desta negociação. Nenhum perfil real é consultado.`,
                  )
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
                  <Text style={styles.participanteNome}>{participante.nome}</Text>

                  <Text style={styles.participantePapel}>
                    {participante.papel}
                  </Text>

                  {participante.perfilVerificado && (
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

            {ETAPAS_DOACAO.map((etapa, indice) => {
              const concluida = indice < etapaAtual;
              const atual = indice === etapaAtual;

              const textoSituacao = concluida
                ? "Concluído"
                : atual
                  ? "Em andamento"
                  : "Pendente";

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

            {!contatoAberto && (
              <AppButton
                title="Continuar contato"
                variant="outline"
                onPress={continuarContato}
              />
            )}

            {contatoAberto && (
              <View style={styles.espacoBotoes}>
                <View style={styles.avisoMock}>
                  <Text style={styles.avisoMockTexto}>
                    Conversa simulada. Nenhuma mensagem será enviada a um usuário
                    real.
                  </Text>
                </View>

                <Text style={styles.participanteNome}>
                  {doacao.publicacao.tipo === "pedido"
                    ? doacao.participantes[1].nome
                    : doacao.participantes[0].nome}
                </Text>

                {mensagensSimuladas.length === 0 && (
                  <Text style={styles.textoAuxiliar}>
                    Nenhuma mensagem simulada.
                  </Text>
                )}

                {mensagensSimuladas.map((mensagem, indice) => (
                  <View key={indice} style={styles.mensagemEnviada}>
                    <Text style={styles.historicoTexto}>Você</Text>

                    <Text style={styles.descricao}>{mensagem}</Text>
                  </View>
                ))}

                <TextInput
                  style={styles.campoMensagem}
                  placeholder="Digite sua mensagem..."
                  accessibilityLabel="Mensagem simulada"
                  value={mensagemContato}
                  onChangeText={setMensagemContato}
                  maxLength={1000}
                  multiline
                />

                <AppButton
                  title="Enviar mensagem simulada"
                  onPress={enviarMensagemSimulada}
                  disabled={!mensagemContato.trim()}
                />

                <AppButton
                  title="Fechar conversa"
                  variant="outline"
                  onPress={() => setContatoAberto(false)}
                />
              </View>
            )}
          </View>
        </ScrollView>

        {/* BOTÕES FIXOS */}
        <View style={styles.footer}>
          <AppButton title="Atualizar situação" onPress={atualizarSituacao} />

          <AppButton
            title="Ver histórico"
            variant="outline"
            onPress={() => setHistoricoAberto(true)}
          />
        </View>

      </KeyboardAvoidingView>
      {/* HISTÓRICO LOCAL DA NEGOCIAÇÃO */}
      <Modal
        visible={historicoAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setHistoricoAberto(false)}
      >
        <View style={styles.modalFundo}>
          <View style={styles.modalConteudo}>
            <Text style={styles.tituloSecao}>Histórico da negociação</Text>

            <Text style={styles.descricao}>
              Etapas alcançadas nesta simulação:
            </Text>

            {ETAPAS_DOACAO.slice(0, etapaAtual + 1).map((etapa, indice) => (
              <View key={etapa.id} style={styles.historicoLinha}>
                <Text style={styles.historicoTexto}>
                  {indice + 1}. {etapa.titulo}
                </Text>
              </View>
            ))}

            <Text style={styles.textoAuxiliar}>
              Este histórico é somente visual e não representa o histórico de
              doações da UI-E03.
            </Text>

            <AppButton
              title="Fechar histórico"
              variant="outline"
              onPress={() => setHistoricoAberto(false)}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
