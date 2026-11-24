import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { CampoSelecao } from '../../components/CampoSelecao';
import { CampoTexto } from '../../components/CampoTexto';
import { GrupoOpcoes } from '../../components/GrupoOpcoes';
import { SeletorEndereco } from '../../components/SeletorEndereco';
import { useDadosPublicacao } from '../../hooks/useDadosPublicacao';
import { useEnvioPublicacao } from '../../hooks/useEnvioPublicacao';
import { useSaidaComConfirmacao } from '../../hooks/useSaidaComConfirmacao';
import { irParaConfirmacao } from '../../navegacao';
import {
  criarFormularioNecessidade,
  formularioAlterado,
  montarNecessidade,
  OPCOES_RECORRENCIA,
  validarNecessidade,
  type FormularioNecessidade,
} from '../../utils/necessidade';
import {
  LIMITES,
  limparQuantidade,
  OPCOES_PRIORIDADE,
  OPCOES_UNIDADE,
  temErros,
  type Erros,
} from '../../utils/publicacao';
import { styles } from './preciso-receber.styles';

/** Campo do formulário e o nome do mesmo campo nos erros da API (docs/15, 6.7). */
const CAMPO_API: Record<keyof FormularioNecessidade, string> = {
  categoriaId: 'itens[0].categoria_id',
  item: 'itens[0].nome',
  titulo: 'titulo',
  descricao: 'descricao',
  quantidade: 'itens[0].quantidade',
  unidade: 'itens[0].unidade',
  prioridade: 'itens[0].prioridade',
  recorrencia: 'recorrente',
  enderecoId: 'endereco_id',
};

/**
 * Tela 20 — Preciso receber (UI-C01 #181, integrada na INT-04 #222, RF-04).
 * Categorias e endereços vêm da API; o item é digitado. Publicar grava de
 * verdade (POST /publicacoes) e leva à confirmação.
 */
export default function PrecisoReceberScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const dados = useDadosPublicacao();
  const envio = useEnvioPublicacao();

  const inicial = useMemo(() => criarFormularioNecessidade(categoria ?? null), [categoria]);
  const [formulario, setFormulario] = useState<FormularioNecessidade>(inicial);
  const [errosLocais, setErrosLocais] = useState<Erros>({});

  // Categoria vinda da tela 19 que não existe no catálogo é descartada.
  useEffect(() => {
    if (dados.carregando || !formulario.categoriaId) return;
    if (!dados.categorias.some((c) => c.id === formulario.categoriaId)) {
      setFormulario((atual) => ({ ...atual, categoriaId: null }));
    }
  }, [dados.carregando, dados.categorias, formulario.categoriaId]);

  const erros: Erros = { ...errosLocais, ...envio.camposApi };
  const pedirSaida = useSaidaComConfirmacao(formularioAlterado(formulario, inicial), envio.enviando);

  function alterar<C extends keyof FormularioNecessidade>(campo: C, valor: FormularioNecessidade[C]) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
    const chave = CAMPO_API[campo];
    setErrosLocais((atual) => {
      if (!atual[chave]) return atual;
      const proximo = { ...atual };
      delete proximo[chave];
      return proximo;
    });
    envio.limparCampoApi(chave);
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
    const novosErros = validarNecessidade(
      formulario,
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
    );
    setErrosLocais(novosErros);
    if (temErros(novosErros)) return;

    const publicacao = await envio.enviar(montarNecessidade(formulario));
    if (publicacao) irParaConfirmacao(publicacao, dados.enderecos);
  }

  const mensagemErro = envio.erro ?? (temErros(erros) ? 'Revise os campos destacados.' : null);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <CabecalhoPublicacao
              titulo="Preciso receber"
              subtitulo="Preencha os dados para publicar sua necessidade e ser encontrado por pessoas próximas."
              onVoltar={pedirSaida}
            />

            {dados.carregando ? (
              <ActivityIndicator size="large" color={UI.teal} style={styles.carregando} />
            ) : dados.erroCategorias ? (
              <View style={styles.campos}>
                <AvisoPublicacao tipo="alerta" titulo="Não foi possível abrir o formulário" texto={dados.erroCategorias} />
                <AppButton title="Tentar de novo" onPress={() => void dados.recarregar()} />
              </View>
            ) : (
              <>
                <View style={styles.campos}>
                  <CampoSelecao
                    rotulo="Categoria"
                    icone={{ ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' }}
                    placeholder="Selecione a categoria"
                    opcoes={dados.categorias.map((c) => ({ valor: c.id, rotulo: c.nome }))}
                    selecionado={formulario.categoriaId}
                    onSelecionar={(valor) => alterar('categoriaId', valor)}
                    erro={erros['itens[0].categoria_id']}
                  />

                  <CampoTexto
                    rotulo="Item"
                    icone={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
                    placeholder="Ex.: Arroz, Fraldas, Agasalho"
                    valor={formulario.item}
                    onChangeText={(valor) => alterar('item', valor)}
                    maxLength={LIMITES.itemNomeMax}
                    erro={erros['itens[0].nome']}
                  />

                  <CampoTexto
                    rotulo="Título do pedido"
                    icone={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                    placeholder="Ex.: Cesta básica para família"
                    valor={formulario.titulo}
                    onChangeText={(valor) => alterar('titulo', valor)}
                    maxLength={LIMITES.tituloMax}
                    erro={erros.titulo}
                  />

                  <CampoTexto
                    rotulo="Descreva o que você precisa"
                    icone={{ ios: 'text.bubble', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
                    placeholder="Conte com detalhes o que você precisa, para quem é e qualquer informação importante."
                    valor={formulario.descricao}
                    onChangeText={(valor) => alterar('descricao', valor)}
                    maxLength={LIMITES.descricaoMax}
                    multilinha
                    mostrarContador
                    erro={erros.descricao}
                  />

                  <View style={styles.linha}>
                    <View style={styles.coluna}>
                      <CampoTexto
                        rotulo="Quantidade"
                        icone={{ ios: 'tag', android: 'sell', web: 'sell' }}
                        placeholder="Ex.: 1"
                        valor={formulario.quantidade}
                        onChangeText={(valor) => alterar('quantidade', limparQuantidade(valor))}
                        teclado="number-pad"
                        maxLength={4}
                        compacto
                        erro={erros['itens[0].quantidade']}
                      />
                    </View>
                    <View style={styles.coluna}>
                      <CampoSelecao
                        rotulo="Unidade"
                        icone={{ ios: 'scalemass', android: 'scale', web: 'scale' }}
                        placeholder="Selecione"
                        compacto
                        opcoes={OPCOES_UNIDADE}
                        selecionado={formulario.unidade}
                        onSelecionar={(valor) => alterar('unidade', valor)}
                        erro={erros['itens[0].unidade']}
                      />
                    </View>
                  </View>

                  <CampoSelecao
                    rotulo="Urgência"
                    icone={{ ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' }}
                    placeholder="Selecione"
                    opcoes={OPCOES_PRIORIDADE}
                    selecionado={formulario.prioridade}
                    onSelecionar={(valor) =>
                      alterar('prioridade', OPCOES_PRIORIDADE.find((o) => o.valor === valor)?.valor ?? null)
                    }
                    erro={erros['itens[0].prioridade']}
                  />

                  <GrupoOpcoes
                    rotulo="Recorrência"
                    opcoes={OPCOES_RECORRENCIA}
                    selecionado={formulario.recorrencia}
                    onSelecionar={(valor) => alterar('recorrencia', valor)}
                  />

                  <SeletorEndereco
                    enderecos={dados.enderecos}
                    erroCarregamento={dados.erroEnderecos}
                    selecionado={formulario.enderecoId}
                    onSelecionar={(valor) => alterar('enderecoId', valor)}
                    erro={erros.endereco_id}
                  />
                </View>

                {mensagemErro ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao tipo="alerta" titulo="Não foi possível publicar" texto={mensagemErro} />
                  </View>
                ) : null}

                <View style={styles.acoes}>
                  <AppButton
                    title={envio.enviando ? 'Publicando...' : 'Publicar pedido'}
                    onPress={() => void publicar()}
                    disabled={envio.enviando}
                  />
                  <AppButton title="Cancelar" variant="outline" onPress={pedirSaida} disabled={envio.enviando} />
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
