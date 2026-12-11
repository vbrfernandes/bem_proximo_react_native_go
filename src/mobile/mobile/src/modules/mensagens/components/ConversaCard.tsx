import { Pressable, Text, View } from 'react-native';

import type { ConversaResumo } from '@/types/api';

import { horarioConversa } from '../utils/horario';
import { Avatar } from './Avatar';
import { styles } from './ConversaCard.styles';

type ConversaCardProps = {
  conversa: ConversaResumo;
  souRemetenteDaUltima: boolean;
  onPress: () => void;
};

/** Item da lista (tela 28): pessoa, publicação vinculada, última mensagem e horário. */
export function ConversaCard({ conversa, souRemetenteDaUltima, onPress }: ConversaCardProps) {
  const ultima = conversa.ultima_mensagem;
  const previa = ultima
    ? `${souRemetenteDaUltima ? 'Você: ' : ''}${ultima.conteudo}`
    : 'Nenhuma mensagem ainda.';
  const temNaoLidas = conversa.nao_lidas > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        `Conversa com ${conversa.participante.nome} sobre ${conversa.publicacao.titulo}. ` +
        `${previa}${
          temNaoLidas
            ? `. ${conversa.nao_lidas} ${conversa.nao_lidas === 1 ? 'mensagem não lida' : 'mensagens não lidas'}`
            : ''
        }`
      }
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Avatar caminho={`/conversas/${conversa.id}/participante/foto`} versao={conversa.participante.foto_perfil} />

      <View style={styles.textos}>
        <View style={styles.linhaTopo}>
          <Text style={styles.nome} numberOfLines={1}>
            {conversa.participante.nome}
          </Text>
          {ultima && <Text style={styles.horario}>{horarioConversa(ultima.enviada_em)}</Text>}
        </View>

        <Text style={styles.publicacao} numberOfLines={1}>
          {conversa.publicacao.titulo}
        </Text>

        <View style={styles.linhaBaixo}>
          <Text
            style={[styles.previa, temNaoLidas && styles.previaNaoLida]}
            numberOfLines={1}
          >
            {previa}
          </Text>
          {temNaoLidas && (
            <View style={styles.badge}>
              <Text style={styles.badgeTexto}>{conversa.nao_lidas}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}
