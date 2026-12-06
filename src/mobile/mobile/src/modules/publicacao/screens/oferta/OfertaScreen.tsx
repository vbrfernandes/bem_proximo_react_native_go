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
import { CamposOferta } from '../../components/CamposOferta';
import { SeletorFotosPublicacao } from '../../components/SeletorFotosPublicacao';
import { TituloPublicacao } from "../../components/TituloPublicacao";
import { useDadosPublicacao } from "../../hooks/useDadosPublicacao";
import { useEnvioPublicacao } from "../../hooks/useEnvioPublicacao";
import { useSaidaComConfirmacao } from "../../hooks/useSaidaComConfirmacao";
import { irParaConfirmacao } from "../../navegacao";
import { validarOferta } from "../../utils/oferta";
import {
  itemVazio,
  itensParaApi,
  semEspacosExtras,
  temErros,
  type Erros,
  type RascunhoItem
} from "../../utils/publicacao";
import { styles } from "../formulario-publicacao.styles";

/**
 * Tela 21 — Quero doar (UI-C02 #182, integrada na INT-04 #222, RF-05).
 * Título, descrição, itens livres com condição opcional e endereço de
 * retirada opcional. Publicar grava de verdade (POST /publicacoes).
 */
export default function OfertaScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const dados = useDadosPublicacao();
  const envio = useEnvioPublicacao();

  const [itensIniciais] = useState(() => [itemVazio(categoria ?? null)]);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [itens, setItens] = useState<RascunhoItem[]>(itensIniciais);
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
      enderecoId !== null ||
      itens !== itensIniciais,
    [titulo, descricao, enderecoId, itens, itensIniciais],
  );

  const pedirSaida = useSaidaComConfirmacao(
    alterado || envio.fotos.length > 0 || envio.publicacaoCriada,
    envio.bloqueado,
    envio.publicacaoCriada
      ? {
        titulo: 'Sair da publicação?',
        mensagem:
          'A publicação já foi criada. As fotos ainda não ' +
          'confirmadas poderão ficar pendentes. Você poderá ' +
          'consultar a publicação em Minhas publicações.',
      }
      : undefined,
  );

  const erros: Erros = { ...errosLocais, ...envio.camposApi };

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
    if (envio.bloqueado) return;
    // Envio anterior sem resposta: recupera ele antes de validar o formulário.
    if (envio.envioIncerto || envio.publicacaoCriada) {
      setErrosLocais({});
      const recuperada = await envio.repetirEnvioIncerto();
      if (recuperada) irParaConfirmacao(recuperada, dados.enderecos);
      return;
    }

    const novosErros = validarOferta(
      {
        titulo,
        descricao,
        itens,
        enderecoId,
      },
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
    );

    setErrosLocais(novosErros);
    if (temErros(novosErros)) return;

    const publicacao = await envio.enviar({
      tipo: "OFERTA",
      titulo: semEspacosExtras(titulo),
      descricao: descricao.trim(),
      endereco_id: enderecoId,
      itens: itensParaApi(itens, (item) =>
        item.condicao ? { condicao: item.condicao } : {},
      ),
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
              titulo="Quero doar"
              subtitulo="Informe o que você pode doar e, se quiser, onde a pessoa pode retirar."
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
                    envio.formularioBloqueado ? 'none' : 'auto'
                  }
                >
                  <CamposOferta
                    dados={dados}
                    titulo={titulo}
                    descricao={descricao}
                    itens={itens}
                    enderecoId={enderecoId}
                    erros={erros}
                    setTitulo={setTitulo}
                    setDescricao={setDescricao}
                    setItens={setItens}
                    setEnderecoId={setEnderecoId}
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
                          ? 'Envio de fotos pendente'
                          : 'Não foi possível publicar'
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
                          : 'Publicando...'
                        : envio.publicacaoCriada
                          ? 'Tentar concluir envio das fotos'
                          : 'Publicar oferta'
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
