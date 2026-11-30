import type { NovaPublicacaoApi } from "@/types/api";
import { itemVazio, itensParaApi, validarItens, semEspacosExtras, validarDescricao, validarTitulo, type Erros, type RascunhoItem } from "./publicacao";

export type Recorrencia = "PONTUAL" | "RECORRENTE";
export const OPCOES_RECORRENCIA: { valor: Recorrencia; rotulo: string }[] = [
  { valor: "PONTUAL", rotulo: "Pontual" }, { valor: "RECORRENTE", rotulo: "Recorrente" },
];
export interface FormularioNecessidade {
  titulo: string; descricao: string; itens: RascunhoItem[];
  recorrencia: Recorrencia; enderecoId: string | null;
}
export const CAMPO_API: Record<keyof FormularioNecessidade,string> = {
  titulo:"titulo",descricao:"descricao",itens:"itens",recorrencia:"recorrente",enderecoId:"endereco_id",
};
export function criarFormularioNecessidade(categoriaId: string | null = null): FormularioNecessidade {
  return {titulo:"",descricao:"",itens:[itemVazio(categoriaId)],recorrencia:"PONTUAL",enderecoId:null};
}
export function validarNecessidade(formulario: FormularioNecessidade,categoriasValidas:Set<string>,enderecosValidos:Set<string>): Erros {
  const erros=validarItens(formulario.itens,categoriasValidas);
  formulario.itens.forEach((item,i)=>{if(!item.prioridade) erros[`itens[${i}].prioridade`]="Escolha a urgência.";});
  const titulo=validarTitulo(formulario.titulo),descricao=validarDescricao(formulario.descricao);
  if(titulo) erros.titulo=titulo;
  if(descricao) erros.descricao=descricao;
  if(formulario.enderecoId!==null&&!enderecosValidos.has(formulario.enderecoId)) erros.endereco_id="Este endereço não está mais disponível. Escolha outro.";
  return erros;
}
export function montarNecessidade(formulario:FormularioNecessidade): Omit<Extract<NovaPublicacaoApi,{tipo:"NECESSIDADE"}>,"id"> {
  if(formulario.itens.some(i=>!i.categoriaId||!i.prioridade)) throw new Error("Formulário incompleto.");
  return {tipo:"NECESSIDADE",titulo:semEspacosExtras(formulario.titulo),descricao:formulario.descricao.trim(),endereco_id:formulario.enderecoId,recorrente:formulario.recorrencia==="RECORRENTE",itens:itensParaApi(formulario.itens)};
}
export function formularioAlterado(atual:FormularioNecessidade,inicial:FormularioNecessidade):boolean {
  return JSON.stringify(atual)!==JSON.stringify(inicial);
}
