# Implementação da issue 220 — localização e mapa

Data: 29/11/2026 (America/Sao_Paulo). Branch: `task-INT-02-localizacao-mapa`. Base incorporada por fast-forward: `release` em `6a50826`. Três commits próprios: backend/contratos, mobile e integração direta com o Geoapify aprovado posteriormente. A configuração Geoapify foi feita no checkout principal, preservando o `.env` existente. Os ajustes visuais aprovados e a revisão final foram conciliados no terceiro commit para manter o limite de três commits próprios.

## Entrega

Preferências independentes persistidas, inicialmente desligadas; permissão do sistema e consentimento compartilhados entre as telas 10/38, mapa e Explorar; timeout, expiração e invalidação de respostas antigas do GPS; veto de revogação offline separado por conta. Geocodificação automática de endereços novos/antigos pelo Geoapify, com chave apenas no backend, validação de precisão e cota compartilhada padrão de 2500 tentativas por dia UTC. O gateway configurável continua disponível como alternativa. Sem chave nem URL, não há envio de endereços. Alterações de endereço invalidam o ponto anterior.

A consulta canônica de oportunidades fornece pontos públicos permitidos, raio em metros e distância PostGIS, reutilizando filtros, paginação, UUIDs, status, endereço selecionado e expiração. Coordenadas residenciais são aproximadas por grade estável de 0,02°; instituições autorizadas usam pontos exatos. Distâncias também usam o ponto público, evitando triangulação da residência. Mapa usa Leaflet empacotado e somente pontos públicos no HTML, sem GPS do dispositivo. Próximos abre a ordenação real em Explorar; sem GPS a busca manual permanece disponível.

O contrato completo, incluindo campos, unidades, limites e privacidade, está em `docs/15-Contratos da API.md`. Não foram incorporados commits das branches de doações/avaliações/categorias; os filtros e serviços existentes da release foram preservados, sem substituir integrações por mocks. A conciliação futura da PR de categorias deve preservar os novos campos `raioMetros` e `proximidade` em FiltrosExplorar.

## Interface conciliada e revisão final

Revisão baseada nas instruções de implementação 00/05, nos critérios de telas do documento 06 e nas verificações do documento 03: contratos/esquema, autorização, privacidade, dados reais, preservação dos fluxos existentes, estados de interface, fidelidade ao protótipo e regressões. Base `release` conferida novamente em `6a50826`; nenhuma alteração de outras branches foi incorporada.

O mapa possui logo, perfil, busca e filtros no padrão do Início; permanece navegável mesmo sem publicações, com busca manual e acesso à lista. Erros de consulta preservam os tiles disponíveis; falhas do mapa têm recuperação própria. Marcadores usam os símbolos dos placeholders dos cards, locais e sem consultas externas de imagens. Pontos públicos coincidentes exibem a quantidade e permitem alternar os registros reais ao tocar, preservando a grade de privacidade. A seleção usa o card compartilhado e a navegação existente. Não foi adicionado botão de voltar ao mapa, conforme ajuste aprovado. A tela de Privacidade e localização mantém descrições curtas nos controles, detalhes de tratamento em uma seção expansível inicialmente fechada e feedback de erro separado; os consentimentos e a persistência não foram alterados.

Conferência visual de desenvolvimento no simulador iPhone 16e/iOS 26.3: mapa vazio navegável, três publicações reais de teste, seleção do marcador e comparação dos ícones com o card. Isso não substitui CTs oficiais nem homologação em dispositivos.

## Verificações locais

- `go test ./... -count=1` e `go vet ./...` aprovados.
- Todas as migrations reaplicadas na revisão final em PostgreSQL/PostGIS descartável (`bp220-final-review`, porta local 55432, banco `bemproximo_ci`), removido ao terminar. Nenhuma nova escrita no Supabase compartilhado durante a revisão.
- `BEMPROXIMO_TEST_DATABASE_URL=postgres://postgres:postgres@localhost:55432/bemproximo_ci?sslmode=disable BEMPROXIMO_TEST_DB_CONFIRM=sim go test -p 1 ./internal/geocodificacao ./internal/httpapi ./internal/oportunidades ./internal/enderecos ./internal/publicacoes ./internal/conversas -count=1` aprovado.
- Nova integração verifica preferências e validação/autorização HTTP, quatro tipos, privacidade, pontos institucionais, distâncias, raio, ordenação, paginação, revogação, busca manual, expiração, invalidação do endereço, geocodificação/repetição e privilégios Data API.
- `tsc --noEmit` aprovado.
- 33 testes mobile aprovados nos scripts `test-localizacao`, `test-detalhes-publicacao`, `test-contato-publicacao`, `test-edicao-campanha` e `test-finalizacao-doacoes`.
- ESLint com `eslint-config-expo/flat`: novos módulos e demais arquivos alterados aprovados; Explorar e FiltrosExplorar mantêm apontamentos anteriores de `set-state-in-effect`. Comparação do lint global com a mesma configuração e a base `6a50826`: 20 erros e 7 avisos em ambas, sem novos diagnósticos. Manutenção global continua na issue 285.
- Workflows de backend e mobile incluem as novas regressões. Publicação de branch não equivale a CI remota aprovada.

## Pendências e limites reais

- A chave Geoapify foi validada com uma consulta real à Prefeitura de Belo Horizonte pelo adaptador Go, sem banco nem dados de usuários. A abrangência/qualidade dos demais endereços continua na homologação; um resultado insuficiente preserva a busca manual sem marcador fictício.
- As duas migrations de localização/cota já foram aplicadas no Supabase compartilhado em 29/11, após autorização posterior expressa. Os cinco identificadores de histórico envolvidos nessa rodada foram conciliados com os arquivos do Git, também com autorização específica, sem reexecutar SQL. Nenhum merge em release foi realizado; publicação da PR não equivale a implantação de produção.
- CTs oficiais, homologação Android/iOS e revisão visual em dispositivos permanecem na issue de testes conforme decisão aprovada; não foram declarados executados.
- Advisors de segurança consultados pela integração Supabase na revisão final: avisos informativos de RLS sem policies são coerentes com tabelas acessadas somente pela API Go e privilégios revogados para anon/authenticated. Permanece um aviso anterior do Auth sobre proteção contra senhas vazadas desativada, fora do escopo; nenhuma configuração do Auth foi alterada. Referência: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection .
- Documentos legais continuam no escopo da issue 297; a tela preserva a indicação de indisponibilidade existente.

## Verificação específica do Geoapify

- Integração real: `go run ./cmd/verificar-geocodificacao`, com a chave lida do `.env` existente sem exibi-la, retornou sucesso para o endereço público Avenida Afonso Pena, 1212, Centro, Belo Horizonte/MG (latitude -19.923700, longitude -43.936344). Somente a consulta ao provedor foi feita; nenhuma consulta ao Supabase.
- Testes HTTP verificam parâmetros/país, seleção inequívoca do provedor, credencial, redirecionamentos, limites, precisão, número, CEP/cidade imprecisos, resposta vazia/inválida/grande e erros 401/403/429/503 sem exposição de chave.
- Integração PostgreSQL descartável verifica frequência, cota diária, bloqueio do worker sem chamada externa, preservação da fila e privilégios da tabela operacional.
- O `.env` foi preservado e está ignorado pelo Git. Nenhum segredo foi inserido no mobile, nos contratos ou no commit.
- O backend local em execução já usa a configuração Geoapify; a chave não foi exibida nem versionada. Nesta revisão final o processo do usuário foi preservado e o banco descartável de testes foi encerrado.

## Dados de demonstração autorizados

A pedido da responsável, somente as três publicações existentes com prefixo `[TESTE UI 296]` receberam endereços públicos de demonstração, com pontos previamente verificados no Geoapify. A visibilidade no mapa foi ativada para a conta de teste; o uso de GPS permaneceu desligado e o endereço principal original foi preservado. Essa operação foi uma exceção expressamente autorizada ao roteiro de não criar fixtures compartilhadas; não há fixture nem script mutável incluído na entrega.

## Arquivos alterados

- `.github/workflows/backend-go.yml`
- `.github/workflows/mobile-typescript.yml`
- `docs/15-Contratos da API.md`
- `docs/implementacoes/220-localizacao.md`
- `src/backend/.env.example`
- `src/backend/cmd/verificar-geocodificacao/main.go`
- `src/backend/internal/geocodificacao/geoapify.go`
- `src/backend/internal/geocodificacao/geoapify_integracao_test.go`
- `src/backend/internal/geocodificacao/geoapify_test.go`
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
- `src/mobile/mobile/src/modules/localizacao/CreditoGeocodificacao.tsx`
- `src/mobile/mobile/src/modules/localizacao/LocalizacaoContext.tsx`
- `src/mobile/mobile/src/modules/mapa/screens/mapa/MapaScreen.tsx`
- `src/mobile/mobile/src/modules/mapa/vendor/LICENSE`
- `src/mobile/mobile/src/modules/mapa/vendor/leaflet.ts`
- `src/mobile/mobile/src/modules/oportunidades/service.ts`
- `src/mobile/mobile/src/modules/oportunidades/types.ts`
- `src/mobile/mobile/src/modules/perfil/screens/privacidade-localizacao/PrivacidadeLocalizacaoScreen.tsx`
- `src/supabase/migrations/20261129025617_localizacao_privacidade.sql`
- `src/supabase/migrations/20261129134129_geoapify_cota.sql`

- `src/mobile/mobile/src/modules/mapa/screens/mapa/EstadoMapa.tsx`
- `src/mobile/mobile/src/modules/mapa/screens/mapa/mapa.styles.ts`
- `src/mobile/mobile/src/modules/mapa/screens/mapa/iconesMapa.ts`
- `src/mobile/mobile/src/modules/mapa/vendor/LICENSE-material-symbols`
- `src/mobile/mobile/src/modules/perfil/screens/privacidade-localizacao/privacidade-localizacao.styles.ts`

## Correções da revisão de 29/11/2026

Release conciliada até `b3b2769` (incluindo #298/#302), preservando detalhes, contato e acompanhamento atuais.

- Preferências usam `PATCH /usuarios/me/localizacao`: somente os campos explicitamente enviados são atualizados, por upsert atômico. Campos omitidos preservam o banco; null, corpo vazio e campos desconhecidos são rejeitados. Cada controle envia somente sua preferência. O PUT deixa de ser registrado; implantar a API atualizada antes do mobile.
- Reconciliação offline envia somente vetos false, sem combinar valores antigos do servidor. A fila serializa também a gravação dos vetos e preserva revogações simultâneas. Nenhuma autorização que falhou é reaplicada automaticamente.
- Renovação do token da mesma conta atualiza a credencial usada nas próximas requisições sem reinicializar o contexto. Cada operação libera somente o próprio bloqueio, inclusive quando foi invalidada ou substituída. Troca de conta continua isolada pela chave do provider.
- A reserva Geoapify é confirmada em transação independente antes da requisição externa. Rollback ao persistir o endereço não devolve a cota consumida. A transação do endereço mantém o lock existente, impedindo gravar coordenadas de um endereço anterior após edição concorrente. Reservas permanecem contabilizadas mesmo quando o envio externo não pode ser confirmado, de forma conservadora.

Regressões específicas: duas sessões alterando preferências independentes; reconciliação offline; renovação de token durante salvamento e permissão; operação antiga sem liberar operação posterior; dois vetos offline simultâneos; HTTP seguido de falha SQL com rollback do endereço e manutenção da cota. 40 regressões mobile, TypeScript, Go test/vet e integrações descartáveis aprovados. Lint do contexto aprovado e comparação global com o head anterior sem novos diagnósticos (25 em cada revisão, com a mesma configuração). As novas regressões são executadas pelos workflows já existentes. Todas as migrations desta revisão foram aplicadas somente no PostgreSQL/PostGIS descartável, sem chamadas ao Geoapify real ou alteração do Supabase compartilhado.

Compatibilidade com a #301 verificada em merge experimental, sem conflitos: TypeScript e 44 regressões mobile aprovados, incluindo catálogo real, raio/proximidade, consentimento, contato e finalização. As branches continuam independentes; nenhum commit da #301 foi incorporado à #303.
