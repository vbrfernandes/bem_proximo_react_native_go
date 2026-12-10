import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { obterPerfil } from '../services/perfil';
import { fonteFoto } from '../services/fotoPerfil';
import { UI } from '@/styles/tokens';

export function AvatarProprio({ tamanho = 36 }: { tamanho?: number }) {
  const { sessao } = useSessao();
  return <Avatar key={sessao?.user.id ?? 'sem-sessao'} id={sessao?.user.id} tamanho={tamanho} />;
}
function Avatar({ id, tamanho }: { id?: string; tamanho: number }) {
  const [foto, setFoto] = useState<{ fonte: Awaited<ReturnType<typeof fonteFoto>>; versao: string } | null>(null);
  useFocusEffect(useCallback(() => {
    let ativo = true;
    if (id) void obterPerfil().then(async perfil => {
      if (perfil.id !== id || !perfil.foto_perfil) return null;
      return { fonte: await fonteFoto(id), versao: perfil.foto_perfil };
    }).then(resultado => { if (ativo) setFoto(resultado); })
      .catch(() => { if (ativo) setFoto(null); });
    return () => { ativo = false; };
  }, [id]));
  return foto ? <Image source={foto.fonte} cachePolicy="none" recyclingKey={id + foto.versao}
    contentFit="cover" accessibilityLabel="Minha foto de perfil" onError={() => setFoto(null)}
    style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} />
    : <SymbolView name={{ ios: 'person', android: 'person', web: 'person' }} size={23} tintColor={UI.teal} />;
}
