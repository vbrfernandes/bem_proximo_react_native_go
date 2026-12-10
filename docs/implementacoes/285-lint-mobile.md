# Issue 285 — Lint mobile reproduzível

Registro de 06/12/2026, America/Sao_Paulo. Branch `fix/mobile-lint-preexistente`.

## Base e coordenação

Leitura das issues 285 e 274, `src/mobile/mobile/AGENTS.md` e dos protocolos `bem-proximo-revisao-pr-chatgpt.md`, `bem-proximo-pr-review-SKILL.md`, `bem-proximo-protocolo-testes.md` e `bem-proximo-protocolo-testes-prs-abertas.md` fornecidos em Downloads. Os roteiros de CTs são históricos e não transferem atribuições da equipe para esta manutenção. Nenhum CT formal foi declarado aprovado ou alterado no docs/09.

A release atualizada era `656ec66a0b0ef8b2d0091ff44f6f24fff1f8822a` (merge 330). Após autorização da Anna, a base da implementação passou para a PR 339, `d782a20160ac86d4bdb93c49216f3b4095d54885`, que inclui os componentes da PR 332. As duas linhas de base foram medidas antes das correções. A PR 339 avançou durante o trabalho para `ed0c0066e4c06eaf4bd3b22339d73d76edf41710`; a correção foi reaplicada sobre esse HEAD, preservando os ajustes de retorno, os adaptadores de testes e a exceção visual de boas-vindas. O novo inventário foi medido em árvore limpa e confirmou os mesmos 18 erros/15 avisos. Ordem de integração: 332 → 339 → esta PR; depois, redirecionar a base para `release` e revalidar o diff/checks. Nenhum merge remoto foi realizado.

Os componentes de navegação da 332 não apresentaram apontamentos. A 339 preservou os 18 erros da release e removeu três imports sem uso. A análise dessas PRs nesta tarefa verificou impacto no lint, interfaces dos componentes e integração dos arquivos afetados; não constitui homologação visual independente da 304.

A PR concorrente 329 (inicialmente `6874f4fe5184799f449387600e9229bc77444b76`, depois `6be537b`) foi consultada para preservar o indicador público de doações em andamento. Sua regra não foi reimplementada. Backend, SQL, migrations e configuração compartilhada não foram alterados.

## Configuração reproduzível

Node local `26.10.0`, npm `11.19.1`; CI configurada com Node 24. Dependências instaladas por `expo install`, com seleção do SDK: ESLint `9.39.5`, eslint-config-expo `57.0.2`, plugin react-hooks transitivo `7.1.1`, fixados pelo lockfile. Não foi adotada a configuração 58 do diagnóstico histórico. Nenhuma versão previamente existente do lockfile foi alterada ou removida; as dependências de runtime permanecem idênticas.

O flat config estende integralmente `eslint-config-expo/flat`, acrescentando apenas os globals CommonJS `__dirname`/`__filename` nos scripts `.cjs`. Declarações inline redundantes desses globals foram removidas. O script usa `expo lint . --max-warnings 0`: o ponto inclui scripts e configuração, além de `src`, e qualquer aviso faz a verificação falhar. Não foram adicionadas regras desativadas, exclusões de fontes ou novas supressões. As oito supressões históricas também foram eliminadas, preservando recargas explícitas por identidade de consulta e a sincronização de preferências após leitura do armazenamento externo.

## Antes/depois

Mesmas versões e flat config nas medições. O inventário por arquivo/linha/regra, incluindo supressões anteriores, está em [285-lint-resultados.json](285-lint-resultados.json).

| Regra | Release, raiz completa | PR 339, raiz completa | Final |
| --- | ---: | ---: | ---: |
| `react-hooks/set-state-in-effect` | 9 erros | 9 erros | 0 |
| `react-hooks/refs` | 9 erros | 9 erros | 0 |
| `react-hooks/exhaustive-deps` | 4 avisos | 4 avisos | 0 |
| `@typescript-eslint/no-unused-vars` | 3 avisos | 0 | 0 |
| `unicode-bom` | 1 aviso | 1 aviso | 0 |
| `no-redeclare` (globals redundantes dos scripts) | 10 avisos | 10 avisos | 0 |
| **Total sem supressões históricas contabilizadas** | **18 erros / 18 avisos** | **18 erros / 15 avisos** | **0 / 0** |
| Diagnósticos suprimidos por comentários existentes | 8 | 8 | 0 |

O comando Expo antigo, sem `.` explícito, verificava somente os diretórios padrão encontrados: 18 erros/8 avisos na release e 18 erros/5 avisos na 339. A diferença de dez avisos vem dos scripts agora incluídos. O diagnóstico histórico da issue 285 (20/7) usava configuração 58 e outro SHA; não é uma comparação causal nem prova de novos defeitos. Os callbacks antigos de detalhes da doação, os efeitos de avaliação institucional e de rascunho dos filtros já tinham sido substituídos por integrações anteriores: nenhuma alteração redundante foi feita nesses pontos.

## Preservação dos fluxos

- Explorar: acessos distintos do Início têm identidade própria; estado dos resultados é reiniciado somente quando a consulta muda. Busca com debounce, filtros aplicados, paginação, deduplicação e aborto da consulta anterior permanecem.
- CEP: o callback mais recente é instalado após commit; continuam protegidos CEP incompleto, troca rápida, edições manuais, resposta antiga e desmontagem.
- Perfil: confirmação de e-mail é tratada ao ganhar foco, com aviso temporário e limpeza do parâmetro; recarga ao retornar de endereços e descarte de edição continuam ativos.
- Chat: cada conversa tem sua própria instância/estado. A consulta de histórico não aplica resposta nem marca leitura após desmontagem. Não se misturam rascunhos e mensagens de IDs diferentes.
- Publicações: categorias inválidas são normalizadas com catálogo válido, sem apagar o rascunho durante falha de catálogo ou envio bloqueado; consultas/retries ignoram respostas antigas. Fotos confirmadas e versão de sessão usadas no JSX são estado reativo; refs de bloqueio e idempotência dos eventos permanecem. Retomada inicial tem descarte de resposta após limpeza do efeito, e recuperação manual continua explícita.
- Tema web: snapshot de servidor/hidratação permanece claro, e o cliente acompanha o tema do sistema usando `useSyncExternalStore`.
- Recargas por foco, tentativa, sessão e revisão compartilhada continuam nas consultas de doações, elegibilidade, denúncia, perfil institucional e publicações; os gatilhos não foram simplesmente removidos das dependências.

## Verificações executadas

Na raiz `src/mobile/mobile`, após instalação limpa:

```sh
npm ci --no-audit --no-fund
npm run lint -- --no-cache
npx eslint . --no-inline-config --no-cache --format json --output-file /tmp/issue285-lint-final.json
npx tsc --noEmit
node --test scripts/test-*.cjs
CI=1 EXPO_OFFLINE=1 npx expo install --check
CI=1 EXPO_OFFLINE=1 npx expo export --platform ios --output-dir /tmp/bemproximo-285-ios
```

Instalação limpa, lint completo (inclusive sem interpretar comentários de supressão), TypeScript e **154 testes automatizados** aprovados. Exportação iOS aprovada; isso é geração de bundle, não execução em simulador. A checagem de dependências informou versões atualizadas usando o catálogo local do Expo e advertiu que a validação offline tem alcance limitado; não equivale a uma auditoria online do ecossistema.

A suíte da 339 inicialmente consultada tinha 141 testes, dos quais 107 passaram e 34 falharam por adaptadores que não conheciam os componentes de navegação novos. Essas adaptações foram incorporadas à própria 339 no commit `3804126`, antes da atualização final desta branch; não são atribuídas à correção de lint. Na base final `ed0c006`, os 142 testes originais passaram em árvore limpa. Esta PR mantém as asserções e acrescenta aos adaptadores apenas os hooks requeridos pelas correções (`useMemo`/`useEffectEvent`), além de remover as declarações redundantes de globals. Os 12 cenários novos verificam CEP, carga paralela/retry, rascunhos de oferta/campanha, Explorar com 20+1 registros e resposta tardia, identidade de acesso, descarte de resposta do chat, snapshots de tema, aplicar/descartar filtros, perfil/e-mail, instituição e recarga das doações. São execuções de componentes/hooks com rede controlada em Node; não comprovam persistência no servidor nem comportamento do renderer nativo.

A CI inclui lint e os novos cenários e aceita também a branch de destino dependente da PR 339. Checks remotos devem ser consultados no HEAD publicado; aprovação local não implica aprovação da CI.

## Revisão pelo protocolo

**Aderência à issue:** configuração e lockfile versionados; inventários por regra/arquivo; correções dos apontamentos atuais; oito supressões preexistentes removidas; gatilhos de recarga preservados; CI e regressões acrescentadas. Diferenças entre release, 339 e diagnóstico histórico explicitadas.

**Correção técnica/arquitetura:** revisão do diff próprio contra o merge-base com a base 339, de refs/estado, dependências, limpeza de consultas e bloqueios de fotos, além de regressões automatizadas. Os componentes globais e os contratos HTTP foram preservados. A combinação descartável com a PR 329 foi verificada por `git merge-tree` (sem merge de branch); TypeScript e os três testes do indicador público passaram na primeira base consultada. Nenhum bloqueante conhecido na revisão estática e nas verificações executadas; parecer de homologação mobile ainda insuficiente.

## Limitações e aceite residual

Android: não executado. iOS/Expo Go: não executado em dispositivo/simulador nesta rodada. Hidratação real em navegador: não executada. Não houve gravação funcional nem testes contra banco/contas compartilhadas. Sem alterações no backend ou banco, não foram executados Go/vet/PostgreSQL nesta manutenção.

Antes do aceite integral: preparar o checkout da branch publicada e os serviços do mesmo SHA conforme protocolo, e validar no iOS os fluxos afetados, um cenário por vez; a equipe registra Android separadamente. Cobrir especialmente teclado/safe areas após 304, filtros e retorno, CEP rápido/incompleto, confirmação de e-mail, troca de conversa, criação/edição/retomada de fotos e retorno aos detalhes da doação. Testes automatizados com respostas controladas não substituem esses registros. Manter a issue 285 aberta e a PR em rascunho enquanto esse aceite estiver pendente.
