# REV-BASE01 — Revisão da estrutura técnica (Etapa 3)

**Issue:** [#119](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/119)  
**Data da inspeção:** 02/11/2026  
**Referências:** estrutura inicial da `main` e implementação disponível na `release` nesta data.

## Escopo e método

Foi realizada uma **inspeção estática dos arquivos versionados no GitHub**, incluindo comparação das pastas principais entre `main` e `release`, configurações, testes existentes e rotas declaradas no código. Não foram usados segredos do Supabase, executado o aplicativo Expo em um dispositivo nem iniciado o Docker/Go com conexão real ao banco. Portanto, inspeção de configuração **não equivale a teste de execução ou homologação**.

## Inventário verificado

| Camada | Evidência versionada na `release` | Situação |
|---|---|---|
| Backend | [`main.go`](../src/backend/main.go), [`internal/`](../src/backend/internal), [`go.mod`](../src/backend/go.mod) | API Go/Gin com configuração, middleware Auth e `GET /health`; componentes de persistência existentes |
| Health | [`routes.go`](../src/backend/internal/httpapi/routes.go), [`routes_test.go`](../src/backend/internal/httpapi/routes_test.go) | Código prevê `200` com serviços acessíveis e `503` para falhas; cenários têm testes unitários escritos |
| Contêiner | [`Dockerfile`](../src/backend/Dockerfile), [`docker-compose.yml`](../src/docker-compose.yml), [`.env.example`](../src/backend/.env.example) | Configuração de build e porta presente; inicialização não foi testada nesta revisão |
| Dados | [`database/pool.go`](../src/backend/internal/database/pool.go), [`usuarios/repositorio.go`](../src/backend/internal/usuarios/repositorio.go), [`migrations/`](../src/supabase/migrations) | Pool pgx, transações de cadastro e esquema versionado disponíveis |
| Mobile | [`src/app/`](../src/mobile/mobile/src/app), [`modules/`](../src/mobile/mobile/src/modules), [`package.json`](../src/mobile/mobile/package.json) | Expo Router com telas do Bem Próximo para início e autenticação; execução não testada |
| Instruções | [`src/README.md`](../src/README.md), [`src/mobile/mobile/README.md`](../src/mobile/mobile/README.md) | README principal descreve Go/Supabase; README do mobile precisava sair do template (corrigido nesta PR) |
| CI | [`.github/workflows/backend-go.yml`](../.github/workflows/backend-go.yml) | Workflow de testes Go e banco PostgreSQL efêmero versionado; não há workflow de frontend nessa pasta no retrato analisado |

Na `main`, a estrutura base de `src/backend` ainda contém apenas os arquivos de inicialização (`main.go`, `Dockerfile`, `go.mod` etc.) e a pasta do mobile contém rotas demonstrativas. A `release` possui pacotes Go adicionais, migrations e telas reais. Por isso, a revisão da Etapa 3 usa **a `release` para avaliar o desenvolvimento atual**, preservando a distinção da base inicial em `main`.

## Checklist da issue

| Verificação solicitada | Resultado desta revisão | Evidência / ação seguinte |
|---|---|---|
| Backend inicia e `GET /health` responde | **Pendente de execução real** | Implementação e testes de rota conferidos em `internal/httpapi`; executar `curl` no ambiente configurado |
| Versões, Docker, Compose, variáveis | **Revisado estaticamente** | Go `1.27.1` em `go.mod` e imagem `golang:1.27-alpine`; Compose publica `8080:8080`, requer `src/backend/.env` e não sobe Supabase local |
| Expo inicia em desenvolvimento | **Pendente de execução real** | Projeto Expo / React Native existe, com scripts em `package.json`; seguir README mobile e registrar captura no dispositivo ou web |
| Componentes e telas de demonstração | **Identificados** | `src/mobile/mobile/src/app/explore.tsx` ainda contém instruções e imagens do starter Expo; revisar uso antes de remover |
| Organização e nomenclatura | **Revisado estaticamente** | `src/mobile/mobile` duplica o nome do diretório; mudança de caminho afetaria imports, documentação e comandos; não renomear nesta issue |
| `src/README.md` | **Complementado** | Instruções do mobile adicionadas no README principal e README específico atualizado sem alterar código funcional |
| Evidências, pendências e issues | **Registradas** | Este relatório distingue conferência de código, testes existentes e verificações ainda não realizadas |

## Verificações automatizadas existentes (não reexecutadas nesta revisão)

- O workflow [`Backend Go`](../.github/workflows/backend-go.yml) inclui `go test ./... -count=1`, `go vet ./...`, checagem com `gofmt` e execução de testes integrados em banco PostgreSQL/PostGIS temporário. A existência do workflow não comprova, por si só, que uma execução recente foi aprovada.
- Os testes [`routes_test.go`](../src/backend/internal/httpapi/routes_test.go) cobrem respostas de sucesso, indisponibilidade do PostgreSQL/Auth e ausência de exposição de detalhes internos. Esses testes usam dependências simuladas, não a instância real do Supabase.
- O arquivo [`repositorio_integracao_test.go`](../src/backend/internal/usuarios/repositorio_integracao_test.go) possui teste de persistência condicionado a variáveis e a um banco de desenvolvimento; o workflow prepara um serviço descartável e executa o teste com dados fictícios.
- PRs em revisão, como [#171](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/171) (API de perfil), [#174](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/174) (segurança/CI) e [#193](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/193) (infraestrutura), **não são contabilizadas como incorporadas à `release`**.

## Pendências e encaminhamentos

1. **Executar backend e Docker num ambiente de desenvolvimento**: configurar `src/backend/.env` sem versioná-lo, executar `cd src && docker compose up --build` e confirmar `GET http://localhost:8080/health`. Registrar data, saída sem segredos e estado dos serviços. `200` depende da disponibilidade do PostgreSQL e Supabase Auth; `503` pode indicar falha externa.
2. **Executar Expo no ambiente da equipe**: `cd src/mobile/mobile && npm ci && npm start`, validar a tela inicial e navegação de autenticação, registrar plataforma e captura. Se o Expo Go não atender às dependências instaladas, registrar o impedimento e usar o ambiente compatível; não presumir sucesso.
3. **Revisar starter residual no mobile**: avaliar `src/app/explore.tsx` e componentes/imagens demonstrativos após conferir referências; encaminhar limpeza às issues de telas vinculadas à [#63](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/63), sem apagar código nesta revisão.
4. **Manter a pasta `src/mobile/mobile` por enquanto**: uma reorganização exige atualização coordenada dos caminhos e não deve ser misturada com a documentação desta issue.
5. **Distinguir testes e homologação**: o workflow Go não valida o funcionamento de Docker, Expo, integração ponta a ponta com Supabase real ou dispositivos físicos. Os registros dessas execuções devem alimentar as issues [#124](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/124) e [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).
6. **Conferir CI após outros merges**: a PR #174 também altera o workflow Go; reconciliar as mudanças antes de validar a integração final.

## Conclusão

A estrutura da `release` está organizada nas camadas necessárias para a continuidade da Etapa 3 e tem testes automatizados de backend versionados. Foram corrigidas nesta revisão as instruções de desenvolvimento mobile. A **validação operacional de inicialização do Go/Docker e do Expo continua pendente**, devidamente identificada; isso não impede o uso deste documento como registro de revisão estática, mas impede declarar o checklist integralmente executado.
