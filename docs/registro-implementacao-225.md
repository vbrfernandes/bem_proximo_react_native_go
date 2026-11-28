# Implementação da #225 — 28/11/2026

Implementação em `task-INT-07-doacoes-reais`, baseada em `f8fc292` da #290. As telas da #291 (`c631de0`) foram reaproveitadas e conectadas à API, sem importar o armazenamento simulado. Nenhuma outra issue é encerrada por esta entrega.

## Entrega

- API Go e migration versionada para negociação, combinação de entrega, transições, confirmação e histórico persistidos.
- Identidade do token, papéis derivados da publicação/conversa, isolamento de participantes e rejeição de campos desconhecidos.
- Reserva transacional por item, retomada de operação em andamento, reenvio idempotente e versão para evitar sobrescrita de dados desatualizados.
- Arrecadação derivada de conclusões e disponibilidade real nas consultas. Campanhas expiradas preservam operações anteriores e nunca são reativadas pela confirmação.
- Mobile com seleção de quantidades, UUID real, chat existente, acompanhamento, confirmação e histórico. Mocks de doação removidos.
- Avaliação da #226 desabilitada, sem envio simulado. Contrato e matriz de permissões no documento 15, seção 12.

## Verificações locais executadas

- `go test ./...`: aprovado; testes que exigem banco externo não configurado seguem seu skip normal.
- `go vet ./...`: aprovado.
- Integração de `internal/doacoes`, `internal/publicacoes` e `internal/oportunidades`, com `BEMPROXIMO_TEST_DATABASE_URL` apontando exclusivamente para PostgreSQL/PostGIS 17 descartável em localhost e confirmação explícita: aprovada.
- Cenários da nova suíte: isolamento de terceiros, papéis reais, transições fora de ordem, chave repetida/divergente, retomada, nova operação após encerramento, cancelamento liberando reserva, disputa concorrente de quantidades, versão desatualizada, datas históricas, confirmação concorrente e campanha expirada com arrecadação sem duplicação.
- Teste HTTP de ausência de autenticação nas cinco rotas novas: aprovado na suíte Go.
- Migrations aplicadas no banco descartável; verificados RLS habilitada, privilégios de escrita do cliente revogados e índice único parcial de operações em andamento.
- TypeScript (`tsc --noEmit`): aprovado.
- ESLint com configuração Expo nos arquivos alterados: aprovado sem avisos. Em `ChatScreen.tsx`, foi desativada somente `react-hooks/set-state-in-effect`, devido ao `setNaoEncontrada` preexistente na linha 83. A execução estrita identifica esse único apontamento anterior à mudança de três linhas do atalho.
- `git diff --check`: aprovado.

A CI inclui a suíte de integração de doações no PostgreSQL efêmero do runner. Sua execução remota não foi realizada nesta implementação local.

## Fora desta execução

CT-21 a CT-25, homologação visual e validações Android/iOS ficam para a etapa de testes, conforme solicitado. Não houve aplicação de migration nem criação de fixtures no Supabase compartilhado. A publicação da branch/PR e a integração das dependências não foram realizadas nesta etapa. A issue permanece aberta para revisão e testes.
