
import { useContext } from 'react';
import { SymbolView } from 'expo-symbols';
import { Image, Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CabecalhoPublicacao.styles';

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from './visualEdicaoOferta';

type CabecalhoPublicacaoProps = {
  titulo: string;
  subtitulo: string;
  onVoltar: () => void;
  compacto?: boolean;
};

export function CabecalhoPublicacao({
  titulo,
  subtitulo,
  onVoltar,
  compacto = false,
}: CabecalhoPublicacaoProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  return (
    <>
      <View
        style={[
          styles.navegacao,
          compacto && styles.navegacaoCompacta,
          visualEdicao && visualStyles.navegacao,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={onVoltar}
          hitSlop={8}
          style={({ pressed }) => [
            styles.voltar,
            compacto && styles.voltarCompacto,
            visualEdicao && visualStyles.voltar,
            pressed && styles.pressionado,
          ]}
        >
          <SymbolView
            name={{
              ios: 'chevron.left',
              android: visualEdicao
                ? 'chevron_left'
                : 'arrow_back',
              web: visualEdicao
                ? 'chevron_left'
                : 'arrow_back',
            }}
            size={visualEdicao ? 21 : 24}
            tintColor={UI.navy}
          />
        </Pressable>

        <Image
          source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
          style={[
            styles.logo,
            compacto && styles.logoCompacto,
            visualEdicao && visualStyles.logo,
          ]}
          resizeMode="contain"
          accessibilityLabel="Bem Próximo"
        />
      </View>

      <View
        style={[
          styles.cabecalho,
          compacto && styles.cabecalhoCompacto,
          visualEdicao && visualStyles.cabecalho,
        ]}
      >
        <Text
          style={[
            styles.titulo,
            compacto && styles.tituloCompacto,
            visualEdicao && visualStyles.titulo,
          ]}
          accessibilityRole="header"
        >
          {titulo}
        </Text>

        <Text
          style={[
            styles.subtitulo,
            visualEdicao && visualStyles.subtitulo,
          ]}
        >
          {subtitulo}
        </Text>
      </View>
    </>
  );
}
