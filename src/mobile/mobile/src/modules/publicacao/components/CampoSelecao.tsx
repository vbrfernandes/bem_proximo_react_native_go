
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useContext, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CampoFormulario.styles';
import { ModalOpcoes, type OpcaoModal } from './ModalOpcoes';

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from './visualEdicaoOferta';

type CampoSelecaoProps = {
  rotulo: string;
  icone: SymbolViewProps['name'];
  opcoes: OpcaoModal[];
  selecionado: string | null;
  onSelecionar: (valor: string) => void;
  placeholder: string;
  erro?: string;
  desabilitadoMotivo?: string;
  tituloLista?: string;
  compacto?: boolean;
};

export function CampoSelecao({
  rotulo,
  icone,
  opcoes,
  selecionado,
  onSelecionar,
  placeholder,
  erro,
  desabilitadoMotivo,
  tituloLista,
  compacto = false,
}: CampoSelecaoProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  const [aberto, setAberto] = useState(false);

  const atual = opcoes.find(
    (opcao) => opcao.valor === selecionado,
  );

  const desabilitado = Boolean(desabilitadoMotivo);

  return (
    <View
      style={[
        styles.wrapper,
        visualEdicao && visualStyles.wrapper,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${rotulo}: ${
          atual?.rotulo ??
          desabilitadoMotivo ??
          placeholder
        }`}
        accessibilityHint={erro}
        accessibilityState={{
          disabled: desabilitado,
          expanded: aberto,
        }}
        disabled={desabilitado}
        onPress={() => setAberto(true)}
        style={({ pressed }) => [
          styles.campo,
          compacto && styles.campoCompacto,

          visualEdicao && visualStyles.campo,

          visualEdicao &&
            compacto &&
            visualStyles.campoCompacto,

          desabilitado && styles.campoDesabilitado,
          erro ? styles.campoErro : null,
          pressed && styles.pressionado,
        ]}
      >
        <SymbolView
          name={icone}
          size={
            visualEdicao
              ? compacto ? 18 : 20
              : compacto ? 20 : 22
          }
          tintColor={UI.muted}
        />

        <View
          style={[
            styles.conteudo,
            visualEdicao && visualStyles.conteudo,
          ]}
        >
          <Text
            style={[
              styles.rotulo,
              visualEdicao && visualStyles.rotulo,
            ]}
            numberOfLines={visualEdicao ? undefined : 1}
          >
            {rotulo}
          </Text>

          <Text
            style={[
              styles.valor,
              visualEdicao && visualStyles.valor,
              !atual && styles.valorVazio,
            ]}
            numberOfLines={visualEdicao ? undefined : 1}
          >
            {atual?.rotulo ??
              desabilitadoMotivo ??
              placeholder}
          </Text>

          {atual?.detalhe ? (
            <Text
              style={[
                styles.detalhe,
                visualEdicao && visualStyles.detalhe,
              ]}
              numberOfLines={visualEdicao ? undefined : 1}
            >
              {atual.detalhe}
            </Text>
          ) : null}
        </View>

        <SymbolView
          name={{
            ios: 'chevron.down',
            android: 'expand_more',
            web: 'expand_more',
          }}
          size={
            visualEdicao
              ? 17
              : compacto ? 18 : 20
          }
          tintColor={UI.muted}
        />
      </Pressable>

      {erro ? (
        <Text style={styles.erro}>{erro}</Text>
      ) : null}

      <ModalOpcoes
        visivel={aberto}
        titulo={tituloLista ?? rotulo}
        opcoes={opcoes}
        selecionado={selecionado}
        onSelecionar={(valor) => {
          setAberto(false);
          onSelecionar(valor);
        }}
        onFechar={() => setAberto(false)}
      />
    </View>
  );
}
