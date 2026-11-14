import {
  normalizarCNPJ,
  normalizarCPF,
  somenteNumeros,
} from '@/modules/autenticacao/utils/validacoes';

import { consultarMeuPerfil, criarPerfil } from './apiPerfil';
import { autorizarSessaoAtual } from './controleAcesso';
import {
  apagarRascunho,
  lerRascunho,
  salvarRascunho,
} from './rascunhoCadastro';
import { supabase } from './supabaseClient';

export type EnderecoCadastro = {
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  complemento?: string;
};

type DadosComuns = {
  email: string;
  senha: string;
  telefone: string;
  endereco: EnderecoCadastro;
};

export type DadosCadastro =
  | (DadosComuns & {
      tipo: 'CPF';
      nomeCompleto: string;
      cpf: string;
    })
  | (DadosComuns & {
      tipo: 'CNPJ';
      razaoSocial: string;
      nomeFantasia: string;
      cnpj: string;
      // Classificação da organização (ONG, religiosa ou empresa), quando houver.
      tipoInstituicao?: 'EMPRESARIAL' | 'ONG' | 'RELIGIOSA';
      // Responsável pela instituição; obrigatório quando há classificação.
      nomeResponsavel?: string;
    });

export type ResultadoCadastro =
  | { status: 'concluido' }
  | { status: 'confirmacao_pendente'; email: string }
  | { status: 'erro'; mensagem: string; campos?: Record<string, string> };

type SessaoObtida =
  | { status: 'sessao'; token: string }
  | Exclude<ResultadoCadastro, { status: 'concluido' }>;

// Telefone opcional: só envia quando preenchido, no formato +55 + DDD + número.
function montarTelefone(telefone: string): string | undefined {
  const numeros = somenteNumeros(telefone);
  return numeros.length > 0 ? `+55${numeros}` : undefined;
}

// Monta o corpo do POST /usuarios/perfil (docs/15, seção 6.1).
export function montarCorpoPerfil(dados: DadosCadastro) {
  const base = {
    telefone: montarTelefone(dados.telefone),
    endereco: {
      cep: somenteNumeros(dados.endereco.cep),
      logradouro: dados.endereco.logradouro.trim(),
      numero: dados.endereco.numero.trim(),
      bairro: dados.endereco.bairro.trim(),
      cidade: dados.endereco.cidade.trim(),
      estado: dados.endereco.estado.trim().toUpperCase(),
      ...(dados.endereco.complemento?.trim()
        ? { complemento: dados.endereco.complemento.trim() }
        : {}),
    },
  };

  if (dados.tipo === 'CPF') {
    return {
      ...base,
      tipo_conta: 'CPF',
      nome_completo: dados.nomeCompleto.trim(),
      cpf: normalizarCPF(dados.cpf),
    };
  }

  return {
    ...base,
    tipo_conta: 'CNPJ',
    razao_social: dados.razaoSocial.trim(),
    nome_fantasia: dados.nomeFantasia.trim(),
    cnpj: normalizarCNPJ(dados.cnpj),
    ...(dados.tipoInstituicao
      ? {
          instituicao: {
            tipo_instituicao: dados.tipoInstituicao,
            nome_responsavel: (dados.nomeResponsavel ?? '').trim(),
          },
        }
      : {}),
  };
}

function mensagemSignUp(codigo?: string): string {
  if (codigo === 'weak_password') {
    return 'A senha não atende à política de segurança.';
  }
  // O Supabase limita o reenvio do código para o mesmo e-mail (#229).
  if (codigo === 'over_email_send_rate_limit') {
    return 'Já enviamos um código para este e-mail há pouco. Aguarde um minuto e tente de novo.';
  }
  return 'Não foi possível criar a conta. Tente novamente.';
}

// Permite retomar um cadastro anterior sem criar outra identidade Auth.
// Só prossegue com a sessão obtida após validar a senha informada.
async function entrarEmContaExistente(dados: DadosCadastro): Promise<SessaoObtida> {
  const login = await supabase.auth.signInWithPassword({
    email: dados.email,
    password: dados.senha,
  });

  if (login.error) {
    if (login.error.code === 'email_not_confirmed') {
      return { status: 'confirmacao_pendente', email: dados.email };
    }
    return {
      status: 'erro',
      mensagem: 'Não foi possível continuar. Confira os dados ou tente entrar e recuperar sua senha.',
    };
  }

  return { status: 'sessao', token: login.data.session.access_token };
}

// Cria a identidade no Supabase Auth. Com confirmação habilitada, um e-mail
// já cadastrado pode retornar sucesso com um usuário ofuscado (sem identidades).
// Não confundir esse retorno com uma conta recém-criada.
async function obterSessao(dados: DadosCadastro): Promise<SessaoObtida> {
  const { data, error } = await supabase.auth.signUp({
    email: dados.email,
    password: dados.senha,
  });

  if (error?.code === 'user_already_exists') {
    return entrarEmContaExistente(dados);
  }
  if (error) {
    return { status: 'erro', mensagem: mensagemSignUp(error.code) };
  }
  if (data.user?.identities?.length === 0) {
    return entrarEmContaExistente(dados);
  }
  if (data.session) {
    return { status: 'sessao', token: data.session.access_token };
  }
  if (data.user) {
    return { status: 'confirmacao_pendente', email: dados.email };
  }

  return { status: 'erro', mensagem: MENSAGEM_ERRO_GENERICO };
}

const MENSAGEM_ERRO_GENERICO =
  'Não foi possível concluir o cadastro. Tente novamente.';

async function enviarPerfil(
  token: string,
  corpo: object,
): Promise<ResultadoCadastro> {
  const resultado = await criarPerfil(token, corpo);
  if (resultado.ok) {
    return { status: 'concluido' };
  }

  const { erro } = resultado;

  if (erro.tipo === 'conexao') {
    return {
      status: 'erro',
      mensagem:
        'Sem conexão com o servidor. Tente novamente; a conta não será duplicada.',
    };
  }

  switch (erro.codigo) {
    case 'PROFILE_ALREADY_EXISTS': {
      // Uma tentativa anterior já gravou o perfil: confirma e conclui.
      const existente = await consultarMeuPerfil(token);
      return existente.ok
        ? { status: 'concluido' }
        : { status: 'erro', mensagem: MENSAGEM_ERRO_GENERICO };
    }
    case 'DOCUMENT_ALREADY_EXISTS':
      return { status: 'erro', mensagem: 'CPF ou CNPJ já cadastrado.' };
    case 'EMAIL_ALREADY_EXISTS':
      return { status: 'erro', mensagem: 'E-mail já cadastrado.' };
    case 'VALIDATION_ERROR':
      return {
        status: 'erro',
        mensagem: 'Revise os dados informados.',
        campos: erro.campos,
      };
    case 'UNAUTHENTICATED':
      return {
        status: 'erro',
        mensagem: 'Sessão expirada. Entre novamente para concluir o cadastro.',
      };
    default:
      return { status: 'erro', mensagem: MENSAGEM_ERRO_GENERICO };
  }
}

// Fluxo de cadastro da #74: identidade no Supabase Auth, depois o perfil no backend.
// Sem sessão (confirmação de e-mail pendente), guarda o rascunho e aguarda o login.
export async function cadastrarConta(
  dados: DadosCadastro,
): Promise<ResultadoCadastro> {
  const sessao = await obterSessao(dados);

  if (sessao.status === 'confirmacao_pendente') {
    const salvo = await salvarRascunho({
      email: dados.email,
      corpo: montarCorpoPerfil(dados),
    });
    if (!salvo) {
      return {
        status: 'erro',
        mensagem:
          'Não foi possível guardar os dados para finalizar o cadastro. Confirme seu e-mail e refaça o cadastro após entrar na conta.',
      };
    }
    return sessao;
  }

  if (sessao.status !== 'sessao') {
    return sessao;
  }

  const resultado = await enviarPerfil(sessao.token, montarCorpoPerfil(dados));
  if (resultado.status === 'concluido') await autorizarSessaoAtual();
  return resultado;
}

// Converte os campos de erro da API (ex.: "endereco.cep") para os campos do formulário,
// usando o mapa de cada tela. Campos sem correspondência são ignorados.
export function camposParaFormulario(
  campos: Record<string, string> | undefined,
  mapa: Record<string, string>,
): Record<string, string> {
  const resultado: Record<string, string> = {};

  for (const [campoApi, mensagem] of Object.entries(campos ?? {})) {
    const campoFormulario =
      mapa[campoApi] ??
      (campoApi.startsWith('endereco.') ? mapa.endereco : undefined);

    if (campoFormulario) {
      resultado[campoFormulario] = mensagem;
    }
  }

  return resultado;
}

// Conclui um cadastro que estava aguardando confirmação de e-mail.
// Deve ser chamada depois do login (#79). Retorna null se não há rascunho.
export async function concluirCadastroPendente(): Promise<ResultadoCadastro | null> {
  const rascunho = await lerRascunho();
  if (!rascunho) {
    return null;
  }

  // Nunca aplicar dados salvos para uma identidade diferente da que os criou.
  const { data: usuarioAtual, error: erroUsuario } = await supabase.auth.getUser();
  if (erroUsuario) {
    return { status: 'erro', mensagem: 'Não foi possível verificar a sessão. Tente novamente.' };
  }
  if (!usuarioAtual.user) {
    return { status: 'confirmacao_pendente', email: rascunho.email };
  }
  if (
    usuarioAtual.user.email?.trim().toLowerCase() !==
    rascunho.email.trim().toLowerCase()
  ) {
    return {
      status: 'erro',
      mensagem: 'O cadastro pendente pertence a outro e-mail. Entre com a conta correspondente para continuar.',
    };
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    return { status: 'confirmacao_pendente', email: rascunho.email };
  }

  const resultado = await enviarPerfil(token, rascunho.corpo);
  if (resultado.status === 'concluido') {
    await apagarRascunho();
    await autorizarSessaoAtual();
  }
  return resultado;
}
