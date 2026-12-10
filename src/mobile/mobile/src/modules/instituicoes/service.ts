import { ErroConfiguracaoApi, montarUrlApi } from '@/config/api';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';

export interface PublicacaoInstitucional {
  id: string;
  tipo: 'pedido' | 'oferta' | 'campanha';
  titulo: string;
}

export interface AvaliacaoInstitucional {
  id: string;
  nota: number;
  comentario: string;
  criada_em: string;
  feedback: string[];
}

export interface PerfilPublicoInstituicao {
  foto_perfil?: string | null;
  id: string;
  nome: string;
  descricao: string;
  tipo: string;
  localidade: string;
  publicacoes: PublicacaoInstitucional[];
  avaliacoes: AvaliacaoInstitucional[];
  media_avaliacoes: number | null;
  total_avaliacoes: number;
}

export class ErroPerfilInstitucional extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = 'ErroPerfilInstitucional';
  }
}

export async function obterPerfilPublicoInstituicao(id: string, signal?: AbortSignal): Promise<PerfilPublicoInstituicao> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new ErroPerfilInstitucional(422, 'Identificador de instituição inválido.');
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new ErroPerfilInstitucional(401, 'Faça login para consultar a instituição.');
  }

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const resposta = await fetch(montarUrlApi(`/instituicoes/${encodeURIComponent(id)}`), {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
      signal: controller.signal,
    });

    const corpo: unknown = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erroAPI = corpo as { error?: { message?: string } } | null;
      const mensagem = resposta.status === 404
        ? 'Instituição não encontrada ou indisponível.'
        : erroAPI?.error?.message || 'Não foi possível consultar a instituição.';
      throw new ErroPerfilInstitucional(resposta.status, mensagem);
    }
    if (!corpo || typeof corpo !== 'object') {
      throw new ErroPerfilInstitucional(500, 'Resposta inválida do servidor.');
    }
    const perfil = corpo as Partial<PerfilPublicoInstituicao>;
    if (
      typeof perfil.id !== 'string' ||
      typeof perfil.nome !== 'string' ||
      typeof perfil.localidade !== 'string' ||
      typeof perfil.tipo !== 'string' ||
      !Array.isArray(perfil.publicacoes) ||
      !Array.isArray(perfil.avaliacoes) ||
      !Number.isInteger(perfil.total_avaliacoes) || (perfil.total_avaliacoes ?? -1) < 0 ||
      !(perfil.media_avaliacoes === null || (typeof perfil.media_avaliacoes === 'number' && perfil.media_avaliacoes >= 1 && perfil.media_avaliacoes <= 5))
    ) {
      throw new ErroPerfilInstitucional(500, 'Resposta incompleta do servidor.');
    }
    return perfil as PerfilPublicoInstituicao;
  } catch (erro) {
    if (erro instanceof ErroPerfilInstitucional || erro instanceof ErroConfiguracaoApi) throw erro;
    if (signal?.aborted) throw new ErroPerfilInstitucional(0, 'Consulta cancelada.');
    throw new ErroPerfilInstitucional(
      0,
      controller.signal.aborted
        ? 'A consulta demorou demais. Tente novamente.'
        : 'Falha de conexão. Verifique sua internet e tente novamente.',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function fonteFotoInstituicao(id: string) {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new ErroPerfilInstitucional(401, 'Faça login para consultar a foto.');
  return { uri: montarUrlApi(`/instituicoes/${encodeURIComponent(id)}/foto`),
    headers: { Authorization: `Bearer ${data.session.access_token}` } };
}
