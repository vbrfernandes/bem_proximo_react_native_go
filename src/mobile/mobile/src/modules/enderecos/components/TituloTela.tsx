import { Text, View } from 'react-native';

import { styles } from '../screens/enderecos.styles';

type TituloTelaProps = {
  titulo: string;
  subtitulo: string;
};

/** Título e descrição; a moldura fica no AppHeader fora da rolagem. */
export function TituloTela({ titulo, subtitulo }: TituloTelaProps) {
  return (
    <>

      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={styles.subtitle}>{subtitulo}</Text>
      </View>
    </>
  );
}
