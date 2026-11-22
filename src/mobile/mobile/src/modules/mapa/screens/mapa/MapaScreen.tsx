import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { oportunidadesDestaqueMock, OportunidadeDestaqueMock } from '@/mocks/oportunidades';
import mapaDados from '@/mocks/mapa.mock.json';
import { UI, radius, spacing } from '@/styles/tokens';

/**
 * Mapa de oportunidades (UI-B03, #179).
 * Não usa biblioteca de mapa nativa: os marcadores ficam posicionados sobre uma
 * área ilustrativa, para funcionar no Expo Go sem build nativo. Não lê a localização
 * do dispositivo e não envia nada para serviços externos.
 */
export default function MapaScreen() {
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
  const permissao = mapaDados.permissaoLocalizacao as 'negada' | 'concedida';

  const marcadores = useMemo(
    () =>
      mapaDados.marcadores
        .map((m) => {
          const oportunidade = oportunidadesDestaqueMock.find((o) => o.id === m.oportunidadeId);
          return oportunidade ? { ...m, oportunidade } : null;
        })
        .filter((m): m is { oportunidadeId: string; x: number; y: number; oportunidade: OportunidadeDestaqueMock } => m !== null),
    [],
  );

  const selecionada = marcadores.find((m) => m.oportunidadeId === selecionadaId)?.oportunidade ?? null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.titulo} accessibilityRole="header">Perto de mim</Text>

        {permissao === 'negada' && (
          <View style={styles.aviso} accessibilityRole="alert">
            <Text style={styles.avisoTitulo}>Localização não autorizada</Text>
            <Text style={styles.avisoTexto}>
              Sem o GPS, o mapa mostra oportunidades em uma área geral. Você pode autorizar a localização nas configurações ou continuar sem ela.
            </Text>
            <AppButton title="Revisar permissão" variant="outline" onPress={() => router.navigate('/autenticacao/permissao-localizacao')} />
          </View>
        )}

        <View style={styles.mapa} accessibilityLabel="Mapa de oportunidades">
          <View style={styles.rua1} />
          <View style={styles.rua2} />
          {marcadores.map((m) => {
            const ativo = m.oportunidadeId === selecionadaId;
            return (
              <Pressable
                key={m.oportunidadeId}
                accessibilityRole="button"
                accessibilityLabel={`${m.oportunidade.titulo}, ${m.oportunidade.tipoLabel}`}
                accessibilityState={{ selected: ativo }}
                onPress={() => setSelecionadaId(m.oportunidadeId)}
                style={[styles.marcador, { left: `${m.x * 100}%`, top: `${m.y * 100}%` }, ativo && styles.marcadorAtivo]}
              >
                <Text style={styles.marcadorTexto}>{m.oportunidade.icone}</Text>
              </Pressable>
            );
          })}
          <Text style={styles.legenda}>Área ilustrativa</Text>
        </View>

        {selecionada ? (
          <View style={styles.resumo} accessibilityRole="summary">
            <Text style={styles.resumoTipo}>{selecionada.tipoLabel}</Text>
            <Text style={styles.resumoTitulo}>{selecionada.titulo}</Text>
            <Text style={styles.resumoTexto}>{selecionada.descricao}</Text>
            <Text style={styles.resumoLocal}>{selecionada.local}</Text>
          </View>
        ) : (
          <Text style={styles.dica}>Toque em um marcador para ver a publicação.</Text>
        )}

        <AppButton title="Continuar buscando sem GPS" onPress={() => router.navigate('/principal/explorar')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  conteudo: { padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: '700' },
  aviso: {
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  avisoTitulo: { color: UI.navy, fontWeight: '700', fontSize: 16 },
  avisoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
  mapa: {
    height: 320,
    borderRadius: radius.card,
    backgroundColor: '#E9EFE7',
    borderColor: UI.border,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rua1: { position: 'absolute', left: 0, right: 0, top: '45%', height: 14, backgroundColor: '#FFFFFF' },
  rua2: { position: 'absolute', top: 0, bottom: 0, left: '55%', width: 14, backgroundColor: '#FFFFFF' },
  marcador: {
    position: 'absolute',
    width: 40,
    height: 40,
    marginLeft: -20,
    marginTop: -20,
    borderRadius: 20,
    backgroundColor: UI.surface,
    borderColor: UI.navy,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marcadorAtivo: { borderColor: UI.orange, borderWidth: 3 },
  marcadorTexto: { fontSize: 20 },
  legenda: { position: 'absolute', right: spacing.sm, bottom: spacing.sm, color: UI.muted, fontSize: 12 },
  resumo: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  resumoTipo: { color: UI.teal, fontWeight: '700', fontSize: 13 },
  resumoTitulo: { color: UI.navy, fontWeight: '700', fontSize: 17 },
  resumoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
  resumoLocal: { color: UI.navy, fontSize: 13, marginTop: spacing.xs },
  dica: { color: UI.muted, fontSize: 14 },
});
