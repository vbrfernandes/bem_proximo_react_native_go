
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { montarUrlApi } from '@/config/api';
import { requisitar, type ErroApi } from '@/modules/autenticacao/services/apiPerfil';
import { tratarNaoAutorizado } from '@/modules/autenticacao/services/controleAcesso';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';

import type { PublicacaoApi, FotoPublicacaoApi } from '@/types/api';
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
    readonly conclusivo = false,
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
  if (erro instanceof FotoPublicacaoError && erro.conclusivo) return false;
  if (jaIncerto) return true; // Só evidência do diário pode encerrar uma tentativa anterior.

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
    (erro.status === 401 && erro.codigo === 'UNAUTHENTICATED') ||
    (erro.status === 403 && erro.codigo === 'FORBIDDEN') ||
    (erro.status === 404 && ['PHOTO_NOT_FOUND', 'PUBLICATION_NOT_FOUND'].includes(erro.codigo ?? '')) ||
    (erro.status === 409 && ['PHOTO_IDEMPOTENCY_CONFLICT', 'PUBLICATION_STATUS_CONFLICT',
      'PUBLICATION_DONATION_CONFLICT', 'PHOTO_OPERATION_REJECTED', 'PHOTO_SESSION_CONFLICT'].includes(erro.codigo ?? '')) ||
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

    case 'PHOTO_OPERATION_REJECTED':
      mensagem = 'Esta seleção foi encerrada. Remova-a ou selecione a foto novamente.';
      break;

    case 'PHOTO_SESSION_CONFLICT':
      mensagem = 'Outra sessão retomou as fotos. Recarregue a edição e revise as alterações antes de salvar.';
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
    codigo === 'PHOTO_OPERATION_REJECTED',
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

export const novaChaveFoto = () => Crypto.randomUUID();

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
  opcoes: OpcoesFoto = {},
): Promise<FotoPublicacaoApi> {
  validarAsset(foto.asset);

  return comPrazo(opcoes.signal, TIMEOUT_UPLOAD, async (signal) => {
    const token = await tokenAtual();
    if (signal.aborted) throw new Error('Operação cancelada.');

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

    try {
      const resposta = await fetch(url, {
        method: fotoId ? 'PUT' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,

          'Idempotency-Key': foto.chaveEnvio,
          ...(opcoes.versao === undefined ? {} : { 'X-Fotos-Versao': String(opcoes.versao) }),
          ...(opcoes.inicial ? { 'X-Envio-Inicial': 'true' } : {}),
        },
        body: corpo,
        signal,
      });

      if (signal.aborted) throw new Error('Operação cancelada.');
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

      if (signal.aborted) throw new Error('Operação cancelada.');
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

      if (signal.aborted) {
        throw new FotoPublicacaoError(
          'O envio demorou demais. Tente novamente com a mesma foto.',
          'UPLOAD_TIMEOUT',
        );
      }

      throw new FotoPublicacaoError(
        'Não foi possível confirmar o envio da foto. Tente novamente.',
        'CONNECTION_ERROR',
      );
    }
  });
}

export type OpcoesFoto = { signal?: AbortSignal; inicial?: boolean; versao?: number };
export const TIMEOUT_CONSULTA_FOTO = 20000;
export const TIMEOUT_REMOCAO_FOTO = 30000;

// O abort alcança o fetch. A espera limitada também cobre getSession e ignora
// conclusões tardias de bibliotecas que não aceitam AbortSignal.
async function comPrazo<T>(externo: AbortSignal | undefined, prazo: number,
  executar: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const cancelar = () => controller.abort();
  const timer = setTimeout(cancelar, prazo);
  externo?.addEventListener('abort', cancelar, { once: true });
  let rejeitar: () => void = () => {};
  const abortada = new Promise<never>((_, reject) => {
    rejeitar = () => reject(new FotoPublicacaoError(
      externo?.aborted ? 'Operação cancelada. Consulte o resultado antes de continuar.'
        : 'A operação demorou demais. Tente consultar novamente.',
      externo?.aborted ? 'CANCELLED' : 'PHOTO_TIMEOUT'));
    controller.signal.addEventListener('abort', rejeitar, { once: true });
  });
  if (externo?.aborted) cancelar();
  try {
    return await Promise.race([
      Promise.resolve().then(() => {
        if (controller.signal.aborted) throw new Error('Operação cancelada.');
        return executar(controller.signal);
      }), abortada,
    ]);
  } finally {
    clearTimeout(timer);
    externo?.removeEventListener('abort', cancelar);
    controller.signal.removeEventListener('abort', rejeitar);
  }
}

async function chamadaFoto<T>(publicacaoId: string, sufixo: string, method: string,
  signal?: AbortSignal, prazo = TIMEOUT_CONSULTA_FOTO, body?: object, versao?: number): Promise<T> {
  return comPrazo(signal, prazo, async (sinal) => {
    const token = await tokenAtual();
    if (sinal.aborted) throw new Error('Operação cancelada.');
    const resultado = await requisitar<T>(rotaFotos(publicacaoId) + sufixo, {
      token, method, signal: sinal,
      ...(versao === undefined ? {} : { headers: { 'X-Fotos-Versao': String(versao) } }),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (sinal.aborted) throw new Error('Operação cancelada.');
    if (!resultado.ok) throw erroRequisicao(resultado.erro);
    return resultado.dados;
  });
}

type Operacao = 'adicionar' | 'substituir' | 'remover';
const incertas = new Set<string>();

export async function reconciliarFoto(publicacaoId: string, chave: string,
  operacao: Operacao, alvo = '', signal?: AbortSignal): Promise<FotoPublicacaoApi | null> {
  const r = await chamadaFoto<{ estado: string; foto: FotoPublicacaoApi | null }>(
    publicacaoId, `/reconciliar/${encodeURIComponent(chave)}`, 'POST', signal,
    TIMEOUT_CONSULTA_FOTO, { operacao, alvo });
  if (!r || !('foto' in r) || (r.estado !== 'CONFIRMADA' && r.estado !== 'REJEITADA')) {
    throw new FotoPublicacaoError('Não foi possível reconciliar a operação.', 'INVALID_RESPONSE');
  }
  if (r.estado === 'REJEITADA' || (operacao !== 'remover' && !r.foto)) {
    throw new FotoPublicacaoError(
      'A operação foi encerrada. Remova ou selecione novamente a foto pendente.',
      'PHOTO_OPERATION_REJECTED', 409, true);
  }
  if ((operacao === 'remover' && r.foto !== null) ||
    (operacao !== 'remover' && (!r.foto?.id || r.foto.publicacao_id !== publicacaoId ||
    (operacao === 'substituir' && r.foto.id !== alvo)))) {
    throw new FotoPublicacaoError('Resposta de reconciliação inválida.', 'INVALID_RESPONSE');
  }
  return r.foto;
}

async function escritaFoto(publicacaoId: string, chave: string, operacao: Operacao,
  alvo: string, executar: () => Promise<FotoPublicacaoApi | null>, signal?: AbortSignal) {
  const identidade = `${publicacaoId}/${chave}`;
  const consultar = async () => {
    try {
      const foto = await reconciliarFoto(publicacaoId, chave, operacao, alvo, signal);
      incertas.delete(identidade);
      return foto;
    } catch (erro) {
      if (erro instanceof FotoPublicacaoError && erro.conclusivo) {
        incertas.delete(identidade);
        throw erro;
      }
      throw new FotoPublicacaoError(
        'O resultado continua incerto. Tente consultar novamente com a mesma seleção.',
        'RECONCILIATION_PENDING');
    }
  };
  if (incertas.has(identidade)) return consultar();
  try { return await executar(); } catch (erro) {
    if (!resultadoFotoIncerto(erro, false, operacao) &&
      !(erro instanceof FotoPublicacaoError && erro.codigo === 'PHOTO_NOT_FOUND')) throw erro;
    incertas.add(identidade);
    if (signal?.aborted) throw erro;
    return consultar();
  }
}

export async function adicionarFoto(publicacaoId: string, foto: FotoSelecionada,
  opcoes: OpcoesFoto = {}): Promise<FotoPublicacaoApi> {
  return (await escritaFoto(publicacaoId, foto.chaveEnvio, 'adicionar', '',
    () => enviarArquivo(publicacaoId, foto, undefined, opcoes), opcoes.signal))!;
}

export async function substituirFoto(publicacaoId: string, fotoId: string,
  foto: FotoSelecionada, opcoes: OpcoesFoto = {}): Promise<FotoPublicacaoApi> {
  return (await escritaFoto(publicacaoId, foto.chaveEnvio, 'substituir', fotoId,
    () => enviarArquivo(publicacaoId, foto, fotoId, opcoes), opcoes.signal))!;
}

export async function listarFotosProprias(publicacaoId: string,
  signal?: AbortSignal): Promise<FotoPublicacaoApi[]> {
  const r = await chamadaFoto<{ fotos: FotoPublicacaoApi[] }>(publicacaoId, '', 'GET', signal);
  if (!Array.isArray(r?.fotos)) throw new FotoPublicacaoError(
    'Não foi possível carregar as fotos da publicação.', 'INVALID_RESPONSE');
  return r.fotos;
}

export async function removerFoto(publicacaoId: string, fotoId: string,
  chave: string, signal?: AbortSignal, versao?: number): Promise<void> {
  await escritaFoto(publicacaoId, chave, 'remover', fotoId, async () => {
    // O serviço compartilhado já suporta signal e preserva a autenticação.
    await comPrazo(signal, TIMEOUT_REMOCAO_FOTO, async (sinal) => {
      const token = await tokenAtual();
      if (sinal.aborted) throw new Error('Operação cancelada.');
      const resultado = await requisitar<void>(
        `${rotaFotos(publicacaoId)}/${encodeURIComponent(fotoId)}`, {
          token, method: 'DELETE', signal: sinal,
          headers: { 'Idempotency-Key': chave,
            ...(versao === undefined ? {} : { 'X-Fotos-Versao': String(versao) }) },
        });
      if (sinal.aborted) throw new Error('Operação cancelada.');
      if (!resultado.ok) throw erroRequisicao(resultado.erro);
    });
    return null;
  }, signal);
}

export async function finalizarFotosIniciais(publicacaoId: string, signal?: AbortSignal, versao?: number) {
  const r = await chamadaFoto<PublicacaoApi>(publicacaoId, '/finalizar', 'POST', signal, TIMEOUT_CONSULTA_FOTO, undefined, versao);
  if (r?.id !== publicacaoId || r.fotos_pendentes !== false || !Array.isArray(r.fotos)) {
    throw new FotoPublicacaoError('Não foi possível confirmar a finalização. Tente novamente.', 'INVALID_RESPONSE');
  }
  return r;
}

/** Abre uma edição sob versão persistida; invalida escritas tardias de outra tela. */
export async function retomarFotos(publicacaoId: string, signal?: AbortSignal) {
  const r = await chamadaFoto<PublicacaoApi>(publicacaoId, '/retomar', 'POST', signal);
  if (r?.id !== publicacaoId || !Number.isSafeInteger(r.fotos_versao) || r.fotos_versao! < 0 || !Array.isArray(r.fotos)) {
    throw new FotoPublicacaoError('Não foi possível recuperar as fotos. Tente novamente.', 'INVALID_RESPONSE');
  }
  return r;
}
