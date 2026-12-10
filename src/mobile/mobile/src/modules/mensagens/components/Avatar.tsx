import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';

import { montarUrlApi } from '@/config/api';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { UI } from '@/styles/tokens';

type AvatarProps = {
  tamanho?: number;
  /** Rota da API que serve a foto, ex.: /conversas/:id/participante/foto. */
  caminho?: string;
  /** Versão da foto (`foto_perfil`); sem ela mostra o ícone padrão. */
  versao?: string | null;
};

type Fonte = { uri: string; headers: { Authorization: string } };

/** Círculo com a foto da outra pessoa ou, sem foto, ícone de pessoa (wireframes 28 e 29). */
export function Avatar(props: AvatarProps) {
  // Nova conversa ou nova versão da foto reinicia o carregamento.
  return <AvatarInterno key={`${props.caminho ?? ''}:${props.versao ?? ''}`} {...props} />;
}

function AvatarInterno({ tamanho = 44, caminho, versao }: AvatarProps) {
  const [fonte, setFonte] = useState<Fonte | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let ativo = true;
    if (caminho && versao) {
      void supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!ativo || !data.session) return;
          setFonte({
            uri: montarUrlApi(caminho),
            headers: { Authorization: `Bearer ${data.session.access_token}` },
          });
        })
        .catch(() => {
          if (ativo) setFalhou(true);
        });
    }
    return () => {
      ativo = false;
    };
  }, [caminho, versao]);

  const medidas = { width: tamanho, height: tamanho, borderRadius: tamanho / 2 };

  if (fonte && !falhou) {
    return (
      <Image
        source={fonte}
        cachePolicy="none"
        recyclingKey={`${caminho}:${versao}`}
        contentFit="cover"
        accessibilityLabel="Foto de perfil"
        onError={() => setFalhou(true)}
        style={medidas}
      />
    );
  }

  return (
    <View
      style={{
        ...medidas,
        backgroundColor: UI.softBackground,
        borderWidth: 1,
        borderColor: UI.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <SymbolView
        name={{ ios: 'person', android: 'person', web: 'person' }}
        size={tamanho * 0.5}
        tintColor={UI.muted}
      />
    </View>
  );
}
