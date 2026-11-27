import type { CategoriaPublicacao, EnderecoUsuario } from "@/types/api";

/**
 * Categorias do catálogo definido pela migration
 * 20261122170000_catalogo_categorias.sql.
 *
 * A edição UI-D02 não consulta a API.
 */
export const categoriasEdicaoMock: CategoriaPublicacao[] = [
  {
    id: "c0a7e0a1-0000-4000-8000-000000000001",
    nome: "Alimentos",
  },
  {
    id: "c0a7e0a1-0000-4000-8000-000000000002",
    nome: "Roupas",
  },
  {
    id: "c0a7e0a1-0000-4000-8000-000000000003",
    nome: "Higiene",
  },
  {
    id: "c0a7e0a1-0000-4000-8000-000000000004",
    nome: "Educação",
  },
  {
    id: "c0a7e0a1-0000-4000-8000-000000000005",
    nome: "Brinquedos",
  },
  {
    id: "c0a7e0a1-0000-4000-8000-000000000006",
    nome: "Móveis",
  },
  {
    id: "c0a7e0a1-0000-4000-8000-000000000007",
    nome: "Outros",
  },
];

export const enderecosEdicaoMock: EnderecoUsuario[] = [
  {
    id: "demo-lourdes",
    cep: "",
    logradouro: "",
    numero: "",
    bairro: "Lourdes",
    cidade: "Belo Horizonte",
    estado: "MG",
    principal: true,
  },
  {
    id: "demo-bh",
    cep: "",
    logradouro: "",
    numero: "",
    bairro: "",
    cidade: "Belo Horizonte",
    estado: "MG",
    principal: false,
  },
  {
    id: "demo-centro",
    cep: "",
    logradouro: "",
    numero: "",
    bairro: "Centro",
    cidade: "Belo Horizonte",
    estado: "MG",
    principal: false,
  },
];

export const dadosEdicaoMock = {
  categorias: categoriasEdicaoMock,
  enderecos: enderecosEdicaoMock,
  erroEnderecos: null,
};

export function categoriaIdPorNome(nome: string): string | null {
  return (
    categoriasEdicaoMock.find(
      (categoria) => categoria.nome.toLowerCase() === nome.trim().toLowerCase(),
    )?.id ?? null
  );
}

export function unidadeEdicao(unidade: string): string {
  return unidade === "unidade" ? "un." : unidade;
}
