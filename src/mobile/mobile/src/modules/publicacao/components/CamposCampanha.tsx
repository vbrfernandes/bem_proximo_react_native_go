
import { useContext } from 'react';
import { View } from 'react-native';

import { CampoTexto } from './CampoTexto';
import { CampoSelecao } from './CampoSelecao';
import { ItensEditor } from './ItensEditor';
import { SeletorEndereco } from './SeletorEndereco';

import type { DadosCamposPublicacao } from './CamposOferta';

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from './visualEdicaoOferta';

import {
  FORMAS_ENTREGA,
  type RascunhoCampanha,
} from '../utils/campanha';

import {
  LIMITES,
  mascaraData,
  type Erros,
} from '../utils/publicacao';

import { styles } from '../screens/formulario-publicacao.styles';

type CamposCampanhaProps = {
  dados: DadosCamposPublicacao;
  formulario: RascunhoCampanha;
  erros: Erros;
  formaEntregaOriginal?: string | null;

  alterar: <C extends keyof RascunhoCampanha>(
    campo: C,
    valor: RascunhoCampanha[C],
  ) => void;

  limparErro: (campo: string) => void;
};

export function CamposCampanha({
  dados,
  formulario,
  erros,
  alterar,
  limparErro,
  formaEntregaOriginal,
}: CamposCampanhaProps) {
  const visualEdicao = useContext(
    VisualEdicaoOfertaContext,
  );

  return (
    <View
      style={[
        styles.campos,
        visualEdicao && visualStyles.campos,
      ]}
    >
      <CampoTexto
        rotulo="Título da campanha"
        icone={{
          ios: 'pencil',
          android: 'edit',
          web: 'edit',
        }}
        placeholder="Ex.: Campanha do agasalho"
        valor={formulario.titulo}
        onChangeText={(valor) => {
          alterar('titulo', valor);
          limparErro('titulo');
        }}
        maxLength={LIMITES.tituloMax}
        erro={erros.titulo}
      />

      <CampoTexto
        rotulo="Descrição"
        icone={{
          ios: 'text.bubble',
          android: 'chat_bubble_outline',
          web: 'chat_bubble_outline',
        }}
        placeholder="Explique o objetivo da campanha e para quem vão as doações."
        valor={formulario.descricao}
        onChangeText={(valor) => {
          alterar('descricao', valor);
          limparErro('descricao');
        }}
        maxLength={LIMITES.descricaoMax}
        multilinha
        mostrarContador
        erro={erros.descricao}
      />

      <View style={styles.linha}>
        <View style={styles.coluna}>
          <CampoTexto
            rotulo="Início"
            icone={{
              ios: 'calendar',
              android: 'calendar_today',
              web: 'calendar_today',
            }}
            placeholder="DD/MM/AAAA"
            valor={formulario.inicio}
            onChangeText={(valor) => {
              alterar('inicio', mascaraData(valor));
              limparErro('inicio');
              limparErro('fim');
            }}
            teclado="number-pad"
            maxLength={10}
            compacto
            erro={erros.inicio}
          />
        </View>

        <View style={styles.coluna}>
          <CampoTexto
            rotulo="Fim"
            icone={{
              ios: 'calendar',
              android: 'event',
              web: 'event',
            }}
            placeholder="DD/MM/AAAA"
            valor={formulario.fim}
            onChangeText={(valor) => {
              alterar('fim', mascaraData(valor));
              limparErro('fim');
            }}
            teclado="number-pad"
            maxLength={10}
            compacto
            erro={erros.fim}
          />
        </View>
      </View>

      <ItensEditor
        titulo="Itens necessários"
        itens={formulario.itens}
        onChange={(valor) =>
          alterar('itens', valor)
        }
        categorias={dados.categorias}
        erros={erros}
        onLimparErro={limparErro}
      />

      <CampoSelecao
        rotulo="Forma de entrega"
        icone={{
          ios: 'shippingbox',
          android: 'local_shipping',
          web: 'local_shipping',
        }}
        placeholder="Selecione"
        opcoes={formaEntregaOriginal && !FORMAS_ENTREGA.some((opcao) => opcao.valor === formaEntregaOriginal)
          ? [...FORMAS_ENTREGA, { valor: formaEntregaOriginal, rotulo: formaEntregaOriginal }]
          : FORMAS_ENTREGA}
        selecionado={formulario.formaEntrega}
        onSelecionar={(valor) => {
          alterar('formaEntrega', valor);
          limparErro('forma_entrega');
        }}
        erro={erros.forma_entrega}
      />

      <SeletorEndereco
        rotulo="Local de coleta (opcional)"
        enderecos={dados.enderecos}
        erroCarregamento={dados.erroEnderecos}
        selecionado={formulario.enderecoId}
        onSelecionar={(valor) => {
          alterar('enderecoId', valor);
          limparErro('endereco_id');
        }}
        erro={erros.endereco_id}
      />
    </View>
  );
}
