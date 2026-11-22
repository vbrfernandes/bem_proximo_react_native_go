import { SymbolView } from 'expo-symbols';
import { Image, Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from '../screens/enderecos.styles';

type CabecalhoTelaProps = {
  titulo: string;
  subtitulo: string;
  rotuloVoltar: string;
  onVoltar: () => void;
};

/** Botão de voltar, logo, título e subtítulo, no padrão das telas da conta (tela 37). */
export function CabecalhoTela({ titulo, subtitulo, rotuloVoltar, onVoltar }: CabecalhoTelaProps) {
  return (
    <>
      <View style={styles.navigationHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rotuloVoltar}
          onPress={onVoltar}
          hitSlop={8}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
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

      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={styles.subtitle}>{subtitulo}</Text>
      </View>
    </>
  );
}
