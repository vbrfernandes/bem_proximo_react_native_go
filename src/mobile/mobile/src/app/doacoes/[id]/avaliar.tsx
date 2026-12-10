import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppButton } from "@/components/ui/AppButton";
import {
  CampoFeedback,
  estilosFeedback,
  FormularioFeedback,
} from "@/components/ui/FormularioFeedback";
import { useDoacoes, resumoDoacao } from "@/modules/doacoes/service";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { Avatar } from "@/modules/mensagens/components/Avatar";
import {
  avaliar,
  useContextoAvaliacao,
  useEnvioFeedback,
} from "@/modules/feedback/service";
import { spacing, UI } from "@/styles/tokens";

import { AvaliacaoEnviada } from "@/modules/feedback/AvaliacaoEnviada";

const notas = [1, 2, 3, 4, 5];
const opcoes = [
  "Pontual",
  "Cordial",
  "Item como descrito",
  "Combinou bem",
] as const;
type Opcao = (typeof opcoes)[number];

export default function AvaliarDoacaoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessao } = useSessao();
  return <FormularioAvaliacaoDoacao key={`${id}:${sessao?.user.id}`} />;
}
function FormularioAvaliacaoDoacao() {
  const { id, origem } = useLocalSearchParams<{
    id: string;
    origem?: string;
  }>();
  const { sessao } = useSessao();
  const { doacoes, carregando, erro: erroDoacao, recarregar } = useDoacoes(id);
  const elegibilidade = useContextoAvaliacao("doacoes", id);
  const envio = useEnvioFeedback();
  const registro = doacoes.find((d) => d.status === "CONCLUIDA");
  const doacao = registro ? resumoDoacao(registro, sessao?.user.id) : null;
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [opcoesSelecionadas, setOpcoesSelecionadas] = useState<Opcao[]>([]);
  const [erro, setErro] = useState("");

  function voltar() {
    if (router.canGoBack()) router.back();
    else if (origem === "historico")
      router.replace("/principal/perfil/historico");
    else router.replace("/principal/explorar");
  }

  function finalizar() {
    router.replace("/principal/perfil/historico");
  }

  function enviar() {
    if (!doacao || !elegibilidade.contexto?.pode_avaliar) return;
    if (!nota) {
      setErro("Selecione uma nota de 1 a 5.");
      return;
    }
    setErro("");
    void envio.enviar((signal) =>
      avaliar(
        { doacao_id: id },
        { nota, comentario, feedback: opcoesSelecionadas },
        signal,
      ),
    );
  }

  const podeAvaliar =
    !!doacao && !!elegibilidade.contexto?.pode_avaliar && !envio.enviado;

  return (
    <FormularioFeedback
      titulo="Como foi a doação?"
      subtitulo="Sua avaliação ajuda outras pessoas a confiarem na plataforma."
      erro={
        carregando || elegibilidade.carregando
          ? undefined
          : erroDoacao ||
            elegibilidade.erro ||
            erro ||
            envio.erro ||
            (!doacao
              ? "Doação concluída indisponível para avaliação."
              : undefined)
      }
      sucesso={
        envio.enviado
          ? "Avaliação registrada com sucesso."
          : elegibilidade.contexto?.avaliacao_id
            ? "Você já avaliou esta doação."
            : undefined
      }
      voltar={doacao && !podeAvaliar ? finalizar : voltar}
      rodape={
        <>
          {podeAvaliar ? (
            <AppButton
              title={envio.enviando ? "Enviando…" : "Enviar avaliação"}
              onPress={enviar}
              disabled={envio.enviando}
            />
          ) : null}
          {envio.enviado||podeAvaliar? (
            <Pressable
              accessibilityRole="button"
              onPress={doacao? finalizar:voltar}
              style={estilosFeedback.acaoSecundaria}
            >
              <Text style={estilosFeedback.acaoTexto}>
                {envio.enviado? "Concluir":"Pular"}
              </Text>
            </Pressable>
          ):null}
        </>
      }
    >
      {carregando || elegibilidade.carregando ? (
        <Text style={estilosFeedback.ajuda}>Carregando avaliação…</Text>
      ) : null}
      {erroDoacao || elegibilidade.erro ? (
        <AppButton
          title="Tentar novamente"
          variant="outline"
          onPress={() => {
            recarregar();
            elegibilidade.recarregar();
          }}
        />
      ) : null}
      {doacao ? (
        <View style={estilos.participante}>
          <Avatar tamanho={54} caminho={`/doacoes/${doacao.id}/participante/foto`} versao={doacao.participanteFoto} />
          <View style={estilos.identificacao}>
            <Text style={estilos.nome}>{doacao.participante}</Text>
            <Text style={estilosFeedback.ajuda}>{doacao.titulo}</Text>
          </View>
        </View>
      ) : null}
      <AvaliacaoEnviada avaliacao={elegibilidade.contexto?.avaliacao} />
      {podeAvaliar && doacao ? (
        <>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Nota da doação"
            style={estilos.estrelas}
          >
            {notas.map((valor) => (
              <Pressable
                key={valor}
                disabled={envio.enviando} accessibilityRole="radio"
                accessibilityLabel={
                  valor === 1 ? "1 estrela" : `${valor} estrelas`
                }
                accessibilityState={{ checked: valor === nota }}
                style={estilos.estrelaBotao}
                onPress={() => {
                  setNota(valor);
                  setErro("");
                }}
              >
                <SymbolView
                  name={{
                    ios: "star",
                    android: "star_border",
                    web: "star_border",
                  }}
                  size={30}
                  tintColor={valor <= nota ? UI.orange : "#A49D87"}
                />
              </Pressable>
            ))}
          </View>
          <View style={estilos.grupoOpcoes}>
            {[opcoes.slice(0, 2), opcoes.slice(2)].map((linha) => (
              <View key={linha[0]} style={estilos.opcoes}>
                {linha.map((opcao) => {
                  const selecionada = opcoesSelecionadas.includes(opcao);
                  return (
                    <Pressable
                      key={opcao}
                      disabled={envio.enviando} accessibilityRole="checkbox"
                      accessibilityState={{ checked: selecionada }}
                      style={[
                        estilos.opcao,
                        selecionada && estilos.opcaoSelecionada,
                      ]}
                      onPress={() =>
                        setOpcoesSelecionadas((atuais) =>
                          atuais.includes(opcao)
                            ? atuais.filter((item) => item !== opcao)
                            : [...atuais, opcao],
                        )
                      }
                    >
                      <Text style={estilosFeedback.rotulo}>{opcao}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <CampoFeedback editable={!envio.enviando}
            rotulo="Comentário (opcional)"
            placeholder="Conte como foi a experiência."
            valor={comentario}
            onChangeText={setComentario}
          />
        </>
      ) : null}
      {doacao &&
      (registro?.tipo === "oferta"
        ? registro.doador_id
        : registro?.donatario_id) !== sessao?.user.id ? (
        <Pressable
          accessibilityRole="button"
          style={estilos.reportar}
          onPress={() =>
            router.push({
              pathname: "/oportunidades/[tipo]/[id]/denunciar",
              params: { tipo: "doacao", id: doacao.id },
            })
          }
        >
          <SymbolView
            name={{
              ios: "exclamationmark.triangle",
              android: "warning_amber",
              web: "warning_amber",
            }}
            size={18}
            tintColor={UI.muted}
          />
          <Text style={estilos.reportarTexto}>
            Reportar publicação vinculada
          </Text>
        </Pressable>
      ) : null}
    </FormularioFeedback>
  );
}

const estilos = StyleSheet.create({
  participante: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
  },
  identificacao: { flexShrink: 1, gap: spacing.xs },
  nome: { color: UI.navy, fontSize: 17, fontWeight: "800" },
  estrelas: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  estrelaBotao: {
    minHeight: 44,
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  grupoOpcoes: { gap: spacing.sm },
  opcoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.sm,
  },
  opcao: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 24,
    backgroundColor: UI.surface,
  },
  opcaoSelecionada: { backgroundColor: "#FFF2CF", borderColor: UI.orange },
  reportar: {
    minHeight: 44,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },
  reportarTexto: { color: UI.muted, fontSize: 14, fontWeight: "700" },
});
