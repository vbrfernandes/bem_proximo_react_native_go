import { montarUrlApi } from '@/config/api';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import type { ImagePickerAsset } from 'expo-image-picker';

export async function fonteFoto(id: string) {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session || data.session.user.id !== id) {
    throw new Error('Sua sessão mudou. Acesse o perfil novamente.');
  }
  return { uri: montarUrlApi('/usuarios/me/foto'), headers: { Authorization: 'Bearer ' + data.session.access_token } };
}

export function validarFoto(asset: ImagePickerAsset) {
  if (!['image/jpeg', 'image/png'].includes(asset.mimeType ?? '')) {
    throw new Error('Selecione uma imagem JPEG ou PNG. Para HEIC, exporte a foto como JPEG.');
  }
  if ((asset.fileSize ?? 0) > 5242880 || asset.width > 4096 || asset.height > 4096 ||
      asset.width * asset.height > 12 * 1024 * 1024) {
    throw new Error('Use até 5 MiB, 4096 pixels por lado e 12,6 milhões de pixels no total.');
  }
}

export async function salvarFoto(id: string, asset: ImagePickerAsset | null): Promise<string | null> {
  const { uri, headers } = await fonteFoto(id);
  const body = new FormData();
  if (asset) {
    validarFoto(asset);
    if (asset.file) body.append('foto', asset.file);
    else body.append('foto', { uri: asset.uri, name: asset.fileName || 'foto', type: asset.mimeType } as unknown as Blob);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(uri, { method: asset ? 'PUT' : 'DELETE', headers,
      body: asset ? body : undefined, signal: controller.signal });
    if (!response.ok) {
      const json = await response.json().catch(() => null);
      throw new Error(json?.error?.message || 'Falha ao atualizar a foto. Tente novamente.');
    }
    if (!asset) return null;
    const result = await response.json();
    if (typeof result.foto_perfil !== 'string') throw new Error('Reabra o perfil para conferir a foto.');
    return result.foto_perfil;
  } finally { clearTimeout(timer); }
}
