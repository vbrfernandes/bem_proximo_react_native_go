import { montarUrlApi } from '@/config/api';

export type ResultadoDocumento = 'disponivel' | 'em_uso' | 'invalido' | 'limite' | 'indisponivel';

// Rota pública de cadastro: nunca envia senha, e-mail ou token de sessão.
export async function validarDocumentoCadastro(tipo: 'CPF' | 'CNPJ', documento: string): Promise<ResultadoDocumento> {
  const controlador = new AbortController();
  const timeout = setTimeout(() => controlador.abort(), 15000);
  try {
    const resposta = await fetch(montarUrlApi('/cadastro/validar-documento'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo, documento }),
      signal: controlador.signal,
    });
    if (resposta.status === 204) return 'disponivel';
    if (resposta.status === 429) return 'limite';
    const corpo = await resposta.json();
    if (resposta.status === 409 && corpo?.error?.code === 'DOCUMENT_ALREADY_EXISTS') return 'em_uso';
    if (resposta.status === 422 && corpo?.error?.code === 'VALIDATION_ERROR') return 'invalido';
    return 'indisponivel';
  } catch {
    return 'indisponivel';
  } finally {
    clearTimeout(timeout);
  }
}
