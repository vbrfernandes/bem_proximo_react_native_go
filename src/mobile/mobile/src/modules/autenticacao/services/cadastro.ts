import {
  normalizarCNPJ,
  normalizarCPF,
  somenteNumeros,
} from "@/modules/autenticacao/utils/validacoes";

import {
  consultarMeuPerfil,
  criarPerfil,
  descartarIdentidadePendente,
} from "./apiPerfil";
import { autorizarSessaoAtual, bloquearAcesso } from "./controleAcesso";
import {
  apagarRascunho,
  lerRascunho,
  salvarRascunho,
} from "./rascunhoCadastro";
import { supabase } from "./supabaseClient";
import { validarDocumentoCadastro } from "./apiDocumento";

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
      tipo: "CPF";
      nomeCompleto: string;
      cpf: string;
    })
  | (DadosComuns & {
      tipo: "CNPJ";
      razaoSocial: string;
      nomeFantasia: string;
      cnpj: string;
      // Classificação da organização (ONG, religiosa ou empresa), quando houver.
      tipoInstituicao?: "EMPRESARIAL" | "ONG" | "RELIGIOSA";
      // Responsável pela instituição; obrigatório quando há classificação.
      nomeResponsavel?: string;
    });

export type ResultadoCadastro =
  | { status: "concluido" }
  | { status: "confirmacao_pendente"; email: string }
  | {
      status: "erro";
      mensagem: string;
      campos?: Record<string, string>;
      // A conta criada no Supabase Auth foi apagada: o cadastro precisa recomeçar.
      cadastroCancelado?: true;
      // Não deu para saber se a conta já existe (erro de rede ou do servidor ao
      // tentar retomar). A próxima tentativa precisa retomar antes do signUp (#229).
      contaIncerta?: true;
    };

type SessaoObtida =
  | { status: "sessao"; token: string }
  | Exclude<ResultadoCadastro, { status: "concluido" }>;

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

  if (dados.tipo === "CPF") {
    return {
      ...base,
      tipo_conta: "CPF",
      nome_completo: dados.nomeCompleto.trim(),
      cpf: normalizarCPF(dados.cpf),
    };
  }

  return {
    ...base,
    tipo_conta: "CNPJ",
    razao_social: dados.razaoSocial.trim(),
    nome_fantasia: dados.nomeFantasia.trim(),
    cnpj: normalizarCNPJ(dados.cnpj),
    ...(dados.tipoInstituicao
      ? {
          instituicao: {
            tipo_instituicao: dados.tipoInstituicao,
            nome_responsavel: (dados.nomeResponsavel ?? "").trim(),
          },
        }
      : {}),
  };
}

function mensagemSignUp(codigo?: string): string {
  if (codigo === "over_request_rate_limit") {
    return "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.";
  }
  if (codigo === "weak_password") {
    return "A senha não atende à política de segurança.";
  }
  // O Supabase limita o reenvio do código para o mesmo e-mail (#229).
  if (codigo === "over_email_send_rate_limit") {
    return "Já enviamos um código para este e-mail há pouco. Aguarde um minuto e tente de novo.";
  }
  return "Não foi possível criar a conta. Tente novamente.";
}

const MENSAGEM_EMAIL_JA_CADASTRADO =
  "Este endereço de e-mail já está cadastrado. Entre na sua conta ou utilize outro e-mail.";

function erroEmailJaCadastrado(): SessaoObtida {
  return {
    status: "erro",
    mensagem: MENSAGEM_EMAIL_JA_CADASTRADO,
    campos: {
      email: MENSAGEM_EMAIL_JA_CADASTRADO,
    },
  };
}

// Antes de repetir o signUp depois de uma resposta perdida (#229): a tentativa
// anterior pode ter sido processada pelo Supabase. Tenta entrar com o e-mail e a
// senha; se a conta existe (confirmada ou aguardando o código), retoma sem novo
// signUp e sem novo código. Devolve null só quando a conta com certeza não existe
// (credenciais inválidas): aí o signUp normal decide o que fazer.
const MENSAGEM_RETOMADA_INCERTA =
  'Não foi possível verificar a tentativa anterior. Verifique sua conexão e toque em "Criar conta" de novo.';

async function retomarContaExistente(
  dados: DadosCadastro,
  opcoes: OpcoesCadastro = {},
): Promise<SessaoObtida | null> {
  const aindaValida = opcoes.aindaValida ?? (() => true);

  const incerta: SessaoObtida = {
    status: "erro",
    mensagem: MENSAGEM_RETOMADA_INCERTA,
    contaIncerta: true,
  };

  let login: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>;
  try {
    login = await supabase.auth.signInWithPassword({
      email: dados.email.trim(),
      password: dados.senha,
    });
  } catch {
    return incerta;
  }

  if (!login.error) {
    const token = login.data.session.access_token;
    const perfil = await consultarMeuPerfil(token);

    // Uma tentativa antiga não pode manter sua sessão no aparelho.
    if (!aindaValida()) {
      return encerrarTentativaSubstituida(token, opcoes);
    }

    // Cadastro realmente interrompido: a identidade existe,
    // mas o perfil ainda não foi criado.
    if (!perfil.ok && perfil.erro.codigo === "PROFILE_NOT_FOUND") {
      return { status: "sessao", token };
    }

    // Uma conta com perfil já existente não pode ser recadastrada.
    // Antes de encerrar a sessão, confirma que ela ainda é desta tentativa.
    try {
      const { data: sessaoAtual, error: erroSessao } =
        await supabase.auth.getSession();

      if (
        !aindaValida() ||
        erroSessao ||
        sessaoAtual.session?.access_token !== token
      ) {
        return incerta;
      }

      const { error: erroSaida } = await supabase.auth.signOut({
        scope: "local",
      });

      if (erroSaida) return incerta;
    } catch {
      return incerta;
    }

    return perfil.ok ? erroEmailJaCadastrado() : incerta;
  }
  if (login.error.code === "email_not_confirmed") {
    return { status: "confirmacao_pendente", email: dados.email };
  }
  if (login.error.code === "invalid_credentials") {
    // A conta não existe (ou a senha é outra): segue para o signUp.
    return null;
  }
  // Rede, limite de tentativas ou erro do servidor: não dá para saber se a
  // tentativa anterior criou a conta. Não chama signUp; a próxima tentativa
  // tenta retomar de novo.
  return incerta;
}

// Cria a identidade no Supabase Auth. Com confirmação habilitada, um e-mail
// já cadastrado pode retornar sucesso com um usuário ofuscado (sem identidades).
// Não confundir esse retorno com uma conta recém-criada.
const MENSAGEM_SIGNUP_INCERTO =
  'Não foi possível confirmar se a conta foi criada. Verifique sua conexão e toque em "Criar conta" de novo.';

/**
 * Erro em que o pedido pode ter chegado ao Supabase sem a resposta voltar:
 * falha de rede (status 0, AuthRetryableFetchError) ou erro do servidor (5xx).
 */
function signUpSemRespostaDefinitiva(error: {
  name?: string;
  status?: number;
}): boolean {
  return (
    error.name === "AuthRetryableFetchError" ||
    !error.status ||
    error.status >= 500
  );
}

async function obterSessao(dados: DadosCadastro): Promise<SessaoObtida> {
  let resposta: Awaited<ReturnType<typeof supabase.auth.signUp>>;
  try {
    resposta = await supabase.auth.signUp({
      email: dados.email.trim(),
      password: dados.senha,
    });
  } catch {
    // Sem resposta: a conta pode ter sido criada. A próxima tentativa retoma antes.
    return {
      status: "erro",
      mensagem: MENSAGEM_SIGNUP_INCERTO,
      contaIncerta: true,
    };
  }
  const { data, error } = resposta;

  if (error?.code === "user_already_exists" || error?.code === "email_exists") {
    return erroEmailJaCadastrado();
  }
  if (error && signUpSemRespostaDefinitiva(error)) {
    // O Supabase pode ter recebido o signUp: marca como incerto (#229) para a
    // próxima tentativa retomar a conta em vez de chamar signUp de novo.
    return {
      status: "erro",
      mensagem: MENSAGEM_SIGNUP_INCERTO,
      contaIncerta: true,
    };
  }
  if (error) {
    return { status: "erro", mensagem: mensagemSignUp(error.code) };
  }
  if (data.user?.identities?.length === 0) {
    return erroEmailJaCadastrado();
  }
  if (data.session) {
    return { status: "sessao", token: data.session.access_token };
  }
  if (data.user) {
    return { status: "confirmacao_pendente", email: dados.email };
  }

  return { status: "erro", mensagem: MENSAGEM_ERRO_GENERICO };
}

const MENSAGEM_ERRO_GENERICO =
  "Não foi possível concluir o cadastro. Tente novamente.";

const MENSAGEM_DOCUMENTO_EM_USO =
  "Este CPF ou CNPJ já está cadastrado em outra conta, então cancelamos este cadastro. " +
  "Você pode refazê-lo com outro documento. Se a conta já é sua, entre com o e-mail dela ou recupere a senha.";

// #214: o CPF/CNPJ pertence a outra conta. Apaga a identidade Auth recém-criada
// (que não tem perfil), o rascunho e a sessão, para não sobrar conta sem perfil.
// Se o descarte falhar, mantém o comportamento anterior (só avisa do conflito).
async function cancelarCadastroComDocumentoEmUso(
  token: string,
  aindaValida: () => boolean = () => true,
): Promise<ResultadoCadastro> {
  const descarte = await descartarIdentidadePendente(token);
  // Tentativa substituída (#229): a identidade dela já foi apagada no servidor
  // (o token é dela), mas o rascunho e a sessão do aparelho agora pertencem ao
  // cadastro mais novo e não podem ser limpos.
  if (!aindaValida()) {
    return { status: "erro", mensagem: MENSAGEM_TENTATIVA_SUBSTITUIDA };
  }
  if (!descarte.ok) {
    return { status: "erro", mensagem: "CPF ou CNPJ já cadastrado." };
  }

  return encerrarCadastroCancelado(MENSAGEM_DOCUMENTO_EM_USO);
}

// A identidade Auth já foi apagada: limpa o rascunho e a sessão do aparelho
// para o cadastro poder recomeçar do zero.
async function encerrarCadastroCancelado(
  mensagem: string,
): Promise<ResultadoCadastro> {
  await apagarRascunho();
  bloquearAcesso();
  try {
    // A conta já não existe no servidor: limpa só a sessão do aparelho.
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Sem efeito para o usuário: a sessão apagada não é mais aceita pela API.
  }

  return { status: "erro", mensagem, cadastroCancelado: true };
}

async function enviarPerfil(
  token: string,
  corpo: object,
  aindaValida: () => boolean = () => true,
): Promise<ResultadoCadastro> {
  const resultado = await criarPerfil(token, corpo);
  if (resultado.ok) {
    return { status: "concluido" };
  }

  const { erro } = resultado;

  if (erro.tipo === "configuracao") {
    return {
      status: "erro",
      mensagem:
        "O endereço do servidor não está configurado. Verifique a configuração da API.",
    };
  }

  if (erro.tipo === "conexao") {
    return {
      status: "erro",
      mensagem:
        "Sem conexão com o servidor. Tente novamente; a conta não será duplicada.",
    };
  }

  switch (erro.codigo) {
    case "PROFILE_ALREADY_EXISTS": {
      // Uma tentativa anterior já gravou o perfil: confirma e conclui.
      const existente = await consultarMeuPerfil(token);
      return existente.ok
        ? { status: "concluido" }
        : { status: "erro", mensagem: MENSAGEM_ERRO_GENERICO };
    }
    case "DOCUMENT_ALREADY_EXISTS":
      return cancelarCadastroComDocumentoEmUso(token, aindaValida);
    case "EMAIL_ALREADY_EXISTS":
      return {
        status: "erro",
        mensagem: MENSAGEM_EMAIL_JA_CADASTRADO,
        campos: {
          email: MENSAGEM_EMAIL_JA_CADASTRADO,
        },
      };
    case "VALIDATION_ERROR":
      return {
        status: "erro",
        mensagem: "Revise os dados informados.",
        campos: erro.campos,
      };
    case "UNAUTHENTICATED":
      return {
        status: "erro",
        mensagem: "Sessão expirada. Entre novamente para concluir o cadastro.",
      };
    default:
      return { status: "erro", mensagem: MENSAGEM_ERRO_GENERICO };
  }
}

// Fluxo de cadastro da #74: identidade no Supabase Auth, depois o perfil no backend.
// Sem sessão (confirmação de e-mail pendente), guarda o rascunho e aguarda o login.
export type OpcoesCadastro = {
  /**
   * Chamada antes de gravar o rascunho. Se devolver false, a tentativa foi
   * substituída por outra mais nova (#229) e não pode sobrescrever o rascunho
   * dela no aparelho.
   */
  aindaValida?: () => boolean;
  /**
   * Quando a tentativa foi substituída: diz se a mais nova é da mesma conta.
   * Nesse caso a sessão obtida é do mesmo usuário e não é encerrada.
   */
  substitutaDaMesmaConta?: () => boolean;
  /**
   * Nova tentativa depois de uma resposta perdida (#229): tenta retomar a conta
   * antes de chamar signUp de novo.
   */
  retomarAntes?: boolean;
};

// As gravações do rascunho entram numa fila: cada uma só começa depois da
// anterior terminar e confere, na hora de gravar, se ainda vale. Assim uma
// gravação antiga nunca termina depois de uma mais nova (#229).
let filaRascunho: Promise<unknown> = Promise.resolve();

export function salvarRascunhoEmOrdem(
  rascunho: Parameters<typeof salvarRascunho>[0],
  aindaValida: () => boolean = () => true,
): Promise<boolean | "descartado"> {
  const gravacao = filaRascunho
    .catch(() => undefined)
    .then(async () =>
      aindaValida() ? salvarRascunho(rascunho) : ("descartado" as const),
    );
  filaRascunho = gravacao;
  return gravacao;
}

const MENSAGEM_TENTATIVA_SUBSTITUIDA =
  "Esta tentativa foi substituída por um cadastro mais recente.";

// A tentativa substituída obteve uma sessão (login ou signUp): se ela ainda é
// a sessão atual do aparelho e a tentativa mais nova é de OUTRA conta, encerra
// só localmente, para a mais nova não ler a sessão da conta errada.
async function encerrarTentativaSubstituida(
  token: string,
  opcoes: OpcoesCadastro,
): Promise<Extract<ResultadoCadastro, { status: "erro" }>> {
  try {
    if (opcoes.substitutaDaMesmaConta?.()) {
      return { status: "erro", mensagem: MENSAGEM_TENTATIVA_SUBSTITUIDA };
    }
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token === token) {
      await supabase.auth.signOut({ scope: "local" });
    }
  } catch {
    // Sem efeito para o usuário: o acesso dessa sessão nunca foi liberado.
  }
  return { status: "erro", mensagem: MENSAGEM_TENTATIVA_SUBSTITUIDA };
}

async function temCadastroPendente(email: string): Promise<boolean> {
  const rascunho = await lerRascunho();
  return rascunho?.email.trim().toLowerCase() === email.trim().toLowerCase();
}

export async function cadastrarConta(
  dados: DadosCadastro,
  opcoes: OpcoesCadastro = {},
): Promise<ResultadoCadastro> {
  // Retoma antes do signUp quando a tentativa anterior ficou sem resposta, ou
  // quando o aparelho ainda tem o cadastro deste e-mail aguardando o código
  // (o rascunho só é apagado quando o fluxo termina). Assim não sai outro
  // código para uma conta que já está esperando confirmação (#229).
  const retomar =
    opcoes.retomarAntes || (await temCadastroPendente(dados.email));
  const retomada = retomar ? await retomarContaExistente(dados, opcoes) : null;
  // A retomada pode demorar: se a tentativa foi substituída enquanto isso, não
  // chama signUp (nem gera outro código) por ela (#229).
  if (!retomada && opcoes.aindaValida && !opcoes.aindaValida()) {
    return { status: "erro", mensagem: MENSAGEM_TENTATIVA_SUBSTITUIDA };
  }
  if (!retomada) {
    const documento = dados.tipo === "CPF"
      ? normalizarCPF(dados.cpf)
      : normalizarCNPJ(dados.cnpj);
    const validacao = await validarDocumentoCadastro(dados.tipo, documento);
    if (opcoes.aindaValida && !opcoes.aindaValida()) {
      return { status: "erro", mensagem: MENSAGEM_TENTATIVA_SUBSTITUIDA };
    }
    if (validacao !== "disponivel") {
      const mensagem = {
        em_uso: "Este documento já está cadastrado. Corrija o número ou entre na sua conta. Se precisar, recupere a senha.",
        invalido: "Confira o CPF ou CNPJ informado e tente novamente.",
        limite: "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.",
        indisponivel: "Não foi possível validar o documento. Verifique sua conexão e tente novamente.",
      }[validacao];
      return {
        status: "erro",
        mensagem,
        ...((validacao === "em_uso" || validacao === "invalido")
          ? { campos: { [dados.tipo === "CPF" ? "cpf" : "cnpj"]: mensagem } }
          : {}),
      };
    }
  }
  const sessao = retomada ?? (await obterSessao(dados));

  if (sessao.status === "confirmacao_pendente") {
    const salvo = await salvarRascunhoEmOrdem(
      { email: dados.email, corpo: montarCorpoPerfil(dados) },
      opcoes.aindaValida,
    );
    if (salvo === "descartado") {
      return { status: "erro", mensagem: MENSAGEM_TENTATIVA_SUBSTITUIDA };
    }
    if (!salvo) {
      return {
        status: "erro",
        mensagem:
          "Não foi possível guardar os dados para finalizar o cadastro. Confirme seu e-mail e refaça o cadastro após entrar na conta.",
      };
    }
    return sessao;
  }

  if (sessao.status !== "sessao") {
    return sessao;
  }

  // Uma tentativa substituída por outra mais nova não cria o perfil nem
  // libera o acesso com a sessão dela (#229).
  const aindaValida = opcoes.aindaValida ?? (() => true);
  if (!aindaValida()) {
    return encerrarTentativaSubstituida(sessao.token, opcoes);
  }

  const resultado = await enviarPerfil(
    sessao.token,
    montarCorpoPerfil(dados),
    aindaValida,
  );
  if (resultado.status !== "concluido") return resultado;
  if (!aindaValida()) {
    return encerrarTentativaSubstituida(sessao.token, opcoes);
  }
  await autorizarSessaoAtual();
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
      (campoApi.startsWith("endereco.") ? mapa.endereco : undefined);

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
  const { data: usuarioAtual, error: erroUsuario } =
    await supabase.auth.getUser();
  // #214: o descarte apagou a identidade, mas a resposta se perdeu no caminho.
  // Sem a conta no Auth, não há o que retomar: encerra o cadastro pendente.
  if (
    erroUsuario &&
    (erroUsuario.code === "user_not_found" ||
      /sub claim in JWT does not exist/i.test(erroUsuario.message))
  ) {
    return encerrarCadastroCancelado(
      "Este cadastro foi cancelado porque o CPF ou CNPJ já está em outra conta. Faça o cadastro novamente.",
    );
  }
  if (erroUsuario) {
    return {
      status: "erro",
      mensagem: "Não foi possível verificar a sessão. Tente novamente.",
    };
  }
  if (!usuarioAtual.user) {
    return { status: "confirmacao_pendente", email: rascunho.email };
  }
  if (
    usuarioAtual.user.email?.trim().toLowerCase() !==
    rascunho.email.trim().toLowerCase()
  ) {
    return {
      status: "erro",
      mensagem:
        "O cadastro pendente pertence a outro e-mail. Entre com a conta correspondente para continuar.",
    };
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    return { status: "confirmacao_pendente", email: rascunho.email };
  }

  const resultado = await enviarPerfil(token, rascunho.corpo);
  if (resultado.status === "concluido") {
    await apagarRascunho();
    await autorizarSessaoAtual();
  }
  return resultado;
}
