
import { createClient } from '@supabase/supabase-js';

import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { consultarPerfilHttp } from './perfilHttp';

export type ResultadoConfirmacaoExclusao =
  | { status: 'confirmada'; token: string }
  | { status: 'senha_incorreta' }
  | { status: 'sessao_invalida' }
  | { status: 'erro' }
  | { status: 'reautenticacao_nao_comprovada' };


export async function confirmarSenhaExclusao(
  senha: string,
): Promise<ResultadoConfirmacaoExclusao> {
  if (!senha) {
    return { status: 'senha_incorreta' };
  }

  try {
    // 1. Identificar a sessão atual.
    const { data: sessaoData, error: erroSessao } =
      await supabase.auth.getSession();

    const sessao = sessaoData.session;
    const email = sessao?.user.email;

    if (erroSessao || !sessao || !email) {
      return { status: 'sessao_invalida' };
    }

    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const chave =
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!url || !chave) {
      return { status: 'erro' };
    }

    // 2. Autenticar em cliente temporário.
    const clienteTemporario = createClient(url, chave, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data, error } =
      await clienteTemporario.auth.signInWithPassword({
        email,
        password: senha,
      });

    if (error) {
      if (error.code === 'invalid_credentials') {
        return { status: 'senha_incorreta' };
      }

      return { status: 'erro' };
    }

    if (!data.user || !data.session?.access_token) {
      return { status: 'erro' };
    }

    // 3. Garantir que a identidade não mudou.
    if (data.user.id !== sessao.user.id) {
      return { status: 'sessao_invalida' };
    }

    // 4. Validar o novo token na API Go.
    const perfil = await consultarPerfilHttp(
      data.session.access_token,
    );

    if (perfil.id !== sessao.user.id) {
      return { status: 'sessao_invalida' };
    }

    // 5. Verificar novamente a sessão principal.
    const { data: atual, error: erroAtual } =
      await supabase.auth.getSession();

    if (
      erroAtual ||
      atual.session?.user.id !== sessao.user.id
    ) {
      return { status: 'sessao_invalida' };
    }

    // Confere os claims do token emitido após a senha.
    const { data: dadosClaims, error: erroClaims } =
      await clienteTemporario.auth.getClaims(
        data.session.access_token,
      );

    if (erroClaims || !dadosClaims?.claims) {
      return { status: 'erro' };
    }

    const amr = dadosClaims.claims.amr;
    const agora = Math.floor(Date.now() / 1000);

    // Mesma janela de dois minutos usada no backend.
    const senhaRecente =
      Array.isArray(amr) &&
      amr.some((metodo) =>
        typeof metodo === 'object' &&
        metodo !== null &&
        metodo.method === 'password' &&
        Number.isFinite(metodo.timestamp) &&
        metodo.timestamp <= agora &&
        agora - metodo.timestamp <= 120
      );

    if (!senhaRecente) {
      return { status: 'reautenticacao_nao_comprovada' };
    }

    // Token pronto para a integração posterior.
    // Não armazenar nem registrar em logs.
    return {
      status: 'confirmada',
      token: data.session.access_token,
    };
  } catch {
    return { status: 'erro' };
  }
}
