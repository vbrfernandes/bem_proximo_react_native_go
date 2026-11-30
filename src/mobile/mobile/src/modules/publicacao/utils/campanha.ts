
import {
  dataParaIso,
  hojeIso,
  validarTitulo,
  validarDescricao,
  validarItens,
  LIMITES,
  type Erros,
  type RascunhoItem,
} from './publicacao';

export const FORMAS_ENTREGA = [
  {
    valor: 'Retirada no ponto de coleta',
    rotulo: 'Retirada no ponto de coleta',
  },
  {
    valor: 'Entrega combinada com o responsável',
    rotulo: 'Entrega combinada com o responsável',
  },
];

const DIAS_MAXIMOS = 366;

export type RascunhoCampanha = {
  titulo: string;
  descricao: string;
  inicio: string;
  fim: string;
  itens: RascunhoItem[];
  formaEntrega: string | null;
  enderecoId: string | null;
};

export type PeriodoCampanha = {
  inicioIso: string;
  fimIso: string;
};

// Converte AAAA-MM-DD em DD/MM/AAAA.
export function dataIsoParaFormulario(
  data?: string,
): string {
  if (!data) return '';

  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);

  if (!partes) return '';

  const [, ano, mes, dia] = partes;
  const formatada = `${dia}/${mes}/${ano}`;

  return dataParaIso(formatada) === data
    ? formatada
    : '';
}

export function validarPeriodoCampanha(
  inicio: string,
  fim: string,
  erros: Erros,
): PeriodoCampanha | null {
  const inicioIso = dataParaIso(inicio);
  const fimIso = dataParaIso(fim);

  if (!inicioIso) {
    erros.inicio = 'Use uma data válida (DD/MM/AAAA).';
  }

  if (!fimIso) {
    erros.fim = 'Use uma data válida (DD/MM/AAAA).';
  }

  if (!inicioIso || !fimIso) {
    return null;
  }

  if (fimIso < inicioIso) {
    erros.fim =
      'A data final deve ser igual ou depois da inicial.';
  } else if (fimIso < hojeIso()) {
    erros.fim =
      'A campanha não pode terminar no passado.';
  } else {
    const dias =
      (Date.parse(fimIso) - Date.parse(inicioIso)) /
      86_400_000;

    if (dias > DIAS_MAXIMOS) {
      erros.fim =
        `A campanha pode durar no máximo ${DIAS_MAXIMOS} dias.`;
    }
  }

  return { inicioIso, fimIso };
}

export function validarCampanha(
  formulario: RascunhoCampanha,
  categoriasValidas: Set<string>,
  enderecosValidos: Set<string>,
  formaEntregaOriginal?: string | null,
): {
  erros: Erros;
  periodo: PeriodoCampanha | null;
} {
  const erros = validarItens(
    formulario.itens,
    categoriasValidas,
  );

  const erroTitulo = validarTitulo(formulario.titulo);
  if (erroTitulo) erros.titulo = erroTitulo;

  const erroDescricao = validarDescricao(
    formulario.descricao,
  );
  if (erroDescricao) erros.descricao = erroDescricao;

  const periodo = validarPeriodoCampanha(
    formulario.inicio,
    formulario.fim,
    erros,
  );

  if (
    !formulario.formaEntrega ||
    formulario.formaEntrega.length > LIMITES.formaEntregaMax ||
    (!FORMAS_ENTREGA.some(
      (opcao) => opcao.valor === formulario.formaEntrega,
    ) && formulario.formaEntrega !== formaEntregaOriginal)
  ) {
    erros.forma_entrega =
      'Escolha uma forma de entrega válida.';
  }

  if (
    formulario.enderecoId !== null &&
    !enderecosValidos.has(formulario.enderecoId)
  ) {
    erros.endereco_id =
      'Este endereço não está mais disponível. Escolha outro.';
  }

  return { erros, periodo };
}
