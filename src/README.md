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
```

A chave publicável pode ser obtida no painel do projeto Supabase em **Settings > API Keys**.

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

## Estrutura inicial de autenticação

O Supabase Auth mantém as identidades dos usuários em `auth.users`.

Os dados adicionais do perfil são armazenados em:

```text
public.profiles
```

O identificador `profiles.id` referencia `auth.users.id`.

A tabela possui Row Level Security (RLS) habilitado e políticas para que usuários autenticados possam consultar, criar e atualizar o próprio perfil.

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

O backend será disponibilizado em:

```text
http://localhost:8080
```

## Verificação

Para verificar se o backend iniciou corretamente, acesse:

```text
http://localhost:8080/health
```

Ou execute:

```bash
curl http://localhost:8080/health
```

Resposta esperada:

```json
{
  "status": "ok"
}
```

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
│   └── main.go
├── supabase/
│   ├── migrations/
│   └── config.toml
├── docker-compose.yml
├── package.json
└── README.md
```