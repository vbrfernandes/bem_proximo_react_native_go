import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CampoFormulario.styles';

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
  /** Texto curto depois do valor, como a unidade da quantidade. */
  sufixo?: string;
  /** Mostra "x/max" abaixo do campo. */
  mostrarContador?: boolean;
  /** Menos espaço interno, para dois campos lado a lado. */
  compacto?: boolean;
};

/**
 * Campo com rótulo acima do valor (telas 20 a 22).
 * Reutilizável nos formulários de oferta (UI-C02) e campanha (UI-C03).
 */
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
  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.campo,
          multilinha && styles.campoMultilinha,
          compacto && styles.campoCompacto,
          erro ? styles.campoErro : null,
        ]}
      >
        <View style={multilinha ? styles.iconeMultilinha : null}>
          <SymbolView name={icone} size={compacto ? 20 : 22} tintColor={UI.muted} />
        </View>

        <View style={styles.conteudo}>
          <Text style={styles.rotulo} numberOfLines={1}>
            {rotulo}
          </Text>
          <View style={styles.linhaValor}>
            <TextInput
              style={[styles.input, multilinha && styles.inputMultilinha]}
              value={valor}
              onChangeText={onChangeText}
              placeholder={placeholder}
              placeholderTextColor={UI.muted}
              accessibilityLabel={rotulo}
              accessibilityHint={erro}
              keyboardType={teclado}
              maxLength={maxLength}
              multiline={multilinha}
              textAlignVertical={multilinha ? 'top' : 'center'}
              autoCapitalize="sentences"
            />
            {sufixo ? <Text style={styles.sufixo}>{sufixo}</Text> : null}
          </View>
        </View>
      </View>

      <View style={styles.rodape}>
        {erro ? <Text style={styles.erro}>{erro}</Text> : <View />}
        {mostrarContador && maxLength ? (
          <Text style={styles.contador}>
            {valor.length}/{maxLength}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
