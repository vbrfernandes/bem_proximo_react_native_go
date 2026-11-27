
import { useContext } from 'react';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import {
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CampoFormulario.styles';

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from './visualEdicaoOferta';

type CampoTextoProps = {
  rotulo: string;
  icone: SymbolViewProps['name'];
  valor: string;
  onChangeText: (valor: string) => void;
  placeholder?: string;
  erro?: string;
  multilinha?: boolean;
  teclado?: KeyboardTypeOptions;
  maxLength?: number;
  sufixo?: string;
  mostrarContador?: boolean;
  compacto?: boolean;
};

export function CampoTexto({
  rotulo,
  icone,
  valor,
  onChangeText,
  placeholder,
  erro,
  multilinha = false,
  teclado = 'default',
  maxLength,
  sufixo,
  mostrarContador = false,
  compacto = false,
}: CampoTextoProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  return (
    <View
      style={[
        styles.wrapper,
        visualEdicao && visualStyles.wrapper,
      ]}
    >
      <View
        style={[
          styles.campo,
          multilinha && styles.campoMultilinha,
          compacto && styles.campoCompacto,

          visualEdicao && visualStyles.campo,

          visualEdicao &&
            compacto &&
            visualStyles.campoCompacto,

          visualEdicao &&
            multilinha &&
            visualStyles.campoMultilinha,

          erro ? styles.campoErro : null,
        ]}
      >
        <View
          style={[
            multilinha && styles.iconeMultilinha,

            visualEdicao &&
              multilinha &&
              visualStyles.iconeMultilinha,
          ]}
        >
          <SymbolView
            name={icone}
            size={
              visualEdicao
                ? compacto
                  ? 18
                  : 20
                : compacto
                  ? 20
                  : 22
            }
            tintColor={UI.muted}
          />
        </View>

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

          <View style={styles.linhaValor}>
            <TextInput
              style={[
                styles.input,

                multilinha && styles.inputMultilinha,

                visualEdicao && visualStyles.input,

                visualEdicao &&
                  multilinha &&
                  visualStyles.inputMultilinha,
              ]}
              value={valor}
              onChangeText={onChangeText}
              placeholder={placeholder}
              placeholderTextColor={UI.muted}
              accessibilityLabel={rotulo}
              accessibilityHint={erro}
              keyboardType={teclado}
              maxLength={maxLength}
              multiline={multilinha}
              textAlignVertical={
                multilinha ? 'top' : 'center'
              }
              autoCapitalize="sentences"
            />

            {sufixo ? (
              <Text style={styles.sufixo}>
                {sufixo}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {(!visualEdicao ||
        erro ||
        (mostrarContador && maxLength)) ? (
        <View style={styles.rodape}>
          {erro ? (
            <Text style={styles.erro}>
              {erro}
            </Text>
          ) : (
            <View />
          )}

          {mostrarContador && maxLength ? (
            <Text
              style={[
                styles.contador,
                visualEdicao && visualStyles.contador,
              ]}
            >
              {valor.length}/{maxLength}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
