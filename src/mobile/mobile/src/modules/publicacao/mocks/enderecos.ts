/**
 * Endereços simulados para escolher onde a publicação aparece (UI-C01, #181).
 * Mesmo formato dos endereços da UI-F01/INT-09: quando a #227 estiver na
 * release, a tela passa a usar useEnderecoSelecionado() e este arquivo sai.
 */
import type { EnderecoPublicacao } from '../tipos';

export const enderecosMock: EnderecoPublicacao[] = [
  {
    id: 'endereco-mock-casa',
    principal: true,
    cep: '30130000',
    logradouro: 'Rua da Bahia',
    numero: '1200',
    bairro: 'Centro',
    cidade: 'Belo Horizonte',
    estado: 'MG',
  },
  {
    id: 'endereco-mock-trabalho',
    principal: false,
    cep: '30180001',
    logradouro: 'Avenida Amazonas',
    numero: '500',
    bairro: 'Barro Preto',
    cidade: 'Belo Horizonte',
    estado: 'MG',
    complemento: 'Sala 3',
  },
];

/** "Bairro, Cidade": o que fica visível para outras pessoas na publicação. */
export function rotuloCidadeBairro(endereco: EnderecoPublicacao): string {
  return [endereco.bairro, endereco.cidade].filter(Boolean).join(', ');
}

/** Linha completa, mostrada só para quem está publicando. */
export function rotuloEnderecoCompleto(endereco: EnderecoPublicacao): string {
  const rua = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ');
  const complemento = endereco.complemento ? ' · ' + endereco.complemento : '';
  return rua ? rua + complemento : rotuloCidadeBairro(endereco);
}
