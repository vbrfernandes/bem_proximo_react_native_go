# Programação de Funcionalidades

## 1. Introdução

Este documento apresenta as funcionalidades do Bem Próximo na Etapa 4, sua organização e as evidências disponíveis. O aplicativo conecta pessoas e instituições para divulgar necessidades, ofertas e campanhas e acompanhar doações.

**Referência: 29/11/2026.** “Integrada” indica conexão entre aplicativo e serviços; a aprovação dos testes é registrada separadamente. Entregas em revisão e interfaces ainda sem persistência são identificadas nas seções correspondentes.

## 2. Foco do desenvolvimento nesta entrega

A Etapa 4 amplia os fluxos de conta com publicações, pesquisa, perfil institucional, endereços e mensagens. Doações, avaliações, denúncias, mapa integrado e histórico persistido de publicações têm entregas em revisão.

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
| `internal/enderecos/` | Endereços do usuário e consulta de CEP. |
| `internal/oportunidades/` | Pesquisa, listagens, detalhes e perfil institucional. |
| `internal/publicacoes/` | Criação e gerenciamento das publicações. |
| `internal/conversas/` | Conversas e mensagens. |

O backend utiliza Go e Gin para disponibilizar os endpoints HTTP.

As operações com o banco utilizam consultas parametrizadas, e as regras de negócio são separadas dos handlers HTTP.

### 3.3. Banco de dados

O projeto utiliza PostgreSQL por meio do Supabase, com suporte à extensão PostGIS para recursos relacionados à localização geográfica.

As alterações da estrutura do banco são organizadas em migrations versionadas no diretório:

`src/supabase/migrations/`

O modelo físico e as decisões de arquitetura estão documentados em [05 - Arquitetura da Solução](05-Arquitetura%20da%20Solução.md).

## 4. Funcionalidades desenvolvidas

### 4.1. Cadastro e autenticação de usuários

**Status: integrado.**

O cadastro de pessoa física e organização utiliza o Supabase Auth e grava o perfil pela API Go. Confirmação de e-mail, reenvio de código, login, restauração da sessão, proteção de rotas e logout estão implementados. A recuperação de senha usa código por e-mail e permite definir nova senha ([PR #279](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/279)).

A lógica está em `src/mobile/mobile/src/modules/autenticacao/`; as rotas protegidas da API validam o token da sessão.

### 4.2. Perfil do usuário

**Status: consulta, edição, endereços e alterações de senha/e-mail integrados; exclusão depende de habilitação.**

O perfil consulta e salva dados pela API Go. O aplicativo também permite gerenciar endereços, definir o principal e consultar CEP. A senha autenticada é alterada pelo Supabase Auth, assim como o e-mail, que exige confirmação no endereço atual e no novo ([PRs #268](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/268) e [#252](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/252)).

A exclusão lógica possui implementação no aplicativo e na API, mas sua disponibilidade depende da habilitação nas duas camadas. Os contratos e as condições estão em [15 - Contratos da API](15-Contratos%20da%20API.md).

### 4.3. Navegação principal

**Status: navegação implementada; integração do mapa em revisão.**

O Expo Router organiza o acesso a Início, Explorar, Mapa, Mensagens e Perfil em `src/mobile/mobile/src/app/principal/`. Início consulta oportunidades reais; Explorar oferece pesquisa, filtros e categorias do catálogo. A integração de localização, privacidade e mapa está na [PR #303](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/303).

### 4.4. Publicações, necessidades e ofertas

**Status: criação, consulta, edição e cancelamento integrados; histórico persistido em revisão.**

Necessidades, ofertas e campanhas são criadas com itens e endereço, consultadas nas listagens e detalhes e gerenciadas pelo responsável. O perfil público institucional apresenta dados, publicações e avaliações disponíveis. A criação está documentada na [PR #276](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/276).

A interface de acompanhamento já foi incorporada, mas o histórico ainda é composto a partir dos dados atuais da publicação. O registro persistido dos eventos e a integração das situações derivadas de doações estão na [PR #306](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/306).

### 4.5. Conversas e mensagens

**Status: integrado; validação dos cenários completos continua nos registros de testes.**

O aplicativo inicia conversas a partir das publicações, lista conversas e envia/consulta mensagens pela API Go. O acesso é restrito aos participantes. A implementação está na [PR #277](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/277), com ajustes de contato e sessão na [PR #298](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/298).

### 4.6. Doações e avaliações

**Status: interfaces disponíveis; integração real em revisão.**

Negociação, confirmação e histórico de doações possuem interfaces com estado local. A persistência e as regras das doações estão na [PR #299](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/299); o envio real de avaliações de doações e instituições está na [PR #300](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/300). Essas entregas ainda não representam fluxos integrados na versão de referência.

### 4.7. Campanhas e denúncias

**Status: campanhas integradas; envio real de denúncias em revisão.**

Campanhas têm criação, consulta e gerenciamento, incluindo expiração automática ([PR #289](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/289)). A interface de denúncia está disponível; persistência, autorização e tratamento de reenvio fazem parte da PR #300, citada acima.

## 5. Banco de dados e persistência

O PostgreSQL do Supabase armazena contas, endereços, publicações, itens, conversas, doações, avaliações e denúncias, com PostGIS para localização. O esquema evolui em `src/supabase/migrations/`; modelo físico e relações estão em [05 - Arquitetura da Solução](05-Arquitetura%20da%20Solução.md). As fixtures e verificações de banco ficam em `src/supabase/tests/`.

### 5.1. Scripts SQL DML (Etapa 4)

A issue [#120](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/120) documenta exemplos de `INSERT`, `SELECT`, `UPDATE` e `DELETE` compativeis com o modelo fisico PostgreSQL/Supabase. Os scripts estao em [`src/supabase/dml/`](../src/supabase/dml/), com [instrucoes, ordem, pre-requisitos e limites](../src/supabase/dml/README.md).

A validacao automatizada usa exclusivamente PostgreSQL/PostGIS descartavel no GitHub Actions, aplica as migrations de `src/supabase/migrations/`, executa os scripts com `ON_ERROR_STOP=1` e faz `ROLLBACK`. Nao insere dados no Supabase compartilhado. Consultas de cadastro e perfil ja possuem implementacoes no backend Go; exemplos de publicacoes/interacoes demonstram o esquema e nao devem ser confundidos com funcionalidades de API/tela concluídas. As evidencias de execucao devem ser consultadas nos logs da workflow de seguranca do Supabase.

**Atualização da Etapa 4:** os exemplos incluem endereço principal, preferências de localização, exclusão lógica, cancelamento com histórico, negociação e avaliações institucionais/de doações. A validação local de 29/11/2026 aplicou as 27 migrations e executou os três scripts e a regressão de segurança em PostgreSQL/PostGIS descartável, com sucesso e rollback. Procedimento e limites no README dos scripts.

**Evidencia registrada:** [GitHub Actions #42404595758](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/actions/runs/42404595758), concluido com sucesso em 07/11/2026; os tres scripts DML retornaram `OK` apos `ROLLBACK`, e a regressao de seguranca tambem foi aprovada.

Esses exemplos representam operações sobre o modelo físico em banco descartável; não significam que as APIs ou telas correspondentes estejam concluídas.

## 6. Testes e evidências de execução

Os resultados funcionais estão em [09 - Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md), e as avaliações de uso em [11 - Registro de Testes de Usabilidade](11-Registro%20de%20Testes%20de%20Usabilidade.md). A atualização desses registros acompanha as entregas; pendências antigas devem ser confrontadas com novas execuções.

A CI do backend executa testes Go, análise estática, formatação e verificações de integração em PostgreSQL/PostGIS temporário. A verificação de TypeScript da [execução #46303693250](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/actions/runs/46303693250), referente ao catálogo de filtros, foi aprovada. Cada execução comprova somente o conjunto verificado naquela versão.

A validação manual dos fluxos permanece vinculada às evidências dos registros de testes.

## 7. Acompanhamento do desenvolvimento

Issues e pull requests registram atividades e entregas. O quadro e as contribuições individuais são acompanhados em [03 - Metodologia](03-Metodologia.md); a atualização da Etapa 4 é tratada na [issue #238](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/238). A [14 - Matriz de Rastreabilidade](14-Matriz%20de%20Rastreabilidade.md) relaciona requisitos e atividades e também precisa acompanhar as entregas.

## 8. Limitações e próximas etapas

- Concluir a revisão e a integração de doações, avaliações, denúncias, mapa e histórico persistido de publicações.
- Completar os testes de integração e de uso, registrando resultados, falhas e retestes.
- Consolidar o quadro e as contribuições da Etapa 4 no acompanhamento da equipe.

## 9. Instruções para verificação

Para verificar o backend localmente, é necessário ter o Go instalado.

A partir do diretório `src/backend`, podem ser executados os seguintes comandos:

**Executar os testes automatizados:**

`go test ./...`

**Executar a análise estática:**

`go vet ./...`

**Verificar a formatação:**

`gofmt -l internal/`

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
