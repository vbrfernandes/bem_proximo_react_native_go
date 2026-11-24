import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { estilosFeedback, FormularioFeedback } from '@/components/ui/FormularioFeedback';
import { doacaoConcluidaSimulada } from '@/mocks/doacoes';
import { UI } from '@/styles/tokens';

const notas = [1, 2, 3, 4, 5];
const limiteComentario = 500;

export default function AvaliarDoacaoScreen() {
  const { id, simularErro } = useLocalSearchParams<{ id: string; simularErro?: string }>();
  const doacao = id === doacaoConcluidaSimulada.id ? doacaoConcluidaSimulada : null;
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [erro, setErro] = useState('');
  const [falhaSimulada, setFalhaSimulada] = useState(false);
  const [enviado, setEnviado] = useState(false);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/explorar');
  }

  function enviar() {
    if (!nota) {
      setErro('Selecione uma nota de 1 a 5 estrelas.');
      return;
    }
    if (simularErro === '1' && !falhaSimulada) {
      setFalhaSimulada(true);
      setErro('Falha simulada ao enviar a avaliação. Tente novamente.');
      return;
    }
    setErro('');
    setEnviado(true);
  }

  return (
    <FormularioFeedback
      titulo="Avaliar doação"
      contexto={doacao ? `${doacao.titulo} · Concluída` : undefined}
      erro={doacao ? erro : 'Doação concluída indisponível para avaliação.'}
      sucesso={enviado ? 'Avaliação enviada na simulação.' : undefined}
      voltar={voltar}
      rotuloVoltar={enviado || !doacao ? 'Voltar' : 'Pular avaliação'}
    >
      {doacao && (
        <>
          <Text style={estilosFeedback.ajuda}>Este envio é simulado.</Text>
          <Text style={estilosFeedback.rotulo}>Como foi sua experiência? (obrigatório)</Text>
          <View accessibilityRole="radiogroup" style={estilos.estrelas}>
            {notas.map((valor) => (
              <Pressable
                key={valor}
                accessibilityRole="radio"
                accessibilityLabel={valor === 1 ? '1 estrela' : `${valor} estrelas`}
                accessibilityState={{ checked: valor === nota }}
                style={estilos.estrelaBotao}
                onPress={() => {
                  setNota(valor);
                  setErro('');
                }}
              >
                <Text style={[estilos.estrela, valor <= nota && estilos.selecionada]}>
                  {valor <= nota ? '★' : '☆'}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={estilosFeedback.rotulo}>Comentário (opcional)</Text>
          <TextInput
            accessibilityLabel="Comentário opcional"
            placeholder="Conte como foi sua experiência"
            placeholderTextColor={UI.muted}
            style={estilosFeedback.campo}
            multiline
            maxLength={limiteComentario}
            textAlignVertical="top"
            value={comentario}
            onChangeText={setComentario}
          />
          <AppButton title="Enviar avaliação" onPress={enviar} />
        </>
      )}
    </FormularioFeedback>
  );
}

const estilos = StyleSheet.create({
  estrelas: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  estrelaBotao: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  estrela: { color: UI.muted, fontSize: 34 },
  selecionada: { color: UI.orange },
});
