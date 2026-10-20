# Contratos da API REST — BASE-T04

## 1. Escopo e fontes

Este documento fixa os formatos compartilhados entre o mobile e a futura API Go para criar, consultar e editar o **próprio perfil** (RF-01 a RF-03), além de exemplos para os futuros mocks. Não afirma que esses endpoints já estejam implementados: na branch de base, o backend possui somente GET /health e o mobile ainda é um template Expo.

Fontes: [especificação do projeto](02-Especificação%20do%20Projeto.md) (RF-01 a RF-03; RNF-05, RNF-08 a RNF-11) e [arquitetura da solução](05-Arquitetura%20da%20Solução.md), especialmente o fluxo de autenticação e a seção **Modelo Físico do Banco de Dados**. Os GET /usuarios e GET /usuarios/{id} da arquitetura são exemplos conceituais, não rotas implementadas. Para operações sobre a própria conta, este contrato adota /usuarios/me.

Há divergências entre documentos: a metodologia chama Supabase de “backend”, enquanto a arquitetura detalhada atribui a API e as regras de negócio ao Go; diagramas/esquema relacional anteriores incluem senha_hash, enquanto a seção física posterior determina que senha pertence exclusivamente ao Supabase Auth. Este contrato segue o fluxo Go + Supabase Auth e a decisão explícita da seção física: **nenhuma senha ou hash integra o perfil público**. A tabela histórica profiles não é o modelo atual.

## 2. Autenticação e fluxo de cadastro

1. O mobile cadastra a identidade, confirma o e-mail, faz login, recupera/altera senha e gerencia a sessão diretamente no **Supabase Auth**. Este contrato não reproduz a estrutura interna de resposta do SDK.
2. Quando possuir sessão com access_token válido, o mobile chama a API Go por HTTPS com Authorization: Bearer <access_token>.
3. A API valida o token e extrai o UUID de auth.users.id e o e-mail autenticado. Esse UUID é usuario.id e a chave das especializações. A API **não aceita usuario_id, id ou email do cliente** para criar, consultar ou editar o próprio perfil.
4. A API cria usuario e exatamente uma especialização (usuario_cpf ou usuario_cnpj), mais instituicao quando informada para CNPJ. A operação é atômica. Senha, confirmação, recuperação e emissão de tokens continuam no Auth.

Se a confirmação de e-mail ainda não disponibilizar sessão, o mobile espera a confirmação/login antes de chamar POST /usuarios/perfil. Token ausente, inválido ou expirado resulta em 401; o mobile obtém sessão válida pelo fluxo Auth antes de repetir a requisição. **Não há POST /auth/login nem POST /auth/register na API Go.** O contrato com a API depende apenas da disponibilidade do access_token e seu envio como Bearer.

## 3. Convenções

- Requisições com corpo e respostas usam JSON e Content-Type: application/json; a API deve ser acessada por HTTPS. GET /usuarios/me não tem corpo.
- UUID é string textual canônica, por exemplo `550e8400-e29b-41d4-a716-446655440001`. Datas TIMESTAMPTZ são strings ISO 8601 com fuso, preferencialmente UTC, por exemplo `2026-10-20T22:30:00Z`. A API gera horários; o cliente não os envia nesses payloads.
- Campo obrigatório não pode faltar ou ser null. Em POST, telefone omitido ou null significa não informado. Em resposta, telefone e excluido_em sempre aparecem, com null se não houver valor. Os objetos condicionais dados_cpf, dados_cnpj e instituicao também sempre aparecem, como objeto ou null.
- Em PATCH, campo omitido significa **não alterar**; telefone: null limpa o telefone. Outros campos editáveis não aceitam null. Um corpo PATCH vazio é inválido.
- CPF tem exatamente 11 dígitos e CNPJ 14, sem pontuação, como no modelo físico. telefone tem até 20 caracteres; email até 320; nome_completo até 150; razao_social e nome_fantasia até 200. Nomes/documentos obrigatórios não podem ser vazios. A validação algorítmica dos dígitos verificadores não está especificada nas fontes e deve ser alinhada antes do validador; comprimento, caracteres e unicidade já fazem parte deste contrato.
- Campos não previstos, inclusive senha, usuario_id, id, email, status e timestamps no corpo da API Go, recebem 422 VALIDATION_ERROR. JSON malformado ou corpo que não seja objeto JSON recebe 400 BAD_REQUEST.

## 4. Tipos de conta, instituição e enums

`tipo_conta` é discriminador **do contrato da API**, inferido da especialização, com valores `CPF` e `CNPJ`. **Não exige coluna tipo_conta em usuario.** Doador e donatário são papéis nas operações, jamais tipos fixos de conta.

| Domínio | Valores exatos | Uso |
|---|---|---|
| tipo_conta (API) | CPF, CNPJ | Cadastro e ramo do perfil. |
| status_conta (modelo físico) | ATIVA, EXCLUSAO_SOLICITADA, EXCLUIDA | status somente na resposta; criação começa em ATIVA. |
| tipo_instituicao (modelo físico) | RELIGIOSA, GOVERNAMENTAL, BANCO_DE_ALIMENTOS, EMPRESARIAL, ONG, OUTRAS | Exigido no objeto instituicao. |

O modelo físico também define condicao_item (NOVO, SEMINOVO, USADO_BOM_ESTADO), status_publicacao (ATIVA, PAUSADA, CONCLUIDA, CANCELADA, EXPIRADA), status_doacao (EM_NEGOCIACAO, AGUARDANDO_ENTREGA, AGUARDANDO_CONFIRMACAO, CONCLUIDA, CANCELADA), prioridade (BAIXA, MEDIA, ALTA, URGENTE) e status_denuncia (PENDENTE, EM_ANALISE, RESOLVIDA, REJEITADA). São referência ao modelo, sem ampliar os endpoints desta task.

`instituicao` é especialização opcional de usuario_cnpj (cardinalidade 1:0..1). CNPJ sem objeto instituicao é pessoa jurídica geral; CNPJ com instituicao.tipo_instituicao cria a especialização. ONG é valor de tipo_instituicao, não outro tipo_conta. O modelo não fornece regra automática para classificar todo CNPJ como instituição; a escolha é explícita no cadastro. CPF não aceita instituicao.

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
| tipo_conta | CPF ou CNPJ. |
| dados_cpf | Objeto { nome_completo: string, cpf: string } para CPF; senão null. |
| dados_cnpj | Objeto { razao_social: string, nome_fantasia: string, cnpj: string } para CNPJ; senão null. |
| instituicao | Objeto { tipo_instituicao: tipo_instituicao } se houver linha institucional; senão null. |

CPF exige dados_cpf e dados_cnpj: null, instituicao: null. CNPJ exige dados_cnpj e dados_cpf: null; instituicao pode ser objeto ou null. Respostas nunca contêm senha, hash ou token. O access token é dado da sessão Auth, não do perfil.

## 6. Endpoints

Todos exigem Bearer token. Nenhum recebe UUID na rota ou no corpo. A API usa somente a identidade validada do token.

| Método e rota | Responsabilidade | Sucesso |
|---|---|---|
| POST /usuarios/perfil | Criar usuario e especialização da identidade Auth; criar instituicao se informada. | 201 Created + perfil canônico. |
| GET /usuarios/me | Consultar perfil da identidade autenticada. | 200 OK + perfil canônico. |
| PATCH /usuarios/me | Editar campos permitidos do perfil existente. | 200 OK + perfil canônico atualizado. |

### 6.1 POST /usuarios/perfil

CPF: tipo_conta, nome_completo e cpf obrigatórios; telefone opcional.

```json
{
  "tipo_conta": "CPF",
  "nome_completo": "Ana Costa",
  "cpf": "52998224725",
  "telefone": "+5531999998888"
}
```

CNPJ geral: tipo_conta, razao_social, nome_fantasia e cnpj obrigatórios; telefone opcional.

```json
{
  "tipo_conta": "CNPJ",
  "razao_social": "Exemplo Comércio Ltda",
  "nome_fantasia": "Exemplo Comércio",
  "cnpj": "11222333000181",
  "telefone": null
}
```

CNPJ institucional: mesmos campos, mais objeto instituicao com somente tipo_instituicao.

```json
{
  "tipo_conta": "CNPJ",
  "razao_social": "Associação Exemplo",
  "nome_fantasia": "Rede Exemplo",
  "cnpj": "11444777000161",
  "telefone": "+553133332222",
  "instituicao": { "tipo_instituicao": "ONG" }
}
```

Para CNPJ geral, instituicao é omitida; instituicao: null não é aceito no cadastro. instituicao em CPF ou valor fora do enum é inválido. O e-mail é derivado do token. POST repetido após criação retorna 409 PROFILE_ALREADY_EXISTS sem sobrescrever dados. A persistência deve garantir exatamente uma especialização por identidade.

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
  "tipo_conta": "CPF",
  "dados_cpf": { "nome_completo": "Ana Costa", "cpf": "52998224725" },
  "dados_cnpj": null,
  "instituicao": null
}
```

### 6.2 GET /usuarios/me

Sem corpo. 200 retorna o perfil canônico; o exemplo CPF acima é uma resposta válida. Se a identidade autenticada ainda não possuir perfil de aplicação, retorna 404 PROFILE_NOT_FOUND.

### 6.3 PATCH /usuarios/me

Corpo não vazio; somente os seguintes campos são editáveis:

| Conta existente | Campos aceitos |
|---|---|
| CPF | telefone (string ou null), nome_completo (string). |
| CNPJ geral | telefone (string ou null), razao_social (string), nome_fantasia (string). |
| CNPJ institucional | Campos de CNPJ geral mais instituicao: { tipo_instituicao: tipo_instituicao }. |

instituicao no PATCH só atualiza uma instituição **já existente**. Este endpoint não cria/remove essa especialização, não troca CPF/CNPJ nem altera identidade, e-mail, status ou datas. Campo editável incompatível com o tipo existente recebe 422.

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
  "tipo_conta": "CPF",
  "dados_cpf": { "nome_completo": "Ana Maria Costa", "cpf": "52998224725" },
  "dados_cnpj": null,
  "instituicao": null
}
```

## 7. Padrão de sucesso, erro e HTTP

Sucesso de POST, GET e PATCH retorna diretamente o perfil canônico. Não há envelope de sucesso. 204 No Content não é usado nestes endpoints, pois o mobile precisa da representação após criar/editar.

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
| 400 Bad Request | BAD_REQUEST | JSON malformado ou corpo não objeto em POST/PATCH. |
| 401 Unauthorized | UNAUTHENTICATED | Bearer ausente, inválido ou expirado em qualquer endpoint. |
| 403 Forbidden | FORBIDDEN | Conta autenticada em estado EXCLUIDA tenta operar; a política para EXCLUSAO_SOLICITADA requer decisão no futuro fluxo de exclusão. |
| 404 Not Found | PROFILE_NOT_FOUND | GET/PATCH sem perfil de aplicação para o token. |
| 409 Conflict | PROFILE_ALREADY_EXISTS, DOCUMENT_ALREADY_EXISTS | POST repetido para a mesma identidade, ou CPF/CNPJ vinculado a outra. |
| 422 Unprocessable Entity | VALIDATION_ERROR | JSON válido com campos ausentes, inesperados, incompatíveis, formato/comprimento inválido ou PATCH vazio. |
| 500 Internal Server Error | INTERNAL_ERROR | Falha inesperada do servidor. |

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

## 8. Limites de RF-03 e requisitos não funcionais

RF-03 também prevê alterar senha e solicitar exclusão da conta. Alteração de senha pertence ao **Supabase Auth**, não ao PATCH de perfil. Pedido de exclusão, mudança de e-mail e política de acesso para EXCLUSAO_SOLICITADA exigem fluxos/contratos próprios; o cliente não pode alterar status nem excluido_em neste endpoint.

RNF-09/RNF-11 exigem autorização e integridade no servidor, inclusive unicidade de documento e criação atômica das especializações. RNF-08 exige proteção de credenciais e dados pessoais. RNF-10 trata de privacidade/localização, mas estes endpoints não solicitam nem expõem localização; isso caberá a contrato específico.

## 9. Exemplos canônicos para futuros mocks

Os exemplos são **somente documentação**. Perfil CPF e sua edição constam em 6.1/6.3; erro 422, 401 e 409 constam em 7. O HTTP acompanha o objeto mockado, sem propriedade extra no JSON.

### Perfil CNPJ geral — resposta 200 ou 201

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440002",
  "email": "contato@exemplo.org",
  "telefone": null,
  "status": "ATIVA",
  "criado_em": "2026-10-20T22:35:00Z",
  "atualizado_em": "2026-10-20T22:35:00Z",
  "excluido_em": null,
  "tipo_conta": "CNPJ",
  "dados_cpf": null,
  "dados_cnpj": { "razao_social": "Exemplo Comércio Ltda", "nome_fantasia": "Exemplo Comércio", "cnpj": "11222333000181" },
  "instituicao": null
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
  "tipo_conta": "CNPJ",
  "dados_cpf": null,
  "dados_cnpj": { "razao_social": "Associação Exemplo", "nome_fantasia": "Rede Exemplo", "cnpj": "11444777000161" },
  "instituicao": { "tipo_instituicao": "ONG" }
}
```

Na etapa futura de implementação mobile, a estrutura atual de src/mobile/mobile/src/ permite colocar types/interfaces em src/mobile/mobile/src/types/api.ts e fixtures em src/mobile/mobile/src/mocks/usuarios.ts, fora de src/app/ (usado pelo Expo Router para telas). **Nenhum arquivo TypeScript é criado nesta etapa.**
