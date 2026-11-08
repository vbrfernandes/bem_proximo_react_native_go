/**
 * Confirmação de e-mail por código (RF02-T03), usando o Supabase Auth.
 *
 * O app não guarda o código: quem gera, guarda e confere é o Supabase Auth.
 * O Supabase responde o mesmo erro (`otp_expired`) para código incorreto,
 * expirado ou já usado, por isso a tela trata os três juntos.
 */

import { isAuthRetryableFetchError, type AuthError } from '@supabase/supabase-js';

import type { MotivoErroConfirmacao } from '../utils/codigoConfirmacao';
import { supabase } from './supabaseClient';

export class ConfirmacaoEmailError extends Error {
  readonly motivo: MotivoErroConfirmacao;

  constructor(motivo: MotivoErroConfirmacao) {
    super(motivo);
    this.name = 'ConfirmacaoEmailError';
    this.motivo = motivo;
  }
}

function motivoDoErro(erro: AuthError): MotivoErroConfirmacao {
  if (isAuthRetryableFetchError(erro)) {
    return 'falha_conexao';
  }

  if (
    erro.status === 429 ||
    erro.code === 'over_request_rate_limit' ||
    erro.code === 'over_email_send_rate_limit'
  ) {
    return 'limite_tentativas';
  }

  if (erro.code === 'otp_expired') {
    return 'codigo_invalido';
  }

  return 'erro_inesperado';
}

/** Confere o código no Supabase Auth. Se der certo, a sessão do usuário é criada. */
export async function confirmarCodigo(email: string, codigo: string): Promise<void> {
  if (!email) {
    throw new ConfirmacaoEmailError('email_ausente');
  }

  const { error } = await supabase.auth.verifyOtp({
    email,
    token: codigo,
    type: 'email',
  });

  if (error) {
    throw new ConfirmacaoEmailError(motivoDoErro(error));
  }
}

/** Pede ao Supabase Auth um novo código de confirmação de cadastro. */
export async function reenviarCodigo(email: string): Promise<void> {
  if (!email) {
    throw new ConfirmacaoEmailError('email_ausente');
  }

  const { error } = await supabase.auth.resend({ type: 'signup', email });

  if (error) {
    throw new ConfirmacaoEmailError(motivoDoErro(error));
  }
}
