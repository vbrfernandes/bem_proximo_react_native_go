import type {
  AtualizarPerfilCnpjRequest,
  AtualizarPerfilCpfRequest,
  PerfilUsuario,
  TipoInstituicao,
} from '@/types/api';
import {
  formatarTelefone,
  somenteNumeros,
  validarTelefone,
} from '@/modules/autenticacao/utils/validacoes';

/** Estado do formulário de edição. Cada tipo de conta usa só parte dos campos. */
export type FormularioPerfil = {
  nome_completo: string;
  razao_social: string;
  nome_fantasia: string;
  /** Só para contas CNPJ ligadas a uma instituição. */
  nome_responsavel: string;
  /** Telefone formatado para exibição: (31) 99999-9999 */
  telefone: string;
};

export type CampoFormulario = keyof FormularioPerfil;

export type ErrosFormulario = Partial<Record<CampoFormulario, string>>;

export type AtualizarPerfilRequest = AtualizarPerfilCpfRequest | AtualizarPerfilCnpjRequest;

const ROTULOS_INSTITUICAO: Record<TipoInstituicao, string> = {
  RELIGIOSA: 'Instituição religiosa',
  GOVERNAMENTAL: 'Governamental',
  BANCO_DE_ALIMENTOS: 'Banco de alimentos',
  EMPRESARIAL: 'Empresa',
  ONG: 'ONG',
  OUTRAS: 'Outras',
};

export function rotuloTipoInstituicao(tipo: TipoInstituicao) {
  return ROTULOS_INSTITUICAO[tipo];
}

export function rotuloTipoConta(perfil: PerfilUsuario) {
  if (perfil.tipo_conta === 'CPF') return 'Pessoa física';
  return perfil.instituicao ? rotuloTipoInstituicao(perfil.instituicao.tipo_instituicao) : 'Pessoa jurídica';
}

export function nomeExibicao(perfil: PerfilUsuario) {
  return perfil.tipo_conta === 'CPF'
    ? perfil.dados_cpf.nome_completo
    : perfil.dados_cnpj.nome_fantasia;
}

/** Padrão de publicação do governo: ***.123.456-** */
export function mascararCPF(cpf: string) {
  const d = somenteNumeros(cpf);
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}

/**
 * O contrato (types/api.ts) usa telefone no formato +5531999998888.
 * Na tela usamos (31) 99999-9999, como no cadastro.
 */
export function telefoneParaExibicao(telefone: string | null) {
  if (!telefone) return '';
  let numeros = somenteNumeros(telefone);
  if (numeros.startsWith('55') && numeros.length >= 12) numeros = numeros.slice(2);
  return formatarTelefone(numeros);
}

export function telefoneParaApi(telefoneFormatado: string): string | null {
  const numeros = somenteNumeros(telefoneFormatado);
  return numeros ? `+55${numeros}` : null;
}

export function criarFormulario(perfil: PerfilUsuario): FormularioPerfil {
  return {
    nome_completo: perfil.tipo_conta === 'CPF' ? perfil.dados_cpf.nome_completo : '',
    razao_social: perfil.tipo_conta === 'CNPJ' ? perfil.dados_cnpj.razao_social : '',
    nome_fantasia: perfil.tipo_conta === 'CNPJ' ? perfil.dados_cnpj.nome_fantasia : '',
    nome_responsavel:
      perfil.tipo_conta === 'CNPJ' && perfil.instituicao ? perfil.instituicao.nome_responsavel : '',
    telefone: telefoneParaExibicao(perfil.telefone),
  };
}

function limparTexto(valor: string) {
  return valor.trim().replace(/\s+/g, ' ');
}

/**
 * Monta o PATCH só com os campos alterados (o contrato exige pelo menos um).
 * Retorna null quando nada mudou.
 */
export function montarAtualizacao(
  perfil: PerfilUsuario,
  formulario: FormularioPerfil,
): AtualizarPerfilRequest | null {
  const alteracoes: Record<string, unknown> = {};

  const telefone = telefoneParaApi(formulario.telefone);
  if (telefone !== telefoneParaApi(telefoneParaExibicao(perfil.telefone))) {
    alteracoes.telefone = telefone;
  }

  if (perfil.tipo_conta === 'CPF') {
    const nome = limparTexto(formulario.nome_completo);
    if (nome !== perfil.dados_cpf.nome_completo) alteracoes.nome_completo = nome;
  } else {
    const razao = limparTexto(formulario.razao_social);
    const fantasia = limparTexto(formulario.nome_fantasia);
    if (razao !== perfil.dados_cnpj.razao_social) alteracoes.razao_social = razao;
    if (fantasia !== perfil.dados_cnpj.nome_fantasia) alteracoes.nome_fantasia = fantasia;

    // A API exige tipo_instituicao e nome_responsavel juntos ao alterar a instituição.
    if (perfil.instituicao) {
      const responsavel = limparTexto(formulario.nome_responsavel);
      if (responsavel !== perfil.instituicao.nome_responsavel) {
        alteracoes.instituicao = {
          tipo_instituicao: perfil.instituicao.tipo_instituicao,
          nome_responsavel: responsavel,
        };
      }
    }
  }

  if (Object.keys(alteracoes).length === 0) return null;
  return alteracoes as AtualizarPerfilRequest;
}

function validarNome(valor: string, vazio: string, minimo: number, maximo: number) {
  const texto = valor.trim();
  if (!texto) return vazio;
  if (texto.length < minimo) return `Use pelo menos ${minimo} caracteres.`;
  if (texto.length > maximo) return `Use no máximo ${maximo} caracteres.`;
  return undefined;
}

export function validarFormulario(perfil: PerfilUsuario, formulario: FormularioPerfil): ErrosFormulario {
  const erros: ErrosFormulario = {};

  if (perfil.tipo_conta === 'CPF') {
    erros.nome_completo = validarNome(formulario.nome_completo, 'Informe seu nome completo.', 3, 150);
    if (!erros.nome_completo && formulario.nome_completo.trim().split(/\s+/).length < 2) {
      erros.nome_completo = 'Informe seu nome completo.';
    }
  } else {
    erros.razao_social = validarNome(formulario.razao_social, 'Informe a razão social.', 3, 200);
    erros.nome_fantasia = validarNome(formulario.nome_fantasia, 'Informe o nome fantasia.', 2, 200);

    if (perfil.instituicao) {
      erros.nome_responsavel = validarNome(
        formulario.nome_responsavel,
        'Informe o nome do responsável.',
        3,
        150,
      );
      if (!erros.nome_responsavel && formulario.nome_responsavel.trim().split(/\s+/).length < 2) {
        erros.nome_responsavel = 'Informe o nome completo do responsável.';
      }
    }
  }

  if (formulario.telefone && !validarTelefone(formulario.telefone)) {
    erros.telefone = 'Informe um telefone válido com DDD.';
  }

  (Object.keys(erros) as CampoFormulario[]).forEach((campo) => {
    if (!erros[campo]) delete erros[campo];
  });

  return erros;
}
