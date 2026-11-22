
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { UI, spacing } from '@/styles/tokens';
import type { PublicacaoMock } from './explorar.mock';

interface Props {
  publicacao: PublicacaoMock;
  onPress?: () => void;
}

// Símbolos monocromáticos por categoria.
const icones = {
  Alimentos: {
    ios: 'basket',
    android: 'shopping_basket',
    web: 'shopping_basket',
  },
  Roupas: {
    ios: 'tshirt',
    android: 'checkroom',
    web: 'checkroom',
  },
  Higiene: {
    ios: 'drop',
    android: 'water_drop',
    web: 'water_drop',
  },
  Educação: {
    ios: 'book',
    android: 'menu_book',
    web: 'menu_book',
  },
  Brinquedos: {
    ios: 'face.smiling',
    android: 'sentiment_satisfied',
    web: 'sentiment_satisfied',
  },
  ONG: {
    ios: 'building.2',
    android: 'apartment',
    web: 'apartment',
  },
} as const;

const iconePadrao = {
  ios: 'shippingbox',
  android: 'inventory_2',
  web: 'inventory_2',
} as const;

export default function PublicacaoCard({
  publicacao,
  onPress,
}: Props) {
  const icone =
    icones[publicacao.categoria as keyof typeof icones] ??
    iconePadrao;

  const selo =
    publicacao.tipo === 'pedido'
      ? publicacao.prioridade
      : publicacao.tipo === 'oferta'
        ? publicacao.status
        : publicacao.tipo === 'campanha'
          ? 'Campanha'
          : 'Instituição';

  const oferta = publicacao.tipo === 'oferta';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${publicacao.titulo}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconeFundo}>
        <SymbolView
          name={icone}
          tintColor={UI.muted}
          size={25}
          fallback={<Text>□</Text>}
        />
      </View>

      <View style={styles.conteudo}>
        <Text style={styles.titulo} numberOfLines={2}>
          {publicacao.titulo}
        </Text>

        <Text style={styles.local} numberOfLines={2}>
          {publicacao.local} · {publicacao.distancia}
        </Text>
      </View>

      {selo ? (
        <View
          style={[
            styles.selo,
            oferta && styles.seloOferta,
            publicacao.tipo === 'campanha' &&
              styles.seloCampanha,
          ]}
        >
          <Text
            style={[
              styles.seloTexto,
              oferta && styles.seloTextoOferta,
            ]}
            numberOfLines={1}
          >
            {selo}
          </Text>
        </View>
      ) : null}

      <SymbolView
        name={{
          ios: 'chevron.right',
          android: 'chevron_right',
          web: 'chevron_right',
        }}
        tintColor={UI.muted}
        size={17}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 16,
    padding: 12,
    minHeight: 86,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  iconeFundo: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#E9E5D9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  conteudo: {
    flex: 1,
    minWidth: 0,
  },

  titulo: {
    color: UI.navy,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '800',
  },

  local: {
    color: UI.muted,
    fontSize: 12,
    marginTop: 4,
  },

  selo: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFF0C4',
    maxWidth: 87,
  },

  seloTexto: {
    color: '#694500',
    fontSize: 11,
    fontWeight: '700',
  },

  seloOferta: {
    backgroundColor: '#DFF1E5',
  },

  seloTextoOferta: {
    color: '#17633D',
  },

  seloCampanha: {
    backgroundColor: '#DFECF2',
  },

  pressed: {
    opacity: 0.7,
  },
});
