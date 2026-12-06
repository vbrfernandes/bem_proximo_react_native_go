# Bem Próximo — Configuração do Ambiente

Este diretório contém os componentes da aplicação Bem Próximo, incluindo o aplicativo mobile, o backend em Go e a configuração do serviço de dados e autenticação.

## Arquitetura do ambiente

O projeto utiliza:

- **Mobile:** React Native / Expo;
- **Backend:** Go com Gin;
- **Containerização:** Docker;
- **Serviço de dados e autenticação:** Supabase Cloud;
- **Banco de dados:** PostgreSQL;
- **Recursos geoespaciais:** PostGIS;
- **Autenticação:** Supabase Auth.

O PostgreSQL e o Supabase não são executados localmente pelo Docker. O `docker-compose.yml` é utilizado para executar o backend, que recebe as configurações do Supabase por variáveis de ambiente.

## Pré-requisitos

Para executar o ambiente de desenvolvimento, instale:

- Git;
- Node.js e npm;
- Docker Desktop;
- Go, caso queira executar o backend fora do Docker.

## Instalação

Na pasta `src`, instale as dependências utilizadas pelas ferramentas do projeto:

```bash
npm install
```

## Executando o aplicativo mobile

O aplicativo Expo tem dependências próprias. Além do `npm install` acima (ferramentas da pasta `src`), instale e inicie o mobile **em sua pasta específica**, a partir da raiz do repositório:

```bash
cd src/mobile/mobile
npm ci
npm start
```

Para executar a versão web quando compatível com o ambiente: `npm run web`. Para conferir tipos TypeScript: `npx tsc --noEmit`. Essas verificações devem ser executadas e registradas; comandos documentados não constituem evidência de teste realizado.

Consulte o [README do aplicativo mobile](mobile/mobile/README.md) para estrutura, navegação e limitações da versão em desenvolvimento. A conexão com o backend Go e o Supabase real deve ser homologada separadamente.
## Configuração do Supabase

O projeto utiliza um ambiente Supabase Cloud compartilhado.

Project Ref:

```text
gfysqhlxzamqmylhohgj
```

Project URL:

```text
https://gfysqhlxzamqmylhohgj.supabase.co
```

O Supabase fornece o PostgreSQL utilizado pelo projeto.

A extensão **PostGIS** está habilitada no banco de dados para suporte aos recursos geoespaciais da aplicação.

O **Supabase Auth** é utilizado para autenticação dos usuários, inicialmente por email e senha.

## Variáveis de ambiente

O arquivo com credenciais reais não é versionado.

Crie o arquivo local a partir do exemplo:

### Windows / PowerShell

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

### Linux / macOS

```bash
cp ./backend/.env.example ./backend/.env
```

Depois, configure `backend/.env` com os valores do ambiente Supabase:

```env
APP_ENV=development
PORT=8080

SUPABASE_URL=https://gfysqhlxzamqmylhohgj.supabase.co
SUPABASE_PUBLISHABLE_KEY=SUPABASE_PUBLISHABLE_KEY
DATABASE_URL=postgresql://usuario:senha@host:5432/banco?sslmode=require
```

A chave publicável pode ser obtida no painel do projeto Supabase em **Settings > API Keys**. Copie a string PostgreSQL em **Connect** no painel do mesmo projeto; use a conexão direta se sua rede aceitar IPv6 ou o **Session pooler** se ela depender de IPv4. Substitua a senha de exemplo pela senha do banco e mantenha `sslmode=require`. Caracteres especiais da senha precisam ser codificados para uso na URL.

Não utilize a Secret Key no aplicativo cliente e não versione senhas, tokens, arquivos `.env` ou outras credenciais.

## Supabase CLI

A CLI do Supabase está disponível como dependência do projeto e pode ser executada com `npx`.

Faça login:

```bash
npx supabase login
```

Vincule o ambiente local ao projeto Supabase:

```bash
npx supabase link --project-ref gfysqhlxzamqmylhohgj
```

## Migrations

As alterações versionadas do banco ficam em:

```text
supabase/migrations/
```

Antes de aplicar novas migrations, é possível verificar o que será enviado:

```bash
npx supabase db push --dry-run
```

Para aplicar as migrations pendentes:

```bash
npx supabase db push
```

Para criar uma nova migration:

```bash
npx supabase migration new nome_da_migration
```

Migrations já aplicadas não devem ser modificadas para representar novas alterações no banco. Novas alterações devem ser registradas em novas migrations.


## Fotos de publicações

A funcionalidade de fotos de necessidades, ofertas
e campanhas utiliza armazenamento privado no Supabase,
com gerenciamento e autorização pelo backend Go.

Consulte a [documentação técnica de fotos de publicações](backend/README-fotos-publicacoes.md)
para informações sobre configuração, contratos da API,
privacidade, migrations, limpeza de arquivos e homologação.

## Responsabilidades dos componentes

A arquitetura separa autenticação, regras de negócio e persistência de dados.

### Supabase Auth

O Supabase Auth é responsável por:

- cadastro e autenticação dos usuários;
- confirmação de e-mail;
- recuperação de acesso;
- gerenciamento das sessões;
- emissão dos tokens de autenticação;
- aplicação da política de senha.

As senhas dos usuários não devem ser armazenadas nas tabelas públicas da aplicação.


#### Política de senha

A política de senha é definida e aplicada pelo Supabase Auth (RF02-T01).

| Regra | Valor |
|---|---|
| Tamanho mínimo | 8 caracteres |
| Caracteres obrigatórios | pelo menos uma letra minúscula, uma letra maiúscula e um número |
| Caracteres especiais | permitidos, mas não obrigatórios |
| Proteção contra senhas vazadas | não utilizada (disponível apenas no plano Pro do Supabase) |

A configuração está no painel do Supabase (**Authentication > Sign In / Providers > Email**) e é refletida em `supabase/config.toml` (`minimum_password_length` e `password_requirements`). As duas devem ser mantidas iguais.

O aplicativo mobile repete essas validações no cadastro para orientar o usuário antes do envio, mas a regra válida é a do Supabase Auth.

Cuidados com credenciais:

- senhas não são armazenadas nas tabelas públicas nem como `senha_hash`;
- senhas, tokens e códigos de confirmação não devem aparecer em logs nem em respostas da API;
- as configurações do Auth só podem ser alteradas por membros com papel de administrador no projeto Supabase.

### Backend Go

O backend em Go é responsável por:

- receber as requisições do aplicativo;
- validar os dados recebidos;
- validar autenticação e autorização;
- aplicar as regras de negócio;
- controlar as operações de leitura e escrita;
- acessar o PostgreSQL;
- executar consultas geoespaciais quando necessário;
- retornar respostas para o aplicativo.

As regras de negócio e operações de persistência não devem depender exclusivamente do aplicativo mobile.

### PostgreSQL / PostGIS

O PostgreSQL, disponibilizado pelo Supabase, é responsável pela persistência dos dados da aplicação.

O PostGIS complementa o PostgreSQL com recursos geoespaciais utilizados nas funcionalidades de localização, distância e proximidade.

O modelo físico e as migrations do banco devem seguir a arquitetura e a modelagem definidas na documentação do projeto.

## Conexão do backend Go com PostgreSQL

O backend em Go será responsável por realizar as operações de persistência da aplicação no PostgreSQL disponibilizado pelo Supabase.

A conexão deverá ser realizada no backend utilizando a string de conexão do PostgreSQL fornecida pelo projeto Supabase. Essa credencial deve permanecer somente no ambiente do backend e nunca deve ser exposta no aplicativo mobile.

A variável utilizada para essa conexão é:

```env
DATABASE_URL=postgresql://usuario:senha@host:porta/banco?sslmode=require
```

O backend cria um pool PostgreSQL ao iniciar. A inicialização executa uma **verificação de conexão** (`Ping`) com timeout de 3 segundos, mas uma falha temporária **não impede a API de subir**: um aviso sem dados sensíveis é registrado, e o `GET /health` continua verificando a disponibilidade. Quando o banco voltar a responder, o health check retorna HTTP 200 novamente. O pool é encerrado junto com o servidor. A string de conexão não deve aparecer em logs nem ser versionada.

### Padrão de persistência para novos serviços Go

- **Pool compartilhado:** utilize `internal/database.NewPool` na inicialização da aplicação e injete o mesmo `*pgxpool.Pool` nos repositórios; não abra um pool por requisição.
- **Verificação:** `internal/database.CheckConnection(ctx, pool)` testa a disponibilidade inicial com timeout. A criação do pool, isoladamente, não garante uma conexão ativa. O `/health` faz verificações posteriores.
- **Consultas:** use `Query`, `QueryRow` ou `Exec` do `pgx/v5` com placeholders `$1`, `$2` etc. Nunca concatene valores fornecidos pelo usuário na SQL. Confirme a quantidade de linhas afetadas em operações que exigem um registro.
- **Tipos:** IDs do Supabase Auth podem ser passados como UUID validado e consultados com `$1::uuid`; datas PostgreSQL podem ser lidas em `time.Time`. Para campos opcionais, utilize ponteiros ou tipos anuláveis, como `sql.NullString` e `sql.NullTime`, distinguindo `NULL` de string vazia.
- **Transações:** operações que gravam várias tabelas de forma indivisível devem utilizar `Begin`/`BeginTx`, `Commit` e `Rollback`. Garanta rollback em caso de falha e considere um contexto curto independente para liberá-la após cancelamento da requisição, conforme o repositório de cadastro.
- **Erros:** o repositório identifica situações próprias da funcionalidade (por exemplo, duplicidade de CPF ou e-mail), usando `pgconn.PgError`, código SQLSTATE e `errors.Is` quando necessário. A camada HTTP traduz esses erros em respostas estáveis; **não** devolva SQL, detalhes internos do driver, credenciais ou a `DATABASE_URL` ao cliente.
- **Organização:** `internal/database/` contém a infraestrutura comum; cada funcionalidade mantém os próprios modelos, validações e repositórios (ex.: `internal/usuarios/`). O módulo `database` não contém regras de negócio.

### Como testar a infraestrutura

Na pasta `src/backend`, execute:

```bash
go test ./... -count=1
go vet ./...
```

O workflow **Backend Go** aplica as migrations em PostgreSQL/PostGIS descartável e roda explicitamente `TestIntegracaoPostgresInfra`: ele exercita conexão, consulta com parâmetro e transação sem gravar dados de usuários. A configuração é limitada à base do próprio runner, sem acessar o Supabase Cloud.

Para executá-lo manualmente, configure `BEMPROXIMO_TEST_DATABASE_URL` com a URL de um **banco exclusivo de testes**, defina `BEMPROXIMO_TEST_DB_CONFIRM=sim` e rode:

```bash
go test ./internal/database -run TestIntegracaoPostgresInfra -count=1 -v
```

Sem essa configuração, o teste de integração é ignorado. Não reutilize a URL do banco compartilhado do projeto para testes.

## Validação dos tokens do Supabase Auth

A autenticação dos usuários é realizada pelo Supabase Auth.

Após uma autenticação bem-sucedida, o Supabase fornece uma sessão ao aplicativo contendo um token de acesso. Nas requisições para endpoints protegidos do backend, o aplicativo deverá enviar esse token no cabeçalho HTTP:

```text
Authorization: Bearer <access_token>
```
O backend Go consulta `GET /auth/v1/user` do Supabase Auth com a chave publicável e o token recebido. Quando o serviço confirma a sessão, o backend disponibiliza o UUID e o e-mail autenticados à rota protegida. Bearer ausente, inválido ou expirado resulta em `401 UNAUTHENTICATED`; falha na consulta ao serviço resulta em `500 INTERNAL_ERROR`.

Tokens de acesso não devem ser armazenados no repositório, incluídos em arquivos de exemplo ou registrados em logs.

> O middleware de autenticação está implementado e testado localmente. Os endpoints de perfil ainda não foram implementados, portanto não há uma rota funcional protegida para testar uma sessão real nesta etapa.

## Confirmação de e-mail por código

Ao se cadastrar, o usuário recebe um código de 6 dígitos no e-mail e precisa digitá-lo no app para confirmar a conta. A verificação do código é feita pelo próprio Supabase Auth; o código não é salvo nas tabelas da aplicação.

| Configuração | Valor |
|---|---|
| Confirmação de e-mail obrigatória | Ligada |
| Tamanho do código | 6 dígitos |
| Validade do código | 1 hora (3600 segundos) |
| Envio | SMTP do Gmail do projeto |
| Limite de envio | 30 e-mails por hora (Supabase Cloud) |

### Onde configurar no painel do Supabase

- **Authentication → Sign In / Providers → Email**: confirmação de e-mail, tamanho e validade do código.
- **Authentication → Emails → SMTP Settings**: servidor de envio (Gmail do projeto).
- **Authentication → Emails → Templates → Confirm sign up**: modelo do e-mail com o código (`{{ .Token }}`).

### Ambiente local

O `supabase/config.toml` repete essas regras (`enable_confirmations`, `otp_length`, `otp_expiry`) e aponta para o modelo em `supabase/templates/confirmation.html`. Ao alterar o painel, mantenha esses arquivos iguais.

No ambiente local, os e-mails não são enviados de verdade: eles ficam no servidor de testes do Supabase CLI, acessível em `http://127.0.0.1:54324`.

O limite de envio também está em `[auth.rate_limit]` do `config.toml` (`email_sent = 30`), igual ao painel. Localmente ele só tem efeito se um SMTP próprio for configurado em `[auth.email.smtp]`; com o servidor de testes padrão, os e-mails ficam retidos e não são enviados.

### Cuidados

- O usuário e a senha de app do SMTP ficam **somente no painel do Supabase**. Não coloque essas credenciais no `config.toml`, no `.env` versionado nem no GitHub.
- Se a senha de app for exposta, apague-a na Conta Google (Segurança → Senhas de app) e gere outra.

## Executando o backend com Docker

Certifique-se de que o Docker Desktop esteja em execução.

A partir da pasta `src`, execute:

```bash
docker compose up --build
```

O Compose carrega automaticamente as variáveis definidas em:

```text
backend/.env
```

Com o Compose atual, mantenha `PORT=8080` em `backend/.env`, pois a porta publicada pelo contêiner é `8080`.

O backend será disponibilizado em:

```text
http://localhost:8080
```

## Executando o backend sem Docker

Na pasta `src/backend`, configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `DATABASE_URL` como variáveis de ambiente do processo e execute:

```bash
go run .
```

O comando Go não carrega `backend/.env` automaticamente. A variável `PORT` é opcional nessa execução: se não for definida, o servidor utiliza `8080`. O valor deve ser um número entre 1 e 65535.

Nesta etapa, o `/health` consulta o PostgreSQL e o endpoint de saúde do Supabase Auth; operações de perfil ainda não foram implementadas. A validação de token está pronta para uso nas futuras rotas protegidas.

## Verificação

Para verificar se o backend iniciou corretamente, acesse:

```text
http://localhost:8080/health
```

Ou execute:

```bash
curl http://localhost:8080/health
```

Com PostgreSQL e Supabase Auth disponíveis, a resposta esperada é HTTP 200:

```json
{
  "status": "ok",
  "components": {
    "api": { "status": "running" },
    "configuration": { "status": "loaded" },
    "database_pool": { "status": "initialized" },
    "postgresql": { "status": "connected" },
    "supabase_auth": { "status": "connected" }
  }
}
```

Se qualquer um dos dois serviços estiver indisponível, a API continua no ar e o `/health` retorna HTTP 503, mostrando qual falhou. Por exemplo, quando o PostgreSQL não conecta:

```json
{
  "status": "unavailable",
  "components": {
    "api": { "status": "running" },
    "configuration": { "status": "loaded" },
    "database_pool": { "status": "initialized" },
    "postgresql": { "status": "unavailable", "reason": "connection_failed" },
    "supabase_auth": { "status": "connected" }
  },
  "error": { "code": "SERVICE_UNAVAILABLE", "message": "Não foi possível conectar ao PostgreSQL." }
}
```

Quando os dois serviços voltam a responder, o `/health` retorna HTTP 200 novamente. O teste do Auth confirma a disponibilidade do serviço e a aceitação da chave publicável, sem validar o login de um usuário. As respostas não expõem dados da conexão nem a chave. Os demais cenários e motivos de falha estão no contrato em `docs/15-Contratos da API.md`.

## Encerrando o ambiente

Para interromper os containers:

```bash
docker compose down
```

## Segurança

Nunca versione:

- `backend/.env`;
- senhas do PostgreSQL;
- Secret Keys do Supabase;
- tokens de autenticação;
- outras credenciais privadas.

O arquivo `backend/.env.example` deve conter apenas nomes de variáveis e valores de exemplo.

## Estrutura relacionada ao serviço de dados

```text
src/
├── backend/
│   ├── .env.example
│   ├── Dockerfile
│   ├── internal/
│   │   ├── config/
│   │   └── httpapi/
│   └── main.go
├── supabase/
│   ├── migrations/
│   └── config.toml
├── docker-compose.yml
├── package.json
└── README.md
```
