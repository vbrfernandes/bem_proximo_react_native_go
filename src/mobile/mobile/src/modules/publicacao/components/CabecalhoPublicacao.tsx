import { SymbolView } from 'expo-symbols';
import { Image, Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CabecalhoPublicacao.styles';

type CabecalhoPublicacaoProps = {
  titulo: string;
  subtitulo: string;
  onVoltar: () => void;
};

/** Voltar, logo, título e subtítulo das telas 19 a 22. */
export function CabecalhoPublicacao({ titulo, subtitulo, onVoltar }: CabecalhoPublicacaoProps) {
  return (
    <>
      <View style={styles.navegacao}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={onVoltar}
          hitSlop={8}
          style={({ pressed }) => [styles.voltar, pressed && styles.pressionado]}
        >
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={24}
            tintColor={UI.navy}
          />
        </Pressable>
        <Image
          source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Bem Próximo"
        />
      </View>

      <View style={styles.cabecalho}>
        <Text style={styles.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={styles.subtitulo}>{subtitulo}</Text>
      </View>
    </>
  );
}
