# Contratos da API REST — BASE-T04

## 1. Escopo e fontes

Este documento descreve os formatos usados pelo mobile e pela API Go para criar, consultar e editar o **próprio perfil** (RF-01 a RF-03). `POST /usuarios/perfil`, `GET /usuarios/me`, `PATCH /usuarios/me` e `DELETE /usuarios/me/identidade-pendente` estão implementados. `DELETE /usuarios/me` implementa a exclusão lógica de conta, mas só é registrado com `ACCOUNT_DELETION_ENABLED=true`. O cadastro e a tela de perfil usam essas rotas; `GET /health` continua disponível para diagnóstico. Os tipos estão em `src/mobile/mobile/src/types/api.ts`; mocks existentes servem apenas como exemplos e testes, não como fonte de dados da tela de perfil.

Fontes: [especificação do projeto](02-Especificação%20do%20Projeto.md) (RF-01 a RF-03; RNF-05, RNF-08 a RNF-11) e [arquitetura da solução](05-Arquitetura%20da%20Solução.md), especialmente o fluxo de autenticação e a seção **Modelo Físico do Banco de Dados**. Os GET /usuarios e GET /usuarios/{id} da arquitetura são exemplos conceituais, não rotas implementadas. Para operações sobre a própria conta, este contrato adota /usuarios/me.

A metodologia e a arquitetura atribuem a API e as regras de negócio ao Go, com autenticação no Supabase Auth e persistência no PostgreSQL do Supabase. A senha pertence exclusivamente ao Supabase Auth: **nenhuma senha ou hash integra o perfil público**.

## 2. Autenticação e fluxo de cadastro

1. O mobile cria a identidade, confirma o e-mail por OTP, faz login e gerencia a sessão pelo **Supabase Auth**. A aplicação restaura a sessão, protege rotas autenticadas e oferece logout. A alteração de e-mail também é feita pelo Auth, com confirmação por código no e-mail atual e no novo (seção 8). A recuperação de senha (#267) solicita código por e-mail com `resetPasswordForEmail`, verifica o OTP com `verifyOtp` do tipo `recovery` e redefine a senha com `updateUser` em uma sessão de recuperação isolada. A alteração de senha autenticada (#86) também usa o Auth, incluindo a confirmação da senha atual e reautenticação quando exigida. Não há endpoint Go nem persistência de senhas ou códigos nas tabelas públicas. O template de recuperação deve conter `{{ .Token }}`; a configuração versionada do Auth prevê seis dígitos, validade de 3.600 segundos e intervalo de reenvio de 60 segundos. Este contrato não reproduz a resposta interna do SDK.
2. Quando possuir sessão com access_token válido, o mobile chama a API Go por HTTPS com Authorization: Bearer <access_token>.
3. A API valida o token e extrai o UUID de auth.users.id e o e-mail autenticado. Esse UUID é usuario.id e a chave das especializações. A API **não aceita usuario_id, id ou email do cliente** para criar, consultar ou editar o próprio perfil.
4. A API cria usuario, exatamente uma especialização (usuario_cpf ou usuario_cnpj), instituicao quando aplicável e o endereco inicial na mesma transação. Se qualquer etapa falhar, nenhum dado de domínio dessa criação permanece parcialmente persistido. Senha, confirmação, recuperação e emissão de tokens continuam no Auth.

Quando a validação do token não puder ser concluída por timeout, falha de comunicação, limite de requisições ou indisponibilidade temporária do Supabase Auth, a API retorna HTTP 503 com o código `SERVICE_UNAVAILABLE`. A operação protegida não é executada e a falha não significa que o token seja inválido. O usuário pode tentar novamente quando o serviço estiver disponível. Não devem ser realizadas novas tentativas automáticas indiscriminadas de operações que modificam dados.

Se a confirmação de e-mail ainda não disponibilizar sessão, o mobile espera a confirmação/login antes de chamar POST /usuarios/perfil. Token ausente, inválido ou expirado resulta em 401; o mobile obtém sessão válida pelo fluxo Auth antes de repetir a requisição. **Não há POST /auth/login nem POST /auth/register na API Go.** O contrato com a API depende apenas da disponibilidade do access_token e seu envio como Bearer.

Quando a validação do token não puder ser concluída por timeout, falha de comunicação, limite de requisições ou indisponibilidade temporária do Supabase Auth, a API retorna HTTP 503 com o código `SERVICE_UNAVAILABLE`. A operação protegida não é executada e a falha não significa que o token seja inválido. O usuário pode tentar novamente quando o serviço estiver disponível. Não devem ser realizadas novas tentativas automáticas indiscriminadas de operações que modificam dados.

### Retomada após interrupção

Se a identidade for criada no Supabase Auth, mas o POST de perfil falhar ou for interrompido, o mobile, ao recuperar uma sessão válida, consulta **GET /usuarios/me**. `200` indica perfil concluído; `404 PROFILE_NOT_FOUND` indica que a identidade Auth existe, mas o perfil da aplicação ainda precisa ser criado. Nesse caso, o mobile pode reenviar os dados pendentes a POST /usuarios/perfil **sem criar uma segunda identidade Auth**. Se o servidor concluiu o POST mas a resposta se perdeu, GET /usuarios/me confirma o resultado antes de novas tentativas. `409 PROFILE_ALREADY_EXISTS` no POST exige consultar GET /usuarios/me: `200` confirma o cadastro existente; não se deve repetir o POST indefinidamente. Outros `409` exigem correção do conflito. Em `409 DOCUMENT_ALREADY_EXISTS`, o CPF/CNPJ pertence a outra conta: o mobile chama **DELETE /usuarios/me/identidade-pendente** para apagar a identidade Auth recém-criada (que não tem perfil), descarta o rascunho, encerra a sessão local e orienta a pessoa a refazer o cadastro (seção 6.4).

Na criação de uma identidade nova (#249), antes de `signUp`, o mobile chama **POST /cadastro/validar-documento**, sem autenticação, com `{ "tipo": "CPF" | "CNPJ", "documento": "valor normalizado" }`. O backend normaliza a máscara e valida formato e dígitos verificadores, consultando apenas a existência nas tabelas de perfil. Não recebe e-mail, senha ou token e não retorna dados do titular.

Respostas: **204** permite prosseguir; **409 DOCUMENT_ALREADY_EXISTS** informa que o CPF/CNPJ está sendo utilizado por outra conta e orienta entrar ou recuperar a senha; **422 VALIDATION_ERROR** indica documento inválido; **429 RATE_LIMITED**, com `Retry-After`, limita tentativas; **503 SERVICE_UNAVAILABLE** indica falha/timeout da consulta. JSON inválido, campos extras ou corpo acima de 1 KiB são recusados com **400 BAD_REQUEST**. O mobile só prossegue com 204; falha de conexão, timeout de 15 segundos ou resposta inesperada interrompem a tentativa sem chamar Auth. O backend limita a consulta a 3 segundos e envia `Cache-Control: no-store`.

A rota limita a 10 tentativas por 5 minutos por IP da conexão, em memória por processo, inclusive entradas inválidas. Não confia em `X-Forwarded-For`. Atrás de proxy, o endereço considerado é o do proxy; configurar limite por cliente no gateway confiável antes de exposição pública, compartilhado entre réplicas. A resposta permite inferir conflito do documento, mas nunca revela titular ou e-mail: o limite reduz enumeração, não a elimina. Não registrar corpos de requisição/documentos em logs.

A consulta não reserva o documento e não impede uma chamada direta ao Supabase Auth. A unicidade transacional na gravação e o descarte da #214 continuam obrigatórios em concorrência. A retomada da #229 ocorre antes da consulta: uma identidade já criada não deve ser bloqueada na tentativa de recuperação. Não há migration nova nem hook de Auth nesta solução. Implantar primeiro a API com a rota e depois atualizar o app; se a rota não estiver disponível, o novo app bloqueia novos cadastros em vez de avançar silenciosamente. Não habilitar o hook da implementação anterior.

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

| Domínio                          | Valores exatos                                                         | Uso                                                  |
| -------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------- |
| tipo_conta (API)                 | CPF, CNPJ                                                              | Cadastro e ramo do perfil.                           |
| status_conta (modelo físico)     | ATIVA, EXCLUSAO_SOLICITADA, EXCLUIDA                                   | status somente na resposta; criação começa em ATIVA. |
| tipo_instituicao (modelo físico) | RELIGIOSA, GOVERNAMENTAL, BANCO_DE_ALIMENTOS, EMPRESARIAL, ONG, OUTRAS | Exigido no objeto instituicao.                       |

O modelo físico também define condicao_item (NOVO, SEMINOVO, USADO_BOM_ESTADO), status_publicacao (ATIVA, PAUSADA, CONCLUIDA, CANCELADA, EXPIRADA), status_doacao (EM_NEGOCIACAO, AGUARDANDO_ENTREGA, AGUARDANDO_CONFIRMACAO, CONCLUIDA, CANCELADA), prioridade (BAIXA, MEDIA, ALTA, URGENTE) e status_denuncia (PENDENTE, EM_ANALISE, RESOLVIDA, REJEITADA). São referência ao modelo, sem ampliar os endpoints desta task.

`instituicao` é especialização opcional de usuario_cnpj (cardinalidade 1:0..1) no modelo físico. CNPJ sem instituicao representa uma pessoa jurídica geral **fora das três opções atuais da interface**; o modelo não autoriza concluir que todo CNPJ possível é institucional. As opções de organização atuais sempre enviam instituicao. CPF não aceita instituicao.

| Opção da interface (`tipo`) | `instituicao.tipo_instituicao` |
| --------------------------- | ------------------------------ |
| `empresa`                   | `EMPRESARIAL`                  |
| `ong`                       | `ONG`                          |
| `instituicao-religiosa`     | `RELIGIOSA`                    |

Esses identificadores constam em `utils/organizacao.ts` e na tela de seleção de conta. **Empresa comum** é, portanto, CNPJ institucional `EMPRESARIAL`; ONG e instituição religiosa seguem as outras duas classificações. `CriarPerfilOrganizacaoRequest` limita a interface a esses três valores; `TipoInstituicao` e `CriarPerfilCnpjInstitucionalRequest` preservam todos os valores do contrato geral da API para outros fluxos.

### Responsável pela organização

No cadastro institucional (empresa, ONG ou instituição religiosa), o nome completo do responsável é obrigatório, com até **150 caracteres**, e é persistido em `public.instituicao.nome_responsavel` (`VARCHAR(150) NOT NULL`). A tela `CadastroOrganizacaoScreen.tsx` já coleta esse dado no campo `responsavel`; o cadastro integrado o envia como `instituicao.nome_responsavel`. O campo não é exigido para pessoa física nem para CNPJ geral sem especialização institucional. Não criar uma nova coluna ou tabela para o responsável.

## 5. Perfil canônico

POST, GET e PATCH retornam, quando aplicável, **o mesmo objeto de perfil**, sem envelope data. Todos os campos abaixo aparecem.

| Campo                    | Tipo e regra                                                                                                                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id                       | UUID de auth.users.id / usuario.id.                                                                                                                                                                                          |
| email                    | String da identidade autenticada, refletida em usuario.email; nunca vem do payload da API Go.                                                                                                                                |
| telefone                 | String ou null.                                                                                                                                                                                                              |
| status                   | status_conta.                                                                                                                                                                                                                |
| criado_em, atualizado_em | Data/hora ISO 8601 com fuso.                                                                                                                                                                                                 |
| excluido_em              | Data/hora ISO 8601 com fuso ou null.                                                                                                                                                                                         |
| endereco                 | Objeto do endereço **principal** com cep, logradouro, numero, bairro, cidade, estado e complemento opcional; não inclui coordenadas. Logo após o cadastro, é o endereço inicial.                                             |
| enderecos                | Lista de todos os endereços do usuário, cada um com `id`, os campos de `endereco` e `principal` (boolean). O principal vem primeiro; os demais na ordem de criação. Mesmo formato de GET /usuarios/me/enderecos (seção 6.6). |
| tipo_conta               | CPF ou CNPJ.                                                                                                                                                                                                                 |
| dados_cpf                | Objeto { nome_completo: string, cpf: string } para CPF; senão null.                                                                                                                                                          |
| dados_cnpj               | Objeto { razao_social: string, nome_fantasia: string, cnpj: string } para CNPJ; senão null.                                                                                                                                  |
| instituicao              | Objeto { tipo_instituicao: tipo_instituicao, nome_responsavel: string (até 150 caracteres) } se houver linha institucional; senão null.                                                                                      |

CPF exige dados_cpf e dados_cnpj: null, instituicao: null. CNPJ exige dados_cnpj e dados_cpf: null; instituicao pode ser objeto ou null. Respostas nunca contêm senha, hash ou token. O access token é dado da sessão Auth, não do perfil.

## 6. Endpoints

Todos exigem Bearer token. A API usa somente a identidade validada do token para saber de quem são os dados; nenhuma rota recebe UUID de usuário na rota ou no corpo. As rotas de endereço (seção 6.6) recebem na rota apenas o `id` do **endereço**, e só encontram endereços do próprio usuário.

| Método e rota                             | Responsabilidade                                                                                                                | Sucesso                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| POST /usuarios/perfil                     | Criar usuario, especialização, instituicao quando aplicável e endereço inicial de forma atômica.                                | 201 Created + perfil canônico.                                  |
| GET /usuarios/me                          | Consultar perfil da identidade autenticada.                                                                                     | 200 OK + perfil canônico.                                       |
| PATCH /usuarios/me                        | Editar campos permitidos do perfil existente.                                                                                   | 200 OK + perfil canônico atualizado.                            |
| DELETE /usuarios/me/identidade-pendente   | Apagar a identidade Supabase Auth da própria conta quando ela ainda não tem perfil (cadastro cancelado por CPF/CNPJ já em uso). | 204 No Content, sem corpo.                                      |
| DELETE /usuarios/me                       | Excluir logicamente a própria conta após reautenticação por senha (recurso opcional).                                           | 204 No Content, sem corpo.                                      |
| GET /usuarios/me/enderecos                | Listar os endereços do usuário, principal primeiro.                                                                             | 200 OK + `{ "enderecos": [...] }`.                              |
| POST /usuarios/me/enderecos               | Adicionar um endereço.                                                                                                          | 201 Created + endereço criado.                                  |
| PATCH /usuarios/me/enderecos/{id}         | Editar campos de um endereço do próprio usuário.                                                                                | 200 OK + endereço atualizado.                                   |
| PUT /usuarios/me/enderecos/{id}/principal | Tornar o endereço o principal do usuário.                                                                                       | 200 OK + endereço.                                              |
| GET /categorias                           | Listar as categorias fixas para criar publicações.                                                                              | 200 OK + `{ "categorias": [...] }`.                             |
| POST /publicacoes                         | Criar necessidade, oferta ou campanha com seus itens (seção 6.7).                                                               | 201 Created + publicação; 200 OK se o mesmo `id` for reenviado. |
| GET /conversas                            | Listar as conversas do usuário (seção 6.8).                                                                                     | 200 OK + `{ "conversas": [...] }`.                              |
| GET /conversas/{id}                       | Uma conversa do usuário.                                                                                                        | 200 OK + conversa.                                              |
| POST /conversas                           | Abrir (ou reabrir) a conversa sobre uma publicação.                                                                             | 201 Created ou 200 OK + conversa.                               |
| GET /conversas/{id}/mensagens             | Histórico da conversa.                                                                                                          | 200 OK + `{ "mensagens": [...] }`.                              |
| POST /conversas/{id}/mensagens            | Enviar mensagem.                                                                                                                | 201 Created ou 200 OK (reenvio) + mensagem.                     |
| POST /conversas/{id}/leitura              | Marcar como lidas as mensagens da outra pessoa.                                                                                 | 204 No Content, sem corpo.                                      |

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
  "instituicao": {
    "tipo_instituicao": "EMPRESARIAL",
    "nome_responsavel": "Mariana Alves"
  },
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
  "instituicao": {
    "tipo_instituicao": "ONG",
    "nome_responsavel": "Joana Ferreira"
  },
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

| Conta existente    | Campos aceitos                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| CPF                | telefone (string ou null), nome_completo (string).                                                       |
| CNPJ geral         | telefone (string ou null), razao_social (string), nome_fantasia (string).                                |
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

| HTTP                      | code                   | Cenário                                                                       |
| ------------------------- | ---------------------- | ----------------------------------------------------------------------------- |
| 204 No Content            | —                      | Identidade apagada (ou já inexistente).                                       |
| 401 Unauthorized          | UNAUTHENTICATED        | Bearer ausente, inválido ou expirado.                                         |
| 409 Conflict              | PROFILE_ALREADY_EXISTS | A conta já tem perfil; nada é apagado.                                        |
| 500 Internal Server Error | INTERNAL_ERROR         | Falha ao consultar o perfil ou ao chamar o Supabase Auth.                     |
| 503 Service Unavailable   | SERVICE_UNAVAILABLE    | Backend sem `SUPABASE_SECRET_KEY` configurada (possível só fora de produção). |

Depois do 204, o access token deixa de ser aceito pela API (o Auth não reconhece mais a identidade), então o mobile encerra a sessão apenas localmente. Se o 204 se perder no caminho, o mobile descobre o descarte na próxima tentativa de retomar o cadastro (o Supabase Auth informa que o usuário não existe) e encerra o cadastro pendente da mesma forma.

Limitação conhecida: se o DELETE falhar (rede ou backend sem a chave fora de produção), a identidade sem perfil continua no Auth, como antes desta rota; o mobile mostra o conflito de documento e a pessoa pode corrigir os dados.

### 6.5 DELETE /usuarios/me — exclusão lógica (#88)

Esta rota é registrada somente com `ACCOUNT_DELETION_ENABLED=true` e chave administrativa configurada no backend. Com o recurso desativado, o endpoint não existe (`404 NOT_FOUND`). Não confundir com `DELETE /usuarios/me/identidade-pendente` (seção 6.4), que descarta identidades sem perfil após falha de cadastro.

Exige `Authorization: Bearer <access_token>` validado e autenticação recente por senha, identificada no próprio token verificado pelo método `password` em `amr`, com timestamp dos últimos dois minutos. Renovar a sessão não substitui essa confirmação.

A requisição não aceita corpo, query string nem UUID informado pelo cliente. A identidade é obtida exclusivamente do token autenticado.

O backend marca `public.usuario.status` como `EXCLUSAO_SOLICITADA`, solicita a exclusão lógica da identidade no Supabase Auth com `should_soft_delete=true` e conclui no PostgreSQL com `status=EXCLUIDA` e `excluido_em`. O histórico de domínio é preservado.

Se a operação no Auth terminar, mas a atualização no PostgreSQL falhar, o comando administrativo de retomada pode concluir uma exclusão pendente. O HTTP 404 do Auth só é tolerado na retomada de uma solicitação anteriormente pendente, nunca na primeira tentativa.

**Sucesso:** `204 No Content`, sem corpo. Após a confirmação, o mobile deve encerrar a sessão local e bloquear o acesso às telas privadas. A exclusão permanece desativada por padrão até a validação em ambiente de testes.

| HTTP                      | code                 | Cenário                                    |
| ------------------------- | -------------------- | ------------------------------------------ |
| 204 No Content            | —                    | Exclusão lógica concluída.                 |
| 400 Bad Request           | BAD_REQUEST          | Corpo enviado.                             |
| 401 Unauthorized          | UNAUTHENTICATED      | Sessão ausente, inválida ou expirada.      |
| 403 Forbidden             | RECENT_AUTH_REQUIRED | Senha não confirmada recentemente.         |
| 403 Forbidden             | FORBIDDEN            | Conta já excluída.                         |
| 404 Not Found             | PROFILE_NOT_FOUND    | Perfil inexistente.                        |
| 404 Not Found             | NOT_FOUND            | Recurso desabilitado ou rota inexistente.  |
| 422 Unprocessable Entity  | VALIDATION_ERROR     | Query string não permitida.                |
| 500 Internal Server Error | INTERNAL_ERROR       | Falha interna do servidor.                 |
| 503 Service Unavailable   | SERVICE_UNAVAILABLE  | Supabase Auth administrativo indisponível. |

### 6.6 Endereços do usuário (#227)

O usuário pode ter vários endereços, e exatamente um deles é o **principal** (coluna `endereco.principal`, com índice único parcial que impede dois principais por usuário). O endereço criado no cadastro (6.1) já nasce principal. Endereços novos entram como não principais; o principal só muda por PUT /usuarios/me/enderecos/{id}/principal. O campo `endereco` do perfil (seção 5) é sempre o principal.

Representação de um endereço:

```json
{
  "id": "7f1d2c3b-4a5e-4f60-8b71-92a3b4c5d6e7",
  "cep": "30140071",
  "logradouro": "Rua dos Timbiras",
  "numero": "120",
  "complemento": "Apto 301",
  "bairro": "Funcionários",
  "cidade": "Belo Horizonte",
  "estado": "MG",
  "principal": false
}
```

`complemento` é omitido quando não existe. Coordenadas não são aceitas nem retornadas. Endereços antigos podem ter apenas bairro, cidade e estado; nesse caso `cep`, `logradouro` e `numero` vêm como string vazia.

Regras dos campos (as mesmas do endereço do cadastro, seção 3): `cep` com 8 dígitos sem máscara; `logradouro` até 200 caracteres; `numero` até 20; `bairro` e `cidade` até 100; `estado` com a sigla de uma UF (letras minúsculas são aceitas e gravadas em maiúsculas); `complemento` opcional até 100. Espaços nas pontas são removidos. Campos fora desta lista (inclusive `id`, `usuario_id` e `principal`) retornam 422 com `fields` apontando o campo.

**GET /usuarios/me/enderecos** — sem corpo e sem query. 200 com `{ "enderecos": [ ... ] }`, principal primeiro e os demais na ordem de criação.

**POST /usuarios/me/enderecos** — corpo com `cep`, `logradouro`, `numero`, `bairro`, `cidade` e `estado` obrigatórios e `complemento` opcional (omitido ou vazio = sem complemento; `null` não é aceito, como no cadastro). 201 com o endereço criado (`principal: false`). Cada usuário pode ter no máximo 10 endereços.

**PATCH /usuarios/me/enderecos/{id}** — corpo com ao menos um dos campos acima; campo ausente não muda. `complemento: null` ou vazio remove o complemento. O resultado é validado completo, então um endereço antigo sem rua ou número só pode ser editado se ficar completo. Se CEP, rua, número, bairro, cidade ou UF mudarem, latitude e longitude antigas são apagadas. 200 com o endereço atualizado.

**PUT /usuarios/me/enderecos/{id}/principal** — sem corpo. Desmarca o principal anterior e marca este na mesma transação. Repetir a chamada não muda nada. 200 com o endereço (`principal: true`).

As escritas travam a linha do usuário até o fim da transação, então duas alterações de endereço da mesma conta não rodam ao mesmo tempo (limite e troca de principal ficam consistentes).

Autorização: o `{id}` só encontra endereços do usuário do token. Endereço de outra pessoa, inexistente ou `id` que não é UUID retornam o mesmo 404 ADDRESS_NOT_FOUND, sem revelar se o endereço existe. Para usar um endereço numa publicação (#222), o backend deve conferir que ele pertence ao usuário antes de gravar `publicacao.endereco_id`; o pacote `enderecos` oferece `PertenceAoUsuario` para isso.

| HTTP                      | code                  | Cenário                                                                                                                 |
| ------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 200 / 201                 | —                     | Sucesso, conforme a rota.                                                                                               |
| 400 Bad Request           | BAD_REQUEST           | JSON malformado, corpo que não é objeto, Content-Type diferente de JSON ou corpo acima de 16 KB (POST/PATCH).           |
| 401 Unauthorized          | UNAUTHENTICATED       | Bearer ausente, inválido ou expirado.                                                                                   |
| 403 Forbidden             | FORBIDDEN             | Conta que não está ATIVA (EXCLUSAO_SOLICITADA ou EXCLUIDA): endereços só podem ser lidos e alterados por contas ativas. |
| 404 Not Found             | PROFILE_NOT_FOUND     | Identidade ainda sem perfil de aplicação.                                                                               |
| 404 Not Found             | ADDRESS_NOT_FOUND     | Endereço inexistente, de outro usuário ou `id` inválido.                                                                |
| 409 Conflict              | ADDRESS_LIMIT_REACHED | POST com o usuário já tendo 10 endereços.                                                                               |
| 422 Unprocessable Entity  | VALIDATION_ERROR      | Query string presente, campo inválido, ausente, inesperado ou PATCH vazio.                                              |
| 500 Internal Server Error | INTERNAL_ERROR        | Falha inesperada.                                                                                                       |

Exemplo 422:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "fields": {
      "cep": "CEP deve conter 8 dígitos.",
      "estado": "Informe a sigla de uma UF."
    }
  }
}
```

### 6.7 Criação de publicações e categorias (#222)

Necessidades (RF-04), ofertas (RF-05) e campanhas (RF-06) são criadas por uma única rota, `POST /publicacoes`, com o campo `tipo`. A consulta pública dessas publicações fica em `GET /oportunidades` (#221); esta seção trata só da criação e do catálogo de categorias.

**Categorias são fixas** e ficam na tabela `categoria`, preenchida pela migration `20261122170000_catalogo_categorias.sql` com ids fixos: Alimentos, Roupas, Higiene, Educação, Brinquedos, Móveis e Outros. **Itens são livres**: a pessoa digita o nome do item na publicação. O backend reaproveita o item da mesma categoria com o mesmo nome (sem diferenciar maiúsculas e espaços repetidos) ou cria um novo; o índice único `uq_item_categoria_nome` garante um item por nome dentro da categoria, mesmo com publicações simultâneas.

**GET /categorias** — sem corpo e sem query. 200 com `{ "categorias": [ { "id": "...", "nome": "Alimentos" }, ... ] }`, em ordem alfabética e com "Outros" por último.

**POST /publicacoes** — corpo JSON (até 16 KB). Campos comuns aos três tipos:

| Campo         | Regra                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`          | Obrigatório. UUID gerado pelo app antes do primeiro envio e reutilizado nas novas tentativas (veja "Repetição sem duplicar").                                                        |
| `tipo`        | Obrigatório. `NECESSIDADE`, `OFERTA` ou `CAMPANHA` (minúsculas são aceitas).                                                                                                         |
| `titulo`      | Obrigatório, de 5 a 150 caracteres. Espaços repetidos viram um só.                                                                                                                   |
| `descricao`   | Obrigatória, de 10 a 1000 caracteres.                                                                                                                                                |
| `endereco_id` | Opcional (omitido ou `null` = sem localização; a publicação não aparece no mapa). Se informado, precisa ser um endereço do próprio usuário (seção 6.6); senão, 422 em `endereco_id`. |
| `itens`       | Obrigatório, de 1 a 20 itens.                                                                                                                                                        |

Cada item: `categoria_id` (uma das categorias fixas), `nome` (2 a 150 caracteres), `quantidade` (inteiro de 1 a 9999), `unidade` (texto livre de até 50 caracteres, como `kg`, `un.` ou `pacote`), `tamanho` (opcional, até 50) e:

- `prioridade`: `BAIXA`, `MEDIA`, `ALTA` ou `URGENTE`. **Obrigatória** em `NECESSIDADE` (a "Urgência" da tela), opcional em `CAMPANHA` e recusada em `OFERTA`.
- `condicao`: `NOVO`, `SEMINOVO` ou `USADO_BOM_ESTADO`. Opcional e só aceita em `OFERTA`.

O mesmo item (categoria e nome) não pode aparecer duas vezes na publicação.

Campos de cada tipo (os de outro tipo são recusados com 422):

| Tipo          | Campos                                                                                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NECESSIDADE` | `recorrente` (boolean, opcional, padrão `false`).                                                                                                                                         |
| `OFERTA`      | `validade` (opcional, `AAAA-MM-DD`, hoje ou depois; a oferta vale até o fim desse dia no horário de Brasília).                                                                            |
| `CAMPANHA`    | `inicio` e `fim` (obrigatórios, `AAAA-MM-DD`; `fim` igual ou depois de `inicio`, hoje ou depois, e no máximo 366 dias após o início) e `forma_entrega` (obrigatória, até 150 caracteres). |

Qualquer conta **ATIVA** pode criar os três tipos (a especificação não restringe tipos de publicação por tipo de conta). Tudo é gravado numa única transação: `publicacao`, a especialização (`necessidade`, `oferta` ou `campanha`), os itens novos e `item_publicacao`. Se algo falha, nada fica gravado. A publicação nasce com `status` `ATIVA`.

Exemplo de necessidade:

```json
{
  "id": "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed",
  "tipo": "NECESSIDADE",
  "titulo": "Cesta básica para família",
  "descricao": "Precisamos de alimentos para o mês.",
  "endereco_id": null,
  "recorrente": true,
  "itens": [
    {
      "categoria_id": "c0a7e0a1-0000-4000-8000-000000000001",
      "nome": "Arroz",
      "quantidade": 10,
      "unidade": "kg",
      "prioridade": "ALTA"
    }
  ]
}
```

Resposta (201 Created, ou 200 OK na repetição):

```json
{
  "id": "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed",
  "tipo": "NECESSIDADE",
  "titulo": "Cesta básica para família",
  "descricao": "Precisamos de alimentos para o mês.",
  "endereco_id": null,
  "status": "ATIVA",
  "criado_em": "2026-11-22T20:00:00Z",
  "recorrente": true,
  "itens": [
    {
      "id": "…",
      "item_id": "…",
      "categoria_id": "c0a7e0a1-0000-4000-8000-000000000001",
      "categoria": "Alimentos",
      "nome": "Arroz",
      "quantidade": 10,
      "unidade": "kg",
      "prioridade": "ALTA"
    }
  ]
}
```

Na resposta, `recorrente` só aparece em necessidades; `validade` (data e hora) em ofertas com validade; `inicio`, `fim` e `forma_entrega` em campanhas. `prioridade`, `condicao` e `tamanho` de cada item são omitidos quando vazios.

**Repetição sem duplicar:** se a resposta se perder e o app enviar de novo o mesmo `id`, a API não grava nada e devolve **200 OK** com a publicação já criada. O conteúdo do segundo envio é ignorado. Se o `id` já pertence a uma publicação de outra pessoa, a resposta é 409 `PUBLICATION_ID_CONFLICT` e o app deve gerar um novo `id`. Isso vale também depois que a validade ou o fim da campanha passou: se o único problema do corpo é a data no passado e o `id` é de uma publicação do mesmo usuário, a API devolve 200 com a publicação gravada (a regra de data vale só para publicação nova).

| HTTP                     | code                    | Cenário                                                                                                                                                                                                                      |
| ------------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 201 Created              | —                       | Publicação criada.                                                                                                                                                                                                           |
| 200 OK                   | —                       | Mesmo `id` enviado de novo pelo mesmo usuário; devolve a publicação existente.                                                                                                                                               |
| 400 Bad Request          | BAD_REQUEST             | JSON malformado, corpo que não é objeto, Content-Type diferente de JSON ou corpo acima de 16 KB.                                                                                                                             |
| 401 Unauthorized         | UNAUTHENTICATED         | Bearer ausente, inválido ou expirado.                                                                                                                                                                                        |
| 403 Forbidden            | FORBIDDEN               | Conta que não está ATIVA (EXCLUSAO_SOLICITADA ou EXCLUIDA).                                                                                                                                                                  |
| 404 Not Found            | PROFILE_NOT_FOUND       | Identidade ainda sem perfil de aplicação.                                                                                                                                                                                    |
| 409 Conflict             | PUBLICATION_ID_CONFLICT | `id` já usado por outra pessoa.                                                                                                                                                                                              |
| 422 Unprocessable Entity | VALIDATION_ERROR        | Query string presente, campo ausente, inválido, inesperado ou de outro tipo, item repetido, categoria inexistente ou endereço que não é do usuário. `fields` usa nomes como `titulo`, `endereco_id` e `itens[0].quantidade`. |

### Consulta privada de publicações (#223 — entrega parcial)

**GET /usuarios/me/publicacoes** — exige Bearer de conta ATIVA. Sem parâmetros de consulta. Retorna 200 com `{"publicacoes":[]}` quando não há registros, ou uma lista de objetos com `id`, `tipo`, `titulo`, `status`, `criado_em` e `atualizado_em`, ordenada por criação decrescente e ID decrescente.

A identidade vem exclusivamente do token. A consulta inclui ATIVA, PAUSADA, CONCLUIDA, CANCELADA e EXPIRADA, com situação efetiva conforme #284, sem mudar estado. Inclui categoria, quantidade de tipos de itens, local (bairro/cidade), total_interessados, doacoes_vinculadas e doacoes_em_andamento. Responde 401 para sessão inválida, 403 para conta inativa, 404 PROFILE_NOT_FOUND para perfil ausente e 422 para query string. **GET /usuarios/me/publicacoes/{id}** retorna a representação completa da seção 6.7, inclusive itens e campos específicos, para qualquer situação própria. Inclui local, atualizado_em, motivo_cancelamento, doacoes_vinculadas, doacoes_em_andamento, interessados (conversa_id, nome, criada_em) e arrecadacao (item_publicacao_id, arrecadado; soma apenas itens de doações concluídas da mesma campanha). Conversas não são doações; somente os participantes da publicação própria são consultados, sem expor mensagens.

**PUT /usuarios/me/publicacoes/{id}** recebe todos os campos editáveis da criação (sem `id`), inclusive itens e tipo imutável. Só permite publicação ATIVA sem doações vinculadas; valida endereço próprio, categorias, datas e campos da seção 6.7. A atualização é transacional. Validade de oferta omitida é preservada. Campanhas vencidas não podem ser prorrogadas, inclusive durante o intervalo do atualizador #284; o prazo anterior e o novo são revalidados sob lock antes do commit.

**POST /usuarios/me/publicacoes/{id}/cancelamento** aceita corpo opcional `{ "motivo": "Mudança de planejamento" }` ou motivo null, dentre os motivos do modal. Só permite ATIVA sem doações em negociação, aguardando entrega ou confirmação. Retorna a publicação CANCELADA, preservando registros e doações. Repetição retorna 200 sem nova alteração. A confirmação ocorre na interface; motivo opcional é persistido em publicacao.motivo_cancelamento; uma repetição não substitui o motivo original.

As três rotas retornam 200 com a publicação, 404 PUBLICATION_NOT_FOUND para ID inválido, ausente ou alheio; 409 PUBLICATION_STATUS_CONFLICT para situação incompatível; 409 PUBLICATION_DONATION_CONFLICT para doações impeditivas. Demais erros seguem a seção 6.7. O detalhe privado inclui o log de eventos descrito abaixo. O registro da situação derivada está integrado às operações reais de doação da #299.

#### Histórico privado (#223)

`GET /usuarios/me/publicacoes/{id}` acrescenta `historico` (array, nunca null em resposta bem-sucedida) e `historico_parcial` (boolean). Os campos anteriores, inclusive `status`, flags de doação e `atualizado_em`, mantêm seu significado. Falha na consulta do log retorna o envelope de erro existente, sem converter falha em histórico vazio. Não há nova rota pública.

Cada evento tem `id` textual estável, `tipo` (`CRIACAO`, `STATUS`, `SITUACAO` ou `CRIACAO_LEGADA`), `status_anterior`/`status_novo` (enum persistido ou null), `situacao_anterior`/`situacao_nova` (situação apresentada ou null), `registrado_em` (ISO 8601 com fuso) e `motivo` (texto ou null). A sequência é crescente pelo **ID numérico no banco**, mesmo quando o JSON o representa como texto; preservar a ordem do array e usar ID como chave. Rótulos podem se repetir em transições legítimas ao longo do tempo.

Situações usam os códigos persistidos, mais `EM_ANDAMENTO`, exclusivamente como valor derivado para ofertas e pedidos ATIVA com doação em negociação, aguardando entrega ou confirmação. Esse valor **não é um novo enum nem status de publicação**. Campanhas nunca assumem andamento. Rótulos: oferta Disponível/Em andamento/Concluída; pedido Aberto/Em andamento/Atendido; campanha Aberta/Encerrada; demais estados Pausada/Cancelada/Expirada. Conclusão não implica passagem anterior por andamento.

Exemplo completo (campos adicionais do detalhe omitidos):

```json
{
  "status": "CONCLUIDA",
  "historico_parcial": false,
  "historico": [
    {
      "id": "9",
      "tipo": "CRIACAO",
      "status_anterior": null,
      "status_novo": "ATIVA",
      "situacao_anterior": null,
      "situacao_nova": "ATIVA",
      "registrado_em": "2026-11-29T12:00:00Z",
      "motivo": null
    },
    {
      "id": "10",
      "tipo": "SITUACAO",
      "status_anterior": "ATIVA",
      "status_novo": "ATIVA",
      "situacao_anterior": "ATIVA",
      "situacao_nova": "EM_ANDAMENTO",
      "registrado_em": "2026-11-29T12:30:00Z",
      "motivo": null
    },
    {
      "id": "11",
      "tipo": "STATUS",
      "status_anterior": "ATIVA",
      "status_novo": "CONCLUIDA",
      "situacao_anterior": "EM_ANDAMENTO",
      "situacao_nova": "CONCLUIDA",
      "registrado_em": "2026-11-29T14:00:00Z",
      "motivo": null
    }
  ]
}
```

Exemplo parcial de registro anterior à migration, com data da mudança para PAUSADA desconhecida:

```json
{
  "status": "PAUSADA",
  "historico_parcial": true,
  "historico": [
    {
      "id": "8",
      "tipo": "CRIACAO_LEGADA",
      "status_anterior": null,
      "status_novo": null,
      "situacao_anterior": null,
      "situacao_nova": null,
      "registrado_em": "2026-11-20T13:00:00Z",
      "motivo": null
    }
  ]
}
```

O backfill recupera somente a criação comprovada, sem inferir status inicial, transições, datas de alterações ou atores. Não há evento de situação atual com data falsa. `historico_parcial=true` indica legado, ausência de eventos ou divergência entre última situação registrada e situação efetiva. Legados permanecem parciais após novas transições; doações novas, com eventos completos, não tornam o histórico parcial por si sós.

`registrado_em` da criação é `criado_em`; nas transições é o instante de gravação pelo banco (`clock_timestamp()`), sem depender de `atualizado_em`. Campanhas mantêm o último dia inclusivo em America/Sao_Paulo. Uma campanha vencida pode aparecer EXPIRADA antes do job persistir o status; nesse intervalo o histórico é parcial. Seu evento registra quando o job gravou a mudança, não a meia-noite efetiva de perda de prazo após `fim`. Não são reescritos timestamps antigos.

A persistência usa um único log, com escritores de responsabilidades distintas: o trigger registra criação e mudanças do status persistido; o domínio de doações compara a situação antes/depois da operação, sob o lock da publicação, e acrescenta `SITUACAO` somente se o status continua ATIVA e a situação derivada mudou. Se a publicação foi concluída, o trigger já registra diretamente a transição para CONCLUIDA: não há evento intermediário artificial de retorno a ATIVA. O mesmo registro não é escrito pelos dois mecanismos. Múltiplas doações em andamento não geram evento por doação; retorno à disponibilidade acontece quando nenhuma continua em curso. Retomada de operação existente, reenvio idempotente, ajuste do acordo sem mudança de situação e edição comum não acrescentam eventos.

Eventos, mudanças de domínio e reservas são confirmados na mesma transação. Falha do log reverte a operação inteira; não há novo lock nem inversão da ordem conta → publicação adotada na #299. Transições genuínas repetidas continuam possíveis. A tabela não é uma trilha inviolável contra o proprietário administrativo do banco; os escritores de domínio são append-only e a exclusão física da publicação remove os eventos em cascata.

A tabela `publicacao_evento` tem RLS habilitada e nenhum privilégio de tabela, sequência ou função para PUBLIC/anon/authenticated. A API Go usa sua conexão de backend e verifica conta ATIVA e propriedade antes de ler o log sob o lock da publicação. Não disponibilizar acesso direto pelo mobile. O log não contém mensagens, IDs de terceiros ou autoria presumida. Valem os mesmos 401/403/404 e envelopes da rota existente.

A interface final da #302 consome os eventos reais, conserva ordem/IDs e indica histórico parcial ou sem eventos. Timestamps são formatados em São Paulo e datas civis preservadas sem deslocamento; datas ausentes ou inválidas aparecem como “Data não informada”. Loading, erro e retry são distintos de histórico vazio. A atualização ocorre ao retornar ao foco após edição, cancelamento ou doação, e respostas antigas são ignoradas na troca de publicação/conta.

### 6.8 Conversas e mensagens (#224)

Toda conversa pertence a uma publicação e tem dois participantes: quem publicou e quem se interessou. Uma publicação pode ter várias conversas (uma por interessado), e o mesmo interessado nunca abre duas sobre a mesma publicação. Só os participantes enxergam a conversa: para qualquer outra pessoa, ela responde 404 `CONVERSATION_NOT_FOUND`, sem revelar que existe. Todas as rotas exigem conta **ATIVA**.

As mensagens são gravadas no banco pela API Go (tabelas `conversa`, `conversa_participante` e `mensagem`). Não há Realtime: o app consulta de novo o histórico enquanto o chat está aberto e a lista quando a tela de mensagens volta ao foco.

Representação de uma conversa (item da lista, vista pelo usuário do token):

```json
{
  "id": "4f0c6f1e-8a3b-4c11-9d2e-7b6a5c4d3e21",
  "publicacao": {
    "id": "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed",
    "titulo": "Cesta básica para família",
    "local": "Centro, Belo Horizonte"
  },
  "participante": {
    "usuario_id": "6b9e4616-f2ed-46b8-b819-be0e2a1c3d4f",
    "nome": "Ana Souza",
    "perfil_verificado": false
  },
  "ultima_mensagem": {
    "id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    "conversa_id": "4f0c6f1e-8a3b-4c11-9d2e-7b6a5c4d3e21",
    "usuario_remetente_id": "6b9e4616-f2ed-46b8-b819-be0e2a1c3d4f",
    "conteudo": "Preciso sim, obrigada!",
    "enviada_em": "2026-11-22T19:30:00Z",
    "lida": false
  },
  "nao_lidas": 1,
  "criada_em": "2026-11-22T19:00:00Z"
}
```

`participante` é sempre a **outra** pessoa. O `nome` vem do nome completo (CPF) ou do nome fantasia (CNPJ); conta excluída aparece como "Conta excluída". `perfil_verificado` é `true` quando a outra conta é uma instituição (CNPJ com cadastro institucional). `local` mostra só bairro e cidade da publicação, ou vazio se ela não tem localização. `ultima_mensagem` é `null` em conversa sem mensagens. `nao_lidas` conta as mensagens da outra pessoa ainda não lidas.

**GET /conversas** — sem corpo e sem query. 200 com `{ "conversas": [ ... ] }`, da atividade mais recente para a mais antiga (até 100).

**GET /conversas/{id}** — sem corpo e sem query. 200 com a conversa no mesmo formato da lista, inclusive se ela estiver fora das 100 mais recentes. Usado pelo app para abrir o chat direto pelo id.

**POST /conversas** — corpo `{ "publicacao_id": "..." }`. Devolve a conversa do usuário sobre essa publicação: **200** se ela já existia, **201** se foi criada agora. Conversa nova só para publicação `ATIVA` de conta `ATIVA` e, para campanha, com prazo final vigente; publicação inexistente, encerrada ou de conta inativa responde 404 `PUBLICATION_NOT_FOUND`. Uma conversa já existente continua acessível mesmo se a publicação for encerrada depois. O dono não abre conversa sobre a própria publicação (422 em `publicacao_id`). Duas chamadas ao mesmo tempo resultam numa única conversa.

**GET /conversas/{id}/mensagens** — sem corpo e sem query. 200 com `{ "mensagens": [ ... ] }`, as 200 mais recentes, da mais antiga para a mais nova.

**POST /conversas/{id}/mensagens** — corpo `{ "id": "...", "conteudo": "..." }`. O `id` (UUID) é gerado pelo app antes do envio e reutilizado se for preciso tentar de novo: **201** com a mensagem criada, ou **200** com a mesma mensagem se ela já tinha sido gravada (sem duplicar). `conteudo` de 1 a 1000 caracteres, sem espaços nas pontas. Se o `id` já pertence a outra mensagem, 409 `MESSAGE_ID_CONFLICT`.

**POST /conversas/{id}/leitura** — sem corpo. Marca como lidas as mensagens da outra pessoa nessa conversa. 204 No Content.

| HTTP                      | code                   | Cenário                                                                                                                            |
| ------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 200 / 201 / 204           | —                      | Sucesso, conforme a rota.                                                                                                          |
| 400 Bad Request           | BAD_REQUEST            | JSON malformado, corpo que não é objeto, Content-Type diferente de JSON ou corpo acima de 16 KB.                                   |
| 401 Unauthorized          | UNAUTHENTICATED        | Bearer ausente, inválido ou expirado.                                                                                              |
| 403 Forbidden             | FORBIDDEN              | Conta que não está ATIVA.                                                                                                          |
| 404 Not Found             | PROFILE_NOT_FOUND      | Identidade ainda sem perfil de aplicação.                                                                                          |
| 404 Not Found             | CONVERSATION_NOT_FOUND | Conversa inexistente, da qual o usuário não participa ou `id` inválido.                                                            |
| 404 Not Found             | PUBLICATION_NOT_FOUND  | POST /conversas com publicação inexistente, encerrada ou de conta inativa.                                                         |
| 409 Conflict              | MESSAGE_ID_CONFLICT    | `id` de mensagem já usado por outra mensagem.                                                                                      |
| 422 Unprocessable Entity  | VALIDATION_ERROR       | Query string presente, campo ausente, inválido ou inesperado, mensagem vazia ou longa demais, conversa sobre a própria publicação. |
| 500 Internal Server Error | INTERNAL_ERROR         | Falha inesperada.                                                                                                                  |

## 7. Padrão de sucesso, erro e HTTP

Sucesso de POST, GET e PATCH de perfil retorna diretamente o perfil canônico; as rotas de endereço retornam o endereço (ou `{ "enderecos": [...] }` na listagem), conforme a seção 6.6; POST /publicacoes retorna a publicação criada e GET /categorias retorna `{ "categorias": [...] }` (seção 6.7); as rotas de conversa retornam a conversa, a mensagem ou as listas `{ "conversas": [...] }` e `{ "mensagens": [...] }` (seção 6.8). Não há envelope de sucesso. Os dois endpoints DELETE e POST /conversas/{id}/leitura retornam 204 No Content, sem corpo.

As respostas de erro utilizam a estrutura abaixo, exceto nos cancelamentos classificados como HTTP 499, que não possuem corpo de resposta:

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

| HTTP             | code                 | Cenário concreto                                                                                                                                                                                       |
| ---------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 400 Bad Request  | BAD_REQUEST          | JSON inválido em POST/PATCH ou corpo enviado em DELETE /usuarios/me.                                                                                                                                   |
| 401 Unauthorized | UNAUTHENTICATED | Bearer ausente, inválido ou expirado em endpoint autenticado. |                                                                                                                                         |
| 403 Forbidden    | FORBIDDEN            | Conta excluída tenta operar. Nas rotas de endereço e de conversa e em POST /publicacoes, qualquer status diferente de ATIVA (inclusive EXCLUSAO_SOLICITADA) também recebe 403 (seções 6.6, 6.7 e 6.8). |
| 403 Forbidden    | RECENT_AUTH_REQUIRED | DELETE /usuarios/me sem confirmação recente de senha.                                                                                                                                                  |
| 404 Not Found    | PROFILE_NOT_FOUND    | GET/PATCH/DELETE /usuarios/me, rota de endereço ou de conversa ou POST /publicacoes sem perfil da aplicação.                                                                                           |

| 404 Not Found | ADDRESS_NOT_FOUND | Rota de endereço com `id` inexistente, de outro usuário ou inválido (seção 6.6). |
| 404 Not Found | CONVERSATION_NOT_FOUND | Conversa inexistente ou da qual o usuário não participa (seção 6.8). |
| 404 Not Found | PUBLICATION_NOT_FOUND | POST /conversas com publicação inexistente, encerrada ou de conta inativa (seção 6.8). |
| 404 Not Found | NOT_FOUND | Caminho de API inexistente. |
| 409 Conflict | PROFILE_ALREADY_EXISTS, DOCUMENT_ALREADY_EXISTS | POST repetido para a mesma identidade, ou CPF/CNPJ vinculado a outra. Em DELETE /usuarios/me/identidade-pendente, PROFILE_ALREADY_EXISTS indica que a conta já tem perfil. |
| 409 Conflict | ADDRESS_LIMIT_REACHED | POST /usuarios/me/enderecos com o limite de 10 endereços atingido. |
| 409 Conflict | PUBLICATION_ID_CONFLICT | POST /publicacoes com `id` já usado por outra pessoa (seção 6.7). |
| 409 Conflict | MESSAGE_ID_CONFLICT | POST /conversas/{id}/mensagens com `id` já usado por outra mensagem (seção 6.8). |
| 422 Unprocessable Entity | VALIDATION_ERROR | Dados inválidos em POST/PATCH, query string em DELETE /usuarios/me ou nas rotas de endereço, de publicação e de conversa, PATCH de endereço vazio ou mensagem inválida. |
| 499 Client Closed Request | — | Cancelamento confirmado do contexto da requisição durante a autenticação ou nas consultas de oportunidades e perfil institucional. Status não padronizado, utilizado para diagnóstico, sem corpo de resposta. |
| 500 Internal Server Error | INTERNAL_ERROR | Falha inesperada do servidor. |
| 503 Service Unavailable | SERVICE_UNAVAILABLE | Timeout, falha de comunicação, limite de requisições ou indisponibilidade do Supabase Auth durante a autenticação de rotas protegidas; falha no health ou na consulta de disponibilidade de documento; descarte de identidade pendente sem chave administrativa ou operação administrativa de exclusão lógica indisponível. |
### Indisponibilidade temporária do Supabase Auth (#311)

A API utiliza um transporte HTTP exclusivo para a validação de sessões no Supabase Auth, preservando a comunicação HTTPS e o bloqueio de redirecionamentos.

Configurações do cliente HTTP padrão do verificador:

- Timeout total por requisição: 5 segundos.
- Tempo máximo de permanência de conexões ociosas: 30 segundos.
- Tamanho máximo do corpo da resposta de validação: 1 MiB.

O middleware diferencia as seguintes situações:

- HTTP 401 `UNAUTHENTICATED`: token ausente, inválido ou expirado.
- HTTP 503 `SERVICE_UNAVAILABLE`: timeout, falha de comunicação, HTTP 429 ou erro HTTP 5xx recebido do Supabase Auth.
- HTTP 500 `INTERNAL_ERROR`: resposta inesperada, JSON inválido, identidade incompleta ou outro erro interno não classificado como indisponibilidade.

Exemplo de resposta HTTP 503:

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Serviço de autenticação temporariamente indisponível. Tente novamente."
  }
}
```

Em caso de falha na autenticação, o middleware interrompe a requisição antes da execução da regra de negócio da rota protegida.

Os logs de diagnóstico registram o método HTTP, a rota, a duração da tentativa de autenticação e a categoria da falha, sem expor tokens, credenciais, corpos de resposta ou dados pessoais.

A redução do tempo de ociosidade das conexões é uma medida preventiva. A causa raiz da intermitência originalmente relatada na issue #311 não foi confirmada nos testes manuais. Os testes automatizados simulam indisponibilidade, timeout antes dos cabeçalhos, timeout durante a leitura da resposta e recuperação em uma requisição posterior.

### Tratamento de indisponibilidade e cancelamento de requisições (#311)

A API utiliza um transporte HTTP exclusivo para a comunicação do verificador com o Supabase Auth, preservando a utilização de HTTPS e o bloqueio de redirecionamentos.

Configurações do cliente HTTP padrão do verificador:

- Timeout total por requisição: 5 segundos.
- Tempo máximo de ociosidade das conexões: 30 segundos.
- Tamanho máximo do corpo da resposta de validação: 1 MiB.

O middleware de autenticação diferencia as seguintes situações:

- HTTP 401 `UNAUTHENTICATED`: token ausente, inválido ou expirado.
- HTTP 503 `SERVICE_UNAVAILABLE`: timeout, falha de comunicação, HTTP 429 ou HTTP 5xx recebido do Supabase Auth.
- HTTP 500 `INTERNAL_ERROR`: resposta inesperada, JSON inválido, identidade incompleta ou erro interno não classificado como indisponibilidade.
- HTTP 499: cancelamento confirmado do contexto da requisição.

Exemplo de resposta HTTP 503:

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Serviço de autenticação temporariamente indisponível. Tente novamente."
  }
}
```

Em caso de falha ou cancelamento durante a autenticação, o middleware interrompe a requisição antes da execução da regra de negócio da rota protegida.

#### Cancelamento durante a navegação

O mobile utiliza `AbortController` para interromper requisições que deixam de ser necessárias durante a navegação, como ao alterar filtros, sair de uma tela ou retornar antes da conclusão do carregamento.

O backend identifica os cancelamentos durante a autenticação e nas seguintes consultas:

- `GET /oportunidades`
- `GET /oportunidades/:tipo/:id`
- `GET /instituicoes/:id`

Quando o erro corresponde a `context.Canceled` e o contexto da requisição também está cancelado, o backend registra HTTP 499 (Client Closed Request), sem corpo de resposta.

O HTTP 499 é um status não padronizado utilizado para diagnóstico. Como a conexão pode já estar encerrada, não há garantia de que o cliente receba esse status.

Erros internos reais e timeouts das consultas ao PostgreSQL continuam seguindo os códigos previstos no contrato da API, não sendo classificados automaticamente como cancelamentos.

#### Logs de diagnóstico

Foram adicionados registros específicos para facilitar a identificação e investigação de falhas:

- `[AUTH]`: falhas durante a verificação da sessão.
- `[OPORTUNIDADES]`: falhas durante a listagem de oportunidades, incluindo etapa da consulta, duração, categoria do erro e SQLSTATE, quando disponível.
- `[CANCELAMENTO]`: interrupções confirmadas do contexto da requisição.

Os registros adicionados não expõem tokens, credenciais, consultas SQL, corpos de resposta ou mensagens brutas de erro do banco de dados.

#### Evidências de validação

Em 03/12/2026, foram realizadas verificações automatizadas e manuais da implementação:

- Validação da configuração do transporte HTTP.
- Classificação das respostas HTTP do Supabase Auth.
- Simulação de timeout antes do recebimento dos cabeçalhos e durante a leitura do corpo da resposta.
- Recuperação do serviço em requisições posteriores aos timeouts simulados.
- Rejeição de respostas inválidas, identidades incompletas e respostas acima do limite permitido.
- Bloqueio da execução de rotas protegidas quando a autenticação falha.
- Aprovação de 16 cenários automatizados relacionados ao cancelamento de requisições.
- Validação manual da navegação rápida entre listagens, detalhes de publicações e perfis institucionais.
- Confirmação de carregamento normal em consultas posteriores aos cancelamentos.
- Execução geral de `go test ./... -count=1` com código de saída 0.
- Execução de `go vet ./...` com código de saída 0.

Na última amostra de navegação manual analisada, foram registradas 28 requisições, sendo 19 concluídas com HTTP 200 e nove canceladas com HTTP 499, sem ocorrências de HTTP 500 ou HTTP 503.

A redução do tempo de ociosidade das conexões é uma medida preventiva. A causa raiz dos timeouts originalmente relatados na issue #311 não foi confirmada. Entretanto, foi comprovado que parte dos erros HTTP 500 observados durante a navegação era decorrente de cancelamentos de requisições classificados incorretamente como erros internos.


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
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Tempo esgotado ao conectar ao PostgreSQL."
  }
}
```

O `/health` é a única resposta de erro que acrescenta `status` e `components` ao envelope `error` comum. A ausência de resposta desse endpoint indica que o processo HTTP não está atendendo; falhas de configuração inválida podem impedir sua inicialização.

Exemplo 401:

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Sessão ausente ou inválida."
  }
}
```

Exemplos 409:

```json
{
  "error": {
    "code": "DOCUMENT_ALREADY_EXISTS",
    "message": "Documento já cadastrado."
  }
}
```

```json
{
  "error": {
    "code": "PROFILE_ALREADY_EXISTS",
    "message": "Perfil já cadastrado."
  }
}
```

Exemplo 404 após Auth criado sem perfil:

```json
{
  "error": {
    "code": "PROFILE_NOT_FOUND",
    "message": "Perfil ainda não cadastrado."
  }
}
```

Exemplos 422 para endereço inválido e PATCH vazio:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "fields": { "endereco.cep": "CEP deve conter 8 dígitos." }
  }
}
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Informe ao menos um campo para atualização."
  }
}
```

## 8. Limites de RF-03 e requisitos não funcionais

RF-03 também prevê alterar senha e solicitar exclusão da conta. Alteração de senha pertence ao Supabase Auth, não ao PATCH de perfil. A seção 6.4 documenta o descarte de identidade sem perfil; a seção 6.5 documenta a exclusão lógica da conta. Status e excluido_em nunca são alterados pelo PATCH.

**Alteração de e-mail (RF03-T09, #145).** Não há endpoint na API Go: o mobile chama o **Supabase Auth** diretamente. `updateUser({ email })` inicia a troca e, com _Secure email change_ habilitado, envia um código de 6 dígitos ao e-mail atual e outro ao novo; cada código é confirmado com `verifyOtp({ email, token, type: 'email_change' })`, e o e-mail só muda depois dos dois. Pedir a troca de novo envia códigos novos e invalida os anteriores. O `PATCH /usuarios/me` recusa o campo `email` com 422 `VALIDATION_ERROR`; o trigger `trg_sincronizar_email_usuario` copia `auth.users.email` para `usuario.email`, e o próximo `GET /usuarios/me` já devolve o e-mail novo. Nenhum código é armazenado nas tabelas da aplicação. O template **Change Email Address** do Supabase precisa conter `{{ .Token }}` para o código chegar no e-mail.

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
  "dados_cnpj": {
    "razao_social": "Exemplo Comércio Ltda",
    "nome_fantasia": "Exemplo Comércio",
    "cnpj": "AB123456000110"
  },
  "instituicao": {
    "tipo_instituicao": "EMPRESARIAL",
    "nome_responsavel": "Mariana Alves"
  }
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
  "dados_cnpj": {
    "razao_social": "Associação Exemplo",
    "nome_fantasia": "Rede Exemplo",
    "cnpj": "11444777000161"
  },
  "instituicao": {
    "tipo_instituicao": "ONG",
    "nome_responsavel": "Joana Ferreira"
  }
}
```

Os tipos estão em `src/mobile/mobile/src/types/api.ts` e os mocks em `src/mobile/mobile/src/mocks/usuarios.ts`, fora de `src/app/` (reservado pelo Expo Router para telas). São contratos e fixtures; não realizam chamadas HTTP nem persistência.

## 10. Oportunidades

Contratos de listagem, pesquisa, filtros e detalhes da #221. A API Go usa PostgreSQL diretamente e autenticação Bearer validada pelo Supabase Auth.

### Endpoints

#### `GET /oportunidades`

Requer `Authorization: Bearer <access_token>`. Parâmetros opcionais:

| Parâmetro     | Valores                                                                                               | Padrão     |
| ------------- | ----------------------------------------------------------------------------------------------------- | ---------- |
| `tipo`        | `pedido`, `oferta`, `campanha`, `instituicao`                                                         | Todos      |
| `busca`       | Texto, até 120 caracteres                                                                             | Sem busca  |
| `categoria`   | Nome da categoria ou tipo institucional, até 100 caracteres, sem diferenciar maiúsculas de minúsculas | vazio      |
| `prioridade`  | `URGENTE`, `ALTA`, `MEDIA`, `BAIXA`                                                                   | vazio      |
| `localizacao` | Trecho da localidade pública, até 120 caracteres                                                      | vazio      |
| `ordem`       | `recentes`, `titulo`, `prioridade` (maior prioridade, depois data e ID)                               | `recentes` |
| `pagina`      | Inteiro entre 1 e 10000                                                                               | 1          |
| `limite`      | Inteiro entre 1 e 50                                                                                  | 20         |

Consulta parametrizada com `ILIKE` em título, descrição, localidade e em todas as categorias vinculadas aos itens da publicação. Para instituições, a busca também considera o tipo institucional. Ordenação determinística, com ID como segundo critério. Os caracteres `%`, `_` e `!` na busca são tratados como texto literal. Paginação por deslocamento; `proxima_pagina: null` indica o fim.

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

Os filtros são aplicados antes da paginação. A categoria considera a categoria de exibição e as categorias de todos os itens. A prioridade considera a mais alta entre os itens e exclui instituições quando aplicada. A localidade considera apenas bairro, cidade e UF e trata `%`, `_` e `!` como texto literal.

`distancia_maxima` retorna 422. Filtros por raio e ordenação por proximidade dependem da #220. O aplicativo consulta o catálogo de GET /categorias ao abrir os filtros de Explorar (#283), enviando o nome da categoria. Ao selecionar Instituições, utiliza os valores de tipo institucional definidos no modelo físico. A mudança entre os domínios limpa somente a categoria incompatível; uma categoria anteriormente selecionada que não conste no catálogo é mantida com aviso até alteração explícita. Falha ou catálogo vazio permitem nova tentativa e não impedem a busca manual.

#### `GET /oportunidades/:tipo/:id`

Requer Bearer. `tipo` pertence ao mesmo domínio; `id` é UUID de publicação ou usuário institucional. Retorna 200 com um objeto de oportunidade, 404 se o registro não existe/não pode ser exibido, 422 para parâmetros inválidos.

No detalhe, `autor_publico` contém o nome fantasia de uma instituição ou o rótulo `Pessoa participante`. Para campanhas, `campanha` contém as datas (AAAA-MM-DD) e a forma de entrega. A listagem omite esses campos. O perfil completo de instituição usa `GET /instituicoes/:id`.

Os itens de listagem e detalhe também preservam `condicao` (`NOVO`, `SEMINOVO`, `USADO_BOM_ESTADO`) e `tamanho` quando preenchidos. Esses campos são dados do item, sem contatos privados. Nas telas 15–17, as situações são traduzidas para Disponível/Aberto/Aberta; o responsável público aparece nos três tipos. O chat e a denúncia preservam as rotas existentes. Telefone/e-mail permanecem desabilitados enquanto não houver contato público autorizado no contrato; não são inferidos da conta. Não há selo de verificação nem progresso fictícios. O fluxo de doação real e envio de feedback permanece nas integrações #225/#226; os detalhes não iniciam mais doações simuladas.

Modelo de oportunidade, sem pressupor registros de exemplo:

```ts
interface Oportunidade {
  id: string;
  tipo: "pedido" | "oferta" | "campanha" | "instituicao";
  titulo: string;
  descricao: string;
  categoria: string;
  local: string; // bairro/cidade/UF, nunca rua ou número
  status: string; // publicações listadas estão ATIVAS
  quantidade: number; // Número de itens distintos por item_id; zero para instituições.
  prioridade?: string | null;
  instituicao_id?: string | null;
  autor_publico?: string; // Somente no detalhe de publicação
  campanha?: { inicio: string; fim: string; forma_entrega: string };
  criado_em: string;
  itens: Array<{
    id: string;
    nome: string;
    quantidade: number;
    unidade: string; // id do item do catálogo
    categoria: string;
    prioridade?: string | null;
    condicao?: "NOVO" | "SEMINOVO" | "USADO_BOM_ESTADO" | null;
    tamanho?: string | null;
  }>;
}
```

Erros seguem `{ "error": { "code": "...", "message": "..." } }`, com 401 para autenticação ausente/inválida, 422 para filtros inválidos, 404 para recurso não encontrado e 500 para falha inesperada de consulta.

### Regras de visibilidade e privacidade

- Publicações são exibidas somente quando a situação é `ATIVA` e a conta autora está `ATIVA`; os tipos são identificados pelas especializações `necessidade`, `oferta` e `campanha`.
- Instituições são listadas apenas se a conta institucional está `ATIVA`. A consulta pública utiliza exclusivamente o nome fantasia, tipo de instituição e localidade aproximada do endereço principal. Se não houver principal, usa o primeiro endereço com CEP, por criação e ID. Publicações mantêm a localidade do endereço vinculado à publicação.
- **Nunca** retornar CPF, CNPJ, nome do responsável, email, telefone, CEP completo, logradouro, número ou complemento; nenhuma distância é inferida.
- O perfil institucional retorna descrição vazia e consulta as avaliações institucionais persistidas, conforme as seções 11 e 13.
- `ordem=proximidade` não é aceita nesta fase. Geolocalização/dados reais pertencem à #220.
- Se a oportunidade foi concluída, cancelada, pausada ou removida, não aparece no catálogo público.

### Expiração de campanhas (#284)

- Datas são dias civis em `America/Sao_Paulo`; o dia de `fim` é inclusivo. A partir da meia-noite seguinte a campanha deixa de ser uma oportunidade ativa.
- A API persiste `EXPIRADA` na inicialização e a cada minuto para campanhas `ATIVA` ou `PAUSADA` vencidas. Repetições são idempotentes e não alteram estados finais. Quando a API/banco está indisponível, a persistência é retomada na próxima rodada.
- Listagem, detalhe e perfil institucional verificam o prazo diretamente, inclusive durante o intervalo anterior à persistência. Início e Explorar consomem as consultas públicas. A data de início futura mantém o comportamento de visibilidade já existente.
- Novas conversas com campanha vencida retornam 404 `PUBLICATION_NOT_FOUND`; conversas existentes e suas mensagens permanecem acessíveis.
- O reenvio idempotente de criação devolve a situação efetiva, inclusive antes da persistência.
- Contrato para #223: permitir prorrogação somente enquanto a campanha está ATIVA e com prazo vigente; não reativar nem prorrogar campanha expirada. A área privada deve exibir o histórico e status efetivo, sem expor a campanha publicamente. A edição deve bloquear a linha de `publicacao` antes de ler status e prazo, revalidar o dia de Brasília após o lock e manter o bloqueio até o commit. O atualizador periódico usa o mesmo lock, ignora registros ocupados e revalida o prazo antes de gravar.
- Novas doações exigem campanha com prazo vigente; operações iniciadas anteriormente podem ser concluídas ou canceladas, preservando histórico e autorização. Os endpoints persistidos de doações estão descritos na seção 12.

### Alinhamento com outras entregas

- #219 e #220 podem reutilizar `src/mobile/mobile/src/modules/oportunidades/types.ts` e `service.ts`.
- #222 deve persistir `publicacao` e a especialização correspondente antes de o registro aparecer nas consultas; precisa alinhar os nomes dos campos e os valores de situação.
- A interface de filtros da #178 usa a consulta real. As telas de detalhe usam IDs persistidos e ainda serão conciliadas com o layout da #180. O contato depende da #224.
- O card de instituição abre o perfil público da etapa 5 da #221. A tela 49 registra avaliações institucionais conforme a elegibilidade da seção 13. Consulte a seção [Perfil público da instituição](#11-perfil-público-da-instituição) deste documento.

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

Verificações técnicas: `go test ./...` em `src/backend` e `npx tsc --noEmit` em `src/mobile/mobile`. A validação funcional e visual em dispositivos é registrada na etapa de testes.

## 11. Perfil público da instituição

### Contrato autenticado

`GET /instituicoes/:id` com Bearer do Supabase Auth. `id` é UUID de `instituicao.usuario_cnpj_id`, igual ao ID do card de instituição em Explorar (#256).

Resposta: `id`, `nome` (nome fantasia), `descricao` (string vazia), `tipo`, `localidade` (somente bairro/cidade/UF), `publicacoes` (até 30 itens de publicações **ATIVAS** do perfil) e `avaliacoes` (até 30 avaliações institucionais recentes de autores ativos, sem `doacao_id`), `media_avaliacoes` e `total_avaliacoes` (agregados globais). Listas vazias retornam `[]`, média vazia retorna `null` e total vazio retorna `0`.

Campos de publicações: `id`, `tipo`, `titulo`. Campos de avaliação: `id`, `nota`, `comentario`, `feedback`, `criada_em`. Não expor identidade de quem avaliou. Não devolver CPF, CNPJ, e-mail, telefone, nome de responsável, CEP, logradouro ou número.

Códigos: **200** perfil ativo, **401** sem sessão, **422** UUID inválido, **404** inexistente/inativo, **500** erro de banco. Dados e avaliações são lidos diretamente do PostgreSQL, nunca simulados.

**Classificação institucional:** `avaliacao.doacao_id IS NULL` e `avaliado_id` é a instituição. Avaliações de doação não entram nas consultas e agregações institucionais.

**Tela 49:** registra e recupera a avaliação própria pela API, conforme elegibilidade e contrato da seção 13.

### Validações

- Testes de rota: 200, 401, 404, 422 e 500 em `perfil_instituicao_routes_test.go`.
- CI Go e TypeScript das PRs; validação manual via Expo Go e consulta em banco de testes devem ser registradas antes do merge.

A validação automática do backend executa `TestIntegracaoPerfilInstitucionalPostgres` no PostgreSQL efêmero da GitHub Actions; consulte o resultado na PR #257 antes do merge.

O campo `localidade` do perfil institucional usa o endereço principal. Na ausência de principal, seleciona o primeiro endereço com CEP, ordenado por criação e ID. A resposta expõe somente bairro, cidade e UF.

### Validações de contato público (#282)

O cliente valida e normaliza o UUID da publicação antes de `POST /conversas`, rejeita respostas com UUID de participante inválido ou igual ao usuário autenticado e trata falhas de obtenção da sessão antes de chamar a API. Respostas inválidas não entram no cache. A autorização permanece no backend.

## 12. Operação persistida de doações — issue 225

Todas as rotas exigem Bearer válido e conta ATIVA. Autor e papéis são extraídos da identidade autenticada, da publicação e dos dois participantes da conversa. Publicação própria não permite iniciar contato consigo mesmo; o autor pode iniciar uma doação com o interessado a partir de uma conversa existente. Em OFERTA, o autor doa; em NECESSIDADE/CAMPANHA, o autor recebe. Terceiros recebem 404, sem confirmação de existência da operação.

### Rotas e representações

- `GET /conversas/{id}/doacao-contexto`: participante consulta `publicacao_id`, `titulo`, `descricao`, `doacao_id` (operação em andamento, ou string vazia) e `itens`. Cada item tem `item_publicacao_id`, `nome`, `unidade`, `categoria` e `quantidade` disponível para reservar. Os UUIDs de `item_publicacao` são diferentes dos UUIDs do catálogo `item`.
- `POST /doacoes`: corpo `{ "id": "UUID gerado pelo cliente", "conversa_id": "UUID", "itens": [{ "item_publicacao_id": "UUID", "quantidade": 2 }] }`. De 1 a 20 itens distintos, quantidades inteiras entre 1 e 9999. Responde 200 com a operação criada ou retomada. Não aceita doador, donatário, papel ou publicação arbitrários.
- `GET /doacoes/{id}`: consulta uma operação, inclusive concluída/cancelada ou vinculada a publicação encerrada.
- `GET /doacoes`: `{ "doacoes": [...] }`, somente operações em que a conta é doadora ou recebedora, ordenadas por início decrescente e UUID. A interface separa em andamento, realizadas, recebidas e canceladas.
- `PUT /doacoes/{id}`: representação mutável completa `{ "status": "AGUARDANDO_ENTREGA", "status_esperado": "EM_NEGOCIACAO", "versao_esperada": 1, "forma_entrega": "Retirada combinada", "data_combinada": "2026-11-30", "observacao": "Texto opcional" }`. Retorna 200 com a operação persistida. A versão impede sobrescrever uma combinação alterada por outro participante, inclusive sem mudança de status.

A representação de doação contém `id`, `versao`, `publicacao_id`, `conversa_id`, `doador_id`, `donatario_id`, `status`, `titulo`, `descricao`, `tipo` (`pedido`, `oferta`, `campanha`), `local` (bairro/cidade), `forma_entrega`, `data_combinada`, `observacao`, `iniciada_em`, `concluida_em`, `itens` (quantidades efetivamente reservadas/doadas) e `participantes` (`id`, `nome`, `papel`). Sem combinação, forma/data são strings vazias; sem conclusão, `concluida_em` é null. Nenhum documento, telefone ou endereço completo é exposto.

### Matriz de transições

| Situação atual              | Ação / destino                            | Quem executa                   |
| --------------------------- | ----------------------------------------- | ------------------------------ |
| EM_NEGOCIACAO               | Salvar combinação, mantendo estado        | Qualquer participante          |
| EM_NEGOCIACAO               | Confirmar combinação → AGUARDANDO_ENTREGA | Qualquer participante          |
| AGUARDANDO_ENTREGA          | Ajustar combinação, mantendo estado       | Qualquer participante          |
| AGUARDANDO_ENTREGA          | Informar entrega → AGUARDANDO_CONFIRMACAO | Doador                         |
| AGUARDANDO_CONFIRMACAO      | Confirmar recebimento → CONCLUIDA         | Recebedor                      |
| Qualquer situação não final | CANCELADA                                 | Qualquer participante          |
| CONCLUIDA / CANCELADA       | Reenvio idêntico                          | Participante, sem nova escrita |

Demais transições são rejeitadas. A combinação é obrigatória para AGUARDANDO_ENTREGA e fica preservada após informar entrega e em estados finais. Modalidade: `Retirada combinada` ou `Entrega combinada`. Datas são dias civis `AAAA-MM-DD`; uma data nova deve existir e ser hoje ou futura em America/Sao_Paulo. Uma combinação já persistida não se torna inválida só porque seu dia passou. Observação tem até 1000 caracteres e não pode alterar estado final.

### Integridade, disponibilidade e repetição

O início bloqueia a linha de publicação, a mesma usada pela edição/cancelamento da issue 223. Conferem-se participantes, contas ativas, estado ATIVA, prazo de campanha e validade de oferta dentro da transação. Campanha expirada bloqueia novos inícios, mas uma operação anterior pode prosseguir ou ser cancelada sem reativar a publicação.

A chave `id` é permanente: reenvio com mesma conversa/itens/quantidades retorna a mesma operação, mesmo após finalização; conteúdo divergente retorna 409. Uma conversa tem no máximo uma doação em andamento: novas tentativas com outro UUID retomam essa operação sem substituir os itens. Após encerramento, outro UUID permite nova operação, sujeito à disponibilidade e elegibilidade atuais. Não existe unicidade por publicação.

Quantidades são reservadas desde EM_NEGOCIACAO. Disponível = quantidade original menos a soma de itens de doações não CANCELADAS. Cancelamento libera a reserva; conclusão conserva o consumo. A arrecadação soma exclusivamente CONCLUIDAS, sem atualizar contadores incrementais. A confirmação repetida/concorrente é idempotente. Alterações de uma mesma publicação são serializadas pelo lock; a versão e o estado esperado rejeitam escritas desatualizadas. Quando todos os itens forem integralmente atendidos, a conclusão encerra uma publicação ainda ATIVA e não vencida como CONCLUIDA. Estados finais e expiração não são revertidos.

A consulta pública de oportunidades conserva `quantidade` original e adiciona em cada item `item_publicacao_id`, `disponivel` e `arrecadado`. O detalhe próprio de campanha mantém a arrecadação derivada já usada pela issue 223. Uma publicação integralmente reservada pode permanecer ATIVA até a conclusão; tentativas acima do saldo respondem 409.

Códigos: 401 sessão inválida; 403 FORBIDDEN conta indisponível; 404 DONATION_NOT_FOUND para operação/conversa inexistente ou alheia; 409 DONATION_CONFLICT para estado, versão, chave ou disponibilidade incompatíveis; 422 VALIDATION_ERROR para campos/quantidades/datas inválidos; 500 INTERNAL_ERROR para falha interna. Sem sucesso local ou fallback para mocks.

### Mobile e limites de escopo

As rotas existentes são conciliadas preservando `/doacao/iniciar` e `/doacao/{id}` para início/acompanhamento, `/doacoes/{id}/confirmar` para confirmação e `/doacoes/{id}/avaliar` para avaliação persistida da doação, conforme a seção 13. Todo parâmetro de acompanhamento/confirmar é UUID de doação. Histórico abre acompanhamento; início por detalhes abre/retoma a conversa real; chat → Combinar doação preserva a mesma conversa. Voltar mantém a pilha/origem quando disponível.

A consulta recarrega ao ganhar foco e após mutações. Estado de consulta é isolado pela identidade da sessão; nenhuma doação, mensagem, confirmação ou histórico é gravado em mapas de simulação. Avaliações e denúncias utilizam os contratos da seção 13, sem envio fictício.

Os contratos de publicações e as interfaces de confirmação/histórico são integrados à operação persistida de doação. A aplicação das migrations versionadas é parte da atualização do banco desta entrega.

### Revisão da integração de doações após #296

Cada chave de início/retomada é persistida com autor, conversa, itens solicitados e doação retornada, inclusive quando retoma negociação existente. Reenvio idêntico recupera a mesma doação após encerramento; nova chave permite nova negociação quando a anterior termina. Mudança de conteúdo ou uso da chave por outro autor gera conflito, preservando a autorização.

No PUT de doação, `forma_entrega`, `data_combinada` e `observacao` omitidos preservam os valores atuais. Para modalidade e data, string vazia é limpeza explícita permitida somente na negociação ou ajuste da combinação; entrega, confirmação e cancelamento rejeitam campos de acordo diferentes dos persistidos; `null` não é aceito. A edição usa a versão original de abertura do formulário. Conflito recarrega o registro e mantém o rascunho. Salvar fica bloqueado até revisar os valores atuais e escolher explicitamente Reaplicar rascunho; essa ação atualiza somente a versão de referência, sem enviar a alteração. Uma nova atualização concorrente exige nova revisão.

O detalhe público preserva condição e tamanho e apresenta a meta, a disponibilidade após reservas e a arrecadação por item/unidade. Somente doações concluídas contam como arrecadação; cancelamento libera reserva sem aumentar arrecadação.

## 13. Denúncias e avaliações reais — INT-08 (#226)

Todas as rotas abaixo exigem Bearer válido e conta `ATIVA`. A autoria é exclusivamente a identidade autenticada; campos `usuario_id`, `avaliador_id` e `avaliado_id` enviados pelo cliente são rejeitados. UUIDs reais e JSON estrito são obrigatórios. Não há gravação direta pelo cliente nas tabelas: RLS permanece habilitada e os privilégios de `PUBLIC`, `anon` e `authenticated` são revogados para `avaliacao` e `denuncia`. A API usa a conexão de backend já adotada no projeto.

### 13.1 `POST /denuncias`

```json
{
  "publicacao_id": "UUID da publicação",
  "motivo": "Suspeita de golpe",
  "descricao": "Relato opcional"
}
```

- Motivos permitidos, conforme tela 34: `Suspeita de golpe`, `Conteúdo inadequado`, `Informação falsa ou desatualizada`, `Item não permitido`, `Outro`.
- `descricao`: opcional, normalizada com trim, até 2000 caracteres; o formulário preserva seu limite visual de 500. O banco aceita string vazia, alinhando a restrição anterior ao formulário. Motivo e publicação são obrigatórios.
- Publicação deve ser de outra conta ativa, estar `ATIVA` e, se campanha, não estar expirada em America/Sao_Paulo. Uma publicação encerrada pode ser reportada por participante autenticado de sua conversa ou doação: enviar **um** dos campos opcionais `conversa_id` ou `doacao_id`; a API verifica vínculo com a mesma publicação e participação. Contexto alheio é rejeitado mesmo se a publicação estiver visível.
- Denúncia sempre pertence à publicação. O atalho da avaliação de doação explicita “Reportar publicação vinculada” e resolve `publicacao_id` pela doação real. Nunca usa UUID de doação como UUID de publicação. Não há denúncia autônoma de pessoa/doação neste contrato (RF-16).
- Reenvio com mesmo autor, publicação, motivo e descrição normalizada retorna o mesmo registro, inclusive após resposta incerta e de forma concorrente. Relatos de conteúdos diferentes são registros distintos. A verificação é serializada por autor/publicação em transação; não muda status de relatos anteriores.
- Resposta **200**: `{ "id": "UUID persistido" }`, somente depois do commit. Não há rota pública de listagem de denúncias, nem retorno de relatos ou identidades de terceiros.

### 13.2 `POST /avaliacoes`

Escolher exatamente um alvo:

```json
{
  "doacao_id": "UUID da doação",
  "nota": 5,
  "comentario": "Opcional",
  "feedback": ["Pontual", "Cordial"]
}
```

Ou `instituicao_id` no lugar de `doacao_id`.

- Nota inteira entre 1 e 5. Comentário opcional, trim, até 2000 caracteres (formulário: 500). `feedback` opcional, padrão `[]`, sem repetições, persistido integralmente; sua ordem não altera a identidade de um reenvio.
- Doação: exige `CONCLUIDA`, autor participante e contraparte ativa. A API obtém doador/donatário pelo registro real da #225 e deriva `avaliado_id` como o outro participante. Cada participante pode registrar uma avaliação por doação. Feedbacks: `Pontual`, `Cordial`, `Item como descrito`, `Combinou bem`.
- Instituição: exige cadastro institucional ativo, diferente do autor. Não exige doação anterior. Persiste `avaliado_id` da instituição e `doacao_id=NULL`. Uma avaliação institucional por par autor/instituição. Feedbacks: `Atendimento cordial`, `Informações claras`, `Boa organização`.
- Reenvio idêntico retorna o mesmo ID. Uma segunda avaliação com conteúdo diferente para a mesma chave retorna **409**, sem sobrescrever a primeira. Não há edição de avaliação neste recorte. Índices únicos parciais e serialização transacional protegem duplicação/concorrência.
- Resposta **200**: `{ "id": "UUID persistido" }`, somente depois do commit.

### 13.3 Elegibilidade e recuperação da avaliação própria

`GET /doacoes/{id}/avaliacao` e `GET /instituicoes/{id}/avaliacao` retornam:

```json
{
  "pode_avaliar": false,
  "avaliacao_id": "UUID já persistido",
  "avaliacao": {
    "id": "UUID já persistido",
    "nota": 5,
    "comentario": "Opcional",
    "feedback": ["Pontual"]
  }
}
```

`avaliacao_id` e `avaliacao` são omitidos quando não há avaliação própria. Doação acessível ainda não concluída retorna `pode_avaliar=false`. A gravação sempre revalida elegibilidade, independentemente desta consulta. A avaliação recuperada é exclusivamente a do autor autenticado e reaparece ao reabrir a tela ou iniciar nova sessão.

### 13.4 Perfil público institucional

`GET /instituicoes/{id}` mantém a lista de até 30 avaliações recentes sem identidade do avaliador, acrescenta `feedback` em cada registro e retorna `media_avaliacoes` (`null` se vazio) e `total_avaliacoes` globais. Lista, média e total consideram somente autores ativos e `doacao_id IS NULL`. Avaliações de doações não entram no perfil institucional. A tela 18 recarrega ao receber foco após o envio na tela 49 e distingue a média global da amostra recente.

### 13.5 Erros e comportamento mobile

- **401** `UNAUTHENTICATED`: sessão ausente/inválida.
- **403** `FORBIDDEN`: conta inativa, autoavaliação institucional ou denúncia da própria publicação.
- **404** `FEEDBACK_TARGET_NOT_FOUND`: alvo inexistente/inativo/indisponível ou contexto privado sem autorização, sem distinguir existência de dados alheios.
- **409** `FEEDBACK_CONFLICT`: doação não concluída ou avaliação já registrada com outro conteúdo.
- **422** `VALIDATION_ERROR`: alvo/UUID/campos/nota/opções inválidos, ambos os alvos ou campos de autoria enviados.
- **400** `BAD_REQUEST`: corpo ausente, grande demais ou Content-Type incompatível.
- **500** `INTERNAL_ERROR`: falha interna, sem dados do banco na resposta.

Formulários preservam navegação, Pular e retorno. Envio é protegido contra toque duplo, tem timeout de 15 segundos e ignora respostas após perda de foco/troca de alvo/sessão. Erro ou resposta sem UUID persistido nunca gera sucesso; após falha incerta, repetir o mesmo conteúdo é seguro. Sem mocks ou sucesso local fictício.

### 13.6 Entrega e validação

Migration versionada `20261128220855_integrar_denuncias_avaliacoes.sql`. Não remove duplicatas históricas: caso existam, a criação de índices únicos falha e exige conciliação explícita antes da aplicação. Não aplicar migrations ou fixtures no Supabase compartilhado durante os testes.

A entrega da #226 é a implementação dos três recortes, contratos e verificações técnicas relevantes. CT-25, roteiro institucional e homologação Android/iOS ficam na issue de CT e não são requisitos para concluir esta implementação, conforme alinhamento de 28/11/2026. Não interpretar implementação concluída como implantação ou homologação executada.
