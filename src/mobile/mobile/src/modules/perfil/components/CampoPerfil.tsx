import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CampoPerfil.styles';

type CampoPerfilProps = {
  rotulo: string;
  icone: SymbolViewProps['name'];
  valor: string;
  onChangeText?: (valor: string) => void;
  erro?: string;
  /** Exibe o valor com cadeado, sem permitir edição (e-mail, CPF/CNPJ). */
  somenteLeitura?: boolean;
  teclado?: KeyboardTypeOptions;
  maxLength?: number;
  autoCapitalize?: 'none' | 'words';
};

/** Campo com rótulo acima do valor, como na tela 36 (Editar perfil) do protótipo. */
export function CampoPerfil({
  rotulo,
  icone,
  valor,
  onChangeText,
  erro,
  somenteLeitura = false,
  teclado = 'default',
  maxLength,
  autoCapitalize = 'none',
}: CampoPerfilProps) {
  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.field,
          somenteLeitura && styles.fieldReadOnly,
          erro ? styles.fieldError : null,
        ]}
      >
        <SymbolView name={icone} size={22} tintColor={UI.muted} />

        <View style={styles.content}>
          <Text style={styles.label}>{rotulo}</Text>
          <TextInput
            style={[styles.input, somenteLeitura && styles.inputReadOnly]}
            value={valor}
            onChangeText={onChangeText}
            editable={!somenteLeitura}
            accessibilityLabel={rotulo}
            accessibilityHint={somenteLeitura ? 'Campo não editável' : erro}
            keyboardType={teclado}
            maxLength={maxLength}
            autoCapitalize={autoCapitalize}
            autoCorrect={false}
          />
        </View>

        {somenteLeitura && (
          <SymbolView
            name={{ ios: 'lock', android: 'lock', web: 'lock' }}
            size={18}
            tintColor={UI.muted}
            accessibilityLabel="Não editável"
          />
        )}
      </View>

      {erro ? <Text style={styles.errorText}>{erro}</Text> : null}
    </View>
  );
}
