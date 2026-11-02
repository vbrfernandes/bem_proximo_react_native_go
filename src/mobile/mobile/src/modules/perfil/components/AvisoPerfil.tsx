import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { COR_SUCESSO, styles } from './AvisoPerfil.styles';

type AvisoPerfilProps = {
  tipo: 'sucesso' | 'erro';
  mensagem: string;
  onFechar?: () => void;
};

/** Mensagem de retorno com ícone e texto (a cor nunca é o único indicador). */
export function AvisoPerfil({ tipo, mensagem, onFechar }: AvisoPerfilProps) {
  const sucesso = tipo === 'sucesso';
  const cor = sucesso ? COR_SUCESSO : UI.error;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.container, sucesso ? styles.sucesso : styles.erro]}
    >
      <SymbolView
        name={
          sucesso
            ? { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' }
            : { ios: 'exclamationmark.triangle', android: 'error', web: 'error' }
        }
        size={22}
        tintColor={cor}
      />

      <Text style={styles.mensagem}>{mensagem}</Text>

      {onFechar && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar aviso"
          hitSlop={10}
          onPress={onFechar}
        >
          <SymbolView
            name={{ ios: 'xmark', android: 'close', web: 'close' }}
            size={18}
            tintColor={cor}
          />
        </Pressable>
      )}
    </View>
  );
}
