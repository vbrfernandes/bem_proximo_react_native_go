
import { View } from 'react-native';

import type {
  CategoriaPublicacao,
  EnderecoUsuario,
} from '@/types/api';

import { CampoTexto } from './CampoTexto';
import { ItensEditor } from './ItensEditor';
import { SeletorEndereco } from './SeletorEndereco';

import {
  LIMITES,
  type Erros,
  type RascunhoItem,
} from '../utils/publicacao';

import { styles } from '../screens/formulario-publicacao.styles';

import { useContext } from 'react';

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from './visualEdicaoOferta';

export type DadosCamposPublicacao = {
  categorias: CategoriaPublicacao[];
  enderecos: EnderecoUsuario[];
  erroEnderecos?: string | null;
};

type CamposOfertaProps = {
  dados: DadosCamposPublicacao;
  titulo: string;
  descricao: string;
  itens: RascunhoItem[];
  enderecoId: string | null;
  erros: Erros;

  setTitulo: (valor: string) => void;
  setDescricao: (valor: string) => void;
  setItens: (valor: RascunhoItem[]) => void;
  setEnderecoId: (valor: string | null) => void;

  limparErro: (campo: string) => void;
};

export function CamposOferta({
  dados,
  titulo,
  descricao,
  itens,
  enderecoId,
  erros,
  setTitulo,
  setDescricao,
  setItens,
  setEnderecoId,
  limparErro,
}: CamposOfertaProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  return (
    <View
      style={[
        styles.campos,
        visualEdicao && visualStyles.campos,
      ]}
    >
      <CampoTexto
        rotulo="Título da oferta"
        icone={{
          ios: 'pencil',
          android: 'edit',
          web: 'edit',
        }}
        placeholder="Ex.: Doação de roupas infantis"
        valor={titulo}
        onChangeText={(valor) => {
          setTitulo(valor);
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
        placeholder="Conte o estado dos itens, como e quando a pessoa pode retirar."
        valor={descricao}
        onChangeText={(valor) => {
          setDescricao(valor);
          limparErro('descricao');
        }}
        maxLength={LIMITES.descricaoMax}
        multilinha
        mostrarContador
        erro={erros.descricao}
      />

      <ItensEditor
        titulo="Itens para doar"
        itens={itens}
        onChange={setItens}
        categorias={dados.categorias}
        erros={erros}
        onLimparErro={limparErro}
        comCondicao
      />

      <SeletorEndereco
        rotulo={
          visualEdicao
            ? 'Cidade / Bairro (opcional)'
            : 'Local de retirada (opcional)'
        }
        enderecos={dados.enderecos}
        erroCarregamento={dados.erroEnderecos}
        selecionado={enderecoId}
        onSelecionar={(valor) => {
          setEnderecoId(valor);
          limparErro('endereco_id');
        }}
        erro={erros.endereco_id}
      />
    </View>
  );
}
