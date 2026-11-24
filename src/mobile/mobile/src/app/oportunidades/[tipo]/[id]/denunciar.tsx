import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { estilosFeedback, FormularioFeedback } from '@/components/ui/FormularioFeedback';
import { radius, spacing, UI } from '@/styles/tokens';

const motivos = ['Conteúdo inadequado', 'Informações falsas', 'Suspeita de fraude', 'Outro'];
const limiteExplicacao = 500;

export default function DenunciarPublicacaoScreen() {
  const { tipo, id, titulo, simularErro } = useLocalSearchParams<{
    tipo: string;
    id: string;
    titulo?: string;
    simularErro?: string;
  }>();
  const [motivo, setMotivo] = useState('');
  const [explicacao, setExplicacao] = useState('');
  const [erro, setErro] = useState('');
  const [falhaSimulada, setFalhaSimulada] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const tipoValido = tipo === 'pedido' || tipo === 'oferta' || tipo === 'campanha';
  const alvoValido = tipoValido && typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  function voltar() {
    if (alvoValido) {
      router.dismissTo({ pathname: '/oportunidades/[tipo]/[id]', params: { tipo, id } });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/principal/explorar');
    }
  }

  function enviar() {
    if (!motivo) {
      setErro('Selecione um motivo para a denúncia.');
      return;
    }
    if (!explicacao.trim()) {
      setErro('Explique o motivo da denúncia.');
      return;
    }
    if (simularErro === '1' && !falhaSimulada) {
      setFalhaSimulada(true);
      setErro('Falha simulada ao enviar a denúncia. Tente novamente.');
      return;
    }
    setErro('');
    setEnviado(true);
  }

  return (
    <FormularioFeedback
      titulo="Reportar publicação"
      contexto={alvoValido ? `Publicação: ${typeof titulo === 'string' && titulo.trim() ? titulo : id}` : undefined}
      erro={alvoValido ? erro : 'Identificador ou tipo de publicação inválido.'}
      sucesso={enviado ? 'Denúncia enviada na simulação.' : undefined}
      voltar={voltar}
      rotuloVoltar={enviado || !alvoValido ? 'Voltar' : 'Cancelar'}
    >
      {alvoValido && (
        <>
          <Text style={estilosFeedback.ajuda}>Este envio é simulado.</Text>
          <Text style={estilosFeedback.rotulo}>Motivo (obrigatório)</Text>
          <View accessibilityRole="radiogroup" style={estilos.motivos}>
            {motivos.map((opcao) => (
              <Pressable
                key={opcao}
                accessibilityRole="radio"
                accessibilityState={{ checked: motivo === opcao }}
                style={[estilos.motivo, motivo === opcao && estilos.escolhido]}
                onPress={() => {
                  setMotivo(opcao);
                  setErro('');
                }}
              >
                <Text style={estilosFeedback.rotulo}>{motivo === opcao ? '◉' : '○'} {opcao}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={estilosFeedback.rotulo}>Explicação (obrigatória)</Text>
          <TextInput
            accessibilityLabel="Explicação obrigatória"
            placeholder="Descreva o que aconteceu"
            placeholderTextColor={UI.muted}
            style={estilosFeedback.campo}
            multiline
            maxLength={limiteExplicacao}
            textAlignVertical="top"
            value={explicacao}
            onChangeText={(texto) => {
              setExplicacao(texto);
              setErro('');
            }}
          />
          <AppButton title="Enviar denúncia" onPress={enviar} />
        </>
      )}
    </FormularioFeedback>
  );
}

const estilos = StyleSheet.create({
  motivos: { gap: spacing.sm },
  motivo: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  escolhido: { backgroundColor: UI.softBackground, borderColor: UI.teal },
});
