
export const TIPOS_ORGANIZACAO = [
  {
    id: 'empresa',
    nome: 'Empresa',
  },
  {
    id: 'ong',
    nome: 'ONG',
  },
  {
    id: 'instituicao-religiosa',
    nome: 'Instituição ou grupo religioso',
  },
] as const;

export type TipoOrganizacao =
  (typeof TIPOS_ORGANIZACAO)[number]['id'];

export function ehTipoOrganizacao(
  valor: unknown,
): valor is TipoOrganizacao {
  return (
    typeof valor === 'string' &&
    TIPOS_ORGANIZACAO.some((tipo) => tipo.id === valor)
  );
}
