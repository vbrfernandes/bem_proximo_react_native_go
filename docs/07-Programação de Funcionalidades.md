# Programação de Funcionalidades

## 1. Introdução

Este documento apresenta o desenvolvimento das funcionalidades do projeto Bem Próximo durante a Etapa 3, registrando a estrutura da aplicação, os recursos implementados, as tecnologias utilizadas, os testes realizados e as funcionalidades que ainda precisam ser concluídas.

O Bem Próximo é uma aplicação voltada à conexão entre pessoas, instituições e organizações, facilitando a divulgação de necessidades e ofertas de itens, além da comunicação entre os participantes.

O desenvolvimento está dividido entre a aplicação mobile, o backend e a estrutura do banco de dados.

As funcionalidades são classificadas conforme seu estágio atual:

- **Implementada:** funcionalidade desenvolvida e disponível no código.
- **Em desenvolvimento:** funcionalidade que ainda precisa de implementação, integração ou complementação e será concluída nas próximas etapas do projeto.

## 2. Foco do desenvolvimento nesta entrega

Nesta etapa do projeto, o desenvolvimento foi concentrado principalmente no fluxo de autenticação dos usuários, contemplando as funcionalidades de login e cadastro.

O trabalho também priorizou a compatibilidade entre as diferentes partes da aplicação, buscando garantir que a estrutura do banco de dados estivesse alinhada às necessidades do backend e aos dados exigidos pelo frontend.

Essa integração envolve a definição e adequação dos modelos de dados, dos campos necessários para cada tipo de conta e das estruturas utilizadas na comunicação entre as camadas da aplicação.

O objetivo foi estabelecer uma base consistente para o funcionamento dos fluxos de autenticação e cadastro, permitindo que as próximas etapas avancem na integração completa entre frontend, backend e banco de dados.

## 3. Organização do código e padrões de desenvolvimento

O projeto utiliza uma organização modular, separando as responsabilidades da aplicação mobile, do backend e do banco de dados.

### 3.1. Aplicação mobile

A aplicação mobile está localizada em:

`src/mobile/mobile/`

Sua estrutura principal está organizada da seguinte maneira:

| Diretório | Responsabilidade |
|---|---|
| `src/app/` | Rotas e pontos de entrada das telas, utilizando Expo Router. |
| `src/modules/` | Módulos organizados por funcionalidade. |
| `src/components/` | Componentes reutilizáveis. |
| `src/styles/` | Tokens e configurações visuais. |
| `src/types/` | Tipos e contratos utilizados pela aplicação. |
| `src/mocks/` | Dados simulados utilizados durante o desenvolvimento. |

A aplicação utiliza React Native, Expo e TypeScript.

Os componentes e telas seguem o padrão de nomenclatura PascalCase, enquanto funções e variáveis utilizam camelCase.

### 3.2. Backend

O backend está localizado em:

`src/backend/`

A estrutura principal está organizada da seguinte forma:

| Diretório ou arquivo | Responsabilidade |
|---|---|
| `main.go` | Inicialização da aplicação. |
| `internal/config/` | Configurações da aplicação. |
| `internal/auth/` | Verificação de autenticação. |
| `internal/httpapi/` | Rotas e tratamento das requisições HTTP. |
| `internal/perfil/` | Regras e operações relacionadas ao perfil. |
| `internal/usuarios/` | Modelos e operações relacionadas aos usuários. |
| `internal/database/` | Conexão e gerenciamento do banco de dados. |
| `internal/validacao/` | Validações de dados. |

O backend utiliza Go e Gin para disponibilizar os endpoints HTTP.

As convenções adotadas pelo projeto também estão descritas na [Estratégia de Organização de Codificação](03-Metodologia.md#estratégia-de-organização-de-codificação).

As operações com o banco utilizam consultas parametrizadas, e as regras de negócio são separadas dos handlers HTTP.

### 3.3. Banco de dados

O projeto utiliza PostgreSQL por meio do Supabase, com suporte à extensão PostGIS para recursos relacionados à localização geográfica.

As alterações da estrutura do banco são organizadas em migrations versionadas no diretório:

`src/supabase/migrations/`

O modelo físico e as decisões de arquitetura estão documentados em [05 - Arquitetura da Solução](05-Arquitetura%20da%20Solução.md).

## 4. Funcionalidades desenvolvidas

### 4.1. Cadastro e autenticação de usuários

**Status: Em desenvolvimento.**

Foram desenvolvidas telas e componentes relacionados ao fluxo de cadastro e autenticação.

Principais arquivos:

- `src/mobile/mobile/src/modules/autenticacao/`
- `src/mobile/mobile/src/app/autenticacao/`

Entre as telas desenvolvidas estão:

- Login.
- Escolha do tipo de conta.
- Cadastro de pessoa física.
- Cadastro de organização.
- Confirmação de e-mail.
- Recuperação de senha.
- Permissão de localização.

A interface de login está desenvolvida, mas a integração da autenticação mobile com o Supabase Auth ainda precisa ser concluída.

O backend possui estrutura de verificação de tokens do Supabase, mas o fluxo completo de cadastro, login e recuperação de senha ainda precisa ser integrado à aplicação mobile.

### 4.2. Perfil do usuário

**Status: Em desenvolvimento.**

Foi desenvolvida a interface de visualização e edição do perfil do usuário.

Principais arquivos:

- `src/mobile/mobile/src/modules/perfil/screens/perfil/PerfilScreen.tsx`
- `src/mobile/mobile/src/modules/perfil/services/perfil.ts`
- `src/mobile/mobile/src/modules/perfil/components/`

A interface permite visualizar e editar informações do perfil.

Atualmente, o serviço mobile utiliza dados simulados (mocks), mantendo as alterações em memória durante a execução da aplicação. A integração com o backend ainda precisa ser realizada.

No backend, foram implementadas as seguintes operações:

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/usuarios/me` | Consulta o perfil do usuário autenticado. |
| PATCH | `/usuarios/me` | Atualiza informações do perfil do usuário autenticado. |

Essas rotas são protegidas pela verificação do token de autenticação.

A implementação pode ser consultada em:

- `src/backend/internal/httpapi/perfil_routes.go`
- `src/backend/internal/httpapi/perfil.go`
- `src/backend/internal/httpapi/perfil_patch.go`
- `src/backend/internal/perfil/`

A integração completa entre a interface mobile e a API, assim como as demais operações do fluxo de perfil, ainda precisa ser concluída.

### 4.3. Navegação principal

**Status: Em desenvolvimento.**

A estrutura de navegação principal da aplicação mobile foi desenvolvida na [PR #199](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/199), com integração prevista à `release`, e inclui acesso às seguintes áreas:

- Início.
- Explorar.
- Mapa.
- Mensagens.
- Perfil.

Os arquivos de navegação estão organizados em:

`src/mobile/mobile/src/app/principal/`

A estrutura utiliza Expo Router.

As telas e os fluxos que ainda não possuem funcionalidades completas continuarão sendo desenvolvidos nas próximas etapas.

### 4.4. Publicações, necessidades e ofertas

**Status: Em desenvolvimento.**

O banco de dados já possui migrations relacionadas às publicações, necessidades, ofertas, categorias e itens.

Essas estruturas fornecem a base para o desenvolvimento das funcionalidades de divulgação e consulta de itens.

A implementação dos fluxos completos de criação, edição, consulta e gerenciamento dessas publicações ainda precisa ser concluída e integrada à aplicação.

### 4.5. Conversas e mensagens

**Status: Em desenvolvimento.**

O banco de dados possui migrations relacionadas às conversas, participantes e mensagens.

Essas estruturas permitem organizar a persistência das informações necessárias para a comunicação entre os usuários.

A integração completa da funcionalidade de mensagens com a aplicação mobile ainda precisa ser concluída.

### 4.6. Doações e avaliações

**Status: Em desenvolvimento.**

Existem migrations relacionadas às doações, itens de doação e avaliações.

Essas estruturas representam a base de dados para o gerenciamento de doações e avaliações entre os participantes.

Os fluxos completos dessas funcionalidades ainda precisam ser desenvolvidos e integrados.

### 4.7. Campanhas e denúncias

**Status: Em desenvolvimento.**

O banco de dados possui uma migration relacionada às campanhas e denúncias.

A interface e os fluxos completos para gerenciamento dessas funcionalidades ainda precisam ser desenvolvidos ou integrados.

## 5. Banco de dados e persistência

O banco de dados utiliza PostgreSQL, disponibilizado pelo Supabase, com suporte a PostGIS.

A estrutura está organizada por migrations SQL em:

`src/supabase/migrations/`

Entre as estruturas contempladas pelas migrations estão:

- Usuários.
- Endereços.
- Publicações.
- Categorias.
- Itens.
- Necessidades.
- Ofertas.
- Conversas.
- Participantes de conversas.
- Mensagens.
- Doações.
- Itens de doação.
- Avaliações.
- Campanhas e denúncias.

O modelo físico está documentado em [05 - Arquitetura da Solução](05-Arquitetura%20da%20Solução.md).

As migrations são responsáveis pelas alterações estruturais do banco de dados.

Também existem scripts SQL de apoio aos testes em `src/supabase/tests/`, incluindo dados utilizados como preparação para testes automatizados.

### 5.1. Scripts SQL DML (Etapa 3)


A issue [#120](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/120) documenta exemplos de `INSERT`, `SELECT`, `UPDATE` e `DELETE` compativeis com o modelo fisico PostgreSQL/Supabase. Os scripts estao em [`src/supabase/dml/`](../src/supabase/dml/), com [instrucoes, ordem, pre-requisitos e limites](../src/supabase/dml/README.md).

A validacao automatizada usa exclusivamente PostgreSQL/PostGIS descartavel no GitHub Actions, aplica as migrations de `src/supabase/migrations/`, executa os scripts com `ON_ERROR_STOP=1` e faz `ROLLBACK`. Nao insere dados no Supabase compartilhado. Consultas de cadastro e perfil ja possuem implementacoes no backend Go; exemplos de publicacoes/interacoes demonstram o esquema e nao devem ser confundidos com funcionalidades de API/tela concluídas. As evidencias de execucao devem ser consultadas nos logs da workflow de seguranca do Supabase.

**Evidencia registrada:** [GitHub Actions #42404595758](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/actions/runs/42404595758), concluido com sucesso em 07/11/2026; os tres scripts DML retornaram `OK` apos `ROLLBACK`, e a regressao de seguranca tambem foi aprovada.

Esses exemplos estão implementados na branch da [PR #198](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/198), ainda pendente de integração à `release`. Não representam, por si só, a conclusão das APIs ou dos fluxos mobile correspondentes.

## 6. Testes e evidências de execução

Foram realizadas verificações locais no backend utilizando as ferramentas oficiais do Go.

### 6.1. Testes automatizados

Foi executado o comando:

`go test ./...`

O ambiente Windows conseguiu executar os testes dos seguintes pacotes:

| Pacote | Resultado |
|---|---|
| `internal/config` | Aprovado |
| `internal/database` | Aprovado |
| `internal/perfil` | Aprovado |
| `internal/usuarios` | Aprovado |
| `internal/validacao` | Aprovado |
| `internal/auth` | Não executado: bloqueio de segurança do Windows |
| `internal/httpapi` | Não executado: bloqueio de segurança do Windows |

**Observação:** Os pacotes `internal/auth` e `internal/httpapi` não tiveram seus testes executados porque o Controle de Aplicativo do Windows bloqueou a execução dos arquivos de teste. Portanto, não é possível afirmar que esses dois pacotes foram aprovados ou reprovados.

### 6.2. Análise estática

Foi executado:

`go vet ./...`

O comando foi concluído sem apresentar mensagens de erro.

Essa ferramenta verifica possíveis problemas no código Go.

### 6.3. Verificação de formatação

Foi executado:

`gofmt -l internal/database internal/usuarios`

A verificação identificou arquivos que ainda não seguem completamente a formatação padrão do Go.

Os arquivos identificados foram:

- `internal/database/pool.go`
- `internal/database/pool_integracao_test.go`
- `internal/database/pool_test.go`
- `internal/usuarios/modelos.go`
- `internal/usuarios/repositorio.go`
- `internal/usuarios/repositorio_integracao_test.go`
- `internal/usuarios/repositorio_test.go`
- `internal/usuarios/validacao.go`

Esses arquivos precisam de ajustes de formatação.

### 6.4. Integração contínua

O projeto possui configuração de integração contínua no arquivo:

`.github/workflows/backend-go.yml`

O workflow está configurado para executar verificações automatizadas, incluindo:

- Verificação de formatação com `gofmt`.
- Testes automatizados com `go test`.
- Análise estática com `go vet`.
- Testes de integração utilizando PostgreSQL e PostGIS.

A existência dessa configuração não significa que todas as etapas já foram aprovadas no GitHub Actions. Os resultados das execuções remotas devem ser consultados no próprio repositório.

## 7. Acompanhamento do desenvolvimento

O acompanhamento das funcionalidades e dos requisitos é realizado por meio das issues, branches e pull requests do GitHub.

A relação entre os objetivos, histórias de usuário, requisitos funcionais, requisitos não funcionais e atividades de desenvolvimento está registrada na [14 - Matriz de Rastreabilidade](14-Matriz%20de%20Rastreabilidade.md).

As contribuições individuais devem ser acompanhadas pelos respectivos registros de tarefas, commits e pull requests, sem atribuir responsabilidades que não tenham sido definidas pela equipe.

## 8. Limitações e próximas etapas

As principais atividades que ainda precisam de continuidade são:

- Concluir a integração da autenticação mobile com o Supabase Auth.
- Integrar a tela de perfil aos endpoints do backend.
- Completar o fluxo de cadastro de usuários e perfis.
- Desenvolver e integrar os fluxos de publicação de necessidades e ofertas.
- Completar as funcionalidades de conversas e mensagens.
- Desenvolver os fluxos de doações e avaliações.
- Concluir as funcionalidades de campanhas e denúncias.
- Realizar testes funcionais e de integração dos fluxos completos.
- Resolver os bloqueios de execução dos testes no ambiente Windows.
- Ajustar a formatação dos arquivos Go identificados pelo `gofmt`.
- Verificar os resultados das execuções do GitHub Actions.

Essas atividades serão desenvolvidas e verificadas nas próximas etapas do projeto, conforme a divisão de tarefas da equipe.

## 9. Instruções para verificação

Para verificar o backend localmente, é necessário ter o Go instalado.

A partir do diretório `src/backend`, podem ser executados os seguintes comandos:

**Executar os testes automatizados:**

`go test ./...`

**Executar a análise estática:**

`go vet ./...`

**Verificar a formatação:**

`gofmt -l internal/database internal/usuarios`

Para verificar a aplicação mobile, é necessário ter o Node.js e as dependências instaladas no diretório `src/mobile/mobile`.

Os comandos de verificação disponíveis incluem:

`npm run lint`

`npx tsc --noEmit`

Os resultados devem ser registrados conforme a execução efetivamente realizada.

## 10. Referências

- [03 - Metodologia](03-Metodologia.md)
- [05 - Arquitetura da Solução](05-Arquitetura%20da%20Solução.md)
- [08 - Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md)
- [09 - Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md)
- [14 - Matriz de Rastreabilidade](14-Matriz%20de%20Rastreabilidade.md)
- [15 - Contratos da API](15-Contratos%20da%20API.md)
- `.github/workflows/backend-go.yml`
- `src/mobile/mobile/`
- `src/backend/`
- `src/supabase/migrations/`
