import { useSyncExternalStore } from 'react';

import { obterPerfil } from '@/modules/perfil/services/perfil';
import type { EnderecoInicial, EnderecoUsuario } from '@/types/api';

/*
 * Endereços da conta (UI-F01, #192).
 * - O endereço PRINCIPAL é o do cadastro, lido do perfil real (GET /usuarios/me).
 * - Os endereços ADICIONAIS e as edições ficam só em memória (simulação):
 *   somem quando o app reinicia. A API ainda não tem rotas de endereço; quando
 *   tiver, só este arquivo precisa trocar, mantendo as mesmas funções.
 */

const ATRASO_SIMULADO_MS = 300;
const ID_PRINCIPAL = 'principal';

// Dono dos dados em memória: ao trocar de conta, a simulação recomeça.
let donoId: string | null = null;
let principalEditado: EnderecoUsuario | null = null;
let ultimoPrincipal: EnderecoUsuario | null = null;
let adicionais: EnderecoUsuario[] = [];
let avisoPendente: string | null = null;

function esperar() {
  return new Promise((resolver) => setTimeout(resolver, ATRASO_SIMULADO_MS));
}

function gerarId(): string {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function enderecoPrincipalId(): string {
  return ID_PRINCIPAL;
}

/** Principal (do cadastro) primeiro, depois os adicionais. */
export async function listarEnderecos(): Promise<EnderecoUsuario[]> {
  const perfil = await obterPerfil();
  if (perfil.id !== donoId) {
    // Só limpa ao TROCAR de conta. Na primeira carga (donoId nulo), mantém o
    // que já foi adicionado, mesmo que uma carga anterior tenha falhado.
    if (donoId !== null) {
      principalEditado = null;
      adicionais = [];
      limparEnderecoSelecionado();
    }
    donoId = perfil.id;
  }
  ultimoPrincipal = principalEditado ?? { id: ID_PRINCIPAL, ...perfil.endereco };
  return [ultimoPrincipal, ...adicionais].map((endereco) => ({ ...endereco }));
}

export function buscarEndereco(id: string): EnderecoUsuario | undefined {
  const endereco =
    id === ID_PRINCIPAL ? ultimoPrincipal : adicionais.find((item) => item.id === id);
  return endereco ? { ...endereco } : undefined;
}

/** Cria (sem id) ou atualiza (com id) e devolve o endereço salvo. */
export async function salvarEndereco(
  dados: EnderecoInicial,
  id?: string,
): Promise<EnderecoUsuario> {
  await esperar();

  if (id === ID_PRINCIPAL) {
    principalEditado = { id, ...dados };
    ultimoPrincipal = principalEditado;
    atualizarSelecaoSeForOMesmo(principalEditado);
    return { ...principalEditado };
  }

  if (id) {
    const indice = adicionais.findIndex((item) => item.id === id);
    if (indice === -1) throw new Error('Endereço não encontrado.');

    const atualizado: EnderecoUsuario = { id, ...dados };
    adicionais = adicionais.map((item, posicao) => (posicao === indice ? atualizado : item));
    atualizarSelecaoSeForOMesmo(atualizado);
    return { ...atualizado };
  }

  const novo: EnderecoUsuario = { id: gerarId(), ...dados };
  adicionais = [...adicionais, novo];
  return { ...novo };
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

export function selecionarEnderecoParaPublicacao(endereco: EnderecoUsuario) {
  enderecoSelecionado = { ...endereco };
  avisarOuvintes();
}

export function limparEnderecoSelecionado() {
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
 * Para as telas de publicação (UI-C02/C03): devolve o endereço escolhido e
 * atualiza a tela sozinho quando a escolha muda. Para abrir a escolha:
 * router.push({ pathname: '/conta/enderecos', params: { selecionar: 'publicacao' } })
 */
export function useEnderecoSelecionado(): EnderecoUsuario | null {
  return useSyncExternalStore(inscrever, () => enderecoSelecionado, () => enderecoSelecionado);
}
