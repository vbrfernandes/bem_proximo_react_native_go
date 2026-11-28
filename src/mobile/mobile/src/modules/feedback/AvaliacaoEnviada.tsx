import { Text, View } from 'react-native';
import { estilosFeedback } from '@/components/ui/FormularioFeedback';
import type { AvaliacaoRegistrada } from './service';
import { spacing } from '@/styles/tokens';

export function AvaliacaoEnviada({
  avaliacao,
}: {
  avaliacao?: AvaliacaoRegistrada;
}) {
  if (!avaliacao) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={estilosFeedback.rotulo}>
        Sua avaliação: {avaliacao.nota}/5
      </Text>
      {avaliacao.feedback.length ? (
        <Text style={estilosFeedback.ajuda}>
          {avaliacao.feedback.join(' · ')}
        </Text>
      ) : null}
      <Text style={estilosFeedback.ajuda}>
        {avaliacao.comentario || 'Sem comentário.'}
      </Text>
    </View>
  );
}
