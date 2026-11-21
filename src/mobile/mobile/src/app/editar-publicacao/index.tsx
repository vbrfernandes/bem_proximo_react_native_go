
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CabecalhoPublicacao } from '@/modules/publicacao/components/CabecalhoPublicacao';
import { publicacoesEdicaoMock } from '@/modules/publicacao/mocks/publicacoesEdicao';
import { UI } from '@/styles/tokens';

export default function MinhasPublicacoesDemonstracao() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.background }}>
      <ScrollView contentContainerStyle={{ padding: 22, gap: 14 }}>
        <CabecalhoPublicacao
          titulo="Minhas publicações"
          subtitulo="Demonstração da edição com publicações simuladas."
          onVoltar={() => router.back()}
        />

        {publicacoesEdicaoMock.map((publicacao) => (
          <Pressable
            key={publicacao.id}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${publicacao.tipo}`}
            onPress={() => router.push({
              pathname: '/editar-publicacao/[id]',
              params: { id: publicacao.id },
            })}
            style={{
              padding: 18,
              borderRadius: 15,
              borderWidth: 1,
              borderColor: UI.border,
              backgroundColor: UI.surface,
              gap: 6,
            }}
          >
            <Text style={{ color: UI.muted, fontSize: 13 }}>
              {publicacao.tipo === 'oferta' ? 'Oferta' : 'Necessidade'} · Mock
            </Text>

            <Text style={{ color: UI.navy, fontSize: 17, fontWeight: '700' }}>
              {publicacao.tipo === 'oferta'
                ? publicacao.titulo
                : publicacao.formulario.titulo}
            </Text>

            <Text style={{ color: UI.teal, fontWeight: '700' }}>
              Editar publicação ›
            </Text>
          </Pressable>
        ))}

        <View style={{ paddingTop: 8 }}>
          <Text style={{ color: UI.muted, fontSize: 13 }}>
            Nenhuma alteração será gravada. A lista definitiva pertence ao fluxo D01.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
