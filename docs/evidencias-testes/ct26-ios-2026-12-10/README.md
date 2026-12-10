# CT-26 — Complemento de validações dos formulários integrados

| Campo | Registro |
| --- | --- |
| Requisito/issues | RNF-05; #125 / #234 |
| Data, versão | 10/12/2026; release `3d4cacb46d2abec3d7a07d196c6dbab77d9153bf` |
| Ambiente | iPhone 16e, iOS 26.3, Expo Go, API Go 8091, Metro 8082; conta institucional e dados fictícios |
| Escopo | Lacunas posteriores aos formulários de acesso/cadastro do registro inicial. Validações já comprovadas de perfil, senha, quantidades e elegibilidade de avaliações não repetidas |
| Esperado | Rejeitar obrigatórios vazios, data inexistente e período invertido, com orientação, sem confirmação indevida |
| Situação | APROVADO nos seis cenários de interface abaixo; CT-26 global permanece PARCIAL para demais formulários não exercitados nesta rodada |
| Limitações | Não houve consulta SQL ou prova de ausência de gravação no banco por cada ação; nenhuma tela confirmou publicação/denúncia. Datas testadas com outros obrigatórios vazios, validando mensagens específicas de data. Rascunhos não enviados. Um bloqueio de foco da ferramenta foi recuperado, preservado no vídeo |

| Cenário | Entrada | Obtido |
| --- | --- | --- |
| CT26-01 | Denúncia sem motivo | Selecione um motivo para a denúncia. |
| CT26-02 | Pedido vazio | Informe um título; Escreva uma descrição; Escolha a categoria; Informe o item; Informe a quantidade; Escolha a urgência; Revise os campos destacados. |
| CT26-03 | Oferta vazia | Informe um título; Escreva uma descrição; Escolha a categoria; Informe o item; Informe a quantidade; Revise os campos destacados. |
| CT26-04 | Campanha vazia | Campos obrigatórios destacados, datas válidas e forma de entrega exigidas; Revise os campos destacados. |
| CT26-05 | Início 31/11/2026 | Use uma data válida (DD/MM/AAAA). |
| CT26-06 | Início 20/12 e fim 10/12/2026 | A data final deve ser igual ou depois da inicial. |

## Evidências em vídeo — CT-26

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia CT26-01](miniaturas/ct26-01.png)](VIDEOS-FINAIS/ct26-01-formularios-integrados.mp4) | Denúncia, pedido, oferta, campanha e datas inválidas | Cenários de interface aprovados; caso global parcial. [Assistir / baixar MP4](VIDEOS-FINAIS/ct26-01-formularios-integrados.mp4). 184.6 s · 3075671 bytes · metadados no manifesto |

Cópia final em 720 pixels de largura, 30 fps; sem áudio; sem cortes temporais solicitados ou remoção de tentativas. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026; imagens complementares e miniatura inspecionadas pelo agente.

Sobreposições excluídas: validações de perfil/senha já documentadas no CT-06, quantidade em doações coberta pela PR #360 e data de combinação já observada no TU-10. Os cenários deste complemento tratam de criação de publicações, denúncia sem motivo e datas de campanha.
