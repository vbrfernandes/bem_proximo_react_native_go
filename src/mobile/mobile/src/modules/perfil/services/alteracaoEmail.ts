/**
 * RF03-T09 (#145) — Alteração de e-mail pelo Supabase Auth.
 *
 * Com "Secure email change" ligado no projeto, `updateUser({ email })` envia
 * um código para o e-mail ATUAL e outro para o NOVO. A troca só acontece
 * depois de confirmar os dois com `verifyOtp({ type: 'email_change' })`.
 * Quando o e-mail muda em auth.users, o trigger trg_sincronizar_email_usuario
 * atualiza usuario.email no banco. O app não guarda nenhum código.
 */

import { isAuthRetryableFetchError, type AuthError } from '@supabase/supabase-js';

import { supabase } from '@/modules/autenticacao/services/supabaseClient';

export type MotivoErroAlteracaoEmail =
  | 'email_em_uso'
  | 'email_invalido'
  | 'mesmo_email'
  | 'codigo_invalido'
  | 'limite_tentativas'
  | 'sessao_expirada'
  | 'falha_conexao'
  | 'erro_inesperado';

export class AlteracaoEmailError extends Error {
  readonly motivo: MotivoErroAlteracaoEmail;

  constructor(motivo: MotivoErroAlteracaoEmail) {
    super(mensagemErroAlteracaoEmail(motivo));
    this.name = 'AlteracaoEmailError';
    this.motivo = motivo;
  }
}

export function mensagemErroAlteracaoEmail(motivo: MotivoErroAlteracaoEmail): string {
  switch (motivo) {
    case 'email_em_uso':
      return 'Este e-mail já está em uso por outra conta.';
    case 'email_invalido':
      return 'Informe um e-mail válido.';
    case 'mesmo_email':
      return 'O novo e-mail deve ser diferente do atual.';
    case 'codigo_invalido':
      return 'Código incorreto, expirado ou já utilizado. Confira o e-mail ou peça novos códigos.';
    case 'limite_tentativas':
      return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.';
    case 'sessao_expirada':
      return 'Sua sessão expirou. Entre novamente para alterar o e-mail.';
    case 'falha_conexao':
      return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
    case 'erro_inesperado':
      return 'Não foi possível concluir agora. Tente de novo em instantes.';
  }
}

function motivoDoErro(erro: AuthError): MotivoErroAlteracaoEmail {
  if (isAuthRetryableFetchError(erro)) return 'falha_conexao';
  if (
    erro.status === 429 ||
    erro.code === 'over_request_rate_limit' ||
    erro.code === 'over_email_send_rate_limit'
  ) {
    return 'limite_tentativas';
  }
  if (erro.code === 'email_exists' || erro.code === 'user_already_exists') return 'email_em_uso';
  if (erro.code === 'email_address_invalid' || erro.code === 'validation_failed') {
    return 'email_invalido';
  }
  if (erro.code === 'otp_expired') return 'codigo_invalido';
  if (
    erro.name === 'AuthSessionMissingError' ||
    erro.code === 'session_not_found' ||
    erro.code === 'session_expired' ||
    erro.status === 401
  ) {
    return 'sessao_expirada';
  }
  return 'erro_inesperado';
}

function mesmoEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Pede a troca: o Supabase envia um código para o e-mail atual e outro para o
 * novo. Chamar de novo gera e envia códigos novos (os anteriores deixam de
 * valer), por isso também serve como "reenviar códigos".
 */
export async function solicitarAlteracaoEmail(emailAtual: string, novoEmail: string): Promise<void> {
  const novo = novoEmail.trim();
  if (mesmoEmail(emailAtual, novo)) throw new AlteracaoEmailError('mesmo_email');

  let erro: AuthError | null;
  try {
    ({ error: erro } = await supabase.auth.updateUser({ email: novo }));
  } catch {
    throw new AlteracaoEmailError('falha_conexao');
  }
  if (erro) throw new AlteracaoEmailError(motivoDoErro(erro));
}

async function verificar(email: string, codigo: string): Promise<AuthError | null> {
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: codigo,
    type: 'email_change',
  });
  return error;
}

/**
 * Confere um dos dois códigos. `emailDaCaixa` é o e-mail que recebeu esse
 * código. Se o Supabase recusar com esse e-mail, tenta com o outro (versões do
 * Supabase Auth conferem os dois códigos pelo e-mail antigo).
 *
 * Devolve 'concluida' quando a troca terminou (os dois códigos confirmados) e
 * 'pendente' quando ainda falta o outro código.
 */
export async function confirmarCodigoAlteracao(
  emailDaCaixa: string,
  outroEmail: string,
  novoEmail: string,
  codigo: string,
): Promise<'pendente' | 'concluida'> {
  let erro: AuthError | null;
  try {
    erro = await verificar(emailDaCaixa, codigo);
    if (erro?.code === 'otp_expired') {
      erro = await verificar(outroEmail, codigo);
    }
  } catch {
    throw new AlteracaoEmailError('falha_conexao');
  }
  if (erro) throw new AlteracaoEmailError(motivoDoErro(erro));

  // Depois do segundo código, o Supabase devolve a sessão com o e-mail novo.
  const { data } = await supabase.auth.getUser();
  const emailDaConta = data.user?.email ?? '';
  return mesmoEmail(emailDaConta, novoEmail) ? 'concluida' : 'pendente';
}
