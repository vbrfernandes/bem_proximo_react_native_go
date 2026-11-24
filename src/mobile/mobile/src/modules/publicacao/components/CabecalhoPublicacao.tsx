import { SymbolView } from 'expo-symbols';
import { Image, Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CabecalhoPublicacao.styles';

type CabecalhoPublicacaoProps = {
  titulo: string;
  subtitulo: string;
  onVoltar: () => void;
  compacto?: boolean;
};

/** Cabeçalho com voltar, logo, título e subtítulo. */
export function CabecalhoPublicacao({ titulo, subtitulo, onVoltar, compacto = false }: CabecalhoPublicacaoProps) {
  return (
    <>
      <View style={[styles.navegacao, compacto && styles.navegacaoCompacta]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={onVoltar}
          hitSlop={8}
          style={({ pressed }) => [styles.voltar, compacto && styles.voltarCompacto, pressed && styles.pressionado]}
        >
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={24}
            tintColor={UI.navy}
          />
        </Pressable>
        <Image
          source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
          style={[styles.logo, compacto && styles.logoCompacto]}
          resizeMode="contain"
          accessibilityLabel="Bem Próximo"
        />
      </View>

      <View style={[styles.cabecalho, compacto && styles.cabecalhoCompacto]}>
        <Text style={[styles.titulo, compacto && styles.tituloCompacto]} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={styles.subtitulo}>{subtitulo}</Text>
      </View>
    </>
  );
}
