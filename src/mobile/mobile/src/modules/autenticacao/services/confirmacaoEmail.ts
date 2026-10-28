/**
 * Serviço de confirmação de e-mail — versão MOCK (RF02-T03).
 *
 * Na integração com o Supabase Auth (cliente criado na RF01-T07), trocar o corpo
 * das funções mantendo as assinaturas:
 * - `confirmarCodigo` → `supabase.auth.verifyOtp({ email, token: codigo, type: 'email' })`
 * - `reenviarCodigo`  → `supabase.auth.resend({ type: 'signup', email })`
 *
 * Erros do Supabase Auth a traduzir para `MotivoErroConfirmacao`:
 * - `otp_expired` (código incorreto, expirado ou já usado) → `codigo_invalido`
 * - `over_request_rate_limit` / `over_email_send_rate_limit` (429) → `limite_tentativas`
 * - falha de rede → `falha_conexao`
 *
 * O app não guarda o código: quem gera, guarda e confere é o Supabase Auth.
 */

import type { MotivoErroConfirmacao } from '../utils/codigoConfirmacao';

const ATRASO_MS = 800;

export class ConfirmacaoEmailError extends Error {
  readonly motivo: MotivoErroConfirmacao;

  constructor(motivo: MotivoErroConfirmacao) {
    super(motivo);
    this.name = 'ConfirmacaoEmailError';
    this.motivo = motivo;
  }
}

/**
 * Códigos para testar os estados da tela no modo mock.
 * Qualquer outro código de 6 dígitos é tratado como incorreto.
 */
export const CODIGOS_TESTE = {
  valido: '123456',
  limiteTentativas: '000000',
  falhaConexao: '111111',
} as const;

/** Opções para testar os estados da tela em desenvolvimento. */
export const simulacao = {
  falharReenvio: false,
};

// E-mails que já usaram o código válido (simula código reutilizado).
const emailsConfirmados = new Set<string>();

function aguardar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function confirmarCodigo(email: string, codigo: string): Promise<void> {
  await aguardar(ATRASO_MS);

  if (!email) {
    throw new ConfirmacaoEmailError('email_ausente');
  }

  if (codigo === CODIGOS_TESTE.falhaConexao) {
    throw new ConfirmacaoEmailError('falha_conexao');
  }

  if (codigo === CODIGOS_TESTE.limiteTentativas) {
    throw new ConfirmacaoEmailError('limite_tentativas');
  }

  if (codigo !== CODIGOS_TESTE.valido || emailsConfirmados.has(email)) {
    throw new ConfirmacaoEmailError('codigo_invalido');
  }

  emailsConfirmados.add(email);
}

export async function reenviarCodigo(email: string): Promise<void> {
  await aguardar(ATRASO_MS);

  if (!email) {
    throw new ConfirmacaoEmailError('email_ausente');
  }

  if (simulacao.falharReenvio) {
    throw new ConfirmacaoEmailError('falha_conexao');
  }

  // Um reenvio gera um código novo: o código de teste volta a valer.
  emailsConfirmados.delete(email);
}