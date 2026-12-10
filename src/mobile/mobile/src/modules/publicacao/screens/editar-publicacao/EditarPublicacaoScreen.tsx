import { AppHeader } from '@/components/navigation/AppHeader';
import { router, useLocalSearchParams } from "expo-router";
import { useSessaoFotos } from '../../hooks/useSessaoFotos';

import { useContext, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";

import { SymbolView } from "expo-symbols";

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from "../../components/visualEdicaoOferta";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/AppButton";
import { UI } from "@/styles/tokens";

import { AvisoPublicacao } from "../../components/AvisoPublicacao";
import { CamposCampanha } from "../../components/CamposCampanha";
import { CamposNecessidade } from "../../components/CamposNecessidade";
import { CamposOferta } from "../../components/CamposOferta";
import { TituloPublicacao } from "../../components/TituloPublicacao";

import {
  EditorFotosPublicacao,
  alteracoesFotosVazias,
  substituicoesSemAlvo,
  temAlteracoesFotos,
  type AlteracoesFotos,
} from "../../components/EditorFotosPublicacao";

import {
  FotoPublicacaoError,
  adicionarFoto,
  finalizarFotosIniciais,
  listarFotosProprias,
  novaChaveFoto,
  reconciliarFoto,
  removerFoto,
  resultadoFotoIncerto,
  retomarFotos,
  substituirFoto,
} from "../../services/fotos";

import type { FotoPublicacaoApi } from "@/types/api";

import { ConfirmarCancelamentoModal } from "../../components/ConfirmarCancelamentoModal";

import { useSaidaComConfirmacao } from "../../hooks/useSaidaComConfirmacao";

import type { DadosCamposPublicacao } from "../../components/CamposOferta";
import { useDadosPublicacao } from "../../hooks/useDadosPublicacao";
import { usePublicacaoPropria } from "../../hooks/usePublicacaoPropria";
import {
  salvarEdicao,
  type DadosEdicao,
  type PublicacaoPropria,
} from "../../services/proprias";

import {
  CAMPO_API,
  formularioAlterado,
  montarNecessidade,
  validarNecessidade,
  type FormularioNecessidade,
} from "../../utils/necessidade";

import {
  dataIsoParaFormulario,
  validarCampanha,
  type RascunhoCampanha,
} from "../../utils/campanha";
import { validarOferta, type RascunhoOferta } from "../../utils/oferta";

import {
  itensParaApi,
  semEspacosExtras,
  temErros,
  type Erros,
} from "../../utils/publicacao";

import { styles } from "../formulario-publicacao.styles";
import { edicaoStyles } from "./editar-publicacao.styles";

function voltar() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/publicacao/minhas");
  }
}

// Estado de erros compartilhado entre os dois formulários.
function useErrosEdicao() {
  const [erros, setErros] = useState<Erros>({});

  function limparErro(campo: string) {
    setErros((atual) => {
      if (!atual[campo]) return atual;

      const proximo = { ...atual };

      delete proximo[campo];

      return proximo;
    });
  }

  return {
    erros,
    setErros,
    limparErro,
  };
}

// Converte a publicação escolhida no rascunho de oferta.
function criarRascunhoOferta(publicacao: PublicacaoPropria): RascunhoOferta {
  return {
    titulo: publicacao.titulo,
    descricao: publicacao.descricao,
    enderecoId: publicacao.enderecoId ?? null,

    itens: publicacao.itens.map((item) => ({
      chave: item.id,
      categoriaId: item.categoria_id,
      nome: item.nome,
      quantidade: String(item.quantidade),
      unidade: item.unidade,
      condicao: item.condicao ?? null,
      tamanho: item.tamanho,
    })),
  };
}

// Converte a publicação escolhida no formulário de necessidade.
function criarRascunhoNecessidade(
  publicacao: PublicacaoPropria,
): FormularioNecessidade {
  return {
    titulo: publicacao.titulo,
    descricao: publicacao.descricao,
    itens: publicacao.itens.map((item) => ({
      chave: item.id,
      categoriaId: item.categoria_id,
      nome: item.nome,
      quantidade: String(item.quantidade),
      unidade: item.unidade,
      condicao: null,
      prioridade: item.prioridade ?? null,
      tamanho: item.tamanho,
    })),
    recorrencia: publicacao.recorrente ? "RECORRENTE" : "PONTUAL",
    enderecoId: publicacao.enderecoId,
  };
}

function criarRascunhoCampanha(
  publicacao: PublicacaoPropria,
): RascunhoCampanha {
  return {
    titulo: publicacao.titulo,
    descricao: publicacao.descricao,

    inicio: dataIsoParaFormulario(publicacao.campanha?.inicio),

    fim: dataIsoParaFormulario(publicacao.campanha?.fim),

    formaEntrega: publicacao.campanha?.forma_entrega ?? null,

    enderecoId: publicacao.enderecoId ?? null,

    itens: publicacao.itens.map((item) => ({
      chave: item.id,
      categoriaId: item.categoria_id,
      nome: item.nome,
      quantidade: String(item.quantidade),
      unidade: item.unidade,
      condicao: null,
      prioridade: item.prioridade,
      tamanho: item.tamanho,
    })),
  };
}

type PaginaEdicaoProps = {
  publicacaoId: string;
  fotosIniciais?: FotoPublicacaoApi[];
  fotosPendentes?: boolean;
  titulo: string;
  subtitulo: string;
  alterado: boolean;
  comErros: boolean;
  preparar: () => DadosEdicao | null;
  children: ReactNode;
};

/**
 * Layout, confirmação de descarte e salvamento
 * compartilhados pelas edições de oferta e necessidade.
 */
function PaginaEdicao({
  publicacaoId,
  fotosIniciais,
  fotosPendentes,
  titulo,
  subtitulo,
  alterado,
  comErros,
  preparar,
  children,
}: PaginaEdicaoProps) {
  const obterSignal = useSessaoFotos();
  const chavesRemocao = useRef<Record<string, string>>({});
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const [cancelamentoAberto, setCancelamentoAberto] = useState(false);

  const enviandoRef = useRef(false);

  const [fotosAtuais, setFotosAtuais] = useState<FotoPublicacaoApi[]>(
    fotosIniciais ?? [],
  );

  const [alteracoesFotos, setAlteracoesFotos] = useState<AlteracoesFotos>(
    alteracoesFotosVazias,
  );

  const [selecionandoFotos, setSelecionandoFotos] = useState(false);

  const [dadosConfirmados, setDadosConfirmados] = useState(false);

  const [reconciliacaoPendente, setReconciliacaoPendente] = useState(false);

  const [chavesRecuperaveis, setChavesRecuperaveis] = useState<string[]>([]);
  const substituicaoIncerta = useRef<string | null>(null);
  const fotosDisponiveis = Array.isArray(fotosIniciais);
  const [versaoFotos, setVersaoFotos] = useState<number | null>(null);
  const envioInicialPendente = useRef(fotosPendentes === true);
  const [preparandoFotos, setPreparandoFotos] = useState(fotosDisponiveis);

  // Uma ausência só libera a seleção depois que o diário confirma ou encerra
  // a chave. Retorna a mesma representação que o salvamento deve utilizar.
  async function reconciliarSubstituicoes(
    atuais: FotoPublicacaoApi[], pendentes: AlteracoesFotos, signal: AbortSignal,
  ) {
    const proxima = pendentes; // A seleção permanece até uma decisão explícita.
    const seguras: string[] = [];
    let consultaFalhou = false;
    for (const [id, foto] of substituicoesSemAlvo(atuais, pendentes)) {
      if (chavesRecuperaveis.includes(foto.chaveEnvio)) {
        seguras.push(foto.chaveEnvio);
        continue;
      }
      try {
        await reconciliarFoto(publicacaoId, foto.chaveEnvio, "substituir", id, signal);
        if (signal.aborted) throw new Error('Operação cancelada.');
        seguras.push(foto.chaveEnvio); // Confirmada: não reaplicar; manter asset recuperável.
      } catch (erro) {
        if (signal.aborted) throw new Error('Operação cancelada.');
        if (!(erro instanceof FotoPublicacaoError) || !erro.conclusivo) {
          consultaFalhou = true;
          continue;
        }
        seguras.push(foto.chaveEnvio); // A chave foi encerrada contra escrita tardia.
      }
      if (substituicaoIncerta.current === foto.chaveEnvio) {
        substituicaoIncerta.current = null;
        setReconciliacaoPendente(false);
      }
    }
    setChavesRecuperaveis(seguras);
    setAlteracoesFotos(proxima);
    const semAlvo = substituicoesSemAlvo(atuais, proxima).length > 0;
    return { alteracoes: proxima, mensagem: semAlvo
      ? consultaFalhou
        ? "Não foi possível confirmar a operação anterior. Preserve a seleção e use Verificar pendência para consultar novamente."
        : "A foto original não está mais disponível. Descarte a substituição ou use a imagem como nova foto antes de salvar."
      : null };
  }

  async function consultarSubstituicoes() {
    if (enviandoRef.current || bloqueado || versaoFotos === null) return;
    const signal = obterSignal();
    enviandoRef.current = true;
    setSalvando(true);
    try {
      const atuais = await listarFotosProprias(publicacaoId, signal);
      if (signal.aborted) throw new Error('Operação cancelada.');
      setFotosAtuais(atuais);
      const resultado = await reconciliarSubstituicoes(atuais, alteracoesFotos, signal);
      setErroEnvio(resultado.mensagem);
    } catch (erro) {
      if (!signal.aborted) setErroEnvio(erro instanceof Error ? erro.message : "Não foi possível consultar as fotos.");
    } finally {
      enviandoRef.current = false;
      setSalvando(false);
    }
  }

  async function recuperarFotos() {
    const signal = obterSignal();
    setPreparandoFotos(true);
    try {
      const atual = await retomarFotos(publicacaoId, signal);
      if (signal.aborted) throw new Error('Operação cancelada.');
      setVersaoFotos(atual.fotos_versao!);
      envioInicialPendente.current = atual.fotos_pendentes === true;
      setFotosAtuais(atual.fotos!);
      const resultado = await reconciliarSubstituicoes(atual.fotos!, alteracoesFotos, signal);
      setErroEnvio(resultado.mensagem);
    } catch (erro) {
      if (!signal.aborted) setErroEnvio(erro instanceof Error ? erro.message : "Não foi possível recuperar as fotos.");
    } finally {
      setPreparandoFotos(false);
    }
  }

  // A sessão pode ser revogada sem reiniciar a preparação das fotos.
  const obterSignalInicial = useEffectEvent(obterSignal);
  useEffect(() => {
    if (!fotosDisponiveis) return;
    let ativo = true;
    const signal = obterSignalInicial();
    void retomarFotos(publicacaoId, signal).then((atual) => {
      if (!ativo || signal.aborted) return;
      setVersaoFotos(atual.fotos_versao!);
      envioInicialPendente.current = atual.fotos_pendentes === true;
      setFotosAtuais(atual.fotos!);
    }).catch((erro: unknown) => {
      if (ativo && !signal.aborted) setErroEnvio(erro instanceof Error ? erro.message : 'Não foi possível recuperar as fotos.');
    }).finally(() => {
      if (ativo && !signal.aborted) setPreparandoFotos(false);
    });
    return () => { ativo = false; };
  }, [publicacaoId, fotosDisponiveis]);

  const fotosAlteradas = temAlteracoesFotos(alteracoesFotos);

  const bloqueado = salvando || selecionandoFotos || preparandoFotos;

  const pedirSaida = useSaidaComConfirmacao(
    (alterado || fotosAlteradas || dadosConfirmados) && !salvo,
    bloqueado || cancelamentoAberto,
    {
      onSair: voltar,
      titulo: "Descartar alterações?",
      mensagem: dadosConfirmados
        ? "Algumas alterações podem já estar salvas. As mudanças ainda pendentes serão descartadas ao sair."
        : "As alterações não salvas serão perdidas.",
    },
  );

  function abrirCancelamento() {
    if (enviandoRef.current || bloqueado || salvo || dadosConfirmados) {
      return;
    }

    setCancelamentoAberto(true);
  }

  async function salvar() {
    const signal = obterSignal();
    if (
      enviandoRef.current ||
      salvo ||
      cancelamentoAberto ||
      selecionandoFotos || preparandoFotos
    ) {
      return;
    }

    if (fotosDisponiveis && versaoFotos === null) {
      await recuperarFotos();
      return; // Revise a lista recuperada antes de aplicar novas alterações.
    }
    setErroEnvio(null);

    const precisaSalvarDados =
      !dadosConfirmados && (alterado || !fotosAlteradas);

    const dados = precisaSalvarDados ? preparar() : null;

    if (precisaSalvarDados && !dados) return;

    enviandoRef.current = true;
    setSalvando(true);

    let etapaFotosIniciada = dadosConfirmados;

    let resultadoIncerto = reconciliacaoPendente;
    let pendentes = alteracoesFotos;
    let substituicaoEmCurso: string | null = null;

    let operacaoEmCurso: "adicionar" | "substituir" | "remover" | null = null;

    try {
      // Salva os campos existentes antes das fotos.
      if (!dadosConfirmados) {
        if (dados) {
          await salvarEdicao(publicacaoId, dados);
          if (signal.aborted) throw new Error('Operação cancelada.');
        }

        setDadosConfirmados(true);

        etapaFotosIniciada = true;
      }

      if (fotosAlteradas || (dadosConfirmados && fotosDisponiveis)) {
        // Recupera o estado real antes de aplicar
        // as operações pendentes.
        let atuais = await listarFotosProprias(publicacaoId, signal);
        if (signal.aborted) throw new Error('Operação cancelada.');

        setFotosAtuais(atuais);

        // 1. Remove as imagens marcadas.
        for (const fotoId of pendentes.removidas) {
          // Uma tentativa anterior pode ter concluído
          // a exclusão sem retornar resposta.
          operacaoEmCurso = "remover";

          chavesRemocao.current[fotoId] ??= novaChaveFoto();
          await removerFoto(publicacaoId, fotoId, chavesRemocao.current[fotoId], signal, versaoFotos ?? undefined);
          if (signal.aborted) throw new Error('Operação cancelada.');

          // A exclusão foi confirmada ou a foto já estava ausente.
          operacaoEmCurso = null;
          resultadoIncerto = false;
          setReconciliacaoPendente(false);

          atuais = atuais.filter((foto) => foto.id !== fotoId);

          setFotosAtuais(atuais);

          pendentes = { ...pendentes, removidas: pendentes.removidas.filter((id) => id !== fotoId) };
          setAlteracoesFotos(pendentes);
        }

        const incertaAntes = substituicaoIncerta.current;
        const resultado = await reconciliarSubstituicoes(atuais, pendentes, signal);
        pendentes = resultado.alteracoes;
        if (incertaAntes && !substituicaoIncerta.current) resultadoIncerto = false;
        if (resultado.mensagem) {
          setErroEnvio(resultado.mensagem);
          return; // Aguarda decisão explícita, sem executar o estado antigo do React.
        }

        // 2. Substitui as fotos existentes.
        for (const [fotoId, foto] of Object.entries(
          pendentes.substituicoes,
        )) {
          operacaoEmCurso = "substituir";
          substituicaoEmCurso = fotoId;

          const atualizada = await substituirFoto(publicacaoId, fotoId, foto, { signal, versao: versaoFotos ?? undefined });
          if (signal.aborted) throw new Error('Operação cancelada.');

          operacaoEmCurso = null;
          resultadoIncerto = false;
          setReconciliacaoPendente(false);

          atuais = atuais.map((atual) =>
            atual.id === fotoId ? atualizada : atual,
          );

          setFotosAtuais(atuais);

          const substituicoes = { ...pendentes.substituicoes };
          delete substituicoes[fotoId];
          pendentes = { ...pendentes, substituicoes };
          setAlteracoesFotos(pendentes);
          substituicaoEmCurso = null;
          substituicaoIncerta.current = null;
        }

        // 3. Inclui novas fotos.
        for (const foto of pendentes.novas) {
          operacaoEmCurso = "adicionar";

          const adicionada = await adicionarFoto(publicacaoId, foto, { signal, inicial: envioInicialPendente.current, versao: versaoFotos ?? undefined });
          if (signal.aborted) throw new Error('Operação cancelada.');

          operacaoEmCurso = null;
          resultadoIncerto = false;
          setReconciliacaoPendente(false);

          atuais = [
            ...atuais.filter((atual) => atual.id !== adicionada.id),
            adicionada,
          ];

          setFotosAtuais(atuais);

          pendentes = { ...pendentes, novas: pendentes.novas.filter((nova) => nova.chaveEnvio !== foto.chaveEnvio) };
          setAlteracoesFotos(pendentes);
        }
      }

      if (fotosAlteradas || envioInicialPendente.current) {
        const finais = await listarFotosProprias(publicacaoId, signal);
        if (signal.aborted) throw new Error('Operação cancelada.');
        setFotosAtuais(finais);
      }
      if (envioInicialPendente.current) await finalizarFotosIniciais(publicacaoId, signal, versaoFotos ?? undefined);
      if (signal.aborted) throw new Error('Operação cancelada.');
      setAlteracoesFotos(alteracoesFotosVazias());
      setSalvo(true);
    } catch (e) {
      if (signal.aborted) return;
      if (e instanceof FotoPublicacaoError && e.codigo === 'PHOTO_SESSION_CONFLICT') setVersaoFotos(null);
      if (operacaoEmCurso !== null) {
        resultadoIncerto = resultadoFotoIncerto(
          e,
          resultadoIncerto,
          operacaoEmCurso,
        );
      }

      let mensagemRecuperacao: string | null = null;
      if (substituicaoEmCurso) {
        const foto = pendentes.substituicoes[substituicaoEmCurso];
        substituicaoIncerta.current = resultadoIncerto ? foto.chaveEnvio : null;
        if (resultadoIncerto || (e instanceof FotoPublicacaoError &&
          ["PHOTO_NOT_FOUND", "PHOTO_OPERATION_REJECTED"].includes(e.codigo ?? ""))) {
          try {
            const atuais = await listarFotosProprias(publicacaoId, signal);
            if (signal.aborted) throw new Error('Operação cancelada.');
            setFotosAtuais(atuais);
            const resultado = await reconciliarSubstituicoes(atuais, pendentes, signal);
            pendentes = resultado.alteracoes;
            resultadoIncerto = substituicaoIncerta.current !== null;
            mensagemRecuperacao = resultado.mensagem;
          } catch { /* Consulta falhou: preserva seleção, chave e última lista comprovada. */ }
        }
      }
      if (signal.aborted) return;
      setReconciliacaoPendente(resultadoIncerto);

      const mensagem = mensagemRecuperacao ?? (e instanceof Error
        ? e.message : "Não foi possível salvar. Tente novamente.");

      if (!etapaFotosIniciada) {
        setErroEnvio(mensagem);
      } else if (resultadoIncerto) {
        setErroEnvio(
          "Os dados da publicação já foram confirmados, " +
            "mas não foi possível confirmar a última operação " +
            "de foto. Tente concluir novamente com as mesmas " +
            "imagens para reconciliar o envio. " +
            mensagem,
        );
      } else {
        setErroEnvio(
          "Os dados da publicação já foram confirmados. " +
            "Você pode corrigir ou remover as fotos pendentes " +
            "e tentar concluir novamente. " +
            mensagem,
        );
      }
    } finally {
      enviandoRef.current = false;
      setSalvando(false);
    }
  }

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
          contentContainerStyle={[
            styles.scrollContent,
            visualEdicao && visualStyles.scrollContent,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <TituloPublicacao
              titulo={titulo}
              subtitulo={subtitulo}
            />

            {salvo ? (
              <>
                <AvisoPublicacao
                  titulo="Alterações salvas"
                  texto="A publicação foi atualizada com sucesso."
                />

                <View
                  style={[styles.acoes, visualEdicao && visualStyles.acoes]}
                >

                </View>
              </>
            ) : (
              <>
                {salvando ? (
                  <ActivityIndicator
                    color={UI.teal}
                    size="large"
                    style={styles.carregando}
                  />
                ) : (
                  <View
                    style={[
                      edicaoStyles.cartao,
                      visualEdicao && visualStyles.cartaoFormulario,
                    ]}
                  >
                    <View
                      pointerEvents={
                        dadosConfirmados || bloqueado ? "none" : "auto"
                      }
                    >
                      {children}
                    </View>

                    {fotosDisponiveis ? (
                      <EditorFotosPublicacao
                        publicacaoId={publicacaoId}
                        fotos={fotosAtuais}
                        alteracoes={alteracoesFotos}
                        chavesRecuperaveis={chavesRecuperaveis}
                        onReconciliarSubstituicoes={bloqueado || versaoFotos === null
                          ? undefined : () => void consultarSubstituicoes()}
                        onChange={(alteracoes) => {
                          if (bloqueado || enviandoRef.current || reconciliacaoPendente || versaoFotos === null) {
                            return;
                          }

                          for (const id of Object.keys(chavesRemocao.current)) {
                            if (!alteracoes.removidas.includes(id)) delete chavesRemocao.current[id];
                          }
                          setAlteracoesFotos(alteracoes);
                        }}
                        desabilitado={bloqueado || reconciliacaoPendente || versaoFotos === null}
                        onSelecionandoChange={setSelecionandoFotos}
                      />
                    ) : (
                      <AvisoPublicacao
                        tipo="alerta"
                        titulo="Fotos indisponíveis"
                        texto="Não foi possível obter as informações das fotos nesta versão da API."
                      />
                    )}
                  </View>
                )}

                {erroEnvio || comErros ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao
                      tipo="alerta"
                      titulo="Não foi possível salvar"
                      texto={erroEnvio ?? "Revise os campos destacados."}
                    />
                  </View>
                ) : null}

                <View
                  style={[styles.acoes, visualEdicao && visualStyles.acoes]}
                >
                  <AppButton
                    title={
                      salvando
                        ? "Salvando..."
                        : dadosConfirmados
                          ? "Tentar concluir alterações"
                          : fotosDisponiveis && versaoFotos === null
                            ? "Tentar carregar fotos" : "Salvar alterações"
                    }
                    onPress={() => void salvar()}
                    disabled={bloqueado}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancelar edição"
                    accessibilityState={{
                      disabled: bloqueado,
                    }}
                    disabled={bloqueado}
                    onPress={pedirSaida}
                    style={({ pressed }) => [
                      edicaoStyles.cancelar,
                      visualEdicao && visualStyles.cancelar,
                      salvando && edicaoStyles.desabilitado,
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    {visualEdicao && (
                      <SymbolView
                        name={{
                          ios: "xmark",
                          android: "close",
                          web: "close",
                        }}
                        size={19}
                        tintColor={UI.error}
                      />
                    )}

                    <Text
                      style={[
                        edicaoStyles.cancelarTexto,
                        visualEdicao && visualStyles.cancelarTexto,
                      ]}
                    >
                      Cancelar edição
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancelar publicação"
                    accessibilityState={{
                      disabled: bloqueado || dadosConfirmados,
                    }}
                    disabled={bloqueado || dadosConfirmados}
                    onPress={abrirCancelamento}
                    style={({ pressed }) => [
                      edicaoStyles.cancelar,
                      visualEdicao && visualStyles.cancelar,
                      salvando && edicaoStyles.desabilitado,
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: "trash",
                        android: "delete_outline",
                        web: "delete_outline",
                      }}
                      size={19}
                      tintColor={UI.error}
                    />

                    <Text
                      style={[
                        edicaoStyles.cancelarTexto,
                        visualEdicao && visualStyles.cancelarTexto,
                      ]}
                    >
                      Cancelar publicação
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {cancelamentoAberto ? (
        <ConfirmarCancelamentoModal
          key={publicacaoId}
          publicacaoId={publicacaoId}
          alteracoesNaoSalvas={(alterado || fotosAlteradas) && !salvo}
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

type FormularioEdicaoProps = {
  publicacao: PublicacaoPropria;
  dados: DadosCamposPublicacao;
};

// --------------------------------------------------
// EDITAR OFERTA
// --------------------------------------------------

function EditarOferta({ publicacao, dados }: FormularioEdicaoProps) {
  const [inicial] = useState(() => criarRascunhoOferta(publicacao));

  const [formulario, setFormulario] = useState<RascunhoOferta>(inicial);

  const { erros, setErros, limparErro } = useErrosEdicao();

  function alterar<C extends keyof RascunhoOferta>(
    campo: C,
    valor: RascunhoOferta[C],
  ) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  function preparar(): DadosEdicao | null {
    const novosErros = validarOferta(
      formulario,
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
    );

    setErros(novosErros);

    if (temErros(novosErros)) {
      return null;
    }

    return {
      tipo: "OFERTA",
      titulo: semEspacosExtras(formulario.titulo),
      descricao: formulario.descricao.trim(),
      endereco_id: formulario.enderecoId,

      itens: itensParaApi(formulario.itens, (item) =>
        item.condicao ? { condicao: item.condicao } : {},
      ),
    };
  }

  const alterado = JSON.stringify(formulario) !== JSON.stringify(inicial);

  return (
    <VisualEdicaoOfertaContext.Provider value={true}>
      <PaginaEdicao
        publicacaoId={publicacao.id}
        fotosIniciais={publicacao.fotos}
        fotosPendentes={publicacao.fotosPendentes}
        titulo="Editar oferta"
        subtitulo="Atualize as informações para manter sua oferta correta."
        alterado={alterado}
        comErros={temErros(erros)}
        preparar={preparar}
      >
        <CamposOferta
          dados={dados}
          titulo={formulario.titulo}
          descricao={formulario.descricao}
          itens={formulario.itens}
          enderecoId={formulario.enderecoId}
          erros={erros}
          setTitulo={(valor) => alterar("titulo", valor)}
          setDescricao={(valor) => alterar("descricao", valor)}
          setItens={(valor) => alterar("itens", valor)}
          setEnderecoId={(valor) => alterar("enderecoId", valor)}
          limparErro={limparErro}
        />
      </PaginaEdicao>
    </VisualEdicaoOfertaContext.Provider>
  );
}

// --------------------------------------------------
// EDITAR NECESSIDADE
// --------------------------------------------------

function EditarNecessidade({ publicacao, dados }: FormularioEdicaoProps) {
  const [inicial] = useState(() => criarRascunhoNecessidade(publicacao));

  const [formulario, setFormulario] = useState<FormularioNecessidade>(inicial);

  const { erros, setErros, limparErro } = useErrosEdicao();

  function alterar<C extends keyof FormularioNecessidade>(
    campo: C,
    valor: FormularioNecessidade[C],
  ) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));

    limparErro(CAMPO_API[campo]);
  }

  function preparar(): DadosEdicao | null {
    const novosErros = validarNecessidade(
      formulario,
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
    );

    setErros(novosErros);

    if (temErros(novosErros)) {
      return null;
    }

    return montarNecessidade(formulario);
  }

  return (
    <VisualEdicaoOfertaContext.Provider value={true}>
      <PaginaEdicao
        publicacaoId={publicacao.id}
        fotosIniciais={publicacao.fotos}
        fotosPendentes={publicacao.fotosPendentes}
        titulo="Editar necessidade"
        subtitulo="Atualize as informações do que você precisa receber."
        alterado={formularioAlterado(formulario, inicial)}
        comErros={temErros(erros)}
        preparar={preparar}
      >
        <CamposNecessidade
          dados={dados}
          formulario={formulario}
          erros={erros}
          alterar={alterar}
          limparErro={limparErro}
        />
      </PaginaEdicao>
    </VisualEdicaoOfertaContext.Provider>
  );
}

// --------------------------------------------------
// EDITAR CAMPANHA — UI-D03
// --------------------------------------------------

function EditarCampanha({ publicacao, dados }: FormularioEdicaoProps) {
  const [inicial] = useState(() => criarRascunhoCampanha(publicacao));

  const [formulario, setFormulario] = useState<RascunhoCampanha>(inicial);

  const { erros, setErros, limparErro } = useErrosEdicao();

  function alterar<C extends keyof RascunhoCampanha>(
    campo: C,
    valor: RascunhoCampanha[C],
  ) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  function preparar(): DadosEdicao | null {
    const { erros: novosErros, periodo } = validarCampanha(
      formulario,
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
      inicial.formaEntrega,
    );

    setErros(novosErros);

    if (temErros(novosErros) || !periodo || !formulario.formaEntrega) {
      return null;
    }

    return {
      tipo: "CAMPANHA",

      titulo: semEspacosExtras(formulario.titulo),

      descricao: formulario.descricao.trim(),

      inicio: periodo.inicioIso,
      fim: periodo.fimIso,

      forma_entrega: formulario.formaEntrega,

      endereco_id: formulario.enderecoId,

      itens: itensParaApi(formulario.itens),
    };
  }

  const alterado = JSON.stringify(formulario) !== JSON.stringify(inicial);

  return (
    <VisualEdicaoOfertaContext.Provider value={true}>
      <PaginaEdicao
        publicacaoId={publicacao.id}
        fotosIniciais={publicacao.fotos}
        fotosPendentes={publicacao.fotosPendentes}
        titulo="Editar campanha"
        subtitulo="Atualize o que a sua organização precisa e o prazo da arrecadação."
        alterado={alterado}
        comErros={temErros(erros)}
        preparar={preparar}
      >
        <CamposCampanha
          formaEntregaOriginal={inicial.formaEntrega}
          dados={dados}
          formulario={formulario}
          erros={erros}
          alterar={alterar}
          limparErro={limparErro}
        />
      </PaginaEdicao>
    </VisualEdicaoOfertaContext.Provider>
  );
}

// --------------------------------------------------
// PROTEÇÃO DA ROTA E ESCOLHA DO FORMULÁRIO
// --------------------------------------------------

export default function EditarPublicacaoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const consulta = usePublicacaoPropria(typeof id === "string" ? id : "");
  const dados = useDadosPublicacao();
  const publicacao = consulta.publicacao;
  if (consulta.carregando || dados.carregando)
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader onBack={voltar} />
        <ActivityIndicator
          color={UI.teal}
          size="large"
          style={styles.carregando}
        />
      </SafeAreaView>
    );
  if (
    consulta.erro ||
    dados.erroCategorias ||
    dados.erroEnderecos ||
    !publicacao ||
    publicacao.status !== "ATIVA" ||
    publicacao.doacoesVinculadas
  ) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader onBack={voltar} />
        <View style={edicaoStyles.indisponivel}>
          <Text style={edicaoStyles.tituloIndisponivel}>
            Publicação não editável
          </Text>
          <Text style={edicaoStyles.descricaoIndisponivel}>
            {consulta.erro ??
              dados.erroCategorias ??
              dados.erroEnderecos ??
              "Esta publicação não está disponível para edição."}
          </Text>
          {(consulta.erro || dados.erroCategorias || dados.erroEnderecos) && (
            <AppButton
              title="Tentar novamente"
              onPress={() => {
                consulta.recarregar();
                void dados.recarregar();
              }}
            />
          )}

        </View>
      </SafeAreaView>
    );
  }
  if (publicacao.tipo === "campanha")
    return (
      <EditarCampanha
        key={publicacao.id}
        publicacao={publicacao}
        dados={dados}
      />
    );
  if (publicacao.tipo === "oferta")
    return (
      <EditarOferta key={publicacao.id} publicacao={publicacao} dados={dados} />
    );
  return (
    <EditarNecessidade
      key={publicacao.id}
      publicacao={publicacao}
      dados={dados}
    />
  );
}
