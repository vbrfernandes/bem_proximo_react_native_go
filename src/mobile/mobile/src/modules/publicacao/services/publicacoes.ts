import * as Crypto from 'expo-crypto';

import {
  criarPublicacaoApi,
  listarCategoriasApi,
  type ErroApi,
} from '@/modules/autenticacao/services/apiPerfil';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import type { CategoriaPublicacao, NovaPublicacaoApi, PublicacaoApi } from '@/types/api';

/*
 * Criação de publicações pela API Go (#222, docs/15 seção 6.7).
 * As categorias são fixas no banco; os itens são digitados pela pessoa.
 */

export type MotivoErroPublicacao =
  | 'conexao' // sem resposta: dá para tentar de novo com o mesmo id
  | 'validacao' // a API recusou campos (vêm em `campos`)
  | 'conflito' // id já usado por outra pessoa: gerar outro id
  | 'sessao'
  | 'conta'
  | 'servidor';

export class PublicacaoServiceError extends Error {
  constructor(
    message: string,
    readonly motivo: MotivoErroPublicacao,
    /** Erros por campo devolvidos pela API (titulo, itens[0].nome, ...). */
    readonly campos?: Record<string, string>,
  ) {
    super(message);
    this.name = 'PublicacaoServiceError';
  }
}

const MENSAGEM_SESSAO = 'Sua sessão expirou. Entre novamente para publicar.';

async function tokenAtual(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new PublicacaoServiceError(MENSAGEM_SESSAO, 'sessao');
  return token;
}

function erroDaApi(erro: ErroApi): PublicacaoServiceError {
  if (erro.tipo === 'conexao') {
    return new PublicacaoServiceError(
      'Sem conexão com o servidor. Tente de novo: a publicação não será duplicada.',
      'conexao',
    );
  }
  if (erro.tipo === 'configuracao') {
    return new PublicacaoServiceError('O app não está configurado para falar com o servidor.', 'servidor');
  }
  switch (erro.codigo) {
    case 'VALIDATION_ERROR':
      return new PublicacaoServiceError('Revise os campos destacados.', 'validacao', erro.campos);
    case 'PUBLICATION_ID_CONFLICT':
      return new PublicacaoServiceError('Não foi possível enviar agora. Tente de novo.', 'conflito');
    case 'UNAUTHENTICATED':
      return new PublicacaoServiceError(MENSAGEM_SESSAO, 'sessao');
    case 'FORBIDDEN':
      return new PublicacaoServiceError('Esta conta não pode publicar.', 'conta');
    case 'PROFILE_NOT_FOUND':
      return new PublicacaoServiceError('Conclua seu cadastro antes de publicar.', 'conta');
    default:
      return new PublicacaoServiceError('Não foi possível publicar agora. Tente de novo.', 'servidor');
  }
}

/** Gera o id da publicação. Gere uma vez por formulário e reuse nas novas tentativas. */
export function novoIdPublicacao(): string {
  return Crypto.randomUUID();
}

// Formulários reutilizam o cache; Explorar pode solicitar atualização do catálogo.
let categoriasEmCache: CategoriaPublicacao[] | null = null;

export async function listarCategorias(atualizar = false, signal?: AbortSignal): Promise<CategoriaPublicacao[]> {
  if (!atualizar && categoriasEmCache?.length) return categoriasEmCache;
  const resultado = await listarCategoriasApi(await tokenAtual(), signal);
  if (!resultado.ok) {
    const erro = erroDaApi(resultado.erro);
    throw new PublicacaoServiceError(
      erro.motivo === 'conexao'
        ? 'Sem conexão com o servidor para carregar as categorias.'
        : 'Não foi possível carregar as categorias.',
      erro.motivo,
    );
  }
  if (signal?.aborted) throw new Error("Consulta cancelada.");
  categoriasEmCache = resultado.dados.categorias;
  return categoriasEmCache;
}

/**
 * Cria a publicação. Se a resposta se perder, chamar de novo com o mesmo
 * corpo (mesmo id) devolve a publicação já criada, sem duplicar.
 */
export async function criarPublicacao(corpo: NovaPublicacaoApi): Promise<PublicacaoApi> {
  const resultado = await criarPublicacaoApi(await tokenAtual(), corpo);
  if (!resultado.ok) throw erroDaApi(resultado.erro);
  return resultado.dados;
}
