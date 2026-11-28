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
import { CabecalhoPublicacao } from "../../components/CabecalhoPublicacao";
import { CamposCampanha } from "../../components/CamposCampanha";

import { validarCampanha, type RascunhoCampanha } from "../../utils/campanha";
import { useDadosPublicacao } from "../../hooks/useDadosPublicacao";
import { useEnvioPublicacao } from "../../hooks/useEnvioPublicacao";
import { useSaidaComConfirmacao } from "../../hooks/useSaidaComConfirmacao";
import { irParaConfirmacao } from "../../navegacao";
import {
  itensParaApi,
  itemVazio,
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
    if (dados.carregando) return;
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
  }, [dados.carregando, dados.categorias]);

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
  const pedirSaida = useSaidaComConfirmacao(alterado, envio.enviando);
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
    setErrosLocais((atual) => {
      if (!atual[campo]) return atual;
      const proximo = { ...atual };
      delete proximo[campo];
      return proximo;
    });
    envio.limparCampoApi(campo);
  }



  async function publicar() {
    if (envio.enviando) return;
    // Envio anterior sem resposta: recupera ele antes de validar o formulário.
    if (envio.envioIncerto) {
      setErrosLocais({});
      const recuperada = await envio.repetirEnvioIncerto();
      if (recuperada) irParaConfirmacao(recuperada, dados.enderecos);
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
    if (temErros(novosErros) || !periodo || !formaEntrega) return;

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
    if (publicacao) irParaConfirmacao(publicacao, dados.enderecos);
  }

  const mensagemErro =
    envio.erro ?? (temErros(erros) ? "Revise os campos destacados." : null);

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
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
            <CabecalhoPublicacao
              titulo="Criar campanha"
              subtitulo="Reúna doações de vários itens até uma data final."
              onVoltar={pedirSaida}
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
                <CamposCampanha
                  dados={dados}
                  formulario={formulario}
                  erros={erros}
                  alterar={alterar}
                  limparErro={limparErro}
                />

                {mensagemErro ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao
                      tipo="alerta"
                      titulo="Não foi possível publicar"
                      texto={mensagemErro}
                    />
                  </View>
                ) : null}

                <View style={styles.acoes}>
                  <AppButton
                    title={
                      envio.enviando ? "Publicando..." : "Publicar campanha"
                    }
                    onPress={() => void publicar()}
                    disabled={envio.enviando}
                  />
                  <AppButton
                    title="Cancelar"
                    variant="outline"
                    onPress={pedirSaida}
                    disabled={envio.enviando}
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
