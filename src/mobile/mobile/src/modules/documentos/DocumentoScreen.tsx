import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { AppHeader } from '@/components/navigation/AppHeader';
import { TituloTela } from '@/modules/enderecos/components/TituloTela';
import { UI, spacing } from '@/styles/tokens';
import { lerDocumento } from './documentos';

/** Compartilhada pelos cadastros e pela tela 38, sem efeitos sobre a origem. */
export default function DocumentoScreen() {
  const { tipo } = useLocalSearchParams<{ tipo: string }>();
  const [, repetirLeitura] = useState(0);
  // Fonte síncrona local: cada render lê o tipo atual, sem respostas tardias.
  const leitura = lerDocumento(tipo);
  const titulo = leitura.status === 'disponivel' ? leitura.documento.titulo : leitura.titulo;

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader onBack={voltar} backLabel="Voltar à tela anterior" />
      <ScrollView key={tipo} contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <TituloTela titulo={titulo} subtitulo="Documentos do Bem Próximo" />
          {leitura.status === 'disponivel' ? (
            <View style={styles.documento}>
              {leitura.documento.versao && <Text style={styles.metadados}>Versão: {leitura.documento.versao}</Text>}
              {leitura.documento.data && <Text style={styles.metadados}>Data: {leitura.documento.data}</Text>}
              <Text style={styles.metadados}>Origem: {leitura.documento.origem}</Text>
              <Text selectable style={styles.texto}>{leitura.documento.conteudo}</Text>
            </View>
          ) : (
            <View style={styles.documento} accessibilityRole="alert">
              <Text style={styles.aviso}>
                {leitura.status === 'pendente' ? 'Conteúdo oficial pendente' : 'Documento indisponível'}
              </Text>
              <Text style={styles.texto}>{leitura.mensagem}</Text>
              {leitura.status === 'erro' && (
                <AppButton title="Tentar novamente" onPress={() => repetirLeitura((valor) => valor + 1)} />
              )}
            </View>
          )}
          <AppButton title="Voltar à tela anterior" variant="outline" onPress={voltar} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: UI.background },
  scroll: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 15, paddingBottom: spacing.xxl },
  content: { width: '100%', maxWidth: 460, alignSelf: 'center', gap: spacing.xl },
  documento: { gap: spacing.lg },
  texto: { fontSize: 16, lineHeight: 26, color: UI.navy },
  metadados: { fontSize: 14, lineHeight: 22, color: UI.muted },
  aviso: { fontSize: 18, lineHeight: 26, fontWeight: '700', color: UI.navy },
});
