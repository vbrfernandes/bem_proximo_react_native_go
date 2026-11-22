/**
 * Envio simulado da publicação (UI-C01, #181).
 *
 * Não chama API nem grava nada: só espera um pouco para a tela mostrar o
 * estado de envio. A #222 troca esta função pela chamada real.
 */
import type { NovaNecessidade } from '../tipos';

const ATRASO_SIMULADO_MS = 700;

export async function simularPublicacaoNecessidade(
  _necessidade: NovaNecessidade,
): Promise<{ id: string }> {
  await new Promise((resolver) => setTimeout(resolver, ATRASO_SIMULADO_MS));
  return { id: 'necessidade-simulada-' + Date.now() };
}
