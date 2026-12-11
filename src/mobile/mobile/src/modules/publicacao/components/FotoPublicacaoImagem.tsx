
import { useEffect, useRef, useState } from 'react';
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
  const [repeticoes, setRepeticoes] = useState(0);

  const tentativaRef = useRef(0);

  const MAX_REPETICOES = 4;

  function reiniciarCarregamento() {
    tentativaRef.current += 1;

    setTentativa(tentativaRef.current);
    setRepeticoes(0);
    setFalhou(false);
  }

  let uri: string | undefined;

  if (fotoId && token) {
    try {
      uri = urlConteudoFoto(publicacaoId, fotoId);
    } catch {
      // Configuração inválida: não realiza a requisição.
    }
  }



  const origemAnterior = useRef({ uri, token });

  // Reinicia somente quando a origem ou a sessão mudar.
  useEffect(() => {
    if (
      origemAnterior.current.uri === uri &&
      origemAnterior.current.token === token
    ) {
      return;
    }

    origemAnterior.current = { uri, token };

    tentativaRef.current += 1;
    setTentativa(tentativaRef.current);
    setRepeticoes(0);
    setFalhou(false);
  }, [uri, token]);


  const aguardandoNovaTentativa =
    falhou &&
    Boolean(uri && token) &&
    repeticoes < MAX_REPETICOES;

  useEffect(() => {
    if (
      !falhou ||
      !uri ||
      !token ||
      repeticoes >= MAX_REPETICOES
    ) {
      return;
    }

    const atraso =
      2000 * 2 ** repeticoes +
      Math.floor(Math.random() * 500);

    const timer = setTimeout(() => {
      tentativaRef.current += 1;

      setRepeticoes((atual) => atual + 1);
      setTentativa(tentativaRef.current);
      setFalhou(false);
    }, atraso);

    return () => clearTimeout(timer);
  }, [falhou, repeticoes, uri, token]);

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
          onError={() => {
            if (tentativaRef.current === tentativa) {
              setFalhou(true);
            }
          }}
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
            {aguardandoNovaTentativa
              ? 'Carregando foto...'
              : indisponivel
                ? 'Foto indisponível'
                : 'Sem foto'}
          </Text>


          {permitirNovaTentativa &&
            falhou &&
            !aguardandoNovaTentativa &&
            uri &&
            token && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tentar carregar foto novamente"
                onPress={(evento) => {
                  evento.stopPropagation();
                  reiniciarCarregamento();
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
