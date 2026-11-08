import type { EnderecoFormulario } from './validacoes';

// Campos do modal de endereço, na ordem em que aparecem (docs/15, seção 3).
export const CAMPOS_ENDERECO: {
  chave: keyof EnderecoFormulario;
  rotulo: string;
  maximo: number;
  teclado: 'default' | 'number-pad';
  capitalizacao: 'none' | 'words' | 'characters';
}[] = [
  { chave: 'cep', rotulo: 'CEP', maximo: 9, teclado: 'number-pad', capitalizacao: 'none' },
  { chave: 'logradouro', rotulo: 'Logradouro', maximo: 200, teclado: 'default', capitalizacao: 'words' },
  { chave: 'numero', rotulo: 'Número', maximo: 20, teclado: 'default', capitalizacao: 'none' },
  { chave: 'complemento', rotulo: 'Complemento (opcional)', maximo: 100, teclado: 'default', capitalizacao: 'words' },
  { chave: 'bairro', rotulo: 'Bairro', maximo: 100, teclado: 'default', capitalizacao: 'words' },
  { chave: 'cidade', rotulo: 'Cidade', maximo: 100, teclado: 'default', capitalizacao: 'words' },
  { chave: 'estado', rotulo: 'UF (ex.: MG)', maximo: 2, teclado: 'default', capitalizacao: 'characters' },
];

export const ENDERECO_VAZIO: EnderecoFormulario = {
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  estado: '',
};
