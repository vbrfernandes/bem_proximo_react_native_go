
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { montarUrlApi } from '@/config/api';
import { requisitar, type ErroApi } from '@/modules/autenticacao/services/apiPerfil';
import { tratarNaoAutorizado } from '@/modules/autenticacao/services/controleAcesso';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';

import type { FotoPublicacaoApi } from '@/types/api';
import type { ImagePickerAsset } from 'expo-image-picker';

export const MAX_FOTOS_PUBLICACAO = 5;
export const MAX_TAMANHO_FOTO = 5 * 1024 * 1024;
export const MAX_DIMENSAO_FOTO = 4096;
export const MAX_PIXELS_FOTO = 12 * 1024 * 1024;

const TIMEOUT_UPLOAD = 90000;

const FORMATOS_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export type FotoSelecionada = {
  chaveEnvio: string;
  asset: ImagePickerAsset;
};

export class FotoPublicacaoError extends Error {
  constructor(
    message: string,
    readonly codigo?: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'FotoPublicacaoError';
  }
}


/**
 * Uma rejeição explícita permite corrigir a foto.
 * Falhas de comunicação ou respostas inválidas
 * não comprovam que a operação deixou de persistir.
 */
export function resultadoFotoIncerto(
  erro: unknown,
  jaIncerto: boolean,
  operacao: 'adicionar' | 'substituir' | 'remover',
): boolean {
  if (jaIncerto) return true;

  if (!(erro instanceof FotoPublicacaoError)) {
    return true;
  }

  // Validação local antes do envio.
  if (
    operacao !== 'remover' &&
    erro.codigo === undefined &&
    erro.status === undefined
  ) {
    return false;
  }

  const rejeicaoConfirmada =
    (erro.status === 400 &&
      erro.codigo === 'BAD_REQUEST') ||
    (erro.status === 413 &&
      erro.codigo === 'PHOTO_TOO_LARGE') ||
    (erro.status === 415 &&
      erro.codigo === 'UNSUPPORTED_MEDIA_TYPE') ||
    (erro.status === 422 &&
      erro.codigo === 'VALIDATION_ERROR') ||
    (erro.status === 409 &&
      erro.codigo === 'PHOTO_LIMIT_REACHED');

  return !rejeicaoConfirmada;
}


async function tokenAtual(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();

  const token = data.session?.access_token;

  if (error || !token) {
    throw new FotoPublicacaoError(
      'Sua sessão expirou. Entre novamente.',
      'UNAUTHENTICATED',
      401,
    );
  }

  return token;
}

function rotaFotos(publicacaoId: string): string {
  return `/usuarios/me/publicacoes/${encodeURIComponent(publicacaoId)}/fotos`;
}

export function urlConteudoFoto(
  publicacaoId: string,
  fotoId: string,
): string {
  return montarUrlApi(
    `/publicacoes/${encodeURIComponent(publicacaoId)}/fotos/${encodeURIComponent(fotoId)}/conteudo`,
  );
}

function erroFoto(
  codigo?: string,
  status?: number,
): FotoPublicacaoError {
  let mensagem: string;

  switch (codigo) {
    case 'PHOTO_LIMIT_REACHED':
      mensagem = 'A publicação já possui cinco fotos.';
      break;

    case 'PHOTO_TOO_LARGE':
      mensagem = 'A foto ultrapassa o limite de 5 MiB.';
      break;

    case 'PHOTO_IDEMPOTENCY_CONFLICT':
      mensagem = 'O envio está em conflito. Atualize a publicação antes de tentar novamente.';
      break;

    case 'PUBLICATION_NOT_FOUND':
      mensagem = 'Publicação não encontrada.';
      break;

    case 'PHOTO_NOT_FOUND':
      mensagem = 'Foto não encontrada.';
      break;

    case 'PUBLICATION_STATUS_CONFLICT':
      mensagem = 'A situação atual não permite alterar as fotos.';
      break;

    case 'PUBLICATION_DONATION_CONFLICT':
      mensagem = 'Existem doações vinculadas que impedem esta alteração.';
      break;

    case 'UNAUTHENTICATED':
      mensagem = 'Sua sessão expirou. Entre novamente.';
      break;

    case 'FORBIDDEN':
      mensagem = 'Você não possui autorização para esta operação.';
      break;

    case 'VALIDATION_ERROR':
      mensagem = 'A imagem é inválida ou ultrapassa os limites permitidos.';
      break;

    case 'SERVICE_UNAVAILABLE':
      mensagem = 'O armazenamento está indisponível. Tente novamente.';
      break;

    default:
      mensagem = status === 401
        ? 'Sua sessão expirou. Entre novamente.'
        : status === 413
          ? 'A foto ultrapassa o limite de 5 MiB.'
          : 'Não foi possível concluir a operação da foto. Tente novamente.';
  }

  return new FotoPublicacaoError(
    mensagem,
    codigo,
    status,
  );
}

function erroRequisicao(
  erro: ErroApi,
): FotoPublicacaoError {
  if (erro.tipo === 'conexao') {
    return new FotoPublicacaoError(
      'Sem conexão com o servidor. Tente novamente.',
      'CONNECTION_ERROR',
    );
  }

  if (erro.tipo === 'configuracao') {
    return new FotoPublicacaoError(
      'Endereço da API não configurado corretamente.',
      'CONFIGURATION_ERROR',
    );
  }

  return erroFoto(erro.codigo, erro.status);
}

function validarAsset(asset: ImagePickerAsset): void {
  if (!asset.uri) {
    throw new FotoPublicacaoError(
      'Não foi possível acessar a imagem selecionada.',
    );
  }

  if (asset.type && asset.type !== 'image') {
    throw new FotoPublicacaoError(
      'Selecione apenas imagens.',
    );
  }

  if (
    asset.mimeType &&
    !FORMATOS_PERMITIDOS.includes(asset.mimeType)
  ) {
    throw new FotoPublicacaoError(
      'Selecione uma imagem JPEG, PNG ou WebP.',
    );
  }

  if (
    asset.fileSize !== undefined &&
    asset.fileSize > MAX_TAMANHO_FOTO
  ) {
    throw new FotoPublicacaoError(
      'A foto ultrapassa o limite de 5 MiB.',
    );
  }

  if (
    asset.width > MAX_DIMENSAO_FOTO ||
    asset.height > MAX_DIMENSAO_FOTO ||
    asset.width * asset.height > MAX_PIXELS_FOTO
  ) {
    throw new FotoPublicacaoError(
      'A imagem possui dimensões acima do limite permitido.',
    );
  }
}

/** Cria a chave uma única vez por imagem selecionada. */
export function prepararFoto(
  asset: ImagePickerAsset,
): FotoSelecionada {
  validarAsset(asset);

  return {
    chaveEnvio: Crypto.randomUUID(),
    asset,
  };
}

async function enviarArquivo(
  publicacaoId: string,
  foto: FotoSelecionada,
  fotoId?: string,
): Promise<FotoPublicacaoApi> {
  validarAsset(foto.asset);

  const token = await tokenAtual();

  const arquivo = foto.asset.file ??
    new File(foto.asset.uri);

  if (arquivo.size <= 0) {
    throw new FotoPublicacaoError(
      'Não foi possível ler o arquivo selecionado.',
    );
  }

  if (arquivo.size > MAX_TAMANHO_FOTO) {
    throw new FotoPublicacaoError(
      'A foto ultrapassa o limite de 5 MiB.',
    );
  }

  const corpo = new FormData();

  corpo.append('foto', arquivo);

  const caminho = fotoId
    ? `${rotaFotos(publicacaoId)}/${encodeURIComponent(fotoId)}`
    : rotaFotos(publicacaoId);

  const url = montarUrlApi(caminho);

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    TIMEOUT_UPLOAD,
  );

  try {
    const resposta = await fetch(url, {
      method: fotoId ? 'PUT' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,

        ...(fotoId
          ? {}
          : { 'Idempotency-Key': foto.chaveEnvio }),
      },
      body: corpo,
      signal: controller.signal,
    });

    if (resposta.status === 401) {
      await tratarNaoAutorizado(token);
    }

    if (!resposta.ok) {
      let codigo: string | undefined;

      try {
        const resultado = await resposta.json() as {
          error?: { code?: string };
        };

        codigo = resultado.error?.code;
      } catch {
        // Algumas falhas podem não retornar JSON.
      }

      throw erroFoto(codigo, resposta.status);
    }

    const resultado =
      await resposta.json() as FotoPublicacaoApi;

    if (
      !resultado?.id ||
      resultado.publicacao_id !== publicacaoId ||
      !FORMATOS_PERMITIDOS.includes(resultado.tipo_mime) ||
      !Number.isInteger(resultado.ordem) ||
      resultado.ordem < 1 ||
      resultado.ordem > MAX_FOTOS_PUBLICACAO
    ) {
      throw new FotoPublicacaoError(
        'O servidor retornou uma resposta inválida. Atualize a publicação antes de continuar.',
        'INVALID_RESPONSE',
      );
    }

    return resultado;
  } catch (erro) {
    if (erro instanceof FotoPublicacaoError) {
      throw erro;
    }

    if (controller.signal.aborted) {
      throw new FotoPublicacaoError(
        'O envio demorou demais. Tente novamente com a mesma foto.',
        'UPLOAD_TIMEOUT',
      );
    }

    throw new FotoPublicacaoError(
      'Não foi possível confirmar o envio da foto. Tente novamente.',
      'CONNECTION_ERROR',
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function adicionarFoto(
  publicacaoId: string,
  foto: FotoSelecionada,
): Promise<FotoPublicacaoApi> {
  return enviarArquivo(publicacaoId, foto);
}

export async function substituirFoto(
  publicacaoId: string,
  fotoId: string,
  foto: FotoSelecionada,
): Promise<FotoPublicacaoApi> {
  return enviarArquivo(publicacaoId, foto, fotoId);
}

export async function listarFotosProprias(
  publicacaoId: string,
): Promise<FotoPublicacaoApi[]> {
  const resultado = await requisitar<{
    fotos: FotoPublicacaoApi[];
  }>(rotaFotos(publicacaoId), {
    token: await tokenAtual(),
    method: 'GET',
  });

  if (!resultado.ok) {
    throw erroRequisicao(resultado.erro);
  }

  if (!Array.isArray(resultado.dados?.fotos)) {
    throw new FotoPublicacaoError(
      'Não foi possível carregar as fotos da publicação.',
      'INVALID_RESPONSE',
    );
  }

  return resultado.dados.fotos;
}

export async function removerFoto(
  publicacaoId: string,
  fotoId: string,
): Promise<void> {
  const resultado = await requisitar<void>(
    `${rotaFotos(publicacaoId)}/${encodeURIComponent(fotoId)}`,
    {
      token: await tokenAtual(),
      method: 'DELETE',
    },
  );

  if (!resultado.ok) {
    throw erroRequisicao(resultado.erro);
  }
}
