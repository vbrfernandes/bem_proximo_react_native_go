import {
  validarTitulo,
  validarDescricao,
  validarItens,
  type Erros,
  type RascunhoItem,
} from './publicacao';

export type RascunhoOferta = {
  titulo: string;
  descricao: string;
  itens: RascunhoItem[];
  enderecoId: string | null;
};

export function validarOferta(
  formulario: RascunhoOferta,
  categoriasValidas: Set<string>,
  enderecosValidos: Set<string>,
): Erros {
  const erros = validarItens(
    formulario.itens,
    categoriasValidas,
  );

  const erroTitulo = validarTitulo(formulario.titulo);

  if (erroTitulo) {
    erros.titulo = erroTitulo;
  }

  const erroDescricao = validarDescricao(formulario.descricao);

  if (erroDescricao) {
    erros.descricao = erroDescricao;
  }

  if (
    formulario.enderecoId !== null &&
    !enderecosValidos.has(formulario.enderecoId)
  ) {
    erros.endereco_id =
      'Este endereço não está mais disponível. Escolha outro.';
  }

  return erros;
}