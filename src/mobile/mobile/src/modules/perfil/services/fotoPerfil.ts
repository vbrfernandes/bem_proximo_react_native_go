import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import { montarUrlApi } from '@/config/api';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import type { ImagePickerAsset } from 'expo-image-picker';

export class ErroFoto extends Error {
  constructor(message: string, public readonly tipo: 'definitivo' | 'incerto') { super(message); }
}

export async function fonteFoto(id: string) {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session || data.session.user.id !== id) {
    throw new ErroFoto('Sua sessão mudou. Acesse o perfil novamente.', 'definitivo');
  }
  return { uri: montarUrlApi('/usuarios/me/foto'), headers: { Authorization: 'Bearer ' + data.session.access_token } };
}

export function validarFoto(asset: ImagePickerAsset) {
  if (!['image/jpeg', 'image/png'].includes(asset.mimeType ?? '')) {
    throw new ErroFoto('Selecione uma imagem JPEG ou PNG. Para HEIC, exporte a foto como JPEG.', 'definitivo');
  }
  if (!Number.isFinite(asset.width) || !Number.isFinite(asset.height) || asset.width <= 0 || asset.height <= 0 ||
      (asset.fileSize ?? 0) > 5242880 || asset.width > 4096 || asset.height > 4096 ||
      asset.width * asset.height > 12 * 1024 * 1024) {
    throw new ErroFoto('Use até 5 MiB, 4096 pixels por lado e 12,6 milhões de pixels no total.', 'definitivo');
  }
}

export async function salvarFoto(id: string, asset: ImagePickerAsset | null): Promise<string | null> {
  const { uri, headers } = await fonteFoto(id);
  const body = new FormData();
  if (asset) {
    validarFoto(asset);
    const arquivo = asset.file ?? new File(asset.uri);
    if (arquivo.size <= 0 || arquivo.size > 5242880) throw new ErroFoto('Selecione uma imagem legível de até 5 MiB.', 'definitivo');
    body.append('foto', arquivo);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(uri, { method: asset ? 'PUT' : 'DELETE', headers,
      body: asset ? body : undefined, signal: controller.signal });
    if (!response.ok) {
      const json = await response.json().catch(() => null);
      const mensagem = json?.error?.message || 'Falha ao atualizar a foto. Tente novamente.';
      if (response.status >= 400 && response.status < 500 && response.status !== 408) {
        throw new ErroFoto(mensagem, 'definitivo');
      }
      throw new ErroFoto('Não foi possível confirmar o resultado. Reabra ou atualize o perfil antes de tentar novamente.', 'incerto');
    }
    if (!asset) return null;
    const result = await response.json();
    if (typeof result.foto_perfil !== 'string' || !result.foto_perfil) {
      throw new ErroFoto('Não foi possível confirmar o resultado. Reabra ou atualize o perfil antes de tentar novamente.', 'incerto');
    }
    return result.foto_perfil;
  } catch (erro) {
    if (erro instanceof ErroFoto) throw erro;
    throw new ErroFoto('Não foi possível confirmar o resultado. Reabra ou atualize o perfil antes de tentar novamente.', 'incerto');
  } finally { clearTimeout(timer); }
}

export async function consultarVersaoFoto(id: string): Promise<string | null> {
  const { headers } = await fonteFoto(id);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const resposta = await fetch(montarUrlApi('/usuarios/me'), { headers, signal: controller.signal });
    if (!resposta.ok) throw new Error('Reabra o perfil para conferir a foto.');
    const perfil = await resposta.json();
    if (perfil.id !== id || (perfil.foto_perfil != null && typeof perfil.foto_perfil !== 'string')) {
      throw new Error('Resposta de perfil inválida.');
    }
    return perfil.foto_perfil ?? null;
  } finally { clearTimeout(timer); }
}
