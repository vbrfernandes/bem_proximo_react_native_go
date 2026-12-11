# TU-03 — Localização de necessidades: preparação

Status: **preparado — pendente de execução**. Nenhuma sessão com participante foi realizada e nenhum resultado de usabilidade foi registrado.

Acompanhamento: [issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236). Registro oficial: [11-Registro de Testes de Usabilidade](11-Registro%20de%20Testes%20de%20Usabilidade.md), seção TU-03.

## Ambiente preparado
- Versão: `release`, commit `656ec66`.
- Ambiente: backend Go e Supabase locais (Supabase CLI), com as migrações do repositório aplicadas. Os dados foram cadastrados pela própria aplicação no banco local, não são simulados nem vêm de ambiente compartilhado.
- Plataforma oficial da execução: **Android ou iOS com Expo Go**. A web é apenas validação complementar.

## Como reproduzir a massa de teste
1. Em `src`: `npx supabase start` e `npx supabase migration up --local`.
2. Em `src`: subir o backend com `docker compose up -d`, apontando para o Supabase local.
3. Em `src/mobile/mobile`: `npx expo start`.
4. Executar `docs/tu-03-massa-teste.sql` no banco local (comando no próprio arquivo). Ele cria um item por categoria e uma necessidade para cada um, na conta de teste da ONG.

Resultado esperado: 8 publicações com título "TU03 <categoria>: <item>", todas ativas, com prioridade alta.

## Condições iniciais
- Participante: pessoa física doadora, diferente de quem preparou o teste.
- Ponto de partida: aplicativo já aberto e logado na conta de doador, na tela inicial.
- Não informar o caminho de navegação. Se houver dúvida, anotar a pergunta e o momento, sem orientar.

## Tarefa
Encontrar uma publicação relacionada a um item que deseja doar.

## Início e fim da cronometragem
- Início: quando o participante toca a primeira vez em algo do app.
- Fim: quando o participante abre os detalhes de uma publicação relacionada ao item (ex.: Camiseta TU03, Feijão TU03).
- Concluiu: sim, se chegou aos detalhes sem ajuda; não, se desistiu ou pediu ajuda para concluir.

## Campos da sessão (a preencher pela pessoa que executar)
| Campo | Valor |
| --- | --- |
| Data | a preencher |
| Versão/commit | a preencher |
| Dispositivo (modelo e sistema) | a preencher |
| Perfil | a preencher |
| Concluiu a tarefa | a preencher |
| Tempo | a preencher |
| Cliques e erros de navegação | a preencher |
| Ajuda necessária (e em que momento) | a preencher |
| Satisfação (1 a 5) | a preencher |
| Observações | a preencher |
| Evidência (gravação ou captura) | a preencher |

Problemas encontrados: severidade, recomendação e issue corretiva, a preencher.

## Verificação técnica (não é sessão de usuário)
Executada pelo assistente no ambiente local, na versão `656ec66`, em web (Edge), apenas para confirmar que a tarefa é possível:
- Busca por "camiseta" em Explorar: retornou "TU03 Roupas: Camiseta TU03". Captura em [tu03-verificacao-busca-camiseta.png](evidencias-testes/evidencias-tecnicas/TU-03/tu03-verificacao-busca-camiseta.png).
- Aba Pedidos em Explorar: listou as publicações TU03 de Higiene, Alimentos (Feijão), Brinquedos, Móveis, Outros e Roupas (primeiras linhas da captura).
- Início: exibiu "TU03 Higiene: Sabonete" e "TU03 Alimentos: Feijão" entre as necessidades.

Essa verificação não mede usabilidade, tempo, cliques, dificuldades nem satisfação.
