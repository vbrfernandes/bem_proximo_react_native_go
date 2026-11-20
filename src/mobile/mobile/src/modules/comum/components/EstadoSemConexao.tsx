
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { styles } from './EstadoSemConexao.styles';

type EstadoSemConexaoProps = {
  aoTentarNovamente: () => void;
  tentando?: boolean;
  descricao?: string;
};

/** UI-B06 (#247): estado 47, reutilizável em qualquer fluxo. */
export function EstadoSemConexao({
  aoTentarNovamente,
  tentando = false,
  descricao = 'Não foi possível carregar as informações. Verifique sua internet e tente novamente.',
}: EstadoSemConexaoProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconeFundo} accessible={false}>
        <SymbolView
          name={{ ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' }}
          fallback={<Text style={styles.iconeReserva}>!</Text>}
          tintColor={UI.teal}
          size={45}
        />
      </View>

      <Text style={styles.titulo} accessibilityRole="header">
        Sem conexão
      </Text>
      <Text style={styles.descricao}>{descricao}</Text>

      <View style={styles.botaoContainer}>
        <AppButton
          title={tentando ? 'Tentando novamente...' : 'Tentar novamente'}
          disabled={tentando}
          onPress={aoTentarNovamente}
        />
      </View>

      {tentando && (
        <View style={styles.aguardando}>
          <ActivityIndicator color={UI.teal} />
          <Text style={styles.aguardandoTexto} accessibilityLiveRegion="polite">
            Verificando novamente...
          </Text>
        </View>
      )}
    </View>
  );
}
