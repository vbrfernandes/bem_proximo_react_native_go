import { useContext } from "react";
import { View } from "react-native";
import { CampoTexto } from "./CampoTexto";
import { GrupoOpcoes } from "./GrupoOpcoes";
import { SeletorEndereco } from "./SeletorEndereco";
import { ItensEditor } from "./ItensEditor";
import { VisualEdicaoOfertaContext, visualStyles } from "./visualEdicaoOferta";
import type { DadosCamposPublicacao } from "./CamposOferta";
import {
  OPCOES_RECORRENCIA,
  type FormularioNecessidade,
} from "../utils/necessidade";
import { LIMITES, type Erros } from "../utils/publicacao";
import { styles } from "../screens/formulario-publicacao.styles";
type Props = {
  dados: DadosCamposPublicacao;
  formulario: FormularioNecessidade;
  erros: Erros;
  alterar: <C extends keyof FormularioNecessidade>(
    campo: C,
    valor: FormularioNecessidade[C],
  ) => void;
  limparErro?: (campo: string) => void;
};
export function CamposNecessidade({
  dados,
  formulario,
  erros,
  alterar,
  limparErro = () => {},
}: Props) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);
  return (
    <View style={[styles.campos, visualEdicao && visualStyles.campos]}>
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
      <ItensEditor
        titulo="Itens necessários"
        itens={formulario.itens}
        onChange={(valor) => alterar("itens", valor)}
        categorias={dados.categorias}
        erros={erros}
        onLimparErro={limparErro}
        comPrioridade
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
