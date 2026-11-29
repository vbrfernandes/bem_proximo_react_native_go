# #223 — integração sobre a #299 e revisão final — 29/11/2026

## Base e escopo

Após a fase A (`2bd0568`), o usuário autorizou substituir a espera pelos merges por uma PR encadeada sobre `task-INT-07-doacoes-reais` (#299). A #302 já foi mesclada na release (`c43b04e`); a release foi incorporada até `b3b2769`, e a base #299 até `06ad8b36aa06f0f4c400630021d29e11bf97a02f`. A #300 não foi incorporada. A branch original da #223 e seus commits foram preservados.

Implementação concluída para revisão de código: histórico privado persistido, situações derivadas das doações reais e consumo na interface final da #302. **A #223 não é encerrada automaticamente**: CTs formais e homologação em dispositivo continuam pendentes. Após o merge da #299, atualizar a branch, retargetar a PR para release e revisar diff/CI; se houver squash, remover a duplicação de ancestralidade ao atualizar a base.

## Comportamento entregue

- Criação e mudanças do status persistido registradas na mesma transação pelo trigger. Edições comuns e reenvios idempotentes não criam eventos.
- Início e alteração de doações comparam situação antes/depois sob o lock já adotado pela #299. Só acrescentam evento derivado se a situação mudou e o status segue ATIVA. Múltiplas doações não geram um evento por doação. A conclusão persistida é registrada pelo trigger, sem retorno transitório artificial à disponibilidade.
- Ofertas/pedidos podem repetir andamento e disponibilidade com IDs distintos; campanhas nunca recebem situação de andamento. Expiração preserva o último dia inclusivo em São Paulo e a conclusão de doações anteriores não reativa a campanha.
- GET privado inclui eventos em ordem numérica, indicador parcial, situações anterior/nova e motivos. Legado recupera apenas criação comprovada, sem inferir datas/status/atores. Falha de log reverte domínio e reservas.
- RLS habilitada, privilégios de clientes revogados; função invoker com search_path vazio. Autorização por conta ativa/propriedade antes de ler o histórico.
- Mobile consome o array real, preserva IDs repetidos e ordem, informa parcial/vazio/data desconhecida, formata timestamps em São Paulo e preserva datas civis. Serviço rejeita contrato incompatível, motivo malformado e IDs duplicados; erro não vira vazio.
- Hook recarrega no foco/retry e isola resultados por publicação e conta, inclusive logout e respostas atrasadas. Layout e navegação final da #302 preservados.
- Workflows Backend Go, Mobile TypeScript e Segurança Supabase aceitam temporariamente a base encadeada, além de release; testes novos entram nas suítes existentes.

A migration nova da fase A, ainda não publicada nem aplicada ao banco compartilhado, foi complementada no próprio arquivo com os campos/constraints de situação derivada. Nenhuma migration anterior do projeto foi reescrita.

## Testes e evidências locais

Banco PostgreSQL/PostGIS 17 descartável (`postgis/postgis:17-3.6`), bootstrap CI e migrations reais, sem acessar Supabase compartilhado. Go 1.27.1.

| Verificação | Resultado |
|---|---|
| `go test ./... -count=1` | Aprovado |
| `go vet ./...` | Aprovado |
| Integração de publicações, doações, oportunidades, conversas e database com URL local e confirmação explícita | Aprovado |
| Novos cenários de oferta/pedido: andamento, múltiplas doações, cancelamento parcial/total, retomada, conclusão e reenvio | Aprovados |
| Duas doações concorrentes; início versus cancelamento; falha forçada de evento revertendo doação/reservas | Aprovados |
| Campanha sem andamento; expiração com doação anterior concluída e contadores preservados | Aprovados |
| Backfill real por reinstalação transacional, autorização, ID inválido, contexto cancelado e rollback | Aprovados |
| Contrato HTTP privado e envelopes sem vazamento interno | Aprovado |
| `security_functions.sql` e três scripts DML com rollback | Aprovados |
| TypeScript `tsc --noEmit` | Aprovado |
| 37 regressões mobile (9 novas de histórico + 28 da base) | Aprovadas |
| ESLint dos arquivos alterados, comparado à mesma seleção da #299 | Zero erros e nenhum apontamento novo; permanece um aviso de `tentativa` em `useCallback`, já existente na base |
| `git diff --check` | Aprovado |

As regressões mobile incluem testes do serviço, datas inválidas, limite UTC/São Paulo, estados repetidos, legado, hook e árvore da tela com loading/erro/retry/parcial/vazio. São testes de lógica/componentes com dependências controladas, **não homologação visual em Android/iOS**.

## Revisão final

Revisão do diff contra `origin/task-INT-07-doacoes-reais`, cobrindo schema/permissões, escritores de status, ordem de locks, idempotência, atomicidade, contrato, isolamento de conta, renderização e workflows. Corrigida a ordenação `ORDER BY id` que podia usar o alias textual do SELECT e colocar 10 antes de 9; a consulta usa explicitamente a coluna numérica. Isoladas fixtures novas e adaptada a asserção de histórico de doações para localizar o registro alvo sem assumir exclusividade da lista.

Nenhum impedimento de código identificado após as correções e testes. Limites: a base #299 permanece uma PR aberta; CI remota será executada ao publicar; nenhuma migration foi aplicada ao Supabase compartilhado; homologação formal dos CTs não foi executada.

Rastreabilidade confirmada: #160 — CT-11 edição/CT-12 cancelamento (RF-07); #167 — CT-22 acompanhamento (RF-14). Esta evidência complementa os testes automatizados e não substitui esses aceites formais.
