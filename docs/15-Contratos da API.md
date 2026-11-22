# Contratos da API REST

## 1. Escopo

Contratos HTTP da API Go para perfil, exclusão de conta, diagnóstico e consulta de oportunidades. Inclui autenticação, parâmetros, corpos, respostas e códigos de erro.

A identidade e as credenciais são gerenciadas pelo Supabase Auth. A API Go não recebe nem retorna senhas, hashes ou refresh tokens.

## 2. Autenticação e fluxo de cadastro

1. A criação da identidade, confirmação de e-mail e emissão de tokens ocorrem no Supabase Auth. Este documento não reproduz as respostas internas do SDK.
2. Quando possuir sessão com access_token válido, o mobile chama a API Go por HTTPS com Authorization: Bearer <access_token>.
3. A API valida o token e extrai o UUID de auth.users.id e o e-mail autenticado. Esse UUID é usuario.id e a chave das especializações. A API **não aceita usuario_id, id ou email do cliente** para criar, consultar ou editar o próprio perfil.
4. A API cria usuario, exatamente uma especialização (usuario_cpf ou usuario_cnpj), instituicao quando aplicável e o endereco inicial na mesma transação. Se qualquer etapa falhar, nenhum dado de domínio dessa criação permanece parcialmente persistido. Senha, confirmação, recuperação e emissão de tokens continuam no Auth.

Se a confirmação de e-mail ainda não disponibilizar sessão, o mobile espera a confirmação/login antes de chamar POST /usuarios/perfil. Token ausente, inválido ou expirado resulta em 401; o mobile obtém sessão válida pelo fluxo Auth antes de repetir a requisição. **Não há POST /auth/login nem POST /auth/register na API Go.** O contrato com a API depende apenas da disponibilidade do access_token e seu envio como Bearer.

### Retomada após interrupção

Se a identidade for criada no Supabase Auth, mas o POST de perfil falhar ou for interrompido, o mobile, ao recuperar uma sessão válida, consulta **GET /usuarios/me**. `200` indica perfil concluído; `404 PROFILE_NOT_FOUND` indica que a identidade Auth existe, mas o perfil da aplicação ainda precisa ser criado. Nesse caso, o mobile pode reenviar os dados pendentes a POST /usuarios/perfil **sem criar uma segunda identidade Auth**. Se o servidor concluiu o POST mas a resposta se perdeu, GET /usuarios/me confirma o resultado antes de novas tentativas. `409 PROFILE_ALREADY_EXISTS` no POST exige consultar GET /usuarios/me: `200` confirma o cadastro existente; não se deve repetir o POST indefinidamente. Outros `409` exigem correção do conflito. Em `409 DOCUMENT_ALREADY_EXISTS`, o CPF/CNPJ pertence a outra conta: o mobile chama **DELETE /usuarios/me/identidade-pendente** para apagar a identidade Auth recém-criada (que não tem perfil), descarta o rascunho, encerra a sessão local e orienta a pessoa a refazer o cadastro (seção 6.4).

## 3. Convenções

- Requisições com corpo e respostas usam JSON e Content-Type: application/json; a API deve ser acessada por HTTPS. GET /usuarios/me, DELETE /usuarios/me/identidade-pendente e DELETE /usuarios/me não têm corpo.
- UUID é string textual canônica, por exemplo `550e8400-e29b-41d4-a716-446655440001`. Datas TIMESTAMPTZ são strings ISO 8601 com fuso, preferencialmente UTC, por exemplo `2026-10-20T22:30:00Z`. A API gera horários; o cliente não os envia nesses payloads.
- Campo obrigatório não pode faltar nem ser null. Em POST, telefone omitido ou null significa não informado. Em resposta, telefone e excluido_em sempre aparecem, com null se não houver valor. Os objetos condicionais dados_cpf, dados_cnpj e instituicao também sempre aparecem, como objeto ou null. `endereco` sempre aparece como objeto no perfil; `complemento` é omitido quando não informado, tanto no POST quanto na resposta, e não aceita null.
- Em PATCH, campo omitido significa **não alterar**; telefone: null limpa o telefone. Outros campos editáveis não aceitam null. Um corpo PATCH vazio é inválido.
- CPF tem exatamente 11 dígitos, sem pontuação, e exige dígitos verificadores válidos. CNPJ normalizado tem exatamente 14 caracteres: os 12 primeiros podem ser letras A-Z ou dígitos, e os 2 últimos são dígitos verificadores. O mobile remove pontuação/formatação e converte letras para maiúsculas antes do envio; o backend valida o formato, os dígitos verificadores e a unicidade antes da persistência. Uma sequência arbitrária de 14 caracteres não é válida. `telefone` tem até 20 caracteres; `email` até 320; `nome_completo` e `instituicao.nome_responsavel` até 150; `razao_social` e `nome_fantasia` até 200. Nomes/documentos obrigatórios não podem ser vazios.
- Endereço inicial usa `cep` com 8 dígitos sem máscara, `logradouro` até 200 caracteres, `numero` até 20, `bairro` e `cidade` até 100, `estado` com 2 letras maiúsculas de UF e `complemento` opcional até 100. Campos textuais obrigatórios não podem ser vazios. Latitude, longitude e `localizacao` existem no modelo físico, mas não são necessários nem aceitos neste POST para concluir o cadastro inicial.
- Nos corpos de criação e edição de perfil, campos não previstos, inclusive senha, usuario_id, id, email, status e timestamps, recebem 422 VALIDATION_ERROR. JSON malformado ou corpo que não seja objeto JSON recebe 400 BAD_REQUEST.

## 4. Tipos de conta, instituição e enums

`tipo_conta` é discriminador **do contrato da API**, inferido da especialização, com valores `CPF` e `CNPJ`. Doador e donatário são papéis nas operações, jamais tipos fixos de conta.

| Domínio | Valores exatos | Uso |
|---|---|---|
| tipo_conta (API) | CPF, CNPJ | Cadastro e ramo do perfil. |
| status_conta (modelo físico) | ATIVA, EXCLUSAO_SOLICITADA, EXCLUIDA | status somente na resposta; criação começa em ATIVA. |
| tipo_instituicao (modelo físico) | RELIGIOSA, GOVERNAMENTAL, BANCO_DE_ALIMENTOS, EMPRESARIAL, ONG, OUTRAS | Exigido no objeto instituicao. |

`instituicao` é opcional para contas CNPJ e não é aceita para contas CPF.

### Responsável pela organização

Para CNPJ institucional, `instituicao.nome_responsavel` é obrigatório e aceita até 150 caracteres. Não é exigido para CPF nem CNPJ sem instituição.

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

Os endpoints de perfil abaixo exigem Bearer token e não recebem UUID na rota ou no corpo. A API usa somente a identidade validada do token.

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

Para CNPJ sem instituição, `instituicao` é omitida; `instituicao: null` não é aceito no cadastro. `instituicao` em CPF ou valor fora do enum é inválido. O e-mail é derivado do token. POST repetido após criação retorna 409 PROFILE_ALREADY_EXISTS sem sobrescrever dados. A persistência deve garantir exatamente uma especialização e o endereço inicial por identidade, na mesma transação.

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

Corpo com pelo menos um campo editável; `{}` retorna **422 VALIDATION_ERROR**. Somente os seguintes campos são editáveis:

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

Sem corpo. Descarta a identidade autenticada somente quando não existe perfil de aplicação. Contas com perfil retornam `409 PROFILE_ALREADY_EXISTS` e não são apagadas. A operação é serializada com a criação do perfil: se o perfil já tiver sido criado, o descarte é recusado; se a identidade for descartada primeiro, uma criação posterior não é autorizada.

Requer chave administrativa configurada no backend. Sem essa configuração, retorna `503 SERVICE_UNAVAILABLE`.

| HTTP | code | Cenário |
|---|---|---|
| 204 No Content | — | Identidade apagada (ou já inexistente). |
| 401 Unauthorized | UNAUTHENTICATED | Bearer ausente, inválido ou expirado. |
| 409 Conflict | PROFILE_ALREADY_EXISTS | A conta já tem perfil; nada é apagado. |
| 500 Internal Server Error | INTERNAL_ERROR | Falha ao consultar o perfil ou ao chamar o Supabase Auth. |
| 503 Service Unavailable | SERVICE_UNAVAILABLE | Backend sem `SUPABASE_SECRET_KEY` configurada (possível só fora de produção). |

Depois do 204, o access token deixa de ser aceito pela API (o Auth não reconhece mais a identidade), então o mobile encerra a sessão apenas localmente. Se o 204 se perder no caminho, o mobile descobre o descarte na próxima tentativa de retomar o cadastro (o Supabase Auth informa que o usuário não existe) e encerra o cadastro pendente da mesma forma.

### 6.5 DELETE /usuarios/me — exclusão lógica

Esta rota é registrada somente com `ACCOUNT_DELETION_ENABLED=true` e chave administrativa configurada no backend. Com o recurso desativado, o endpoint não existe (`404 NOT_FOUND`). Não confundir com `DELETE /usuarios/me/identidade-pendente` (seção 6.4), que descarta identidades sem perfil após falha de cadastro.

Exige `Authorization: Bearer <access_token>` validado e autenticação recente por senha, identificada no próprio token verificado pelo método `password` em `amr`, com timestamp dos últimos dois minutos. Renovar a sessão não substitui essa confirmação.

A requisição não aceita corpo, query string nem UUID informado pelo cliente. A identidade é obtida exclusivamente do token autenticado.

O backend marca `public.usuario.status` como `EXCLUSAO_SOLICITADA`, solicita a exclusão lógica da identidade no Supabase Auth com `should_soft_delete=true` e conclui no PostgreSQL com `status=EXCLUIDA` e `excluido_em`. O histórico de domínio é preservado.

**Sucesso:** `204 No Content`, sem corpo. Após a confirmação, o mobile deve encerrar a sessão local e bloquear o acesso às telas privadas.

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

Nos endpoints de perfil, POST, GET e PATCH retornam diretamente o perfil canônico, sem envelope. Os dois endpoints DELETE retornam 204 No Content, sem corpo. O formato de sucesso das oportunidades está na seção 10.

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

## 8. Operações de identidade no Supabase Auth

Alterações de senha e e-mail não são aceitas pelo `PATCH /usuarios/me`. O campo `email` retorna `422 VALIDATION_ERROR` quando enviado nesse endpoint.

A troca de e-mail usa `updateUser({ email })` e, com confirmação segura habilitada, `verifyOtp({ email, token, type: 'email_change' })` para os códigos do e-mail atual e do novo. Após a confirmação, `GET /usuarios/me` retorna o e-mail atualizado. Códigos de confirmação não integram os payloads de perfil.

## 9. Exemplos de resposta de perfil

Exemplos de resposta `200` ou `201`, sem envelope adicional.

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

## 10. Oportunidades

Todos os endpoints desta seção exigem `Authorization: Bearer <access_token>`.

### GET /oportunidades

Parâmetros opcionais de consulta:

| Parâmetro | Valores e limites | Padrão |
|---|---|---|
| `tipo` | `pedido`, `oferta`, `campanha`, `instituicao` | Todos |
| `busca` | Texto de até 120 caracteres | Sem busca |
| `categoria` | Nome de categoria, até 100 caracteres | Todas |
| `prioridade` | `URGENTE`, `ALTA`, `MEDIA`, `BAIXA` | Todas |
| `localizacao` | Trecho de bairro/cidade/UF, até 120 caracteres | Todas |
| `ordem` | `recentes`, `titulo`, `prioridade` | `recentes` |
| `pagina` | Inteiro entre 1 e 10000 | 1 |
| `limite` | Inteiro entre 1 e 50 | 20 |

A busca considera título, descrição, localidade e categorias dos itens; para instituições, considera também o tipo institucional. Comparações textuais não diferenciam maiúsculas e minúsculas. O filtro de prioridade considera a maior prioridade dos itens e exclui instituições. Filtros combinados são aplicados antes da paginação.

A ordenação usa ID como desempate. `recentes` ordena por criação decrescente; `titulo`, alfabeticamente; `prioridade`, pela maior prioridade, seguida de criação e ID. `ordem=proximidade` e `distancia_maxima` não são aceitos e retornam `422 VALIDATION_ERROR`.

Resposta `200`:

```json
{
  "dados": [],
  "pagina": 1,
  "limite": 20,
  "proxima_pagina": null
}
```

`dados` contém objetos de oportunidade. Lista vazia não é erro; `proxima_pagina: null` indica o fim dos resultados.

### GET /oportunidades/:tipo/:id

`tipo` aceita os mesmos valores da listagem. `id` é UUID da publicação ou do usuário institucional. Retorna `200` com um objeto de oportunidade; recurso inexistente, inativo ou incompatível com o tipo retorna `404 NOT_FOUND`.

### Objeto de oportunidade

```ts
interface Oportunidade {
  id: string;
  tipo: 'pedido' | 'oferta' | 'campanha' | 'instituicao';
  titulo: string;
  descricao: string;
  categoria: string;
  local: string; // bairro/cidade/UF
  status: string;
  quantidade: number; // Número de tipos de itens; zero para instituições.
  prioridade?: string;
  instituicao_id?: string;
  criado_em: string; // ISO 8601 com fuso
  itens: Array<{
    id: string;
    nome: string;
    quantidade: number;
    unidade: string;
    categoria: string;
    prioridade?: string;
  }>;
  autor_publico?: string;
  campanha?: {
    inicio: string; // YYYY-MM-DD
    fim: string; // YYYY-MM-DD
    forma_entrega: string;
  };
}
```

`autor_publico` e `campanha` são preenchidos somente no detalhe de publicações. `autor_publico` contém o nome fantasia institucional ou o rótulo `Pessoa participante` para conta pessoal. `campanha` aparece somente para campanhas e contém o período e a forma de entrega persistidos. Campos opcionais sem valor são omitidos. `itens` é sempre um array, inclusive quando vazio.

### Visibilidade e privacidade

- Publicações são retornadas somente com situação `ATIVA` e conta autora `ATIVA`.
- Instituições são retornadas somente com conta `ATIVA`; o título usa nome fantasia, a categoria usa tipo institucional e a descrição é vazia.
- A localidade pública contém somente bairro, cidade e UF. CPF, CNPJ, responsável, e-mail, telefone, CEP, logradouro, número e complemento não são retornados.
- A API não retorna distância calculada nem dados de avaliações neste objeto.

### Erros

| HTTP | `error.code` | Condição |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Token ausente, inválido ou expirado. |
| 404 | `NOT_FOUND` | Detalhe inexistente, inativo ou tipo divergente. |
| 422 | `VALIDATION_ERROR` | Tipo, UUID, filtros ou paginação inválidos. |
| 500 | `INTERNAL_ERROR` | Falha inesperada de consulta. |

Os erros seguem o envelope da seção 7.
