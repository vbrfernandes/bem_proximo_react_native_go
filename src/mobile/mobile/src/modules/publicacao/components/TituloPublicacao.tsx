
import { useContext } from 'react';
import { Text, View } from 'react-native';

import { styles } from './TituloPublicacao.styles';

import {
  VisualEdicaoOfertaContext,
  visualStyles,
} from './visualEdicaoOferta';

type TituloPublicacaoProps = {
  titulo: string;
  subtitulo: string;
  compacto?: boolean;
};

export function TituloPublicacao({
  titulo,
  subtitulo,
  compacto = false,
}: TituloPublicacaoProps) {
  const visualEdicao = useContext(VisualEdicaoOfertaContext);

  return (
    <>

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
