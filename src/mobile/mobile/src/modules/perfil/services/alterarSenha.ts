import { createClient, isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';

import { supabase } from '@/modules/autenticacao/services/supabaseClient';

type ResultadoAlteracao =
  | { status: 'alterada' }
  | { status: 'senha_atual_incorreta' }
  | { status: 'nova_senha_rejeitada' }
  | { status: 'sessao_expirada' }
  | { status: 'codigo_enviado'; sessao: IdentidadeSessao }
  | { status: 'codigo_invalido' }
  | { status: 'limite' }
  | { status: 'conexao' }
  | { status: 'tempo_limite' }
  | { status: 'erro' };

export type IdentidadeSessao = {
  usuarioId: string;
  sessaoId: string;
};

type CodigoReautenticacao = {
  valor: string;
  sessao: IdentidadeSessao;
};

type SessaoConfirmada =
  | { status: 'ativa'; sessao: Session; identidade: IdentidadeSessao }
  | { status: 'sessao_expirada' | 'conexao' | 'erro' };

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function alterarSenha(
  senhaAtual: string,
  novaSenha: string,
  codigo: CodigoReautenticacao | undefined,
  signal: AbortSignal,
): Promise<ResultadoAlteracao> {
  if (!url || !chave) return { status: 'erro' };
  if (signal.aborted) return { status: 'conexao' };

  const controle = new AbortController();
  const cancelar = () => controle.abort();
  let expirou = false;
  signal.addEventListener('abort', cancelar, { once: true });
  const temporizador = setTimeout(() => {
    expirou = true;
    controle.abort();
  }, 20_000);

  try {
    return await aguardarComCancelamento(
      executarAlteracao(senhaAtual, novaSenha, codigo, controle.signal),
      controle.signal,
    );
  } catch {
    return { status: expirou ? 'tempo_limite' : 'conexao' };
  } finally {
    clearTimeout(temporizador);
    signal.removeEventListener('abort', cancelar);
  }
}

// Interrompe a espera inclusive por operações do cliente compartilhado que não
// recebem AbortSignal. O resultado tardio não pode continuar a alteração.
function aguardarComCancelamento<T>(promessa: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error('Operação cancelada'));
  return new Promise<T>((resolve, reject) => {
    const cancelar = () => reject(new Error('Operação cancelada'));
    signal.addEventListener('abort', cancelar, { once: true });
    promessa.then(
      (valor) => {
        signal.removeEventListener('abort', cancelar);
        if (signal.aborted) cancelar();
        else resolve(valor);
      },
      (erro: unknown) => {
        signal.removeEventListener('abort', cancelar);
        reject(erro);
      },
    );
  });
}

async function executarAlteracao(
  senhaAtual: string,
  novaSenha: string,
  codigo: CodigoReautenticacao | undefined,
  signal: AbortSignal,
): Promise<ResultadoAlteracao> {
  if (!url || !chave) return { status: 'erro' };

  const inicio = await confirmarSessao(codigo?.sessao, signal);
  if (inicio.status !== 'ativa') return { status: inicio.status };

  const email = inicio.sessao.user.email;
  if (!email) return { status: 'sessao_expirada' };

  // Mantém a verificação no app durante a adoção da regra no Auth hospedado.
  const verificador = createClient(url, chave, {
    global: { fetch: (input, init) => fetch(input, { ...init, signal }) },
    auth: {
      storageKey: 'bem-proximo-verificar-senha',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const verificacao = await aguardarComCancelamento(verificador.auth.signInWithPassword({
    email,
    password: senhaAtual,
  }), signal);
  if (verificacao.error) {
    if (verificacao.error.code === 'invalid_credentials') {
      return { status: 'senha_atual_incorreta' };
    }
    if (isAuthRetryableFetchError(verificacao.error)) return { status: 'conexao' };
    return { status: verificacao.error.status === 429 ? 'limite' : 'erro' };
  }

  await aguardarComCancelamento(verificador.auth.signOut({ scope: 'local' }), signal);
  if (verificacao.data.user.id !== inicio.identidade.usuarioId) {
    return { status: 'sessao_expirada' };
  }

  const atual = await confirmarSessao(inicio.identidade, signal);
  if (atual.status !== 'ativa') return { status: atual.status };

  // Fixa o token da sessão confirmada nesta requisição.
  const headersAuth = (token: string) => ({
    apikey: chave,
    Authorization: `Bearer ${token}`,
    'X-Supabase-Api-Version': '2024-01-01',
    'Content-Type': 'application/json',
  });
  const authUrl = `${url.replace(/\/+$/, '')}/auth/v1`;

  try {
    const resposta = await fetch(`${authUrl}/user`, {
      method: 'PUT',
      headers: headersAuth(atual.sessao.access_token),
      signal,
      body: JSON.stringify({
        password: novaSenha,
        current_password: senhaAtual,
        nonce: codigo?.valor,
      }),
    });

    if (resposta.ok) return { status: 'alterada' };

    const falha = await resposta.json().catch(() => null);
    const erro = falha?.error_code ?? falha?.code;
    if (erro === 'reauthentication_needed') {
      const sessaoDesafio = await confirmarSessao(inicio.identidade, signal);
      if (sessaoDesafio.status !== 'ativa') return { status: sessaoDesafio.status };
      const desafio = await fetch(`${authUrl}/reauthenticate`, {
        headers: headersAuth(sessaoDesafio.sessao.access_token),
        signal,
      });
      if (desafio.ok) return { status: 'codigo_enviado', sessao: inicio.identidade };
      return classificarFalha(desafio.status);
    }
    if (erro === 'reauthentication_not_valid') return { status: 'codigo_invalido' };
    if (erro === 'current_password_invalid' || erro === 'current_password_mismatch') {
      return { status: 'senha_atual_incorreta' };
    }
    if (erro === 'same_password' || erro === 'weak_password') {
      return { status: 'nova_senha_rejeitada' };
    }
    return classificarFalha(resposta.status, erro);
  } catch {
    return { status: 'conexao' };
  }
}

async function confirmarSessao(
  esperada: IdentidadeSessao | undefined,
  signal: AbortSignal,
): Promise<SessaoConfirmada> {
  let identidade = esperada;
  for (let tentativa = 0; tentativa < 3 && !signal.aborted; tentativa++) {
    const { data, error } = await aguardarComCancelamento(supabase.auth.getSession(), signal);
    if (isAuthRetryableFetchError(error)) return { status: 'conexao' };

    const sessao = data.session;
    if (error || !sessao || (identidade && sessao.user.id !== identidade.usuarioId)) {
      return { status: 'sessao_expirada' };
    }

    const claims = await aguardarComCancelamento(supabase.auth.getClaims(sessao.access_token), signal);
    if (isAuthRetryableFetchError(claims.error)) return { status: 'conexao' };

    const sessaoId = claims.data?.claims.session_id;
    if (!sessaoId || claims.data?.claims.sub !== sessao.user.id) {
      return { status: 'sessao_expirada' };
    }
    if (identidade && identidade.sessaoId !== sessaoId) {
      return { status: 'sessao_expirada' };
    }
    identidade = { usuarioId: sessao.user.id, sessaoId };

    const atual = await aguardarComCancelamento(supabase.auth.getSession(), signal);
    if (isAuthRetryableFetchError(atual.error)) return { status: 'conexao' };
    if (atual.error || atual.data.session?.user.id !== identidade.usuarioId || signal.aborted) {
      return { status: 'sessao_expirada' };
    }
    if (atual.data.session.access_token === sessao.access_token) {
      return { status: 'ativa', sessao: atual.data.session, identidade };
    }
  }
  return { status: signal.aborted ? 'sessao_expirada' : 'erro' };
}

function classificarFalha(status: number, codigo?: string): ResultadoAlteracao {
  if (status === 401 || codigo === 'session_not_found' || codigo === 'session_expired') {
    return { status: 'sessao_expirada' };
  }
  if (status === 429) return { status: 'limite' };
  return { status: 'erro' };
}
