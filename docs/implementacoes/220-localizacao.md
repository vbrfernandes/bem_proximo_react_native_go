# Implementação da issue 220 — localização e mapa

Data: 29/11/2026 (America/Sao_Paulo). Branch: `task-INT-02-localizacao-mapa`. Base incorporada por fast-forward: `release` em `6a50826`. Dois commits próprios, separados entre backend/contratos e mobile.

## Entrega

Preferências independentes persistidas, inicialmente desligadas; permissão do sistema e consentimento compartilhados entre as telas 10/38, mapa e Explorar; timeout, expiração e invalidação de respostas antigas do GPS; veto de revogação offline separado por conta. Geocodificação automática de endereços novos/antigos por gateway configurável aprovado neste chat. Sem URL, não há envio de endereços. Alterações de endereço invalidam o ponto anterior.

A consulta canônica de oportunidades fornece pontos públicos permitidos, raio em metros e distância PostGIS, reutilizando filtros, paginação, UUIDs, status, endereço selecionado e expiração. Coordenadas residenciais são aproximadas por grade estável de 0,02°; instituições autorizadas usam pontos exatos. Distâncias também usam o ponto público, evitando triangulação da residência. Mapa usa Leaflet empacotado e somente pontos públicos no HTML, sem GPS do dispositivo. Próximos abre a ordenação real em Explorar; sem GPS a busca manual permanece disponível.

O contrato completo, incluindo campos, unidades, limites e privacidade, está em `docs/15-Contratos da API.md`. Não foram incorporados commits das branches de doações/avaliações/categorias; os filtros e serviços existentes da release foram preservados, sem substituir integrações por mocks. A conciliação futura da PR de categorias deve preservar os novos campos `raioMetros` e `proximidade` em FiltrosExplorar.

## Verificações locais

- `go test ./... -count=1` e `go vet ./...` aprovados.
- Todas as migrations aplicadas somente em PostgreSQL/PostGIS descartável (`bp-220-ci`, porta local 55432, banco `bemproximo_ci`).
- `BEMPROXIMO_TEST_DATABASE_URL=postgres://postgres:postgres@localhost:55432/bemproximo_ci?sslmode=disable BEMPROXIMO_TEST_DB_CONFIRM=sim go test -p 1 ./internal/httpapi ./internal/oportunidades ./internal/enderecos ./internal/publicacoes ./internal/conversas -count=1` aprovado.
- Nova integração verifica preferências e validação/autorização HTTP, quatro tipos, privacidade, pontos institucionais, distâncias, raio, ordenação, paginação, revogação, busca manual, expiração, invalidação do endereço, geocodificação/repetição e privilégios Data API.
- `tsc --noEmit` aprovado.
- 33 testes mobile aprovados nos scripts `test-localizacao`, `test-detalhes-publicacao`, `test-contato-publicacao`, `test-edicao-campanha` e `test-finalizacao-doacoes`.
- ESLint com `eslint-config-expo/flat`: novos módulos e demais arquivos alterados aprovados; Explorar e FiltrosExplorar mantêm apontamentos anteriores de `set-state-in-effect`. Comparação do lint global com a mesma configuração e a base `6a50826`: 20 erros e 7 avisos em ambas, sem novos diagnósticos. Manutenção global continua na issue 285.
- Workflows de backend e mobile incluem as novas regressões. Publicação de branch não equivale a CI remota aprovada.

## Pendências e limites reais

- Configurar um gateway aprovado em `GEOCODIFICACAO_URL` e, se necessário, `GEOCODIFICACAO_TOKEN` apenas no backend. O adaptador está implementado e validado com HTTP controlado; nenhum provedor externo real foi configurado ou homologado.
- Aplicar a migration e implantar backend/mobile posteriormente, pelo fluxo de integração. **Nenhuma migration aplicada no Supabase compartilhado; nenhum merge em release.**
- CTs oficiais, homologação Android/iOS e revisão visual em dispositivos permanecem na issue de testes conforme decisão aprovada; não foram declarados executados.
- `supabase db advisors --type security` tentou o stack local padrão e retornou `DbConnectError` / `connect ECONNREFUSED 127.0.0.1:54322`. A CLI não ofereceu `--db-url` nesse comando. RLS e privilégios da nova tabela foram verificados diretamente no PostgreSQL descartável e pela integração; não há declaração de aprovação dos advisors.
- Documentos legais continuam no escopo da issue 297; a tela preserva a indicação de indisponibilidade existente.

## Arquivos alterados

- `.github/workflows/backend-go.yml`
- `.github/workflows/mobile-typescript.yml`
- `docs/15-Contratos da API.md`
- `docs/implementacoes/220-localizacao.md`
- `src/backend/.env.example`
- `src/backend/internal/geocodificacao/worker.go`
- `src/backend/internal/geocodificacao/worker_test.go`
- `src/backend/internal/httpapi/localizacao.go`
- `src/backend/internal/httpapi/localizacao_integracao_test.go`
- `src/backend/internal/httpapi/oportunidades_routes.go`
- `src/backend/internal/httpapi/oportunidades_routes_test.go`
- `src/backend/internal/httpapi/routes.go`
- `src/backend/internal/oportunidades/repositorio.go`
- `src/backend/main.go`
- `src/mobile/mobile/scripts/test-localizacao.cjs`
- `src/mobile/mobile/src/app/_layout.tsx`
- `src/mobile/mobile/src/app/principal/explorar.tsx`
- `src/mobile/mobile/src/modules/autenticacao/screens/permissao-localizacao/PermissaoLocalizacaoScreen.tsx`
- `src/mobile/mobile/src/modules/explorar/FiltrosExplorar.tsx`
- `src/mobile/mobile/src/modules/inicio-principal/screens/InicioPrincipalScreen.tsx`
- `src/mobile/mobile/src/modules/localizacao/LocalizacaoContext.tsx`
- `src/mobile/mobile/src/modules/mapa/screens/mapa/MapaScreen.tsx`
- `src/mobile/mobile/src/modules/mapa/vendor/LICENSE`
- `src/mobile/mobile/src/modules/mapa/vendor/leaflet.ts`
- `src/mobile/mobile/src/modules/oportunidades/service.ts`
- `src/mobile/mobile/src/modules/oportunidades/types.ts`
- `src/mobile/mobile/src/modules/perfil/screens/privacidade-localizacao/PrivacidadeLocalizacaoScreen.tsx`
- `src/supabase/migrations/20261129025617_localizacao_privacidade.sql`
