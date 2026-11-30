import { router, useLocalSearchParams } from "expo-router";

import { useContext, useRef, useState, type ReactNode } from "react";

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
import { CabecalhoPublicacao } from "../../components/CabecalhoPublicacao";
import { CamposOferta } from "../../components/CamposOferta";
import { CamposNecessidade } from "../../components/CamposNecessidade";
import { CamposCampanha } from "../../components/CamposCampanha";
import { ConfirmarCancelamentoModal } from "../../components/ConfirmarCancelamentoModal";

import { useSaidaComConfirmacao } from "../../hooks/useSaidaComConfirmacao";

import { salvarEdicao, type DadosEdicao, type PublicacaoPropria } from "../../services/proprias";
import { usePublicacaoPropria } from "../../hooks/usePublicacaoPropria";
import { useDadosPublicacao } from "../../hooks/useDadosPublicacao";
import type { DadosCamposPublicacao } from "../../components/CamposOferta";

import {
  CAMPO_API,
  formularioAlterado,
  montarNecessidade,
  validarNecessidade,
  type FormularioNecessidade,
} from "../../utils/necessidade";

import { validarOferta, type RascunhoOferta } from "../../utils/oferta";
import {
  dataIsoParaFormulario,
  validarCampanha,
  type RascunhoCampanha,
} from "../../utils/campanha";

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
function criarRascunhoOferta(
  publicacao: PublicacaoPropria,
): RascunhoOferta {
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
      tamanho:item.tamanho,
    })),
  };
}

// Converte a publicação escolhida no formulário de necessidade.
function criarRascunhoNecessidade(
  publicacao: PublicacaoPropria,
): FormularioNecessidade {
  return {
    titulo:publicacao.titulo,descricao:publicacao.descricao,
    itens:publicacao.itens.map(item=>({chave:item.id,categoriaId:item.categoria_id,nome:item.nome,quantidade:String(item.quantidade),unidade:item.unidade,condicao:null,prioridade:item.prioridade??null,tamanho:item.tamanho})),
    recorrencia:publicacao.recorrente?"RECORRENTE":"PONTUAL",enderecoId:publicacao.enderecoId,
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
      prioridade:item.prioridade,
      tamanho:item.tamanho,
    })),
  };
}

type PaginaEdicaoProps = {
  publicacaoId: string;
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
  titulo,
  subtitulo,
  alterado,
  comErros,
  preparar,
  children,
}: PaginaEdicaoProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const [cancelamentoAberto, setCancelamentoAberto] = useState(false);

  const enviandoRef = useRef(false);

  const pedirSaida = useSaidaComConfirmacao(
    alterado && !salvo,
    salvando || cancelamentoAberto,
    {
      onSair: voltar,
      titulo: "Descartar alterações?",
      mensagem: "As alterações não salvas serão perdidas.",
    },
  );

  function abrirCancelamento() {
    if (enviandoRef.current || salvando || salvo) {
      return;
    }

    setCancelamentoAberto(true);
  }
  async function salvar() {
    if (enviandoRef.current || salvo || cancelamentoAberto) {
      return;
    }

    setErroEnvio(null);

    const dados = preparar();

    if (!dados) return;

    enviandoRef.current = true;
    setSalvando(true);

    try {
      await salvarEdicao(publicacaoId, dados);

      setSalvo(true);
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : "Não foi possível salvar. Tente novamente.");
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
            <CabecalhoPublicacao
              titulo={titulo}
              subtitulo={subtitulo}
              onVoltar={pedirSaida}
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
                  <AppButton title="Voltar" onPress={voltar} />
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
                    {children}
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
                    title={salvando ? "Salvando..." : "Salvar alterações"}
                    onPress={() => void salvar()}
                    disabled={salvando}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancelar edição"
                    accessibilityState={{
                      disabled: salvando,
                    }}
                    disabled={salvando}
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
                      disabled: salvando,
                    }}
                    disabled={salvando}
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
          alteracoesNaoSalvas={alterado && !salvo}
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
      new Set(dados.categorias.map(c=>c.id)),
      new Set(dados.enderecos.map(e=>e.id)),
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
      new Set(dados.categorias.map(c=>c.id)),
      new Set(dados.enderecos.map(e=>e.id)),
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
      new Set(dados.categorias.map(c=>c.id)),
      new Set(dados.enderecos.map(e=>e.id)),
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
  const {id}=useLocalSearchParams<{id?:string}>();
  const consulta=usePublicacaoPropria(typeof id==="string"?id:"");
  const dados=useDadosPublicacao();
  const publicacao=consulta.publicacao;
  if(consulta.carregando||dados.carregando) return <SafeAreaView style={styles.safeArea}><ActivityIndicator color={UI.teal} size="large" style={styles.carregando}/></SafeAreaView>;
  if(consulta.erro||dados.erroCategorias||dados.erroEnderecos||!publicacao||publicacao.status!=="ATIVA"||publicacao.doacoesVinculadas){
    return <SafeAreaView style={styles.safeArea}><View style={edicaoStyles.indisponivel}>
      <Text style={edicaoStyles.tituloIndisponivel}>Publicação não editável</Text>
      <Text style={edicaoStyles.descricaoIndisponivel}>{consulta.erro??dados.erroCategorias??dados.erroEnderecos??"Esta publicação não está disponível para edição."}</Text>
      {(consulta.erro||dados.erroCategorias||dados.erroEnderecos)&&<AppButton title="Tentar novamente" onPress={()=>{consulta.recarregar();void dados.recarregar();}}/>}
      <AppButton title="Voltar às publicações" onPress={voltar}/>
    </View></SafeAreaView>;
  }
  if(publicacao.tipo==="campanha")return <EditarCampanha key={publicacao.id} publicacao={publicacao} dados={dados}/>;
  if(publicacao.tipo==="oferta")return <EditarOferta key={publicacao.id} publicacao={publicacao} dados={dados}/>;
  return <EditarNecessidade key={publicacao.id} publicacao={publicacao} dados={dados}/>;
}
