import { useContext } from "react";
import { View } from "react-native";

import { CampoSelecao } from "./CampoSelecao";
import { CampoTexto } from "./CampoTexto";
import { GrupoOpcoes } from "./GrupoOpcoes";
import { SeletorEndereco } from "./SeletorEndereco";

import { VisualEdicaoOfertaContext, visualStyles } from "./visualEdicaoOferta";

import type { DadosCamposPublicacao } from "./CamposOferta";

import {
  OPCOES_RECORRENCIA,
  type FormularioNecessidade,
} from "../utils/necessidade";

import {
  LIMITES,
  limparQuantidade,
  OPCOES_PRIORIDADE,
  OPCOES_UNIDADE,
  type Erros,
} from "../utils/publicacao";

import { styles } from "../screens/formulario-publicacao.styles";

type CamposNecessidadeProps = {
  dados: DadosCamposPublicacao;
  formulario: FormularioNecessidade;
  erros: Erros;

  alterar: <C extends keyof FormularioNecessidade>(
    campo: C,
    valor: FormularioNecessidade[C],
  ) => void;
};

export function CamposNecessidade({
  dados,
  formulario,
  erros,
  alterar,
}: CamposNecessidadeProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  return (
    <View style={[styles.campos, visualEdicao && visualStyles.campos]}>
      <CampoSelecao
        rotulo="Categoria"
        icone={{
          ios: "basket",
          android: "shopping_basket",
          web: "shopping_basket",
        }}
        placeholder="Selecione a categoria"
        opcoes={dados.categorias.map((c) => ({
          valor: c.id,
          rotulo: c.nome,
        }))}
        selecionado={formulario.categoriaId}
        onSelecionar={(valor) => alterar("categoriaId", valor)}
        erro={erros["itens[0].categoria_id"]}
      />

      <CampoTexto
        rotulo="Item"
        icone={{
          ios: "shippingbox",
          android: "inventory_2",
          web: "inventory_2",
        }}
        placeholder="Ex.: Arroz, Fraldas, Agasalho"
        valor={formulario.item}
        onChangeText={(valor) => alterar("item", valor)}
        maxLength={LIMITES.itemNomeMax}
        erro={erros["itens[0].nome"]}
      />

      <CampoTexto
        rotulo="Título do pedido"
        icone={{ ios: "pencil", android: "edit", web: "edit" }}
        placeholder="Ex.: Cesta básica para família"
        valor={formulario.titulo}
        onChangeText={(valor) => alterar("titulo", valor)}
        maxLength={LIMITES.tituloMax}
        erro={erros.titulo}
      />

      <CampoTexto
        rotulo="Descreva o que você precisa"
        icone={{
          ios: "text.bubble",
          android: "chat_bubble_outline",
          web: "chat_bubble_outline",
        }}
        placeholder="Conte com detalhes o que você precisa."
        valor={formulario.descricao}
        onChangeText={(valor) => alterar("descricao", valor)}
        maxLength={LIMITES.descricaoMax}
        multilinha
        mostrarContador
        erro={erros.descricao}
      />

      <View style={styles.linha}>
        <View style={styles.coluna}>
          <CampoTexto
            rotulo="Quantidade"
            icone={{ ios: "tag", android: "sell", web: "sell" }}
            placeholder="Ex.: 1"
            valor={formulario.quantidade}
            onChangeText={(valor) =>
              alterar("quantidade", limparQuantidade(valor))
            }
            teclado="number-pad"
            maxLength={4}
            compacto
            erro={erros["itens[0].quantidade"]}
          />
        </View>

        <View style={styles.coluna}>
          <CampoSelecao
            rotulo="Unidade"
            icone={{ ios: "scalemass", android: "scale", web: "scale" }}
            placeholder="Selecione"
            compacto
            opcoes={OPCOES_UNIDADE}
            selecionado={formulario.unidade}
            onSelecionar={(valor) => alterar("unidade", valor)}
            erro={erros["itens[0].unidade"]}
          />
        </View>
      </View>

      <CampoSelecao
        rotulo="Urgência"
        icone={{
          ios: "exclamationmark.triangle",
          android: "warning",
          web: "warning",
        }}
        placeholder="Selecione"
        opcoes={OPCOES_PRIORIDADE}
        selecionado={formulario.prioridade}
        onSelecionar={(valor) =>
          alterar(
            "prioridade",
            OPCOES_PRIORIDADE.find((opcao) => opcao.valor === valor)?.valor ??
              null,
          )
        }
        erro={erros["itens[0].prioridade"]}
      />

      <GrupoOpcoes
        rotulo="Recorrência"
        opcoes={OPCOES_RECORRENCIA}
        selecionado={formulario.recorrencia}
        onSelecionar={(valor) => alterar("recorrencia", valor)}
      />

      <SeletorEndereco
        enderecos={dados.enderecos}
        erroCarregamento={dados.erroEnderecos}
        selecionado={formulario.enderecoId}
        onSelecionar={(valor) => alterar("enderecoId", valor)}
        erro={erros.endereco_id}
      />
    </View>
  );
}
