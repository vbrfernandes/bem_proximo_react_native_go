import { Text, View } from 'react-native';

import type { Mensagem } from '@/types/api';

import { horarioMensagem } from '../utils/horario';
import { styles } from './BolhaMensagem.styles';

type BolhaMensagemProps = {
  mensagem: Mensagem;
  /** true: mensagem de quem está usando o app (à direita, em amarelo). */
  minha: boolean;
  nomeDoOutro: string;
};

export function BolhaMensagem({ mensagem, minha, nomeDoOutro }: BolhaMensagemProps) {
  const horario = horarioMensagem(mensagem.enviada_em);

  return (
    <View
      style={[styles.linha, minha ? styles.linhaMinha : styles.linhaOutro]}
      accessible
      accessibilityLabel={`${minha ? 'Você' : nomeDoOutro}, às ${horario}: ${mensagem.conteudo}`}
    >
      <View style={[styles.bolha, minha ? styles.bolhaMinha : styles.bolhaOutro]}>
        <Text style={styles.texto}>{mensagem.conteudo}</Text>
        <Text style={styles.horario}>{horario}</Text>
      </View>
    </View>
  );
}
