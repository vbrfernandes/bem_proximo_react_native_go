import { useSyncExternalStore } from 'react';

import {
  atualizarEnderecoApi,
  criarEnderecoApi,
  definirEnderecoPrincipalApi,
  listarEnderecosApi,
  type ErroApi,
  type ResultadoApi,
} from '@/modules/autenticacao/services/apiPerfil';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import type { EnderecoInicial, EnderecoUsuario } from '@/types/api';

/*
 * Endereços da conta (#192 telas, #227 integração).
 * Tudo vem da API Go (docs/15, seção 6.5): a lista, o principal, a criação e a
 * edição ficam salvos no servidor. Aqui só fica uma cópia da última lista, para
 * o formulário abrir o endereço tocado sem buscar de novo.
 */

export class EnderecosServiceError extends Error {
  constructor(
    message: string,
    /** Erros por campo devolvidos pela API (cep, logradouro, ...). */
    readonly campos?: Record<string, string>,
  ) {
    super(message);
    this.name = 'EnderecosServiceError';
  }
}

const MENSAGEM_SESSAO = 'Sua sessão expirou. Entre novamente para ver seus endereços.';

// Dono da cópia em memória (lista, aviso e endereço escolhido para a
// publicação): ao sair da conta ou trocar de conta, tudo é descartado.
let donoId: string | null = null;
let ultimaLista: EnderecoUsuario[] = [];
let avisoPendente: string | null = null;

function trocarDono(novoDono: string | null) {
  if (novoDono === donoId) return;
  ultimaLista = [];
  avisoPendente = null;
  donoId = novoDono;
  limparEnderecoSelecionado();
}

async function sessaoAtual(): Promise<{ token: string; usuarioId: string }> {
  const { data } = await supabase.auth.getSession();
  const sessao = data.session;
  if (!sessao) {
    trocarDono(null);
    throw new EnderecosServiceError(MENSAGEM_SESSAO);
  }

  trocarDono(sessao.user.id);
  return { token: sessao.access_token, usuarioId: sessao.user.id };
}

function erroDaApi(erro: ErroApi, padrao: string): EnderecosServiceError {
  if (erro.tipo === 'conexao') {
    return new EnderecosServiceError(
      'Sem conexão com o servidor. Verifique sua internet e tente novamente.',
    );
  }
  switch (erro.codigo) {
    case 'VALIDATION_ERROR':
      return new EnderecosServiceError('Revise os campos destacados.', erro.campos);
    case 'ADDRESS_NOT_FOUND':
      return new EnderecosServiceError('Endereço não encontrado. Atualize a lista e tente de novo.');
    case 'ADDRESS_LIMIT_REACHED':
      return new EnderecosServiceError('Você atingiu o limite de 10 endereços.');
    case 'PROFILE_NOT_FOUND':
      return new EnderecosServiceError('Conclua seu cadastro antes de gerenciar endereços.');
    case 'UNAUTHENTICATED':
      return new EnderecosServiceError(MENSAGEM_SESSAO);
    default:
      return new EnderecosServiceError(padrao);
  }
}

/** Resposta de outra conta (trocou de conta no meio da requisição): descarta. */
function respostaDaContaAtual<T>(
  resultado: ResultadoApi<T>,
  usuarioId: string,
  padrao: string,
): T {
  if (usuarioId !== donoId) throw new EnderecosServiceError(padrao);
  if (!resultado.ok) throw erroDaApi(resultado.erro, padrao);
  return resultado.dados;
}

/** Principal primeiro, os demais na ordem em que chegaram. */
function ordenar(lista: EnderecoUsuario[]): EnderecoUsuario[] {
  return [...lista.filter((e) => e.principal), ...lista.filter((e) => !e.principal)];
}

function copiar(lista: EnderecoUsuario[]): EnderecoUsuario[] {
  return lista.map((endereco) => ({ ...endereco }));
}

/** Endereços salvos na conta, com o principal primeiro. */
export async function listarEnderecos(): Promise<EnderecoUsuario[]> {
  const { token, usuarioId } = await sessaoAtual();
  const padrao = 'Não foi possível carregar seus endereços.';
  const dados = respostaDaContaAtual(await listarEnderecosApi(token), usuarioId, padrao);

  ultimaLista = ordenar(dados.enderecos ?? []);
  sincronizarSelecao(ultimaLista);
  return copiar(ultimaLista);
}

/** Endereço da última lista carregada (o formulário abre a partir dela). */
export function buscarEndereco(id: string): EnderecoUsuario | undefined {
  const endereco = ultimaLista.find((item) => item.id === id);
  return endereco ? { ...endereco } : undefined;
}

/** Cria (sem id) ou atualiza (com id) e devolve o endereço salvo. */
export async function salvarEndereco(
  dados: EnderecoInicial,
  id?: string,
): Promise<EnderecoUsuario> {
  const { token, usuarioId } = await sessaoAtual();
  const padrao = 'Não foi possível salvar o endereço. Tente novamente.';

  const salvo = id
    ? respostaDaContaAtual(
        // Complemento vazio vai como null para ser removido no servidor.
        await atualizarEnderecoApi(token, id, { ...dados, complemento: dados.complemento ?? null }),
        usuarioId,
        padrao,
      )
    : respostaDaContaAtual(await criarEnderecoApi(token, dados), usuarioId, padrao);

  ultimaLista = ordenar(
    id
      ? ultimaLista.map((item) => (item.id === salvo.id ? salvo : item))
      : [...ultimaLista, salvo],
  );
  atualizarSelecaoSeForOMesmo(salvo);
  return { ...salvo };
}

/** Torna o endereço o principal da conta (o perfil passa a mostrar este). */
export async function definirEnderecoPrincipal(id: string): Promise<EnderecoUsuario> {
  const { token, usuarioId } = await sessaoAtual();
  const padrao = 'Não foi possível trocar o endereço principal. Tente novamente.';
  const principal = respostaDaContaAtual(
    await definirEnderecoPrincipalApi(token, id),
    usuarioId,
    padrao,
  );

  ultimaLista = ordenar(
    ultimaLista.map((item) => ({ ...item, principal: item.id === principal.id })),
  );
  sincronizarSelecao(ultimaLista);
  return { ...principal };
}

/** Mensagem de confirmação mostrada uma única vez ao voltar para a lista. */
export function definirAviso(mensagem: string) {
  avisoPendente = mensagem;
}

export function consumirAviso(): string | null {
  const mensagem = avisoPendente;
  avisoPendente = null;
  return mensagem;
}

/* ---------- Seleção de endereço para a publicação (fluxo C) ---------- */

// Pertence sempre a donoId: trocarDono() limpa a escolha quando a conta muda.
let enderecoSelecionado: EnderecoUsuario | null = null;
const ouvintes = new Set<() => void>();

function avisarOuvintes() {
  ouvintes.forEach((ouvinte) => ouvinte());
}

function atualizarSelecaoSeForOMesmo(endereco: EnderecoUsuario) {
  if (enderecoSelecionado?.id === endereco.id) {
    enderecoSelecionado = { ...endereco };
    avisarOuvintes();
  }
}

/** Mantém a escolha igual ao servidor; se o endereço sumiu, limpa a escolha. */
function sincronizarSelecao(lista: EnderecoUsuario[]) {
  if (!enderecoSelecionado) return;
  const atual = lista.find((item) => item.id === enderecoSelecionado?.id);
  if (atual) atualizarSelecaoSeForOMesmo(atual);
  else limparEnderecoSelecionado();
}

export function selecionarEnderecoParaPublicacao(endereco: EnderecoUsuario) {
  // Só aceita endereços da lista da conta atual.
  if (!ultimaLista.some((item) => item.id === endereco.id)) return;
  enderecoSelecionado = { ...endereco };
  avisarOuvintes();
}

export function limparEnderecoSelecionado() {
  if (!enderecoSelecionado) return;
  enderecoSelecionado = null;
  avisarOuvintes();
}

function inscrever(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

/**
 * Para as telas de publicação (UI-C02/C03 e #222): devolve o endereço escolhido
 * e atualiza a tela sozinho quando a escolha muda. A publicação envia só o
 * `id` do endereço, e o backend confere se ele é da conta. Para abrir a escolha:
 * router.push({ pathname: '/conta/enderecos', params: { selecionar: 'publicacao' } })
 */
export function useEnderecoSelecionado(): EnderecoUsuario | null {
  return useSyncExternalStore(inscrever, () => enderecoSelecionado, () => enderecoSelecionado);
}

// Logout ou troca de conta limpam na hora, sem esperar a próxima chamada à API:
// a seleção de uma conta nunca aparece para outra. Fica no fim do arquivo para
// todas as variáveis acima já existirem quando o primeiro evento chegar.
supabase.auth.onAuthStateChange((_evento, sessao) => {
  trocarDono(sessao?.user.id ?? null);
});
