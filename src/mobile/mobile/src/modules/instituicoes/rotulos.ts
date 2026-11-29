const tipoInstituicao: Record<string, string> = {
  ONG: 'ONG', RELIGIOSA: 'Instituição religiosa', GOVERNAMENTAL: 'Governamental',
  BANCO_DE_ALIMENTOS: 'Banco de alimentos', EMPRESARIAL: 'Empresa', OUTRAS: 'Outra instituição',
};

export function rotuloTipoInstituicao(tipo: string): string {
  return tipoInstituicao[tipo] ?? tipo;
}
