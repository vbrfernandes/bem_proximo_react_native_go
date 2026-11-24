import { Pressable, Text, View } from 'react-native';

import type { Mensagem } from '@/types/api';

import { horarioMensagem } from '../utils/horario';
import { styles } from './BolhaMensagem.styles';

/** Mensagem minha que ainda não chegou ao servidor. */
export type EstadoEnvio = 'enviando' | 'falhou';

type BolhaMensagemProps = {
  mensagem: Mensagem;
  /** true: mensagem de quem está usando o app (à direita, em amarelo). */
  minha: boolean;
  nomeDoOutro: string;
  estado?: EstadoEnvio;
  /** Só para estado "falhou": tenta enviar de novo. */
  aoTentarDeNovo?: () => void;
};

export function BolhaMensagem({
  mensagem,
  minha,
  nomeDoOutro,
  estado,
  aoTentarDeNovo,
}: BolhaMensagemProps) {
  const horario = horarioMensagem(mensagem.enviada_em);
  const rodape =
    estado === 'enviando' ? 'Enviando…' : estado === 'falhou' ? 'Não enviada. Toque para tentar de novo.' : horario;

  const tocavel = estado === 'falhou' && !!aoTentarDeNovo;

  const bolha = (
    <View
      style={[
        styles.bolha,
        minha ? styles.bolhaMinha : styles.bolhaOutro,
        estado === 'enviando' && styles.bolhaEnviando,
        estado === 'falhou' && styles.bolhaFalhou,
        tocavel && styles.bolhaInteira,
      ]}
    >
      <Text style={styles.texto}>{mensagem.conteudo}</Text>
      <Text style={[styles.horario, estado === 'falhou' && styles.rodapeFalhou]}>{rodape}</Text>
    </View>
  );

  if (tocavel) {
    return (
      <View style={[styles.linha, styles.linhaMinha]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mensagem não enviada: ${mensagem.conteudo}. Toque para tentar de novo.`}
          onPress={aoTentarDeNovo}
          style={({ pressed }) => [styles.bolhaToque, pressed && styles.pressed]}
        >
          {bolha}
        </Pressable>
      </View>
    );
  }

  return (
    <View
      style={[styles.linha, minha ? styles.linhaMinha : styles.linhaOutro]}
      accessible
      accessibilityLabel={
        estado === 'enviando'
          ? `Enviando: ${mensagem.conteudo}`
          : `${minha ? 'Você' : nomeDoOutro}, às ${horario}: ${mensagem.conteudo}`
      }
    >
      {bolha}
    </View>
  );
}
