import { router, useLocalSearchParams } from "expo-router";

import { useState } from "react";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import {
  rotuloStatusPublicacao, tempoDesde,
  type PublicacaoPropria,
} from "@/modules/publicacao/services/proprias";
import { usePublicacaoPropria } from "../../hooks/usePublicacaoPropria";
import {
  formatarDataHistorico,
  historicoPublicacao,
} from "../../utils/acompanhamento";
import { dataIsoParaFormulario } from "../../utils/campanha";
import { OPCOES_PRIORIDADE } from "../../utils/publicacao";
import { UI } from "@/styles/tokens";

import { ConfirmarCancelamentoModal } from "../../components/ConfirmarCancelamentoModal";

type Acao = "editar" | "cancelar";

const TITULOS = {
  oferta: "Minha oferta",
  pedido: "Minha necessidade",
  campanha: "Minha campanha",
  instituicao: "Minha publicação",
} as const;

const TIPOS = {
  oferta: "Oferta",
  pedido: "Pedido",
  campanha: "Campanha",
  instituicao: "Instituição",
} as const;

const SITUACOES = {
  oferta: ["Disponível", "Em andamento", "Concluída"],
  pedido: ["Aberto", "Em andamento", "Atendido"],
  campanha: ["Aberta", "Encerrada"],
  instituicao: ["Ativa", "Em andamento", "Concluída"],
};

function iconeCategoria(categoria: string): SymbolViewProps["name"] {
  if (
    categoria.toLowerCase().includes("roup") ||
    categoria.toLowerCase().includes("vestu")
  ) {
    return {
      ios: "tshirt",
      android: "checkroom",
      web: "checkroom",
    };
  }

  if (categoria.toLowerCase().includes("educa")) {
    return {
      ios: "book.closed",
      android: "menu_book",
      web: "menu_book",
    };
  }

  return {
    ios: "basket",
    android: "shopping_basket",
    web: "shopping_basket",
  };
}

function mensagemSituacao(publicacao: PublicacaoPropria): string {
  switch (publicacao.status) {
    case "CANCELADA":
      return "Esta publicação foi cancelada.";

    case "CONCLUIDA":
      return "Esta publicação foi concluída.";

    case "PAUSADA":
      return "Esta publicação está pausada.";

    case "EXPIRADA":
      return "O prazo desta publicação expirou.";
  }

  switch (publicacao.tipo) {
    case "oferta":
      return "Sua oferta está visível para pessoas próximas.";

    case "pedido":
      return "Seu pedido está visível para pessoas próximas.";

    case "campanha":
      return "Sua campanha está visível para pessoas próximas.";

    default:
      return "Sua publicação está visível.";
  }
}

function voltar() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/publicacao/minhas");
  }
}

export default function DetalhesPublicacaoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  const consulta=usePublicacaoPropria(typeof id==='string'?id:'');

  const [
    cancelamentoAberto,
    setCancelamentoAberto,
  ] = useState(false);

  const publicacao=consulta.publicacao;
  if(consulta.carregando) return <SafeAreaView style={styles.safeArea}><ActivityIndicator size="large" color={UI.orange}/></SafeAreaView>;

  if (!publicacao) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.naoEncontrada}>
          <Text style={styles.titulo}>Publicação não encontrada</Text>

          <Text style={styles.descricao}>
            {consulta.erro ?? 'Esta publicação não foi encontrada.'}
          </Text>

          {consulta.erro && <AppButton title="Tentar novamente" onPress={consulta.recarregar}/>}
          <AppButton
            title="Voltar às publicações"
            onPress={() => router.replace("/publicacao/minhas")}
          />
        </View>
      </SafeAreaView>
    );
  }

  const statusAtual = rotuloStatusPublicacao(publicacao);
  const historico = historicoPublicacao(publicacao);

  const baseSituacao=SITUACOES[publicacao.tipo];
  const opcoesSituacao=baseSituacao.includes(statusAtual)?baseSituacao:[...baseSituacao,statusAtual];
  const ativa=publicacao.status==="ATIVA";
  const editavel=ativa&&!publicacao.doacoesVinculadas;
  const cancelavel=ativa&&!publicacao.doacoesEmAndamento;
  const interessados = publicacao.interessados ?? [];
  const totalInteressados = publicacao.totalInteressados ?? interessados.length;

  const tituloPessoas =
    publicacao.tipo === "campanha"
      ? "Apoiadores"
      : publicacao.tipo === "pedido"
        ? "Ofertas de ajuda"
        : "Interessados";


  function irParaAcao(acao: Acao) {
    if (!publicacao) return;

    if (acao === "cancelar") {
      if (!cancelavel) { return; }

      if (
        publicacao.tipo === "oferta" ||
        publicacao.tipo === "pedido" ||
        publicacao.tipo === "campanha"
      ) {
        setCancelamentoAberto(true);
      }

      return;
    }

    if (acao === "editar") {
      if (!editavel) { return; }

      if (
        publicacao.tipo === "oferta" ||
        publicacao.tipo === "pedido" ||
        publicacao.tipo === "campanha"
      ) {
        router.push({
          pathname: "/publicacao/editar/[id]",
          params: {
            id: publicacao.id,
          },
        });

        return;
      }
    }

    router.push({
      pathname: "/publicacao/acao",
      params: {
        id: publicacao.id,
        acao,
      },
    });
  }


  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.container}>
        {/* Cabeçalho fixo */}
        <View
          style={styles.cabecalho}
          accessibilityLabel={TITULOS[publicacao.tipo]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar às minhas publicações"
            onPress={voltar}
            style={styles.voltar}
          >
            <SymbolView
              name={{
                ios: "chevron.left",
                android: "arrow_back",
                web: "arrow_back",
              }}
              size={22}
              tintColor={UI.navy}
            />
          </Pressable>

          <Image
            source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
            resizeMode="contain"
            style={styles.logo}
            accessibilityLabel="Bem Próximo"
          />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
        >
          {/* Foto ilustrativa */}
          <View style={styles.foto}>
            <SymbolView
              name={{
                ios: "photo",
                android: "image",
                web: "image",
              }}
              size={23}
              tintColor={UI.muted}
            />

            <Text style={styles.textoFoto}>
              foto da {TIPOS[publicacao.tipo].toLowerCase()}
            </Text>
          </View>

          {/* Categoria */}
          <View style={styles.categoria}>
            <SymbolView
              name={iconeCategoria(publicacao.categoria)}
              size={18}
              tintColor="#835500"
            />

            <Text style={styles.categoriaTexto}>{publicacao.categoria}</Text>
          </View>

          {/* Título e etiqueta de status */}
          <View style={styles.tituloLinha}>
            <Text style={styles.titulo} accessibilityRole="header">
              {publicacao.titulo}
            </Text>

            <View style={[styles.status, ativa && publicacao.tipo==="pedido" && styles.statusPedido, ativa && publicacao.tipo==="campanha" && styles.statusCampanha, !ativa && styles.statusEncerrado]}>
              <Text
                style={[
                  styles.statusTexto,
                  ativa && publicacao.tipo==="pedido" && styles.statusTextoPedido,
                  ativa && publicacao.tipo==="campanha" && styles.statusTextoCampanha,
                  !ativa && styles.statusTextoEncerrado,
                ]}
              >
                {statusAtual}
              </Text>
            </View>
          </View>

          <Text style={styles.descricao}>{mensagemSituacao(publicacao)}</Text>

          {/* Informações */}
          <View style={styles.informacoes}>
            {publicacao.tipo==="campanha" && <>
              <LinhaInformacao icone={{ios:"calendar",android:"calendar_today",web:"calendar_today"}} rotulo="Prazo" valor={`até ${dataIsoParaFormulario(publicacao.campanha?.fim) || "não informado"}`}/><View style={styles.separador}/>
              <LinhaInformacao icone={{ios:"shippingbox",android:"local_shipping",web:"local_shipping"}} rotulo="Entrega" valor={publicacao.campanha?.forma_entrega || "Não informada"}/><View style={styles.separador}/>
            </>}
            <LinhaInformacao
              icone={{
                ios: "shippingbox",
                android: "inventory_2",
                web: "inventory_2",
              }}
              rotulo="Quantidade"
              valor={publicacao.quantidadeTexto}
            />
            {publicacao.tipo==="pedido" && <>
              <View style={styles.separador}/><LinhaInformacao icone={{ios:"exclamationmark.triangle",android:"warning",web:"warning"}} rotulo="Urgência" valor={publicacao.itens.map(i=>`${i.nome}: ${OPCOES_PRIORIDADE.find(o=>o.valor===i.prioridade)?.rotulo ?? "Não informada"}`).join(" · ")}/>
              <View style={styles.separador}/><LinhaInformacao icone={{ios:"arrow.2.squarepath",android:"sync",web:"sync"}} rotulo="Recorrência" valor={publicacao.recorrente?"Recorrente":"Pontual"}/>
            </>}
            <View style={styles.separador} />

            <LinhaInformacao
              icone={{
                ios: "mappin.and.ellipse",
                android: "location_on",
                web: "location_on",
              }}
              rotulo="Cidade / Bairro"
              valor={publicacao.local}
            />

            <View style={styles.separador} />

            <LinhaInformacao
              icone={{
                ios: "person.2",
                android: "group",
                web: "group",
              }}
              rotulo={tituloPessoas}
              valor={String(totalInteressados)}
            />
          </View>

          {publicacao.tipo==="campanha" && <View style={styles.informacoes}>
            {publicacao.itens.map(item=>{
              const quantidade=publicacao.arrecadacao.find(i=>i.item_publicacao_id===item.id)?.arrecadado;
              return <View key={item.id} style={styles.progressoItem}>
                <View style={styles.progressoLinha}><Text style={styles.progressoTexto}>Arrecadado</Text><Text style={styles.progressoTexto}>{quantidade===undefined?"Não disponível":`${quantidade} de ${item.quantidade} ${item.unidade} · ${item.nome}`}</Text></View>
                {quantidade!==undefined && <View style={styles.progressoTrilho}><View style={[styles.progressoPreenchido,{width:`${Math.min(100,100*quantidade/item.quantidade)}%`}]}/></View>}
              </View>;
            })}
          </View>}
          {/* Situação atual: somente visualização */}
          <View style={styles.secao}>
            <Text style={styles.secaoTitulo}>Situação</Text>

            <View
              style={styles.situacaoContainer}
              accessibilityLabel={`Situação atual: ${statusAtual}`}
            >
              {opcoesSituacao.map((opcao) => {
                const selecionada = opcao === statusAtual;

                return (
                  <View
                    key={opcao}
                    style={[
                      styles.situacaoItem,
                      selecionada && styles.situacaoAtiva,
                    ]}
                  >
                    <Text
                      style={[
                        styles.situacaoTexto,
                        selecionada && styles.situacaoTextoAtivo,
                      ]}
                    >
                      {opcao}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Histórico de acompanhamento (UI-D04) */}
          <View style={styles.secao}>
            <Text style={styles.secaoTitulo}>Histórico</Text>

            {publicacao.historicoParcial && (
              <Text style={styles.historicoMotivo}>Histórico parcial. Algumas mudanças anteriores não estão disponíveis.</Text>
            )}
            {historico.length === 0 && (
              <Text style={styles.historicoMotivo}>Nenhum evento registrado.</Text>
            )}
            <View style={styles.historicoLista}>
              {historico.map((evento, indice) => (
                <View
                  key={evento.id}
                  style={styles.historicoItem}
                  accessibilityLabel={`${evento.rotulo}, ${formatarDataHistorico(evento.data)}`}
                >
                  <View
                    style={[
                      styles.historicoMarcador,
                      indice === historico.length - 1 && !publicacao.historicoParcial && styles.historicoMarcadorAtual,
                    ]}
                  />
                  <Text style={styles.historicoTexto}>{evento.rotulo}{evento.motivo ? ` — ${evento.motivo}` : ""}</Text>
                  <Text style={styles.historicoData}>
                    {formatarDataHistorico(evento.data)}
                  </Text>
                </View>
              ))}
            </View>

            {publicacao.motivoCancelamento && !historico.some((evento) => evento.motivo) ? (
              <Text style={styles.historicoMotivo}>
                Motivo do cancelamento: {publicacao.motivoCancelamento}
              </Text>
            ) : null}
          </View>

          {/* Interessados / ofertas de ajuda / apoiadores */}
          <View style={styles.secao}>
            <Text style={styles.secaoTitulo}>{tituloPessoas}</Text>

            {interessados.length === 0 ? (
              <View style={styles.vazio}>
                <Text style={styles.vazioTexto}>
                  Nenhuma interação registrada nesta publicação.
                </Text>
              </View>
            ) : (
              interessados.map((interessado) => (
                <View key={interessado.conversa_id} style={styles.interessadoCard}>
                  <View style={styles.avatar}>
                    <SymbolView
                      name={{
                        ios: "person",
                        android: "person",
                        web: "person",
                      }}
                      size={24}
                      tintColor={UI.muted}
                    />
                  </View>

                  <View style={styles.interessadoDados}>
                    <Text style={styles.interessadoNome} numberOfLines={1}>
                      {interessado.nome}
                    </Text>

                    <Text style={styles.interessadoDescricao} numberOfLines={1}>
                      {publicacao.tipo==="pedido"?"Quer doar":publicacao.tipo==="campanha"?"Quer apoiar":"Quer receber"} · {tempoDesde(interessado.criada_em)}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Conversar com ${interessado.nome}`}
                    onPress={() => router.push({pathname:"/conversa/[id]",params:{id:interessado.conversa_id}})}
                    style={styles.botaoMensagem}
                  >
                    <SymbolView
                      name={{
                        ios: "bubble.left",
                        android: "chat_bubble_outline",
                        web: "chat_bubble_outline",
                      }}
                      size={23}
                      tintColor={UI.navy}
                    />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </ScrollView>

        {/* Botões fixos no rodapé */}
        <View style={styles.rodape}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Editar publicação"
            accessibilityState={{ disabled: !editavel }}
            disabled={!editavel}
            onPress={() => irParaAcao("editar")}
            style={({ pressed }) => [
              styles.botaoAcao,
              styles.botaoEditar,
              !editavel && styles.desabilitado,
              pressed && styles.pressionado,
            ]}
          >
            <SymbolView
              name={{
                ios: "square.and.pencil",
                android: "edit",
                web: "edit",
              }}
              size={21}
              tintColor={UI.teal}
            />

            <Text style={styles.textoEditar}>Editar publicação</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar publicação"
            accessibilityState={{ disabled: !cancelavel }}
            disabled={!cancelavel}
            onPress={() => irParaAcao("cancelar")}
            style={({ pressed }) => [
              styles.botaoAcao,
              styles.botaoCancelar,
              !cancelavel && styles.desabilitado,
              pressed && styles.pressionado,
            ]}
          >
            <SymbolView
              name={{
                ios: "trash",
                android: "delete_outline",
                web: "delete_outline",
              }}
              size={21}
              tintColor={UI.error}
            />


            <Text style={styles.textoCancelar}>
              Cancelar publicação
            </Text>
          </Pressable>
        </View>
      </View>


      {cancelamentoAberto ? (
        <ConfirmarCancelamentoModal
          key={publicacao.id}
          publicacaoId={publicacao.id}
          onFechar={() => {
            setCancelamentoAberto(false);
          }}
          onConcluir={() => {
            setCancelamentoAberto(false);
            router.dismissTo("/publicacao/minhas");
          }}
        />
      ) : null}


    </SafeAreaView>
  );
}


function LinhaInformacao({
  icone,
  rotulo,
  valor,
}: {
  icone: SymbolViewProps["name"];
  rotulo: string;
  valor: string;
}) {
  return (
    <View style={styles.linhaInformacao}>
      <View style={styles.linhaEsquerda}>
        <SymbolView name={icone} size={21} tintColor={UI.muted} />

        <Text style={styles.informacaoRotulo}>{rotulo}</Text>
      </View>

      <Text style={styles.informacaoValor}>
        {valor}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    paddingHorizontal: 20,
  },

  // Cabeçalho
  cabecalho: {
    height: 76,
    justifyContent: "center",
    alignItems: "center",
  },
  voltar: {
    position: "absolute",
    left: 0,
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  logo: {
    width: 170,
    height: 62,
  },

  scroll: {
    flex: 1,
  },
  conteudo: {
    paddingBottom: 24,
  },

  // Imagem
  foto: {
    width: "100%",
    height: 165,
    borderRadius: 18,
    backgroundColor: "#EAE6D8",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
    marginBottom: 14,
  },
  textoFoto: {
    fontSize: 14,
    fontWeight: "800",
    color: UI.muted,
  },

  // Categoria
  categoria: {
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 7,
    alignItems: "center",
    borderRadius: 18,
    backgroundColor: "#FFF0C4",
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  categoriaTexto: {
    fontSize: 14,
    fontWeight: "800",
    color: "#835500",
  },

  // Título
  tituloLinha: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  titulo: {
    flex: 1,
    fontSize: 27,
    lineHeight: 31,
    fontWeight: "800",
    color: UI.navy,
  },
  status: {
    marginTop: 4,
    backgroundColor: "#DFF3E6",
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 0,
    maxWidth: "44%",
  },
  statusTexto: {
    fontSize: 12,
    fontWeight: "800",
    color: "#18713D",
    textAlign: "center",
  },
  statusPedido:{backgroundColor:'#FFF0C4'},
  statusCampanha:{backgroundColor:'#DCECF2'},
  statusTextoPedido:{color:'#805000'},
  statusTextoCampanha:{color:'#16445A'},
  progressoItem:{gap:8,paddingVertical:8},
  progressoLinha:{flexDirection:'row',justifyContent:'space-between',gap:8,flexWrap:'wrap'},
  progressoTexto:{color:UI.navy,fontSize:13,fontWeight:'800'},
  progressoTrilho:{height:10,borderRadius:8,backgroundColor:'#EAE6D8',overflow:'hidden'},
  progressoPreenchido:{height:10,borderRadius:8,backgroundColor:UI.orange},
  statusEncerrado: {
    backgroundColor: "#F0EBE3",
  },
  statusTextoEncerrado: {
    color: UI.muted,
  },
  descricao: {
    fontSize: 14,
    lineHeight: 22,
    color: UI.muted,
    marginBottom: 14,
  },

  // Informações
  informacoes: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 17,
    backgroundColor: UI.surface,
    paddingHorizontal: 15,
    paddingVertical: 7,
    marginBottom: 14,
  },
  linhaInformacao: {
    minHeight: 50,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  linhaEsquerda: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  informacaoRotulo: {
    fontSize: 13,
    fontWeight: "700",
    color: UI.muted,
    flexShrink: 1,
  },
  informacaoValor: {
    flex: 1,
    textAlign: "right",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "800",
    color: UI.navy,
  },
  separador: {
    height: 1,
    backgroundColor: UI.border,
  },

  // Situação
  secao: {
    marginBottom: 15,
    gap: 9,
  },
  secaoTitulo: {
    fontSize: 16,
    fontWeight: "800",
    color: UI.navy,
  },
  situacaoContainer: {
    flexDirection: "row",
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 16,
    padding: 4,
  },
  situacaoItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingHorizontal: 3,
  },
  situacaoAtiva: {
    backgroundColor: "#FFF0C4",
    borderWidth: 1,
    borderColor: UI.orange,
  },
  situacaoTexto: {
    color: UI.muted,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  situacaoTextoAtivo: {
    color: UI.navy,
    fontWeight: "800",
  },

  // Histórico
  historicoLista: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  historicoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 40,
  },
  historicoMarcador: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: UI.border,
  },
  historicoMarcadorAtual: {
    backgroundColor: UI.orange,
  },
  historicoTexto: {
    flex: 1,
    color: UI.navy,
    fontSize: 14,
    fontWeight: "700",
  },
  historicoData: {
    color: UI.muted,
    fontSize: 13,
  },
  historicoMotivo: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 19,
  },

  // Interessados
  interessadoCard: {
    minHeight: 71,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#EAE6D8",
    alignItems: "center",
    justifyContent: "center",
  },
  interessadoDados: {
    flex: 1,
    minWidth: 0,
  },
  interessadoNome: {
    color: UI.navy,
    fontSize: 15,
    fontWeight: "800",
  },
  interessadoDescricao: {
    color: UI.muted,
    fontSize: 13,
    marginTop: 2,
  },
  botaoMensagem: {
    width: 47,
    height: 47,
    borderRadius: 24,
    backgroundColor: UI.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  vazio: {
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    borderRadius: 15,
    padding: 20,
  },
  vazioTexto: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },

  // Rodapé fixo
  rodape: {
    backgroundColor: UI.background,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 12,
  },
  botaoAcao: {
    minHeight: 55,
    borderRadius: 15,
    borderWidth: 1.5,
    backgroundColor: UI.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  botaoEditar: {
    borderColor: UI.teal,
  },
  textoEditar: {
    color: UI.teal,
    fontSize: 17,
    fontWeight: "800",
  },
  botaoCancelar: {
    borderColor: UI.error,
  },
  textoCancelar: {
    color: UI.error,
    fontSize: 17,
    fontWeight: "800",
  },
  pressionado: {
    opacity: 0.7,
  },
  desabilitado: {
    opacity: 0.45,
  },

  // Publicação inexistente
  naoEncontrada: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 20,
  },
});
