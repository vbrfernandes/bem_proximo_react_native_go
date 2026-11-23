import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './TipoPublicacaoCard.styles';

type TipoPublicacaoCardProps = {
  titulo: string;
  descricao: string;
  explicacao: string;
  icone: SymbolViewProps['name'];
  selecionado: boolean;
  onPress: () => void;
  selo?: string;
};

/** Opção de tipo da tela 19 (Preciso receber, Quero doar, Criar campanha). */
export function TipoPublicacaoCard({
  titulo,
  descricao,
  explicacao,
  icone,
  selecionado,
  onPress,
  selo,
}: TipoPublicacaoCardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: selecionado }}
      accessibilityLabel={`${titulo}. ${descricao}. ${explicacao}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        selecionado && styles.cardSelecionado,
        pressed && styles.pressionado,
      ]}
    >
      <View style={[styles.icone, selecionado && styles.iconeSelecionado]}>
        <SymbolView name={icone} size={24} tintColor={UI.teal} />
      </View>

      <View style={styles.textos}>
        <View style={styles.linhaTitulo}>
          <Text style={styles.titulo}>{titulo}</Text>
          {selo ? (
            <View style={styles.selo}>
              <Text style={styles.seloTexto}>{selo}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.descricao}>{descricao}</Text>
        <Text style={styles.explicacao}>{explicacao}</Text>
      </View>

      <View style={[styles.radio, selecionado && styles.radioSelecionado]}>
        {selecionado ? (
          <SymbolView
            name={{ ios: 'checkmark', android: 'check', web: 'check' }}
            size={14}
            tintColor={UI.navy}
          />
        ) : null}
      </View>
    </Pressable>
  );
}
