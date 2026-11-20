import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { CampoSelecao } from '../../components/CampoSelecao';
import { CampoTexto } from '../../components/CampoTexto';
import { GrupoOpcoes } from '../../components/GrupoOpcoes';
import { SeletorEndereco } from '../../components/SeletorEndereco';
import { buscarItem, categoriasMock, itensDaCategoria } from '../../mocks/catalogo';
import { enderecosMock } from '../../mocks/enderecos';
import { irParaConfirmacao, sairDoFluxo } from '../../navegacao';
import { simularPublicacaoNecessidade } from '../../services/publicacaoSimulada';
import {
  criarFormularioNecessidade,
  formularioAlterado,
  LIMITES,
  limparQuantidade,
  montarNecessidade,
  OPCOES_PRIORIDADE,
  OPCOES_RECORRENCIA,
  validarNecessidade,
  type CampoNecessidade,
  type ErrosNecessidade,
  type FormularioNecessidade,
} from '../../utils/necessidade';
import { styles } from './preciso-receber.styles';

/**
 * Tela 20 — Preciso receber (UI-C01, #181, RF-04).
 *
 * Tudo simulado: catálogo, endereços e envio vêm de mocks e nada é salvo.
 * A #222 troca os mocks pela API; quando a #227 estiver na release, os endereços
 * passam a vir de listarEnderecos()/useEnderecoSelecionado().
 */
export default function PrecisoReceberScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();

  // Endereços simulados; a escolha começa no principal, como na UI-F01.
  const enderecos = enderecosMock;
  const inicial = useMemo(
    () =>
      criarFormularioNecessidade(
        categoria ?? null,
        enderecos.find((endereco) => endereco.principal)?.id ?? null,
      ),
    [categoria, enderecos],
  );

  const [formulario, setFormulario] = useState<FormularioNecessidade>(inicial);
  const [erros, setErros] = useState<ErrosNecessidade>({});
  const [enviando, setEnviando] = useState(false);

  const item = buscarItem(formulario.itemId);
  const itens = itensDaCategoria(formulario.categoriaId);
  const temErros = Object.keys(erros).length > 0;

  function alterar<C extends CampoNecessidade>(campo: C, valor: FormularioNecessidade[C]) {
    setFormulario((atual) => {
      const proximo = { ...atual, [campo]: valor };
      // Trocar a categoria apaga o item se ele for de outra categoria.
      if (campo === 'categoriaId' && buscarItem(atual.itemId)?.categoria_id !== valor) {
        proximo.itemId = null;
      }
      return proximo;
    });
    setErros((atual) => {
      if (!atual[campo]) return atual;
      const proximo = { ...atual };
      delete proximo[campo];
      return proximo;
    });
  }

  const pedirSaida = useCallback(() => {
    if (enviando) return;
    if (!formularioAlterado(formulario, inicial)) {
      sairDoFluxo();
      return;
    }
    Alert.alert('Descartar pedido?', 'Os dados preenchidos ainda não foram publicados e serão perdidos.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: sairDoFluxo },
    ]);
  }, [enviando, formulario, inicial]);

  // Botão "voltar" do Android também pergunta antes de descartar.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      pedirSaida();
      return true;
    });
    return () => sub.remove();
  }, [pedirSaida]);

  async function publicar() {
    if (enviando) return;
    const proximosErros = validarNecessidade(formulario, enderecos);
    setErros(proximosErros);
    if (Object.keys(proximosErros).length > 0) return;

    setEnviando(true);
    try {
      await simularPublicacaoNecessidade(montarNecessidade(formulario));
      irParaConfirmacao('necessidade');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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

            <View style={styles.campos}>
              <CampoSelecao
                rotulo="Categoria"
                icone={{ ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' }}
                placeholder="Selecione a categoria"
                opcoes={categoriasMock.map((c) => ({ valor: c.id, rotulo: c.nome }))}
                selecionado={formulario.categoriaId}
                onSelecionar={(valor) => alterar('categoriaId', valor)}
                erro={erros.categoriaId}
              />

              <CampoSelecao
                rotulo="Item"
                icone={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
                placeholder="Selecione o item"
                desabilitadoMotivo={formulario.categoriaId ? undefined : 'Escolha a categoria primeiro'}
                opcoes={itens.map((i) => ({ valor: i.id, rotulo: i.nome, detalhe: 'Medido em ' + i.unidade }))}
                selecionado={formulario.itemId}
                onSelecionar={(valor) => alterar('itemId', valor)}
                erro={erros.itemId}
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
                    sufixo={item?.unidade}
                    compacto
                    erro={erros.quantidade}
                  />
                </View>
                <View style={styles.coluna}>
                  <CampoSelecao
                    rotulo="Urgência"
                    icone={{ ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' }}
                    placeholder="Selecione"
                    compacto
                    opcoes={OPCOES_PRIORIDADE}
                    selecionado={formulario.prioridade}
                    onSelecionar={(valor) =>
                      alterar('prioridade', OPCOES_PRIORIDADE.find((o) => o.valor === valor)?.valor ?? null)
                    }
                    erro={erros.prioridade}
                  />
                </View>
              </View>

              <GrupoOpcoes
                rotulo="Recorrência"
                opcoes={OPCOES_RECORRENCIA}
                selecionado={formulario.recorrencia}
                onSelecionar={(valor) => alterar('recorrencia', valor)}
              />

              <SeletorEndereco
                enderecos={enderecos}
                selecionado={formulario.enderecoId}
                onSelecionar={(valor) => alterar('enderecoId', valor)}
                erro={erros.enderecoId}
              />
            </View>

            {temErros ? (
              <View style={styles.aviso}>
                <AvisoPublicacao
                  tipo="alerta"
                  titulo="Revise os campos destacados"
                  texto="Alguns dados estão faltando ou não conferem. Corrija e tente publicar de novo."
                />
              </View>
            ) : null}

            <View style={styles.acoes}>
              <AppButton
                title={enviando ? 'Publicando...' : 'Publicar pedido'}
                onPress={() => void publicar()}
                disabled={enviando}
              />
              <AppButton title="Cancelar" variant="outline" onPress={pedirSaida} disabled={enviando} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
