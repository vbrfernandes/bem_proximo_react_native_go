import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { ETAPAS_DOACAO, obterDoacaoMock } from "@/modules/doacoes/doacoes.mock";
import { abrirConversaDaPublicacao } from "@/modules/mensagens/services/conversas";

import { styles } from "./doacoes.styles";

// A confirmação final pertence à UI-E03 (#190).
const ULTIMA_ETAPA_SIMULADA = 2;

export default function DetalhesDoacaoScreen() {
  const { id, publicacaoId } = useLocalSearchParams<{
    id: string;
    publicacaoId?: string;
  }>();

  const dados =
    typeof publicacaoId === "string" ? obterDoacaoMock(publicacaoId) : null;

  const doacao = dados?.id === id ? dados : null;

  // A publicação de cesta básica começa com a entrega
  // em andamento para reproduzir o protótipo da Tela 30.
  // Outras publicações continuam na etapa inicial.
  const [etapaAtual, setEtapaAtual] = useState(
    dados?.publicacao.id === "1" ? 2 : 0,
  );

  const [historicoAberto, setHistoricoAberto] = useState(false);

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/principal/explorar");
    }
  }

  function atualizarSituacao() {

    if (etapaAtual >= ULTIMA_ETAPA_SIMULADA) {
      Alert.alert(
        'Entrega em andamento',
        'A confirmação final pertence à UI-E03 (#190). Você pode reiniciar a simulação para testar as etapas.',
        [
          {
            text: 'Cancelar',
            style: 'cancel',
          },
          {
            text: 'Reiniciar simulação',
            onPress: () => setEtapaAtual(0),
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
            setEtapaAtual((atual) =>
              Math.min(atual + 1, ULTIMA_ETAPA_SIMULADA),
            );
          },
        },
      ],
    );
  }

  function continuarContato() {
    if (!doacao) return;

    // Em pedidos, falamos com a donatária.
    // Em ofertas, falamos com a doadora.
    const participante =
      doacao.publicacao.tipo === "pedido"
        ? doacao.participantes[1]
        : doacao.participantes[0];

    // Serviço já existente da UI-E01.
    // Cria ou reutiliza somente uma conversa em memória.
    const conversaId = abrirConversaDaPublicacao(
      {
        id: doacao.publicacao.id,
        titulo: doacao.publicacao.titulo,
        local: doacao.publicacao.local,
      },
      {
        usuario_id: participante.id,
        nome: participante.nome,
        perfil_verificado: participante.perfilVerificado,
      },
    );

    router.push({
      pathname: "/conversa/[id]",
      params: {
        id: conversaId,
      },
    });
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

  const situacao =
    etapaAtual === 0
      ? "Contato iniciado"
      : etapaAtual === 1
        ? "Doação confirmada"
        : "Em andamento";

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
      valor: doacao.dataCombinada,
    },
    {
      icone: {
        ios: "truck.box",
        android: "local_shipping",
        web: "local_shipping",
      },
      rotulo: "Forma de entrega",
      valor: doacao.formaEntrega,
    },
  ] as const;

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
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

        {/* FOTO ILUSTRATIVA */}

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

          <AppButton
            title="Continuar contato"
            variant="outline"
            onPress={continuarContato}
          />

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
