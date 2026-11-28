import { useSyncExternalStore } from 'react';

export const doacaoConcluidaSimulada = {
  id: 'doacao-teste-concluida',
  titulo: 'Doação de cesta básica',
  participante: 'Helena Costa',
  situacao: 'concluida',
} as const;

export type StatusDoacao = 'EM_NEGOCIACAO' | 'AGUARDANDO_ENTREGA' | 'AGUARDANDO_CONFIRMACAO' | 'CONCLUIDA' | 'CANCELADA';
export type DoacaoMock = {
  id: string; titulo: string; participante: string; quantidade: string;
  data: string; local: string; direcao: 'realizada' | 'recebida';
  situacao: StatusDoacao; observacao?: string;
};
const iniciais: readonly DoacaoMock[] = [
  { id: 'doacao-teste-cesta', titulo: 'Doação de cesta básica', participante: 'Mariana Souza', quantidade: '1 cesta básica', data: '18/08/2026', local: 'Glória, BH', direcao: 'realizada', situacao: 'AGUARDANDO_CONFIRMACAO' },
  { id: 'doacao-teste-roupas', titulo: 'Roupas de inverno', participante: 'Helena Costa', quantidade: '3 peças', data: '20/08/2026', local: 'Savassi', direcao: 'recebida', situacao: 'AGUARDANDO_ENTREGA' },
  { ...doacaoConcluidaSimulada, quantidade: '1 cesta básica', data: '12/08/2026', local: 'Lourdes, BH', direcao: 'realizada', situacao: 'CONCLUIDA' },
];
const vazio: readonly DoacaoMock[] = [];
const porUsuario = new Map<string, readonly DoacaoMock[]>();
const ouvintes = new Set<() => void>();
function subscribe(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); };
}
function consultar(usuario: string | undefined) {
  return usuario ? porUsuario.get(usuario) ?? iniciais : vazio;
}
export function useDoacoesSimuladas(usuario: string | undefined) {
  return useSyncExternalStore(subscribe, () => consultar(usuario), () => consultar(usuario));
}
export function confirmarDoacaoSimulada(usuario: string, id: string, situacao: StatusDoacao, observacao: string) {
  const registros = consultar(usuario);
  const atual = registros.find((d) => d.id === id);
  if (!atual || atual.situacao === 'CONCLUIDA' || atual.situacao === 'CANCELADA') return false;
  if (situacao !== 'CONCLUIDA' && situacao !== 'AGUARDANDO_ENTREGA' && situacao !== 'CANCELADA') return false;
  porUsuario.set(usuario, registros.map((d) => d.id === id ? { ...d, situacao, observacao } : d));
  ouvintes.forEach((ouvinte) => ouvinte());
  return true;
}
export function rotuloSituacao(status: StatusDoacao) {
  if (status === 'CONCLUIDA') return 'Concluída';
  if (status === 'CANCELADA') return 'Cancelada';
  return 'Em andamento';
}
