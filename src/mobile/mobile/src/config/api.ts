
/**
 * Configuração centralizada da API Go do Bem Próximo.
 *
 * Utilizada por cadastro, login e perfil.
 * Issue #211.
 */

export class ErroConfiguracaoApi extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErroConfiguracaoApi';
  }
}

/**
 * Recupera e normaliza a URL-base da API.
 * Não utiliza localhost automaticamente.
 */
export function obterUrlBaseApi(): string {
  const valor = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (!valor) {
    throw new ErroConfiguracaoApi(
      'Endereço da API não configurado. Defina EXPO_PUBLIC_API_URL.',
    );
  }

  const urlBase = valor.replace(/\/+$/, '');

  if (!/^https?:\/\/[^/\s?#]+(?:\/[^?#]*)?$/.test(urlBase)) {
    throw new ErroConfiguracaoApi(
      'Endereço da API inválido. Utilize uma URL HTTP ou HTTPS.',
    );
  }

  return urlBase;
}

/**
 * Monta uma URL completa sem duplicar barras.
 */
export function montarUrlApi(caminho: string): string {
  const rota = caminho.replace(/^\/+/, '');
  return `${obterUrlBaseApi()}/${rota}`;
}
