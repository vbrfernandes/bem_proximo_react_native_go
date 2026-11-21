/**
 * Conteúdo ilustrativo para a UI-00.
 * Não representa publicações reais nem substitui a API de oportunidades.
 * Os dados estão em oportunidades.mock.json. A UI-B01 (#177) poderá reutilizá-los
 * e substituí-los pelos contratos de publicação quando o fluxo estiver disponível.
 */
import dados from './oportunidades.mock.json';

export type TipoOportunidade = 'necessidade' | 'oferta' | 'campanha';

export interface OportunidadeDestaqueMock {
  id: string;
  tipo: TipoOportunidade;
  tipoLabel: string;
  titulo: string;
  descricao: string;
  categoria: string;
  icone: string;
  local: string;
  detalhe: string;
}

export const oportunidadesDestaqueMock: OportunidadeDestaqueMock[] = dados.oportunidadesDestaque as OportunidadeDestaqueMock[];
