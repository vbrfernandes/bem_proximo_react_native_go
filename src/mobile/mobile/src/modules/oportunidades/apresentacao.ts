import type { ItemOportunidade, Oportunidade } from './types';

export function dataPublica(valor: string): string {
  const partes = valor.slice(0, 10).split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : valor;
}

export function situacaoPublica(
  publicacao: Pick<Oportunidade, 'tipo' | 'status'>,
): string {
  if (publicacao.status === 'ATIVA') {
    return publicacao.tipo === 'oferta'
      ? 'Disponível'
      : publicacao.tipo === 'campanha'
        ? 'Aberta'
        : 'Aberto';
  }
  return (
    (
      {
        PAUSADA: 'Pausada',
        ENCERRADA: 'Encerrada',
        CONCLUIDA: 'Concluída',
        CANCELADA: 'Cancelada',
        EXPIRADA: 'Expirada',
      } as Record<string, string>
    )[publicacao.status] || publicacao.status
  );
}

export function prioridadePublica(prioridade?: string | null): string {
  return (
    (
      {
        URGENTE: 'Urgente',
        ALTA: 'Alta',
        MEDIA: 'Média',
        BAIXA: 'Baixa',
      } as Record<string, string>
    )[prioridade?.toUpperCase() || ''] || 'Não informada'
  );
}

export function condicaoOferta(itens: ItemOportunidade[]): string {
  const rotulos: Record<string, string> = {
    NOVO: 'Novo',
    SEMINOVO: 'Seminovo',
    USADO_BOM_ESTADO: 'Bom estado',
  };
  // Não atribuir a condição de um item aos demais quando faltarem dados.
  if (
    !itens.length ||
    itens.some((item) => !item.condicao || !rotulos[item.condicao])
  )
    return 'Não informada';
  const condicoes = [...new Set(itens.map((item) => rotulos[item.condicao!]))];
  return condicoes.length === 1 ? condicoes[0] : 'Varia por item';
}
