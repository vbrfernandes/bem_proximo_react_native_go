
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { FotoPublicacaoApi } from '@/types/api';
import { radius, spacing, UI } from '@/styles/tokens';

import { FotoPublicacaoImagem } from './FotoPublicacaoImagem';

type Props = {
  publicacaoId: string;
  fotos?: FotoPublicacaoApi[];
  altura?: number;
};

export function ordenarFotosPublicacao(
  fotos?: FotoPublicacaoApi[],
): FotoPublicacaoApi[] {
  if (!Array.isArray(fotos)) return [];

  return [...fotos].sort(
    (a, b) => a.ordem - b.ordem,
  );
}

export function GaleriaFotosPublicacao({
  publicacaoId,
  fotos,
  altura = 190,
}: Props) {
  return (
    <Galeria
      key={publicacaoId}
      publicacaoId={publicacaoId}
      fotos={fotos}
      altura={altura}
    />
  );
}

function Galeria({
  publicacaoId,
  fotos,
  altura,
}: Props) {
  const [indice, setIndice] = useState(0);

  const ordenadas =
    ordenarFotosPublicacao(fotos);

  const quantidade = ordenadas.length;

  const atual = Math.max(
    0,
    Math.min(indice, quantidade - 1),
  );

  const foto = ordenadas[atual];

  const anteriorDesabilitado = atual === 0;

  const proximaDesabilitada =
    atual >= quantidade - 1;

  return (
    <View style={styles.container}>
      <FotoPublicacaoImagem
        publicacaoId={publicacaoId}
        fotoId={foto?.id}
        metadadosDisponiveis={Array.isArray(fotos)}
        rotulo={`Foto ${atual + 1} de ${quantidade}`}
        style={[
          styles.imagem,
          { height: altura },
        ]}
      />

      {quantidade > 1 && (
        <View style={styles.navegacao}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Foto anterior"
            accessibilityState={{
              disabled: anteriorDesabilitado,
            }}
            disabled={anteriorDesabilitado}
            style={[
              styles.botao,
              anteriorDesabilitado &&
                styles.desabilitado,
            ]}
            onPress={() => setIndice(atual - 1)}
          >
            <SymbolView
              name={{
                ios: 'chevron.left',
                android: 'chevron_left',
                web: 'chevron_left',
              }}
              size={22}
              tintColor={UI.teal}
            />
          </Pressable>

          <View style={styles.indicadores}>
            <View style={styles.pontos}>
              {ordenadas.map((item, posicao) => (
                <View
                  key={item.id}
                  style={[
                    styles.ponto,
                    posicao === atual &&
                      styles.pontoAtivo,
                  ]}
                />
              ))}
            </View>

            <Text style={styles.contador}>
              {atual + 1} de {quantidade}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Próxima foto"
            accessibilityState={{
              disabled: proximaDesabilitada,
            }}
            disabled={proximaDesabilitada}
            style={[
              styles.botao,
              proximaDesabilitada &&
                styles.desabilitado,
            ]}
            onPress={() => setIndice(atual + 1)}
          >
            <SymbolView
              name={{
                ios: 'chevron.right',
                android: 'chevron_right',
                web: 'chevron_right',
              }}
              size={22}
              tintColor={UI.teal}
            />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },

  imagem: {
    width: '100%',
    borderRadius: radius.input,
  },

  navegacao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  botao: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 22,
    backgroundColor: UI.surface,
  },

  desabilitado: {
    opacity: 0.35,
  },

  indicadores: {
    alignItems: 'center',
    gap: spacing.xs,
  },

  pontos: {
    flexDirection: 'row',
    gap: 6,
  },

  ponto: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: UI.border,
  },

  pontoAtivo: {
    backgroundColor: UI.teal,
  },

  contador: {
    fontSize: 12,
    color: UI.muted,
    fontWeight: '600',
  },
});
