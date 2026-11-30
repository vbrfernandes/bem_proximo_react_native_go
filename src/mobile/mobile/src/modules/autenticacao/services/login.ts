import { concluirCadastroPendente } from './cadastro';
import { consultarMeuPerfil } from './apiPerfil';
import { autorizarSessaoAtual } from './controleAcesso';
import { supabase } from './supabaseClient';

export type ResultadoLogin =
  | { status: 'entrou' }
  | { status: 'nao_confirmada'; email: string }
  | { status: 'credenciais_invalidas' }
  | { status: 'conta_excluida' }
  | { status: 'erro'; mensagem: string };

const MENSAGEM_SEM_CONEXAO =
  'Não foi possível conectar. Verifique sua internet e tente de novo.';

/**
 * Entra com e-mail e senha pelo Supabase Auth. A senha não é guardada pelo app;
 * a sessão e o token são mantidos pelo cliente do Supabase.
 */
export async function entrar(email: string, senha: string): Promise<ResultadoLogin> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: senha,
  });

  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { status: 'nao_confirmada', email: email.trim() };
    }
    if (error.code === 'invalid_credentials') {
      return { status: 'credenciais_invalidas' };
    }
    return { status: 'erro', mensagem: MENSAGEM_SEM_CONEXAO };
  }

  const resultado = await verificarConta(email.trim());
  if (resultado.status !== 'entrou') {
    // Não manter acesso privado quando a validação da API falha.
    await supabase.auth.signOut({ scope: 'local' });
    return resultado;
  }

  if (!(await autorizarSessaoAtual())) {
    return { status: 'erro', mensagem: 'Não foi possível iniciar a sessão. Tente de novo.' };
  }
  return resultado;
}

// Depois do login, confere o estado do perfil na API.
async function verificarConta(email: string): Promise<ResultadoLogin> {
  const token = await obterTokenAcesso();
  if (!token) {
    return { status: 'erro', mensagem: 'Não foi possível iniciar a sessão. Tente de novo.' };
  }

  const perfil = await consultarMeuPerfil(token);

  if (perfil.ok) {
    const { status } = perfil.dados as { status?: string };
    if (status === 'EXCLUIDA') {
      await supabase.auth.signOut({ scope: 'local' });
      return { status: 'conta_excluida' };
    }
    return { status: 'entrou' };
  }

  const { erro } = perfil;

  if (erro.tipo === 'configuracao') {
    return {
      status: 'erro',
      mensagem:
        'O endereço do servidor não está configurado. Verifique a configuração da API.',
    };
  }

  if (erro.tipo === 'conexao') {
    return { status: 'erro', mensagem: MENSAGEM_SEM_CONEXAO };
  }

  // Conta sem perfil: um cadastro anterior ficou pendente. Tenta concluí-lo.
  if (erro.codigo === 'PROFILE_NOT_FOUND') {
    const pendente = await concluirCadastroPendente();

    if (pendente?.status === 'concluido') {
      return { status: 'entrou' };
    }
    if (pendente === null) {
      return { status: 'erro', mensagem: 'Seu cadastro ainda não foi concluído.' };
    }
    if (pendente.status === 'erro') {
      return { status: 'erro', mensagem: pendente.mensagem };
    }
    return { status: 'nao_confirmada', email };
  }

  // A API recusa o acesso a contas excluídas (docs/15, seção 6.2).
  if (erro.status === 403) {
    await supabase.auth.signOut({ scope: 'local' });
    return { status: 'conta_excluida' };
  }

  return { status: 'erro', mensagem: 'Não foi possível concluir o login. Tente de novo.' };
}

/** Token de acesso da sessão atual, para chamadas autenticadas à API. */
export async function obterTokenAcesso(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
