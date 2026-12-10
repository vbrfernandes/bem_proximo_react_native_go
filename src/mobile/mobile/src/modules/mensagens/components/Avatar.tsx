import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';

import { montarUrlApi } from '@/config/api';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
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
  const { sessao } = useSessao();
  const token = sessao?.access_token;
  return <AvatarInterno key={`${props.caminho ?? ''}:${props.versao ?? ''}:${token ?? ''}`} {...props} token={token} />;
}

function AvatarInterno({ tamanho = 44, caminho, versao, token }: AvatarProps & { token?: string }) {
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const tentativaRef = useRef(0);
  const fonte: Fonte | null = caminho && versao && token
    ? { uri: montarUrlApi(caminho), headers: { Authorization: `Bearer ${token}` } }
    : null;

  useEffect(() => {
    if (!falhou || tentativa >= 4) return;
    const timer = setTimeout(() => {
      tentativaRef.current += 1;
      setTentativa(tentativaRef.current);
      setFalhou(false);
    }, 2000 * 2 ** tentativa);
    return () => clearTimeout(timer);
  }, [falhou, tentativa]);

  const medidas = { width: tamanho, height: tamanho, borderRadius: tamanho / 2 };

  if (fonte && !falhou) {
    return (
      <Image
        key={tentativa}
        source={fonte}
        cachePolicy="none"
        recyclingKey={`${caminho}:${versao}`}
        contentFit="cover"
        accessibilityLabel="Foto de perfil"
        onError={() => { if (tentativaRef.current === tentativa) setFalhou(true); }}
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
