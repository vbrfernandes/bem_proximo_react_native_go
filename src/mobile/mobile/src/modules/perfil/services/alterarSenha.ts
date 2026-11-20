import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js';

import { supabase } from '@/modules/autenticacao/services/supabaseClient';

type ResultadoAlteracao =
  | { status: 'alterada' }
  | { status: 'senha_atual_incorreta' }
  | { status: 'nova_senha_rejeitada' }
  | { status: 'sessao_expirada' }
  | { status: 'codigo_enviado'; token: string }
  | { status: 'codigo_invalido' }
  | { status: 'limite' }
  | { status: 'conexao' }
  | { status: 'erro' };

type CodigoReautenticacao = {
  valor: string;
  token: string;
};

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function alterarSenha(
  senhaAtual: string,
  novaSenha: string,
  codigo: CodigoReautenticacao | undefined,
  signal: AbortSignal,
): Promise<ResultadoAlteracao> {
  if (!url || !chave) return { status: 'erro' };

  const { data, error } = await supabase.auth.getSession();
  if (isAuthRetryableFetchError(error)) return { status: 'conexao' };

  const sessao = data.session;
  if (!sessao?.user.email || signal.aborted) return { status: 'sessao_expirada' };

  const token = sessao.access_token;
  if (codigo && codigo.token !== token) return { status: 'sessao_expirada' };

  // O Auth pode ignorar current_password dependendo da configuração do projeto.
  // Confirme a credencial sem substituir a sessão compartilhada do aplicativo.
  const verificador = createClient(url, chave, {
    auth: {
      storageKey: 'bem-proximo-verificar-senha',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const verificacao = await verificador.auth.signInWithPassword({
    email: sessao.user.email,
    password: senhaAtual,
  });
  if (verificacao.error) {
    if (verificacao.error.code === 'invalid_credentials') {
      return { status: 'senha_atual_incorreta' };
    }
    if (isAuthRetryableFetchError(verificacao.error)) return { status: 'conexao' };
    return { status: verificacao.error.status === 429 ? 'limite' : 'erro' };
  }

  await verificador.auth.signOut({ scope: 'local' });
  if (verificacao.data.user.id !== sessao.user.id) return { status: 'sessao_expirada' };

  const { data: sessaoAtual } = await supabase.auth.getSession();
  if (sessaoAtual.session?.access_token !== token || signal.aborted) {
    return { status: 'sessao_expirada' };
  }

  // O token fixo impede que uma troca de conta durante o envio mude o destinatário.
  const headers = {
    apikey: chave,
    Authorization: `Bearer ${token}`,
    'X-Supabase-Api-Version': '2024-01-01',
    'Content-Type': 'application/json',
  };
  const authUrl = `${url.replace(/\/+$/, '')}/auth/v1`;

  try {
    const resposta = await fetch(`${authUrl}/user`, {
      method: 'PUT',
      headers,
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
      const desafio = await fetch(`${authUrl}/reauthenticate`, { headers, signal });
      if (desafio.ok) return { status: 'codigo_enviado', token };
      return classificarFalha(desafio.status);
    }
    if (erro === 'reauthentication_not_valid') return { status: 'codigo_invalido' };
    if (erro === 'current_password_mismatch') return { status: 'senha_atual_incorreta' };
    if (erro === 'same_password' || erro === 'weak_password') {
      return { status: 'nova_senha_rejeitada' };
    }
    return classificarFalha(resposta.status, erro);
  } catch {
    return { status: 'conexao' };
  }
}

function classificarFalha(status: number, codigo?: string): ResultadoAlteracao {
  if (status === 401 || codigo === 'session_not_found' || codigo === 'session_expired') {
    return { status: 'sessao_expirada' };
  }
  if (status === 429) return { status: 'limite' };
  return { status: 'erro' };
}
