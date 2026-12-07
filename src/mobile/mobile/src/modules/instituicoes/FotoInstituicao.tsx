import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { fonteFotoInstituicao } from './service';
import { UI } from '@/styles/tokens';

export function FotoInstituicao({ id, style }: { id: string; style?: StyleProp<ViewStyle> }) {
  const { sessao } = useSessao();
  return <Imagem key={id + (sessao?.access_token ?? '')} id={id} style={style} />;
}
function Imagem({ id, style }: { id: string; style?: StyleProp<ViewStyle> }) {
  const [fonte, setFonte] = useState<Awaited<ReturnType<typeof fonteFotoInstituicao>>>();
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const tentativaRef = useRef(0);
  useEffect(() => {
    let ativo = true;
    void fonteFotoInstituicao(id).then(f => { if (ativo) setFonte(f); })
      .catch(() => { if (ativo) setFalhou(true); });
    return () => { ativo = false; };
  }, [id, tentativa]);
  useEffect(() => {
    if (!falhou || tentativa >= 4) return;
    const timer = setTimeout(() => {
      tentativaRef.current += 1;
      setTentativa(tentativaRef.current);
      setFonte(undefined);
      setFalhou(false);
    }, 2000 * 2 ** tentativa);
    return () => clearTimeout(timer);
  }, [falhou, tentativa]);
  return <View style={[{ overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
    {fonte && !falhou ? <Image key={tentativa} source={fonte} cachePolicy="none" contentFit="cover"
      accessibilityLabel="Foto da instituição" style={{ width: '100%', height: '100%' }} onError={() => { if (tentativaRef.current === tentativa) setFalhou(true); }} />
      : <SymbolView name={{ ios: 'building.2', android: 'apartment', web: 'apartment' }} size={25} tintColor={UI.muted} />}
  </View>;
}
