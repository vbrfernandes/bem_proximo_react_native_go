# TU-07 — Criação de campanha

Sessão assistida no simulador iPhone 16e (iOS 26.3), com navegação automatizada pelo agente representando a persona e acompanhamento da usuária como observadora. Clareza, dificuldades relatadas e satisfação são feedbacks reais da observadora. Tempos e ações da automação são identificados separadamente; não representam métricas de um participante operando o app.

| Campo | Registro |
| --- | --- |
| Ambiente e versão | 10/12/2026; iPhone 16e / iOS 26.3, Expo Go; release `3d4cacb46d2abec3d7a07d196c6dbab77d9153bf`; API Go 8091 e Expo 8082; dados fictícios |
| Perfil | Persona institucional; conta fictícia Igreja da Boa Vontade, do tipo instituição religiosa. |
| Tarefa | Criar campanha fictícia para arrecadar alimentos para famílias da comunidade, com período, itens, quantidades e entrega definidos. |
| Conclusão observada | **1/1 campanha criada e reconsultada.** TESTE TU07 Alimentos solidarios 1012, período 10–20/12/2026, 10 kg de Arroz e 5 kg de Feijao, entrega combinada, sem localização/fotos. O app confirmou Campanha publicada; o backend retornou POST /publicacoes 201. Em Minhas publicações → Ativas, o detalhe reaberto mostrou a campanha Aberta, prazo, itens e quantidades corretos. |
| Facilidade e clareza | A observadora relatou que os campos e a confirmação estavam claros. |
| Dificuldade observada | Falha do clipboard da ferramenta inseriu conteúdo alheio à tarefa, corrigido antes do envio. Houve uma tentativa inicial em ação fora da área visível e erro de índice da automação. Não são dificuldades humanas nem defeitos do app. O texto sobre visibilidade para pessoas próximas com Sem localização já consta na #312. |
| Tempo e cliques | Intervalo observado de **117,143 s**, de 05:15:37.864Z até a confirmação observada em 05:17:35.007Z, incluindo ferramenta e correções. A leitura às 05:17:27.390Z ainda mostrava Publicando. Cliques não aferidos com precisão; não atribuir contagem humana. |
| Ajuda | Sessão assistida. Agente preencheu e navegou, com observadora acompanhando. |
| Satisfação | A observadora atribuiu **5/5**. |
| Situação | **PARCIAL** — criação, confirmação integrada e reconsulta exercitadas no iOS no escopo assistido, com feedback real. Conta usada do tipo instituição religiosa, distinta da ONG prevista no roteiro. |
| Limitações e encaminhamento | Início e descrição não foram reabertos no editor após a criação; confirmação e detalhe foram conferidos. Sem Android, consulta SQL ou métricas humanas independentes. Vídeo recebeu máscara de privacidade entre 35 e 50 s devido à falha de clipboard, sem corte temporal solicitado. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026. |
| Evidência | [Vídeo](VIDEOS-FINAIS/tu07-01-criacao-campanha.mp4); [matriz](matriz-cenarios.json) e [manifesto](manifesto-evidencias.json). Issue #236. |

## Evidências em vídeo

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia TU07-01](miniaturas/tu07-01.png)](VIDEOS-FINAIS/tu07-01-criacao-campanha.mp4) | Criação de campanha, sessão assistida | PARCIAL. [Assistir / baixar MP4](VIDEOS-FINAIS/tu07-01-criacao-campanha.mp4) · 152.466667 s · 2069790 bytes |

Cópia final em 720 pixels de largura, 30 fps, sem áudio. Sem cortes temporais solicitados; pausas da ferramenta preservadas. Originais somente locais. Metadados e decodificação integral no manifesto. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026; imagens complementares e miniatura inspecionadas pelo agente.

Integração: [logs sanitizados](logs-api-sanitizados.txt), com POST 201 e GETs de listagem e detalhe 200. Durações do handler não equivalem a latência pura de rede ou banco.
