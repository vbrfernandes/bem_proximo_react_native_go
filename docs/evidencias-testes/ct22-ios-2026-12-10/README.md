# CT-22 — Complemento de estados no iOS

| Campo | Registro |
| --- | --- |
| Requisito/issue | RF-14 / #167 |
| Data/versão | 10/12/2026; release b4ad19131c7ae06f55ea581ab93ce243fff29ea6 |
| Ambiente | Simulador iOS (iPhone 16e, iOS 26.3), Expo Go; backend Go 8091 reiniciado na release atual; Metro 8082 |
| Massa | 13 publicações fictícias das contas PF/PJ consultadas somente por SELECT, sem alterações. Esperados em massa-estados-esperados.json. Credenciais fora das gravações |
| Esperado | Apresentar situação compatível com o tipo de publicação, respeitando diferenças de rótulos entre telas públicas e privadas |
| Obtido — Busca pública | Agasalhos para o inverno, necessidade CONCLUIDA no banco, retornou 0 oportunidades; compatível com ausência de publicações concluídas na busca pública |
| Obtido — Oferta privada | Blusas femininas de meia-estação tamanho M, ATIVA e sem doação em andamento no banco, apareceu em Ativas com detalhe Disponível |
| Obtido — Necessidade concluída | Agasalhos para o inverno apareceu em Concluídas; detalhe Atendido e Esta publicação foi concluída; editar/cancelar desabilitados; histórico mostrou Publicada, Em andamento e Atendido |
| Obtido — Campanha | Agasalho Solidário: compartilhe o cuidado, ATIVA no banco, apareceu em Ativas e no detalhe como Aberta, prazo 31/01/2027 |
| Situação | APROVADO nos quatro cenários observados; CT-22 global PARCIAL. Não houve escrita, edição, cancelamento ou transição de doação nesta rodada |
| Pendências | Estados pausado, cancelado, expirado e em andamento de publicações ainda sem nova evidência mobile nesta rodada. Selo da #329 não retestado nesta versão; o TU-10/#362 cobre um fluxo específico de doações em Android, sem comprovar todos os estados no iOS |

## Evidências em vídeo — CT-22

| Prévia clicável | Cenário | Resultado e arquivo |
| --- | --- | --- |
| [![CT22-01](miniaturas/ct22-01.png)](VIDEOS-FINAIS/ct22-01-publico-pf.mp4) | Busca pública sem concluída e navegação à oferta (estado Disponível em captura complementar) | APROVADO no escopo observado. [Assistir / baixar](VIDEOS-FINAIS/ct22-01-publico-pf.mp4) |
| [![CT22-02](miniaturas/ct22-02.png)](VIDEOS-FINAIS/ct22-02-necessidades-concluidas.mp4) | Necessidade Atendido e campanha Aberta | APROVADO no escopo observado. [Assistir / baixar](VIDEOS-FINAIS/ct22-02-necessidades-concluidas.mp4) |

Cópias finais em 720 pixels de largura, 30 fps e sem áudio. Vídeo CT22-01 tem máscara preta integral de 28 a 48 s para ocultar a passagem pelo perfil PF; tempo preservado, sem remover falha do produto. Logins ficaram fora das gravações. CT22-02 preserva tentativa de navegação final interrompida por erro de captura da ferramenta, após a conferência dos estados. Revisão visual integral das cópias finais confirmada pela usuária em 10/12/2026. Originais permanecem somente locais.

A captura screenshots/ct22-oferta-disponivel.png complementa o estado privado da oferta; a miniatura CT22-01 mostra a ausência da necessidade concluída na busca pública.

Arquivo VIDEOS-FINAIS/ct22-01-publico-pf.mp4: 73.0 s; 684474 bytes.

Arquivo VIDEOS-FINAIS/ct22-02-necessidades-concluidas.mp4: 86.866667 s; 958891 bytes.

[Matriz de cenários](matriz-cenarios.json) · [Manifesto de evidências](manifesto-evidencias.json).
