import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './AvisoPublicacao.styles';

type AvisoPublicacaoProps = {
  titulo: string;
  texto: string;
  tipo?: 'info' | 'alerta';
};

const ICONES: Record<'info' | 'alerta', SymbolViewProps['name']> = {
  info: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  alerta: {
    ios: 'exclamationmark.triangle',
    android: 'warning',
    web: 'warning',
  },
};

/** Caixa de aviso das telas de publicação (mapa, dados ausentes). */
export function AvisoPublicacao({ titulo, texto, tipo = 'info' }: AvisoPublicacaoProps) {
  const alerta = tipo === 'alerta';
  return (
    <View
      style={[styles.caixa, alerta && styles.caixaAlerta]}
      accessibilityRole={alerta ? 'alert' : 'summary'}
    >
      <SymbolView name={ICONES[tipo]} size={22} tintColor={alerta ? UI.error : UI.teal} />
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        <Text style={styles.texto}>{texto}</Text>
      </View>
    </View>
  );
}
