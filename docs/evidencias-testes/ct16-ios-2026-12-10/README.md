# CT-16 — Comparação com distâncias conhecidas

| Campo | Registro |
| --- | --- |
| Requisito/issue | RF-10 / #163 |
| Data/versão | 10/12/2026; release b4ad19131c7ae06f55ea581ab93ce243fff29ea6; backend reiniciado nessa versão |
| Ambiente | iPhone 16e, iOS 26.3, Expo Go; API 8091 e Metro 8082; conta PF fictícia |
| Massa e método | 26 registros consultados somente por SELECT; 11 pontos públicos distintos. Distâncias calculadas com ST_Distance geography e a mesma regra de ponto público da implementação. Nenhuma escrita no banco |
| Posição solicitada no simulador | Latitude -19.92, longitude -43.94 |
| Esperado | Ordem crescente e valores compatíveis com as distâncias calculadas para a posição efetivamente usada pelo app |
| Obtido | O app mostrou Mais próximos e distâncias, porém não foi possível confirmar que a posição solicitada foi a efetivamente utilizada. Calças jeans femininas tamanho 38: esperado 3482,251 m para a posição solicitada; exibido 2,4 km. Agasalho Solidário: esperado 4670,002 m; exibido 3,5 km. O valor da publicação intermediária ficou truncado |
| Retentativa | Alternada ordenação Mais recentes → Mais próximos para solicitar nova posição; valores permaneceram. Tentativa preservada no vídeo |
| Situação | BLOQUEADO na comparação quantitativa: origem da coordenada usada pelo app não confirmada. Não é conclusão de defeito nem aprovação do cálculo |
| O que falta | Confirmar a coordenada efetivamente entregue ao app e então comparar pelo menos três pontos; não repetir somente ordenação/limpeza já registradas |
| Evidências | Vídeo, miniatura, captura, distancias-esperadas.json, matriz e manifesto nesta pasta |

| Prévia clicável | Cenário | Resultado e arquivo |
| --- | --- | --- |
| [![CT16-01](miniaturas/ct16-01.png)](VIDEOS-FINAIS/ct16-01-distancias.mp4) | Tentativa de comparação quantitativa e retentativa | BLOQUEADO. [Assistir / baixar](VIDEOS-FINAIS/ct16-01-distancias.mp4). Metadados no manifesto |

Sem credenciais na gravação. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026. Não altera o registro histórico nem declara aprovação global.

Ao final, a interface mostrou **Mais recentes (sem GPS)** e a orientação para ativar a localização/tentar novamente. Isso reforça o impedimento de confirmar a posição efetiva; os valores anteriores não são prova de erro de cálculo.

Arquivo VIDEOS-FINAIS/ct16-01-distancias.mp4: 358.633333 s; 4155813 bytes.

[Matriz de cenários](matriz-cenarios.json) · [Manifesto de evidências](manifesto-evidencias.json).
