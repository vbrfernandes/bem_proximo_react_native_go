import {
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
  type AuthError,
} from '@supabase/supabase-js';

import { criarAuthRecuperacao } from './supabaseClient';

export function atingiuLimiteRecuperacao(erro: unknown): boolean {
  const authErro = erro as AuthError | null;
  return (
    authErro?.status === 429 ||
    authErro?.code === 'over_request_rate_limit' ||
    authErro?.code === 'over_email_send_rate_limit'
  );
}

export function mensagemErroRecuperacao(
  erro: unknown,
  mensagemPadrao: string,
  mensagemConexao = 'Falha de conexão. Verifique sua internet e tente novamente.',
): string {
  if (isAuthRetryableFetchError(erro)) return mensagemConexao;
  if (atingiuLimiteRecuperacao(erro)) {
    return 'Limite de tentativas atingido. Aguarde antes de tentar novamente.';
  }
  return mensagemPadrao;
}

export function criarRecuperacaoSenha() {
  const auth = criarAuthRecuperacao();

  return {
    async enviar(email: string) {
      const { error } = await auth.resetPasswordForEmail(email);
      // A mesma resposta é usada para endereços existentes e desconhecidos.
      if (error && error.code !== 'user_not_found') throw error;
    },

    async verificar(email: string, codigo: string) {
      const { data, error } = await auth.verifyOtp({ email, token: codigo, type: 'recovery' });
      if (error && error.code !== 'otp_expired') throw error;
      return !!data.session;
    },

    async salvar(senha: string) {
      try {
        const { error } = await auth.updateUser({ password: senha });
        if (error) throw error;
        return 'salva';
      } catch (erro) {
        const authErro = erro as AuthError | null;
        if (
          isAuthSessionMissingError(erro) ||
          authErro?.status === 401 ||
          authErro?.code === 'session_expired' ||
          authErro?.code === 'session_not_found' ||
          authErro?.code === 'reauthentication_needed'
        ) {
          return 'sessao_expirada';
        }
        if (authErro?.code === 'same_password' || authErro?.code === 'weak_password') {
          return 'senha_rejeitada';
        }
        throw erro;
      }
    },

    async encerrar() {
      await auth.signOut({ scope: 'local' });
    },
  };
}
