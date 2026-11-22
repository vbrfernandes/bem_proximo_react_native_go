/**
 * Estado, validação e montagem do formulário "Preciso receber" (RF-04, #181).
 * Funções puras: não dependem de tela nem de API.
 */
import { buscarCategoria, buscarItem } from '../mocks/catalogo';
import type { EnderecoPublicacao, NovaNecessidade, Prioridade } from '../tipos';

export const LIMITES = {
  tituloMin: 5,
  tituloMax: 150, // PUBLICACAO.titulo é VARCHAR(150)
  descricaoMin: 10,
  descricaoMax: 1000,
  quantidadeMax: 9999,
} as const;

export const OPCOES_PRIORIDADE: { valor: Prioridade; rotulo: string }[] = [
  { valor: 'BAIXA', rotulo: 'Baixa' },
  { valor: 'MEDIA', rotulo: 'Média' },
  { valor: 'ALTA', rotulo: 'Alta' },
  { valor: 'URGENTE', rotulo: 'Urgente' },
];

export type Recorrencia = 'PONTUAL' | 'RECORRENTE';

export const OPCOES_RECORRENCIA: { valor: Recorrencia; rotulo: string }[] = [
  { valor: 'PONTUAL', rotulo: 'Pontual' },
  { valor: 'RECORRENTE', rotulo: 'Recorrente' },
];

export interface FormularioNecessidade {
  categoriaId: string | null;
  itemId: string | null;
  titulo: string;
  descricao: string;
  /** Texto digitado; só dígitos. */
  quantidade: string;
  prioridade: Prioridade | null;
  recorrencia: Recorrencia;
  enderecoId: string | null;
}

export type CampoNecessidade = keyof FormularioNecessidade;
export type ErrosNecessidade = Partial<Record<CampoNecessidade, string>>;

export function criarFormularioNecessidade(
  categoriaId: string | null = null,
  enderecoId: string | null = null,
): FormularioNecessidade {
  return {
    categoriaId: buscarCategoria(categoriaId) ? categoriaId : null,
    itemId: null,
    titulo: '',
    descricao: '',
    quantidade: '',
    prioridade: null,
    recorrencia: 'PONTUAL',
    enderecoId,
  };
}

/** Mantém só dígitos e corta no tamanho máximo de 4 dígitos. */
export function limparQuantidade(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 4);
}

function semEspacosExtras(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ');
}

/** Devolve um erro por campo; objeto vazio quando está tudo certo. */
export function validarNecessidade(
  formulario: FormularioNecessidade,
  enderecos: EnderecoPublicacao[],
): ErrosNecessidade {
  const erros: ErrosNecessidade = {};

  if (!buscarCategoria(formulario.categoriaId)) {
    erros.categoriaId = 'Escolha uma categoria.';
  }

  const item = buscarItem(formulario.itemId);
  if (!item) {
    erros.itemId = 'Escolha o item de que você precisa.';
  } else if (item.categoria_id !== formulario.categoriaId) {
    erros.itemId = 'Este item não pertence à categoria escolhida.';
  }

  const titulo = semEspacosExtras(formulario.titulo);
  if (!titulo) {
    erros.titulo = 'Informe um título para o pedido.';
  } else if (titulo.length < LIMITES.tituloMin) {
    erros.titulo = `O título precisa ter pelo menos ${LIMITES.tituloMin} caracteres.`;
  } else if (titulo.length > LIMITES.tituloMax) {
    erros.titulo = `O título pode ter no máximo ${LIMITES.tituloMax} caracteres.`;
  }

  const descricao = formulario.descricao.trim();
  if (!descricao) {
    erros.descricao = 'Conte o que você precisa.';
  } else if (descricao.length < LIMITES.descricaoMin) {
    erros.descricao = `Descreva com pelo menos ${LIMITES.descricaoMin} caracteres.`;
  } else if (descricao.length > LIMITES.descricaoMax) {
    erros.descricao = `A descrição pode ter no máximo ${LIMITES.descricaoMax} caracteres.`;
  }

  const quantidade = Number(formulario.quantidade);
  if (!formulario.quantidade) {
    erros.quantidade = 'Informe a quantidade.';
  } else if (!Number.isInteger(quantidade) || quantidade < 1) {
    erros.quantidade = 'A quantidade precisa ser maior que zero.';
  } else if (quantidade > LIMITES.quantidadeMax) {
    erros.quantidade = `A quantidade máxima é ${LIMITES.quantidadeMax}.`;
  }

  if (!formulario.prioridade) {
    erros.prioridade = 'Escolha a urgência.';
  }

  // Localização é opcional (docs/02 e docs/05); só não pode apontar para um
  // endereço que não é do usuário.
  if (
    formulario.enderecoId !== null &&
    !enderecos.some((endereco) => endereco.id === formulario.enderecoId)
  ) {
    erros.enderecoId = 'Este endereço não está mais disponível. Escolha outro.';
  }

  return erros;
}

/**
 * Monta o corpo que a #222 vai enviar à API.
 * Só chame depois de validarNecessidade() voltar sem erros.
 */
export function montarNecessidade(formulario: FormularioNecessidade): NovaNecessidade {
  const item = buscarItem(formulario.itemId);
  if (!item || !formulario.prioridade) {
    throw new Error('Formulário de necessidade incompleto.');
  }

  return {
    tipo: 'NECESSIDADE',
    titulo: semEspacosExtras(formulario.titulo),
    descricao: formulario.descricao.trim(),
    endereco_id: formulario.enderecoId,
    recorrente: formulario.recorrencia === 'RECORRENTE',
    itens: [
      {
        item_id: item.id,
        quantidade: Number(formulario.quantidade),
        unidade: item.unidade,
        prioridade: formulario.prioridade,
      },
    ],
  };
}

/** Se o usuário mexeu em algo além dos valores iniciais. */
export function formularioAlterado(
  atual: FormularioNecessidade,
  inicial: FormularioNecessidade,
): boolean {
  return (Object.keys(inicial) as CampoNecessidade[]).some(
    (campo) => atual[campo] !== inicial[campo],
  );
}
