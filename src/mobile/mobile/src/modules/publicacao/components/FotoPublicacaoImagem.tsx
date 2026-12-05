
import { useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { UI, radius } from '@/styles/tokens';

import { urlConteudoFoto } from '../services/fotos';

type Props = {
  publicacaoId: string;
  fotoId?: string;
  style?: StyleProp<ViewStyle>;
  rotulo?: string;
  permitirNovaTentativa?: boolean;
  metadadosDisponiveis?: boolean;
};

export function FotoPublicacaoImagem(props: Props) {
  const { sessao } = useSessao();

  return (
    <ImagemAutenticada
      key={`${sessao?.user.id ?? 'sem-sessao'}:${props.publicacaoId}:${props.fotoId ?? 'sem-foto'}`}
      {...props}
      token={sessao?.access_token}
    />
  );
}

function ImagemAutenticada({
  publicacaoId,
  fotoId,
  style,
  rotulo = 'Foto da publicação',
  permitirNovaTentativa = true,
  metadadosDisponiveis = true,
  token,
}: Props & { token?: string }) {
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  let uri: string | undefined;

  if (fotoId && token) {
    try {
      uri = urlConteudoFoto(publicacaoId, fotoId);
    } catch {
      // Configuração inválida: não realiza a requisição.
    }
  }

  const indisponivel =
    !metadadosDisponiveis ||
    (Boolean(fotoId) && (!uri || !token || falhou));

  return (
    <View style={[styles.container, style]}>
      {uri && token && !falhou ? (
        <Image
          key={tentativa}
          source={{
            uri,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }}
          style={styles.imagem}
          contentFit="cover"
          cachePolicy="none"
          accessibilityLabel={rotulo}
          onError={() => setFalhou(true)}
        />
      ) : (

        <View style={styles.placeholder}>
          <SymbolView
            name={{
              ios: 'photo',
              android: 'image',
              web: 'image',
            }}
            size={28}
            tintColor={UI.muted}
          />

          <Text style={styles.texto}>
            {indisponivel
              ? 'Foto indisponível'
              : 'Sem foto'}
          </Text>

          {permitirNovaTentativa && falhou && uri && token && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tentar carregar foto novamente"
              onPress={() => {
                setFalhou(false);
                setTentativa((atual) => atual + 1);
              }}
            >
              <Text style={styles.texto}>
                Tentar novamente
              </Text>
            </Pressable>
          )}
        </View>

      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: UI.imagePlaceholder,
    borderRadius: radius.button,
    overflow: 'hidden',
  },

  imagem: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 4,
  },

  texto: {
    fontSize: 11,
    fontWeight: '600',
    color: UI.muted,
    textAlign: 'center',
  },
});
