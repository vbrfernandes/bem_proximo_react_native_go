import type { Session } from '@supabase/supabase-js';

import { supabase } from './supabaseClient';

// O login no Supabase pode acontecer antes da validação do perfil na API.
let usuarioAutorizado: string | null = null;
const ouvintes = new Set<() => void>();

function notificar() {
  for (const ouvinte of ouvintes) ouvinte();
}

export function observarAutorizacao(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); };
}

export function sessaoAutorizada(sessao: Session | null): boolean {
  return !!sessao && sessao.user.id === usuarioAutorizado;
}

export function bloquearAcesso() {
  if (usuarioAutorizado === null) return;
  usuarioAutorizado = null;
  notificar();
}

// Liberar somente depois de a API confirmar o cadastro/estado da conta.
export async function autorizarSessaoAtual(): Promise<boolean> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) return false;
  usuarioAutorizado = data.session.user.id;
  notificar();
  return true;
}

// Ignora o 401 de uma requisição antiga se o token já tiver sido renovado.
export async function tratarNaoAutorizado(token: string): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token !== token) return;
    bloquearAcesso();
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // A resposta da API continua sendo tratada pelo serviço chamador.
  }
}
