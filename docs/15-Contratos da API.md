# Contratos da API REST — BASE-T04

## 1. Escopo e fontes

Este documento descreve os formatos usados pelo mobile e pela API Go para criar, consultar e editar o **próprio perfil** (RF-01 a RF-03). `POST /usuarios/perfil`, `GET /usuarios/me`, `PATCH /usuarios/me` e `DELETE /usuarios/me/identidade-pendente` estão implementados. `DELETE /usuarios/me` implementa a exclusão lógica de conta, mas só é registrado com `ACCOUNT_DELETION_ENABLED=true`. O cadastro e a tela de perfil usam essas rotas; `GET /health` continua disponível para diagnóstico. Os tipos estão em `src/mobile/mobile/src/types/api.ts`; mocks existentes servem apenas como exemplos e testes, não como fonte de dados da tela de perfil.

Fontes: [especificação do projeto](02-Especificação%20do%20Projeto.md) (RF-01 a RF-03; RNF-05, RNF-08 a RNF-11) e [arquitetura da solução](05-Arquitetura%20da%20Solução.md), especialmente o fluxo de autenticação e a seção **Modelo Físico do Banco de Dados**. Os GET /usuarios e GET /usuarios/{id} da arquitetura são exemplos conceituais, não rotas implementadas. Para operações sobre a própria conta, este contrato adota /usuarios/me.

A metodologia e a arquitetura atribuem a API e as regras de negócio ao Go, com autenticação no Supabase Auth e persistência no PostgreSQL do Supabase. A senha pertence exclusivamente ao Supabase Auth: **nenhuma senha ou hash integra o perfil público**.

## 2. Autenticação e fluxo de cadastro

1. O mobile cria a identidade, confirma o e-mail por OTP, faz login e gerencia a sessão pelo **Supabase Auth**. A aplicação restaura a sessão, protege rotas autenticadas e oferece logout. A alteração de e-mail também é feita pelo Auth, com confirmação por código no e-mail atual e no novo (seção 8). As telas de recuperação e alteração de senha ainda não concluem seus fluxos com o Auth. Este contrato não reproduz a resposta interna do SDK.
2. Quando possuir sessão com access_token válido, o mobile chama a API Go por HTTPS com Authorization: Bearer <access_token>.
3. A API valida o token e extrai o UUID de auth.users.id e o e-mail autenticado. Esse UUID é usuario.id e a chave das especializações. A API **não aceita usuario_id, id ou email do cliente** para criar, consultar ou editar o próprio perfil.
4. A API cria usuario, exatamente uma especialização (usuario_cpf ou usuario_cnpj), instituicao quando aplicável e o endereco inicial na mesma transação. Se qualquer etapa falhar, nenhum dado de domínio dessa criação permanece parcialmente persistido. Senha, confirmação, recuperação e emissão de tokens continuam no Auth.

Se a confirmação de e-mail ainda não disponibilizar sessão, o mobile espera a confirmação/login antes de chamar POST /usuarios/perfil. Token ausente, inválido ou expirado resulta em 401; o mobile obtém sessão válida pelo fluxo Auth antes de repetir a requisição. **Não há POST /auth/login nem POST /auth/register na API Go.** O contrato com a API depende apenas da disponibilidade do access_token e seu envio como Bearer.

### Retomada após interrupção

Se a identidade for criada no Supabase Auth, mas o POST de perfil falhar ou for interrompido, o mobile, ao recuperar uma sessão válida, consulta **GET /usuarios/me**. `200` indica perfil concluído; `404 PROFILE_NOT_FOUND` indica que a identidade Auth existe, mas o perfil da aplicação ainda precisa ser criado. Nesse caso, o mobile pode reenviar os dados pendentes a POST /usuarios/perfil **sem criar uma segunda identidade Auth**. Se o servidor concluiu o POST mas a resposta se perdeu, GET /usuarios/me confirma o resultado antes de novas tentativas. `409 PROFILE_ALREADY_EXISTS` no POST exige consultar GET /usuarios/me: `200` confirma o cadastro existente; não se deve repetir o POST indefinidamente. Outros `409` exigem correção do conflito. Em `409 DOCUMENT_ALREADY_EXISTS`, o CPF/CNPJ pertence a outra conta: o mobile chama **DELETE /usuarios/me/identidade-pendente** para apagar a identidade Auth recém-criada (que não tem perfil), descarta o rascunho, encerra a sessão local e orienta a pessoa a refazer o cadastro (seção 6.4).

O mobile mantém um **rascunho temporário de cadastro** apenas com dados estritamente necessários para retomar o POST. Ele nunca deve guardar senha, access token, refresh token nem outras credenciais. O rascunho deve receber proteção apropriada no dispositivo, ser removido após sucesso, poder ser descartado pelo usuário e ter política de expiração/limpeza. A implementação do rascunho deve ser conferida no serviço mobile; não faz parte do contrato HTTP. A transação do backend cobre usuario, especialização, instituicao quando aplicável e endereco inicial; a identidade Auth, criada separadamente, pode existir sem perfil até a retomada ou até ser descartada por DELETE /usuarios/me/identidade-pendente.

## 3. Convenções

- Requisições com corpo e respostas usam JSON e Content-Type: application/json; a API deve ser acessada por HTTPS. GET /usuarios/me, DELETE /usuarios/me/identidade-pendente e DELETE /usuarios/me não têm corpo.
- UUID é string textual canônica, por exemplo `550e8400-e29b-41d4-a716-446655440001`. Datas TIMESTAMPTZ são strings ISO 8601 com fuso, preferencialmente UTC, por exemplo `2026-10-20T22:30:00Z`. A API gera horários; o cliente não os envia nesses payloads.
- Campo obrigatório não pode faltar nem ser null. Em POST, telefone omitido ou null significa não informado. Em resposta, telefone e excluido_em sempre aparecem, com null se não houver valor. Os objetos condicionais dados_cpf, dados_cnpj e instituicao também sempre aparecem, como objeto ou null. `endereco` sempre aparece como objeto no perfil; `complemento` é omitido quando não informado, tanto no POST quanto na resposta, e não aceita null.
- Em PATCH, campo omitido significa **não alterar**; telefone: null limpa o telefone. Outros campos editáveis não aceitam null. Um corpo PATCH vazio é inválido.
- CPF tem exatamente 11 dígitos, sem pontuação, e exige dígitos verificadores válidos. CNPJ normalizado tem exatamente 14 caracteres: os 12 primeiros podem ser letras A-Z ou dígitos, e os 2 últimos são dígitos verificadores. O mobile remove pontuação/formatação e converte letras para maiúsculas antes do envio; o backend valida o formato, os dígitos verificadores e a unicidade antes da persistência. Uma sequência arbitrária de 14 caracteres não é válida. A regra acompanha `normalizarCNPJ` e `validarCNPJ` de RF01-T03, sem reproduzir o algoritmo neste contrato. `telefone` tem até 20 caracteres; `email` até 320; `nome_completo` e `instituicao.nome_responsavel` até 150; `razao_social` e `nome_fantasia` até 200. Nomes/documentos obrigatórios não podem ser vazios.
- Endereço inicial usa `cep` com 8 dígitos sem máscara, `logradouro` até 200 caracteres, `numero` até 20, `bairro` e `cidade` até 100, `estado` com 2 letras maiúsculas de UF e `complemento` opcional até 100. Campos textuais obrigatórios não podem ser vazios. Latitude, longitude e `localizacao` existem no modelo físico, mas não são necessários nem aceitos neste POST para concluir o cadastro inicial.
- Campos não previstos, inclusive senha, usuario_id, id, email, status e timestamps no corpo da API Go, recebem 422 VALIDATION_ERROR. JSON malformado ou corpo que não seja objeto JSON recebe 400 BAD_REQUEST.

## 4. Tipos de conta, instituição e enums

`tipo_conta` é discriminador **do contrato da API**, inferido da especialização, com valores `CPF` e `CNPJ`. **Não exige coluna tipo_conta em usuario.** Doador e donatário são papéis nas operações, jamais tipos fixos de conta.

| Domínio | Valores exatos | Uso |
|---|---|---|
| tipo_conta (API) | CPF, CNPJ | Cadastro e ramo do perfil. |
| status_conta (modelo físico) | ATIVA, EXCLUSAO_SOLICITADA, EXCLUIDA | status somente na resposta; criação começa em ATIVA. |
| tipo_instituicao (modelo físico) | RELIGIOSA, GOVERNAMENTAL, BANCO_DE_ALIMENTOS, EMPRESARIAL, ONG, OUTRAS | Exigido no objeto instituicao. |

O modelo físico também define condicao_item (NOVO, SEMINOVO, USADO_BOM_ESTADO), status_publicacao (ATIVA, PAUSADA, CONCLUIDA, CANCELADA, EXPIRADA), status_doacao (EM_NEGOCIACAO, AGUARDANDO_ENTREGA, AGUARDANDO_CONFIRMACAO, CONCLUIDA, CANCELADA), prioridade (BAIXA, MEDIA, ALTA, URGENTE) e status_denuncia (PENDENTE, EM_ANALISE, RESOLVIDA, REJEITADA). São referência ao modelo, sem ampliar os endpoints desta task.

`instituicao` é especialização opcional de usuario_cnpj (cardinalidade 1:0..1) no modelo físico. CNPJ sem instituicao representa uma pessoa jurídica geral **fora das três opções atuais da interface**; o modelo não autoriza concluir que todo CNPJ possível é institucional. As opções de organização atuais sempre enviam instituicao. CPF não aceita instituicao.

| Opção da interface (`tipo`) | `instituicao.tipo_instituicao` |
|---|---|
| `empresa` | `EMPRESARIAL` |
| `ong` | `ONG` |
| `instituicao-religiosa` | `RELIGIOSA` |

Esses identificadores constam em `utils/organizacao.ts` e na tela de seleção de conta. **Empresa comum** é, portanto, CNPJ institucional `EMPRESARIAL`; ONG e instituição religiosa seguem as outras duas classificações. `CriarPerfilOrganizacaoRequest` limita a interface a esses três valores; `TipoInstituicao` e `CriarPerfilCnpjInstitucionalRequest` preservam todos os valores do contrato geral da API para outros fluxos.

### Responsável pela organização

No cadastro institucional (empresa, ONG ou instituição religiosa), o nome completo do responsável é obrigatório, com até **150 caracteres**, e é persistido em `public.instituicao.nome_responsavel` (`VARCHAR(150) NOT NULL`). A tela `CadastroOrganizacaoScreen.tsx` já coleta esse dado no campo `responsavel`; o cadastro integrado o envia como `instituicao.nome_responsavel`. O campo não é exigido para pessoa física nem para CNPJ geral sem especialização institucional. Não criar uma nova coluna ou tabela para o responsável.

## 5. Perfil canônico

POST, GET e PATCH retornam, quando aplicável, **o mesmo objeto de perfil**, sem envelope data. Todos os campos abaixo aparecem.

| Campo | Tipo e regra |
|---|---|
| id | UUID de auth.users.id / usuario.id. |
| email | String da identidade autenticada, refletida em usuario.email; nunca vem do payload da API Go. |
| telefone | String ou null. |
| status | status_conta. |
| criado_em, atualizado_em | Data/hora ISO 8601 com fuso. |
| excluido_em | Data/hora ISO 8601 com fuso ou null. |
| endereco | Objeto do endereço inicial com cep, logradouro, numero, bairro, cidade, estado e complemento opcional; não inclui coordenadas. |
| tipo_conta | CPF ou CNPJ. |
| dados_cpf | Objeto { nome_completo: string, cpf: string } para CPF; senão null. |
| dados_cnpj | Objeto { razao_social: string, nome_fantasia: string, cnpj: string } para CNPJ; senão null. |
| instituicao | Objeto { tipo_instituicao: tipo_instituicao, nome_responsavel: string (até 150 caracteres) } se houver linha institucional; senão null. |

CPF exige dados_cpf e dados_cnpj: null, instituicao: null. CNPJ exige dados_cnpj e dados_cpf: null; instituicao pode ser objeto ou null. Respostas nunca contêm senha, hash ou token. O access token é dado da sessão Auth, não do perfil.

## 6. Endpoints

Todos exigem Bearer token. Nenhum recebe UUID na rota ou no corpo. A API usa somente a identidade validada do token.

| Método e rota | Responsabilidade | Sucesso |
|---|---|---|
| POST /usuarios/perfil | Criar usuario, especialização, instituicao quando aplicável e endereço inicial de forma atômica. | 201 Created + perfil canônico. |
| GET /usuarios/me | Consultar perfil da identidade autenticada. | 200 OK + perfil canônico. |
| PATCH /usuarios/me | Editar campos permitidos do perfil existente. | 200 OK + perfil canônico atualizado. |
| DELETE /usuarios/me/identidade-pendente | Apagar a identidade Supabase Auth da própria conta quando ela ainda não tem perfil (cadastro cancelado por CPF/CNPJ já em uso). | 204 No Content, sem corpo. |
| DELETE /usuarios/me | Excluir logicamente a própria conta após reautenticação por senha (recurso opcional). | 204 No Content, sem corpo. |

### 6.1 POST /usuarios/perfil

CPF: tipo_conta, nome_completo, cpf e endereco completos obrigatórios; telefone opcional.

```json
{
  "tipo_conta": "CPF",
  "nome_completo": "Ana Costa",
  "cpf": "52998224725",
  "telefone": "+5531999998888",
  "endereco": {
    "cep": "30140071",
    "logradouro": "Rua dos Timbiras",
    "numero": "120",
    "bairro": "Funcionários",
    "cidade": "Belo Horizonte",
    "estado": "MG",
    "complemento": "Apto 202"
  }
}
```

Empresa (`empresa`): tipo_conta, razao_social, nome_fantasia, cnpj, instituicao com `tipo_instituicao` `EMPRESARIAL` e `nome_responsavel` obrigatório, além de endereco completo; telefone opcional. O CNPJ do exemplo é alfanumérico válido e já normalizado.

```json
{
  "tipo_conta": "CNPJ",
  "razao_social": "Exemplo Comércio Ltda",
  "nome_fantasia": "Exemplo Comércio",
  "cnpj": "AB123456000110",
  "telefone": null,
  "instituicao": { "tipo_instituicao": "EMPRESARIAL", "nome_responsavel": "Mariana Alves" },
  "endereco": {
    "cep": "30130009",
    "logradouro": "Avenida Afonso Pena",
    "numero": "500",
    "bairro": "Centro",
    "cidade": "Belo Horizonte",
    "estado": "MG"
  }
}
```

ONG (`ong`): mesma estrutura de organização, com `instituicao.tipo_instituicao` igual a `ONG`.

```json
{
  "tipo_conta": "CNPJ",
  "razao_social": "Associação Exemplo",
  "nome_fantasia": "Rede Exemplo",
  "cnpj": "11444777000161",
  "telefone": "+553133332222",
  "instituicao": { "tipo_instituicao": "ONG", "nome_responsavel": "Joana Ferreira" },
  "endereco": {
    "cep": "30110000",
    "logradouro": "Rua da Bahia",
    "numero": "80",
    "bairro": "Centro",
    "cidade": "Belo Horizonte",
    "estado": "MG"
  }
}
```

Para CNPJ geral, se um fluxo futuro o oferecer, `instituicao` é omitida; `instituicao: null` não é aceito no cadastro. Nenhuma das três opções atuais da interface usa esse caso. `instituicao` em CPF ou valor fora do enum é inválido. O e-mail é derivado do token. POST repetido após criação retorna 409 PROFILE_ALREADY_EXISTS sem sobrescrever dados. A persistência deve garantir exatamente uma especialização e o endereço inicial por identidade, na mesma transação.

`endereco` ausente, null, incompleto, com campo obrigatório vazio, CEP/UF inválidos ou campo fora dos limites retorna **422 VALIDATION_ERROR**, com `fields` apontando o caminho afetado, por exemplo `endereco.cep`. O servidor valida o objeto inteiro e desfaz a criação de usuario, especialização, instituicao e endereço se qualquer parte falhar. O cadastro integrado coleta e envia os campos exigidos do endereço.

Resposta 201 CPF:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "email": "ana@example.org",
  "telefone": "+5531999998888",
  "status": "ATIVA",
  "criado_em": "2026-10-20T22:30:00Z",
  "atualizado_em": "2026-10-20T22:30:00Z",
  "excluido_em": null,
  "endereco": {
    "cep": "30140071",
    "logradouro": "Rua dos Timbiras",
    "numero": "120",
    "bairro": "Funcionários",
    "cidade": "Belo Horizonte",
    "estado": "MG",
    "complemento": "Apto 202"
  },
  "tipo_conta": "CPF",
  "dados_cpf": { "nome_completo": "Ana Costa", "cpf": "52998224725" },
  "dados_cnpj": null,
  "instituicao": null
}
```

### 6.2 GET /usuarios/me

Sem corpo. 200 retorna o perfil canônico; o exemplo CPF acima é uma resposta válida. Se a identidade autenticada ainda não possuir perfil de aplicação, retorna 404 PROFILE_NOT_FOUND.

### 6.3 PATCH /usuarios/me

Corpo com pelo menos um campo editável; `{}` retorna **422 VALIDATION_ERROR**. A tipagem TypeScript representa essa regra, mas o servidor também deve validá-la em tempo de execução. Somente os seguintes campos são editáveis:

| Conta existente | Campos aceitos |
|---|---|
| CPF | telefone (string ou null), nome_completo (string). |
| CNPJ geral | telefone (string ou null), razao_social (string), nome_fantasia (string). |
| CNPJ institucional | Campos de CNPJ geral mais instituicao: { tipo_instituicao: tipo_instituicao, nome_responsavel: string }. |

instituicao no PATCH exige `tipo_instituicao` e `nome_responsavel` e só atualiza uma instituição **já existente**. Este endpoint não cria/remove essa especialização, não troca CPF/CNPJ nem altera identidade, e-mail, status ou datas. Campo editável incompatível com o tipo existente recebe 422.

Requisição CPF:

```json
{ "nome_completo": "Ana Maria Costa", "telefone": null }
```

Resposta 200:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "email": "ana@example.org",
  "telefone": null,
  "status": "ATIVA",
  "criado_em": "2026-10-20T22:30:00Z",
  "atualizado_em": "2026-10-21T10:00:00Z",
  "excluido_em": null,
  "endereco": {
    "cep": "30140071",
    "logradouro": "Rua dos Timbiras",
    "numero": "120",
    "bairro": "Funcionários",
    "cidade": "Belo Horizonte",
    "estado": "MG",
    "complemento": "Apto 202"
  },
  "tipo_conta": "CPF",
  "dados_cpf": { "nome_completo": "Ana Maria Costa", "cpf": "52998224725" },
  "dados_cnpj": null,
  "instituicao": null
}
```

### 6.4 DELETE /usuarios/me/identidade-pendente

Sem corpo. Usada pelo mobile quando o POST /usuarios/perfil responde `409 DOCUMENT_ALREADY_EXISTS`, para não deixar no Supabase Auth uma conta confirmada sem perfil (#214). A API usa somente a identidade do token e só apaga a conta se ela **não** tiver perfil de aplicação; contas com perfil nunca são apagadas por esta rota. A consulta do perfil e a exclusão rodam com o cadastro da identidade travado no PostgreSQL (`pg_advisory_xact_lock` pelo UUID), a mesma trava usada por POST /usuarios/perfil: um POST paralelo da mesma identidade espera o descarte terminar e então falha com 401, pois a identidade deixou de existir; um POST concluído antes faz o descarte responder 409. A exclusão chama a API de administração do Supabase Auth com a chave secreta, que fica apenas no backend (`SUPABASE_SECRET_KEY`) e nunca no mobile. Com `APP_ENV=production`, a API não inicia sem essa chave; fora de produção ela é opcional.

| HTTP | code | Cenário |
|---|---|---|
| 204 No Content | — | Identidade apagada (ou já inexistente). |
| 401 Unauthorized | UNAUTHENTICATED | Bearer ausente, inválido ou expirado. |
| 409 Conflict | PROFILE_ALREADY_EXISTS | A conta já tem perfil; nada é apagado. |
| 500 Internal Server Error | INTERNAL_ERROR | Falha ao consultar o perfil ou ao chamar o Supabase Auth. |
| 503 Service Unavailable | SERVICE_UNAVAILABLE | Backend sem `SUPABASE_SECRET_KEY` configurada (possível só fora de produção). |

Depois do 204, o access token deixa de ser aceito pela API (o Auth não reconhece mais a identidade), então o mobile encerra a sessão apenas localmente. Se o 204 se perder no caminho, o mobile descobre o descarte na próxima tentativa de retomar o cadastro (o Supabase Auth informa que o usuário não existe) e encerra o cadastro pendente da mesma forma.

Limitação conhecida: se o DELETE falhar (rede ou backend sem a chave fora de produção), a identidade sem perfil continua no Auth, como antes desta rota; o mobile mostra o conflito de documento e a pessoa pode corrigir os dados.

### 6.5 DELETE /usuarios/me — exclusão lógica (#88)

Esta rota é registrada somente com `ACCOUNT_DELETION_ENABLED=true` e chave administrativa configurada no backend. Com o recurso desativado, o endpoint não existe (`404 NOT_FOUND`). Não confundir com `DELETE /usuarios/me/identidade-pendente` (seção 6.4), que descarta identidades sem perfil após falha de cadastro.

Exige `Authorization: Bearer <access_token>` validado e autenticação recente por senha, identificada no próprio token verificado pelo método `password` em `amr`, com timestamp dos últimos dois minutos. Renovar a sessão não substitui essa confirmação.

A requisição não aceita corpo, query string nem UUID informado pelo cliente. A identidade é obtida exclusivamente do token autenticado.

O backend marca `public.usuario.status` como `EXCLUSAO_SOLICITADA`, solicita a exclusão lógica da identidade no Supabase Auth com `should_soft_delete=true` e conclui no PostgreSQL com `status=EXCLUIDA` e `excluido_em`. O histórico de domínio é preservado.

Se a operação no Auth terminar, mas a atualização no PostgreSQL falhar, o comando administrativo de retomada pode concluir uma exclusão pendente. O HTTP 404 do Auth só é tolerado na retomada de uma solicitação anteriormente pendente, nunca na primeira tentativa.

**Sucesso:** `204 No Content`, sem corpo. Após a confirmação, o mobile deve encerrar a sessão local e bloquear o acesso às telas privadas. A exclusão permanece desativada por padrão até a validação em ambiente de testes.

| HTTP | code | Cenário |
|---|---|---|
| 204 No Content | — | Exclusão lógica concluída. |
| 400 Bad Request | BAD_REQUEST | Corpo enviado. |
| 401 Unauthorized | UNAUTHENTICATED | Sessão ausente, inválida ou expirada. |
| 403 Forbidden | RECENT_AUTH_REQUIRED | Senha não confirmada recentemente. |
| 403 Forbidden | FORBIDDEN | Conta já excluída. |
| 404 Not Found | PROFILE_NOT_FOUND | Perfil inexistente. |
| 404 Not Found | NOT_FOUND | Recurso desabilitado ou rota inexistente. |
| 422 Unprocessable Entity | VALIDATION_ERROR | Query string não permitida. |
| 500 Internal Server Error | INTERNAL_ERROR | Falha interna do servidor. |
| 503 Service Unavailable | SERVICE_UNAVAILABLE | Supabase Auth administrativo indisponível. |
## 7. Padrão de sucesso, erro e HTTP

Sucesso de POST, GET e PATCH retorna diretamente o perfil canônico. Não há envelope de sucesso. Os dois endpoints DELETE retornam 204 No Content, sem corpo.

Erro sempre usa esta estrutura:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "fields": { "cpf": "CPF deve conter 11 dígitos." }
  }
}
```

error.code e error.message são strings obrigatórias. error.fields é opcional; quando presente, mapeia nome do campo para mensagem de validação. O mobile usa code para distinguir casos e message para apresentação clara (RNF-05). A API não expõe stack trace, SQL, segredos, token ou dados de outro titular. Erro interno usa mensagem genérica.

| HTTP | code | Cenário concreto |
|---|---|---|
| 400 Bad Request | BAD_REQUEST | JSON inválido em POST/PATCH ou corpo enviado em DELETE /usuarios/me. |
| 401 Unauthorized | UNAUTHENTICATED | Bearer ausente, inválido ou expirado em qualquer endpoint. |
| 403 Forbidden | FORBIDDEN | Conta excluída tenta operar. |
| 403 Forbidden | RECENT_AUTH_REQUIRED | DELETE /usuarios/me sem confirmação recente de senha. |
| 404 Not Found | PROFILE_NOT_FOUND | GET/PATCH/DELETE /usuarios/me sem perfil da aplicação. |
| 404 Not Found | NOT_FOUND | Caminho de API inexistente. |
| 409 Conflict | PROFILE_ALREADY_EXISTS, DOCUMENT_ALREADY_EXISTS | POST repetido para a mesma identidade, ou CPF/CNPJ vinculado a outra. Em DELETE /usuarios/me/identidade-pendente, PROFILE_ALREADY_EXISTS indica que a conta já tem perfil. |
| 422 Unprocessable Entity | VALIDATION_ERROR | Dados inválidos em POST/PATCH ou query string em DELETE /usuarios/me. |
| 500 Internal Server Error | INTERNAL_ERROR | Falha inesperada do servidor. |
| 503 Service Unavailable | SERVICE_UNAVAILABLE | Falha no health, descarte de identidade pendente sem chave administrativa ou operação administrativa de exclusão lógica indisponível. |

### Diagnóstico público `GET /health`

O `/health` informa quais partes da API foram carregadas e testa o PostgreSQL e o endpoint de saúde do Supabase Auth em paralelo a cada chamada (prazo máximo compartilhado de 3 segundos). A resposta 200 indica que a API está em execução, a configuração foi carregada, o pool foi inicializado e os dois serviços responderam. A chamada ao Auth usa a chave publicável, sem token de usuário: verifica a disponibilidade do serviço e a aceitação da chave, mas não valida um login.

```json
{
  "status": "ok",
  "components": {
    "api": { "status": "running" },
    "configuration": { "status": "loaded" },
    "database_pool": { "status": "initialized" },
    "supabase_auth": { "status": "connected" },
    "postgresql": { "status": "connected" }
  }
}
```

Se qualquer verificação falhar, `/health` retorna HTTP 503 com o mesmo mapa de componentes e o erro `SERVICE_UNAVAILABLE`. O mapa mostra `connected` para o serviço que respondeu e `unavailable` para o que falhou. `postgresql.reason` pode ser `timeout`, `authentication_failed`, `database_not_found` ou `connection_failed`. `supabase_auth.reason` pode ser `timeout`, `invalid_api_key`, `service_unavailable`, `unexpected_response` ou `connection_failed`. `error.message` explica a falha em português; quando ambos falham, informa a indisponibilidade dos dois. A resposta não inclui mensagem bruta do driver ou do serviço, URL, host, usuário, senha ou chave.

```json
{
  "status": "unavailable",
  "components": {
    "api": { "status": "running" },
    "configuration": { "status": "loaded" },
    "database_pool": { "status": "initialized" },
    "supabase_auth": { "status": "connected" },
    "postgresql": { "status": "unavailable", "reason": "timeout" }
  },
  "error": { "code": "SERVICE_UNAVAILABLE", "message": "Tempo esgotado ao conectar ao PostgreSQL." }
}
```

O `/health` é a única resposta de erro que acrescenta `status` e `components` ao envelope `error` comum. A ausência de resposta desse endpoint indica que o processo HTTP não está atendendo; falhas de configuração inválida podem impedir sua inicialização.

Exemplo 401:

```json
{ "error": { "code": "UNAUTHENTICATED", "message": "Sessão ausente ou inválida." } }
```

Exemplos 409:

```json
{ "error": { "code": "DOCUMENT_ALREADY_EXISTS", "message": "Documento já cadastrado." } }
```

```json
{ "error": { "code": "PROFILE_ALREADY_EXISTS", "message": "Perfil já cadastrado." } }
```

Exemplo 404 após Auth criado sem perfil:

```json
{ "error": { "code": "PROFILE_NOT_FOUND", "message": "Perfil ainda não cadastrado." } }
```

Exemplos 422 para endereço inválido e PATCH vazio:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Dados inválidos.", "fields": { "endereco.cep": "CEP deve conter 8 dígitos." } } }
```

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Informe ao menos um campo para atualização." } }
```

## 8. Limites de RF-03 e requisitos não funcionais

RF-03 também prevê alterar senha e solicitar exclusão da conta. Alteração de senha pertence ao Supabase Auth, não ao PATCH de perfil. A seção 6.4 documenta o descarte de identidade sem perfil; a seção 6.5 documenta a exclusão lógica da conta. Status e excluido_em nunca são alterados pelo PATCH.

**Alteração de e-mail (RF03-T09, #145).** Não há endpoint na API Go: o mobile chama o **Supabase Auth** diretamente. `updateUser({ email })` inicia a troca e, com *Secure email change* habilitado, envia um código de 6 dígitos ao e-mail atual e outro ao novo; cada código é confirmado com `verifyOtp({ email, token, type: 'email_change' })`, e o e-mail só muda depois dos dois. Pedir a troca de novo envia códigos novos e invalida os anteriores. O `PATCH /usuarios/me` recusa o campo `email` com 422 `VALIDATION_ERROR`; o trigger `trg_sincronizar_email_usuario` copia `auth.users.email` para `usuario.email`, e o próximo `GET /usuarios/me` já devolve o e-mail novo. Nenhum código é armazenado nas tabelas da aplicação. O template **Change Email Address** do Supabase precisa conter `{{ .Token }}` para o código chegar no e-mail.

RNF-09/RNF-11 exigem autorização e integridade no servidor, inclusive unicidade de documento e criação atômica de perfil, especialização, instituicao quando aplicável e endereço inicial. RNF-08 exige proteção de credenciais e dados pessoais. RNF-10 trata de privacidade/localização: o cadastro requer endereço textual, sem exigir coordenadas ou permissão de localização do dispositivo; geolocalização e sua exposição em publicações caberão a contrato específico.

## 9. Exemplos canônicos dos mocks

Os exemplos ilustram o contrato implementado e os tipos TypeScript. Os mocks são apenas dados de apoio. Perfil CPF e sua edição constam em 6.1/6.3; erros 422, 401, 404 e 409 constam em 7. O HTTP acompanha o objeto mockado, sem propriedade extra no JSON.

### Perfil Empresa (CNPJ institucional EMPRESARIAL) — resposta 200 ou 201

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440002",
  "email": "contato@exemplo.org",
  "telefone": null,
  "status": "ATIVA",
  "criado_em": "2026-10-20T22:35:00Z",
  "atualizado_em": "2026-10-20T22:35:00Z",
  "excluido_em": null,
  "endereco": {
    "cep": "30130009",
    "logradouro": "Avenida Afonso Pena",
    "numero": "500",
    "bairro": "Centro",
    "cidade": "Belo Horizonte",
    "estado": "MG"
  },
  "tipo_conta": "CNPJ",
  "dados_cpf": null,
  "dados_cnpj": { "razao_social": "Exemplo Comércio Ltda", "nome_fantasia": "Exemplo Comércio", "cnpj": "AB123456000110" },
  "instituicao": { "tipo_instituicao": "EMPRESARIAL", "nome_responsavel": "Mariana Alves" }
}
```

### Perfil CNPJ institucional — resposta 200 ou 201

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440003",
  "email": "contato@redeexemplo.org",
  "telefone": "+553133332222",
  "status": "ATIVA",
  "criado_em": "2026-10-20T22:40:00Z",
  "atualizado_em": "2026-10-20T22:40:00Z",
  "excluido_em": null,
  "endereco": {
    "cep": "30110000",
    "logradouro": "Rua da Bahia",
    "numero": "80",
    "bairro": "Centro",
    "cidade": "Belo Horizonte",
    "estado": "MG"
  },
  "tipo_conta": "CNPJ",
  "dados_cpf": null,
  "dados_cnpj": { "razao_social": "Associação Exemplo", "nome_fantasia": "Rede Exemplo", "cnpj": "11444777000161" },
  "instituicao": { "tipo_instituicao": "ONG", "nome_responsavel": "Joana Ferreira" }
}
```

Os tipos estão em `src/mobile/mobile/src/types/api.ts` e os mocks em `src/mobile/mobile/src/mocks/usuarios.ts`, fora de `src/app/` (reservado pelo Expo Router para telas). São contratos e fixtures; não realizam chamadas HTTP nem persistência.

## 10. Oportunidades

Implementação inicial das etapas 1 e 2, a partir da branch `release`. A API Go usa PostgreSQL diretamente e autenticação Bearer validada pelo Supabase Auth.

### Endpoints

#### `GET /oportunidades`

Requer `Authorization: Bearer <access_token>`. Parâmetros opcionais:

| Parâmetro | Valores | Padrão |
| --- | --- | --- |
| `tipo` | `pedido`, `oferta`, `campanha`, `instituicao` | Todos |
| `busca` | Texto, até 120 caracteres | Sem busca |
| `ordem` | `recentes` ou `titulo` | `recentes` |
| `pagina` | Inteiro entre 1 e 10000 | 1 |
| `limite` | Inteiro entre 1 e 50 | 20 |

Consulta parametrizada com `ILIKE` em título, descrição, localidade e em todas as categorias vinculadas aos itens da publicação. Para instituições, a busca também considera o tipo institucional. Ordenação determinística, com ID como segundo critério. Paginação por deslocamento; `proxima_pagina: null` indica o fim.

Resposta 200:

```json
{
  "dados": [],
  "pagina": 1,
  "limite": 20,
  "proxima_pagina": null
}
```

`dados` pode ser vazio; isso **não** é erro.

#### `GET /oportunidades/:tipo/:id`

Requer Bearer. `tipo` pertence ao mesmo domínio; `id` é UUID de publicação ou usuário institucional. Retorna 200 com um objeto de oportunidade, 404 se o registro não existe/não pode ser exibido, 422 para parâmetros inválidos.

Modelo de oportunidade, sem pressupor registros de exemplo:

```ts
interface Oportunidade {
  id: string;
  tipo: 'pedido' | 'oferta' | 'campanha' | 'instituicao';
  titulo: string;
  descricao: string;
  categoria: string;
  local: string;            // bairro/cidade/UF, nunca rua ou número
  status: string;           // publicações listadas estão ATIVAS
  quantidade: number;
  prioridade?: string | null;
  instituicao_id?: string | null;
  criado_em: string;
  itens: Array<{
    id: string; nome: string; quantidade: number; unidade: string;
    categoria: string; prioridade?: string | null;
  }>;
}
```

Erros seguem `{ "error": { "code": "...", "message": "..." } }`, com 401 para autenticação ausente/inválida, 422 para filtros inválidos, 404 para recurso não encontrado e 500 para falha inesperada de consulta.

### Regras de visibilidade e privacidade

- Publicações são exibidas somente quando a situação é `ATIVA` e a conta autora está `ATIVA`; os tipos são identificados pelas especializações `necessidade`, `oferta` e `campanha`.
- Instituições são listadas apenas se a conta institucional está `ATIVA`. A consulta pública utiliza exclusivamente o nome fantasia e tipo de instituição e a localidade aproximada.
- **Nunca** retornar CPF, CNPJ, nome do responsável, email, telefone, CEP completo, logradouro, número ou complemento; nenhuma distância é inferida.
- A consulta de instituições atualmente não possui descrição ou avaliações persistidas vinculáveis no schema utilizado. O campo descrição fica vazio; avaliações serão integradas pela #226.
- `ordem=proximidade` não é aceita nesta fase. Geolocalização/dados reais pertencem à #220.
- Se a oportunidade foi concluída, cancelada, pausada ou removida, não aparece no catálogo público.

### Alinhamento com outras entregas

- #219 e #220 podem reutilizar `src/mobile/mobile/src/modules/oportunidades/types.ts` e `service.ts`.
- #222 deve persistir `publicacao` e a especialização correspondente antes de o registro aparecer nas consultas; precisa alinhar os nomes dos campos e os valores de situação.
- #178 receberá a integração dos filtros adicionais; #180 ficará responsável pela navegação para telas completas de detalhe.
- #246 fornece a interface institucional; sua consulta pública real ficará na etapa 5 da #221. Na entrega integrada da tela 49, o envio fica desativado até a #226. Consulte a seção [Perfil público da instituição](#11-perfil-público-da-instituição) deste documento.

### Testes e validações

Teste automatizado incluído: `src/backend/internal/httpapi/oportunidades_routes_test.go`, cobrindo validação de parâmetros de listagem.

Cenários necessários em ambiente com banco de teste e dados persistidos (não afirmar executados sem evidência):
1. Lista vazia quando não existem registros ativos.
2. Uma necessidade, oferta e campanha ativos aparecem com seus itens; publicação pausada não aparece.
3. Usuário excluído não tem suas publicações expostas.
4. Instituição inativa não aparece; localização não inclui logradouro e número.
5. Busca textual, filtro por tipo e ordenação funcionam.
6. Paginação 20 + 1 retorna segunda página; não há duplicações em navegação normal.
7. GET detalhe por UUID retorna 200 para ativo, 404 para inexistente/inativo.
8. Falha de conexão, sessão ausente, timeout e lista vazia são distinguíveis no app.

Rodar `go test ./...` em `src/backend` e `npx tsc --noEmit` em `src/mobile/mobile` e validar no Expo Go. Esses comandos ainda requerem execução e evidências.

### Etapa 3 — filtros reais (#221, interface da #178)

O endpoint autenticado `GET /oportunidades` aceita filtros opcionais adicionais:
- `categoria`: nome de categoria, até 100 caracteres (comparação sem diferença de maiúsculas/minúsculas); inclui qualquer item da publicação, além da categoria principal e do tipo de instituição.
- `prioridade`: `URGENTE`, `ALTA`, `MEDIA`, `BAIXA`; considera a prioridade mais alta dos itens da publicação. Instituições não possuem prioridade e ficam de fora desse filtro.
- `localizacao`: trecho da localidade pública bairro/cidade/UF, até 120 caracteres; nunca considera endereço completo.
- `ordem`: `recentes`, `titulo`, `prioridade`; a última ordena por prioridade mais alta, depois data e ID.

Todos os filtros são aplicados no PostgreSQL **antes** de `LIMIT/OFFSET`; pesquisa e filtros combinados usam parâmetros SQL e a paginação é calculada sobre os resultados filtrados.

`distancia_maxima` é rejeitado com HTTP 422; o aplicativo remove o filtro por raio e a ordenação por proximidade até a #220 disponibilizar geolocalização real. O modal da PR #258 foi reaproveitado e adaptado aos contratos reais: não importa `explorar.mock.ts`.

As opções de categoria são inicialmente estáticas para preservar a interface da #178; alinhar um catálogo dinâmico com categorias persistidas quando o respectivo serviço existir. Testes de dispositivo Expo Go Android/iOS continuam pendentes.

### Detalhes reais e validação do fluxo B (etapas 4 e 6 da issue 221)

#### Escopo e dependências

A implementação das telas de detalhe de necessidades, ofertas e campanhas foi feita sobre a branch da PR #263 (filtros reais), dependente da PR #256 (serviço de leitura). A interface final da #180 ainda não foi entregue por PR; a tela desta etapa serve como implementação funcional integrada e deverá ser conciliada com a UI-B04 assim que o Arthur enviar a interface.

A integração de instituições segue na PR #257. A integração das conversas/contato pertence à #224; a interação atual mostra aviso explícito e **não abre nem cria conversas simuladas**. A persistência de novas publicações pertence à #222. O mapa e cálculo real de proximidade pertencem à #220, que não tem substituto por distâncias inventadas. A integração de avaliações pertence à #226.

#### Contrato de detalhe

`GET /oportunidades/:tipo/:id` (Bearer Supabase Auth), com `tipo` um de `pedido`, `oferta`, `campanha` ou `instituicao` e `id` UUID.

- Resposta 200 para publicações de contas **ATIVAS** com situação **ATIVA** e especialização consistente com `tipo`.
- Resposta 401 para ausência ou falha de autenticação, 422 para tipo/UUID inválido, 404 para recurso inexistente/inativo ou tipo divergente, 500 para falha inesperada do PostgreSQL.
- A resposta conserva os dados de oportunidade da listagem (itens, quantidade, categoria, prioridade, status, localidade pública aproximada, identificação de instituição quando aplicável). Dois campos adicionais são preenchidos **somente no detalhe das publicações**:
  - `autor_publico`: `nome_fantasia` de conta institucional ou rótulo genérico `Pessoa participante` para conta pessoal. O sistema **não publica nome civil, CPF, CNPJ, telefone, e-mail, responsável institucional ou endereço completo**.
  - `campanha`: somente quando `tipo=campanha` e existir registro em `public.campanha`, com `inicio`, `fim` e `forma_entrega` persistidos. Não fabricar dados se ausentes.

Exemplo resumido para uma campanha (estrutura exemplificativa, **não é dado real**):

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440010",
  "tipo": "campanha",
  "titulo": "Campanha demonstrativa",
  "autor_publico": "Pessoa participante",
  "campanha": {
    "inicio": "2026-11-01",
    "fim": "2026-12-01",
    "forma_entrega": "Retirada agendada"
  },
  "itens": []
}
```

A tela `/oportunidades/[tipo]/[id]` consulta a API **a cada retorno ao foco**, evitando exibir de forma permanente publicação que se tornou pausada, cancelada, concluída ou removida. Também possui estados de carregamento, 404, erro de sessão/rede, tentativa novamente, itens vazios e dados específicos de campanha. Os cards da tela Explorar abrem essa rota por `tipo` e `id` reais. Perfil institucional continua responsabilidade da #257.

#### Matriz de validação e evidências

| Caso | Requisito/issue | Teste automatizado incluído | Teste manual requerido |
| --- | --- | --- | --- |
| Detalhe existente e itens persistidos | RF-08, #161, CT-13 | `TestIntegracaoConsultaPostgres`, `TestDetalheOportunidadesHTTP` | Navegar do card e comparar os dados no Expo Go |
| Campanha, período e forma de entrega | RF-08, #161, CT-13 | `TestIntegracaoConsultaPostgres` ampliado | Abrir campanha real e conferir data/entrega |
| Publicação cancelada, pausada ou inválida | RF-08, #161, CT-13 | Integração + HTTP (404/422) | Abrir, alterar situação e retornar à tela |
| Privacidade e autorização | RF-08/09, #161/#162 | HTTP (401); consulta ativa; localidade sem rua/número | Contas diferentes e sessão expirada |
| Listagem e paginação | RF-09, #162, CT-14 | `TestIntegracaoConsultaPostgres` | 0, 1, 20 e mais de 20 registros, sem duplicatas |
| Pesquisa, filtros e ordenação | RF-10, #163, CT-15/16 | `TestValidacaoFiltrosOportunidades`, integração com PostgreSQL | Combinações reais, limpar e falha de rede |
| Perfil institucional | RF-08/09, PR #257 e #226 | Testes da PR #257, independentes | Instituição ativa/inativa, sem avaliação, Android e iOS |
| Contato e conversas | #224/#165 | Fora do escopo; tela não abre chat simulado | Validar integração após a #224 |
| Localização / proximidade | #220/#164 | Fora do escopo | Validar somente depois da #220 |
| Avaliações | #226/#170 | Fora do escopo desta PR | Validar envio e contrato após a #226 |

##### Como executar e registrar evidências

1. CI Backend Go: executar `go test ./...`, `go vet ./...` e testes de integração usando apenas o PostgreSQL **efêmero** configurado em `.github/workflows/backend-go.yml`. A suíte de integração usa `BEMPROXIMO_TEST_DATABASE_URL` e `BEMPROXIMO_TEST_DB_CONFIRM=sim`; nunca apontar os scripts de testes mutáveis para Supabase remoto.
2. CI Mobile TypeScript: `cd src/mobile/mobile && npm ci && npx tsc --noEmit`; TypeScript não equivale a teste em dispositivo.
3. Expo Go Android/iOS: autenticar, abrir Explorar, navegar por um pedido/oferta/campanha com UUID real, conferir título/itens/prioridade/localidade, testar sem itens, rede indisponível, botão de tentar novamente e retorno ao foco após alterar a situação.
4. Anexar link das execuções, dispositivo/SO, ambiente e registro de cada cenário na PR e nas issues de testes #161–#163. Não marcar cenários como executados sem evidências.

#### Critérios de conclusão ainda sujeitos a outras PRs

- A #221 permanece **aberta** até a integração das PRs #256, #257 e #263 e desta PR, mais a conciliação da interface #180 e os testes finais em dispositivo.
- Verificar contratos de criação/alteração de publicação com #222; atualização de estado e endereço com PRs correlatas. Reconciliar navegação institucional com #257.
- O repositório ainda pode conter `explorar.mock.ts` para interfaces de outras issues em desenvolvimento: o fluxo integrado de Explorar e detalhes **não o importa**; não removê-lo precipitadamente enquanto a PR #258 do Arthur ainda existir.
- Os links de CI e evidências devem ser atualizados somente após execução efetiva; não presumir aprovação automática da suíte.


### Pendências de integração após merges — acompanhamento em 22/11/2026

- [ ] **#257 após #256:** integrar #256 à `release`; sincronizar #257, mudar sua base para `release`, revalidar o diff e integrar o perfil institucional.
- [ ] **#263 após #258 e #256:** aguardar os dois merges na `release`; sincronizar o histórico, mudar a base de #263 para `release` e revalidar filtros, paginação e estado sem conexão. Os conflitos atuais de #263 foram resolvidos; novas mudanças nas dependências podem exigir outra reconciliação.
- [ ] **#264 após #263:** aguardar a integração dos filtros; sincronizar #264, mudar a base para `release` no momento adequado e validar listagem → detalhes para pedidos, ofertas e campanhas. Incorporar também as correções mais recentes da #256 ao reconciliar o histórico.
- [ ] **Navegação institucional após #257:** trocar o resumo consultado pela API, preservado temporariamente na #264, pela navegação ao perfil institucional real. Validar os estados de instituição indisponível/inativa.
- [ ] **Nova PR após #222 (Helena):** consumir o catálogo real de categorias nos filtros, adequar contratos ao que for entregue e validar criação → listagem → pesquisa/filtros → detalhes. Confirmar quem trata campanhas expiradas, qual o limite do último dia e como essa regra afeta as consultas; não presumir atualização automática de status.
- [ ] **Endereço principal após #251 / seleção #227:** reconciliar as consultas de instituições em Explorar e no perfil com a regra de endereço principal; manter a localidade de publicações ligada ao endereço selecionado na criação, conforme contrato acordado. Conferir o estado dessas entregas antes de implementar.
- [ ] **Interface UI-B04 / #180:** conciliar a interface final de detalhes com a implementação funcional da #264 quando a entrega estiver disponível.
- [ ] **Após #226:** confirmar o critério de identificação das avaliações institucionais (atualmente `doacao_id IS NULL`), integrar envio real e habilitar o formulário de avaliação. Até lá, manter envio desativado. Validar contagem total versus avaliações recentes conforme contrato final.
- [ ] **Após #224:** integrar contato/conversas a partir dos detalhes, removendo o aviso temporário; não criar chat simulado.
- [ ] **Após #220:** integrar localização, distância, raio e ordenação por proximidade com dados reais; manter opções de distância simulada removidas até essa entrega.
- [ ] **Fechamento da #221:** somente depois das integrações aplicáveis, conciliação da #180 e validação final do fluxo em Android/iOS. Registrar evidências e conferir CI dos commits finais.

Este registro é uma lista de acompanhamento, não afirma que todas as dependências estejam abertas nem que todas as PRs futuras já existam. Conferir seus estados e contratos quando cada integração for iniciada.
### Integração posterior à INT-04 (#222)

A PR #263 mantém nesta etapa as opções locais de categorias. Após a implementação da Helena na #222, será aberta outra PR para consumir o catálogo persistido nos filtros, adequar o contrato ao que for entregue e validar o fluxo de criação → pesquisa/filtros → consulta. A regra de visibilidade de campanhas expiradas também deverá ser alinhada nessa integração; não se presume atualização automática do status.

A #263 permanece em rascunho e deve aguardar os merges das PRs #258 e #256 na `release`. A sincronização da branch da #258 resolve os conflitos atuais para revisão, mas não autoriza merge da #263 nessa branch. Depois das duas integrações, sincronizar com a `release`, alterar a base da PR e revalidar o diff e os testes. A #264 continua dependente da #263.
