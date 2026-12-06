import { AppHeader } from '@/components/navigation/AppHeader';
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { UI } from "@/styles/tokens";

import { AvisoPublicacao } from "../../components/AvisoPublicacao";
import { CamposCampanha } from "../../components/CamposCampanha";
import { SeletorFotosPublicacao } from "../../components/SeletorFotosPublicacao";
import { TituloPublicacao } from "../../components/TituloPublicacao";

import { useDadosPublicacao } from "../../hooks/useDadosPublicacao";
import { useEnvioPublicacao } from "../../hooks/useEnvioPublicacao";
import { useSaidaComConfirmacao } from "../../hooks/useSaidaComConfirmacao";
import { irParaConfirmacao } from "../../navegacao";
import { validarCampanha, type RascunhoCampanha } from "../../utils/campanha";
import {
  itemVazio,
  itensParaApi,
  semEspacosExtras,
  temErros,
  type Erros,
  type RascunhoItem,
} from '../../utils/publicacao';
import { styles } from "../formulario-publicacao.styles";

/**
 * Tela 22 — Criar campanha (UI-C03 #183, integrada na INT-04 #222, RF-06).
 * Título, descrição, período, itens livres, forma de entrega e local de coleta
 * opcional. Publicar grava de verdade (POST /publicacoes).
 */
export default function CampanhaScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const dados = useDadosPublicacao();
  const envio = useEnvioPublicacao();

  const [itensIniciais] = useState(() => [itemVazio(categoria ?? null)]);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [itens, setItens] = useState<RascunhoItem[]>(itensIniciais);
  const [formaEntrega, setFormaEntrega] = useState<string | null>(null);
  const [enderecoId, setEnderecoId] = useState<string | null>(null);
  const [errosLocais, setErrosLocais] = useState<Erros>({});

  // Categoria vinda da tela 19 que não existe no catálogo é descartada.
  useEffect(() => {
    if (
      dados.carregando ||
      dados.erroCategorias ||
      envio.formularioBloqueado
    ) return;
    const validas = new Set(dados.categorias.map((c) => c.id));
    setItens((atual) =>
      atual.some((item) => item.categoriaId && !validas.has(item.categoriaId))
        ? atual.map((item) =>
          item.categoriaId && !validas.has(item.categoriaId)
            ? { ...item, categoriaId: null }
            : item,
        )
        : atual,
    );
  }, [
    dados.carregando,
    dados.categorias,
    dados.erroCategorias,
    envio.formularioBloqueado,
  ]);

  const alterado = useMemo(
    () =>
      titulo !== "" ||
      descricao !== "" ||
      inicio !== "" ||
      fim !== "" ||
      formaEntrega !== null ||
      enderecoId !== null ||
      itens !== itensIniciais,
    [
      titulo,
      descricao,
      inicio,
      fim,
      formaEntrega,
      enderecoId,
      itens,
      itensIniciais,
    ],
  );

  const pedirSaida = useSaidaComConfirmacao(
    alterado ||
    envio.fotos.length > 0 ||
    envio.envioIncerto ||
    envio.publicacaoCriada,
    envio.bloqueado,
    envio.publicacaoCriada
      ? {
        titulo: "Sair da campanha?",
        mensagem:
          "A campanha já foi criada. As fotos ainda não confirmadas poderão ficar pendentes. Você poderá consultar a campanha em Minhas publicações.",
      }
      : envio.envioIncerto
        ? {
          titulo: "Sair da campanha?",
          mensagem:
            "Não foi possível confirmar se a campanha foi criada. Consulte Minhas publicações antes de tentar criar outra.",
        }
        : undefined,
  );

  const erros: Erros = { ...errosLocais, ...envio.camposApi };

  const formulario: RascunhoCampanha = {
    titulo,
    descricao,
    inicio,
    fim,
    itens,
    formaEntrega,
    enderecoId,
  };

  function alterar<C extends keyof RascunhoCampanha>(
    campo: C,
    valor: RascunhoCampanha[C],
  ) {
    if (envio.formularioBloqueado) return;

    const setters: {

      [K in keyof RascunhoCampanha]:
      (valor: RascunhoCampanha[K]) => void;
    } = {
      titulo: setTitulo,
      descricao: setDescricao,
      inicio: setInicio,
      fim: setFim,
      itens: setItens,
      formaEntrega: setFormaEntrega,
      enderecoId: setEnderecoId,
    };

    setters[campo](valor);
  }

  function limparErro(campo: string) {
    if (envio.formularioBloqueado) return;

    setErrosLocais((atual) => {
      if (!atual[campo]) return atual;
      const proximo = { ...atual };
      delete proximo[campo];
      return proximo;
    });
    envio.limparCampoApi(campo);
  }

  async function publicar() {
    if (envio.bloqueado) return;

    // Recupera uma campanha com resposta incerta
    // ou conclui o envio das fotos pendentes.
    if (envio.envioIncerto || envio.publicacaoCriada) {
      setErrosLocais({});

      const recuperada = await envio.repetirEnvioIncerto();

      if (recuperada) {
        irParaConfirmacao(recuperada, dados.enderecos);
      }

      return;
    }

    const {
      erros: novosErros,
      periodo,
    } = validarCampanha(
      formulario,
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
    );

    setErrosLocais(novosErros);

    if (temErros(novosErros) || !periodo || !formaEntrega) {
      return;
    }

    const publicacao = await envio.enviar({
      tipo: "CAMPANHA",
      titulo: semEspacosExtras(titulo),
      descricao: descricao.trim(),
      endereco_id: enderecoId,
      inicio: periodo.inicioIso,
      fim: periodo.fimIso,
      forma_entrega: formaEntrega,
      itens: itensParaApi(itens),
    });

    if (publicacao) {
      irParaConfirmacao(publicacao, dados.enderecos);
    }
  }

  const mensagemErro =
    envio.erro ?? (temErros(erros) ? "Revise os campos destacados." : null);

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <AppHeader onBack={pedirSaida} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <TituloPublicacao
              titulo="Criar campanha"
              subtitulo="Reúna doações de vários itens até uma data final."
            />

            {dados.carregando ? (
              <ActivityIndicator
                size="large"
                color={UI.teal}
                style={styles.carregando}
              />
            ) : dados.erroCategorias ? (
              <View style={styles.campos}>
                <AvisoPublicacao
                  tipo="alerta"
                  titulo="Não foi possível abrir o formulário"
                  texto={dados.erroCategorias}
                />
                <AppButton
                  title="Tentar de novo"
                  onPress={() => void dados.recarregar()}
                />
              </View>
            ) : (
              <>

                <View
                  style={styles.campos}
                  pointerEvents={
                    envio.formularioBloqueado ? "none" : "auto"
                  }
                >
                  <CamposCampanha
                    dados={dados}
                    formulario={formulario}
                    erros={erros}
                    alterar={alterar}
                    limparErro={limparErro}
                  />
                </View>

                <View style={styles.aviso}>
                  <SeletorFotosPublicacao
                    fotos={envio.fotos}
                    onChange={envio.setFotos}
                    desabilitado={envio.fotosBloqueadas}
                    quantidadeExistentes={envio.fotosEnviadas}
                    onSelecionandoChange={envio.setSelecionando}
                  />
                </View>

                {mensagemErro ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao
                      tipo="alerta"
                      titulo={
                        envio.publicacaoCriada
                          ? "Envio de fotos pendente"
                          : "Não foi possível publicar"
                      }
                      texto={mensagemErro}
                    />
                  </View>
                ) : null}

                <View style={styles.acoes}>
                  <AppButton
                    title={
                      envio.enviando
                        ? envio.publicacaoCriada
                          ? `Enviando fotos (${envio.fotosEnviadas}/${envio.fotosEnviadas + envio.fotos.length})...`
                          : "Publicando..."
                        : envio.publicacaoCriada
                          ? "Tentar concluir envio das fotos"
                          : envio.envioIncerto
                            ? "Verificar publicação"
                            : "Publicar campanha"
                    }
                    onPress={() => void publicar()}
                    disabled={envio.bloqueado}
                  />

                  {envio.publicacaoCriada && envio.erro ? (
                    <AppButton
                      title="Concluir com as fotos já salvas"
                      variant="outline"
                      disabled={envio.bloqueado || envio.fotoIncerta}
                      onPress={async () => {
                        const publicacao =
                          await envio.concluirSemPendentes();

                        if (publicacao) {
                          irParaConfirmacao(
                            publicacao,
                            dados.enderecos,
                          );
                        }
                      }}
                    />
                  ) : null}

                  <AppButton
                    title="Cancelar"
                    variant="outline"
                    onPress={pedirSaida}
                    disabled={envio.bloqueado}
                  />
                </View>

              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
