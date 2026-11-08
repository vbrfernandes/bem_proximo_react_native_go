import { somenteNumeros } from './validacoes';

/** Quantidade de dígitos do código enviado por e-mail (igual ao `otp_length` do Supabase Auth). */
export const TAMANHO_CODIGO = 6;

/** Tempo de espera, em segundos, antes de permitir um novo reenvio. */
export const ESPERA_REENVIO_SEGUNDOS = 60;

/** Motivos de erro tratados pela tela de confirmação de e-mail. */
export type MotivoErroConfirmacao =
  | 'codigo_invalido'
  | 'limite_tentativas'
  | 'email_ausente'
  | 'falha_conexao'
  | 'erro_inesperado';

/** Mantém só os números e limita ao tamanho do código (aceita colar "501 550", por exemplo). */
export function limparCodigo(valor: string): string {
  return somenteNumeros(valor).slice(0, TAMANHO_CODIGO);
}

export function codigoCompleto(codigo: string): boolean {
  return codigo.length === TAMANHO_CODIGO;
}

export function mensagemErroConfirmacao(motivo: MotivoErroConfirmacao): string {
  switch (motivo) {
    case 'codigo_invalido':
      return 'Código incorreto, expirado ou já utilizado. Confira o e-mail ou peça um novo código.';
    case 'limite_tentativas':
      return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.';
    case 'email_ausente':
      return 'Não encontramos o e-mail do cadastro. Toque em "Alterar e-mail" e informe seu e-mail novamente.';
    case 'falha_conexao':
      return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
    case 'erro_inesperado':
      return 'Não foi possível confirmar agora. Tente de novo em instantes.';
  }
}
