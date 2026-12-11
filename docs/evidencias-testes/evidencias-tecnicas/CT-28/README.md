# CT-28 — RNF-09 — issue #333

Execução de 07/12/2026. Branch `task-TEST-RNF09-autorizacao-publicacoes`, SHA `e34feec02d73779473bd95429ec3db9b67810478`. Os 158 arquivos versionados Go/go.mod/go.sum do backend em execução coincidiram por SHA-256 com o checkout; Metro estava no checkout da branch. Aparelhos: Samsung SM-M305M, Android 10, USB; Samsung SM-S721B, Android 17, Wi-Fi; ambos 1080×2340. As sessões A (instituição) e B (pessoa física) foram confirmadas no aplicativo.

## Publicações fictícias

| Tipo | UUID | Item | Preparação |
| --- | --- | --- | --- |
| Necessidade | `e0477f3e-8dae-46d0-a999-fee773924ec8` | 10 kg de arroz; urgência média | Aplicativo |
| Oferta | `108ffe87-94cc-4345-9b1a-982c379405ae` | 5 unidades de camiseta; novo | Aplicativo |
| Campanha | `4d6a6097-9966-4384-82c5-062f42d4555f` | 20 unidades de sabonete; 07/12/2026 a 06/01/2027 | Aplicativo |

As três foram confirmadas ativas e sem localização. [Estado original sanitizado](api/estado-original.json).

## Resultado das tentativas e preservação

CT28-01 a CT28-06: **APROVADOS**. Para os três tipos, B recebeu HTTP 404 `PUBLICATION_NOT_FOUND` nas tentativas de edição e cancelamento; B também recebeu o mesmo erro na consulta de cada detalhe privado. Após cada tentativa, A consultou a publicação e a comparação dos campos registrados, incluindo itens, status, histórico e `atualizado_em`, permaneceu igual. [Resultado sanitizado](api/autorizacao-e-preservacao.json).

## Controle positivo

CT28-07 a CT28-09: **APROVADOS pela API**, PUT 200 e GET 200 com título alterado e demais campos de payload preservados. CT28-10 a CT28-12: **APROVADOS pela API**, POST 200, GET 200 com status CANCELADA e histórico disponível. Os controles originais foram realizados diretamente pela API; a retomada posterior executou-os pela interface, conforme seção abaixo. A listagem do aplicativo da proprietária exibiu os três títulos alterados e cancelados: [captura da lista](screenshots/ct28-estados-cancelados.png). Essas verificações foram concluídas na retomada com novas publicações de teste. [Detalhes dos controles](api/controles-positivos.json).

## Interface da conta B

Os três detalhes públicos foram abertos e examinados, sem controles de editar ou cancelar observados. A listagem de publicações ativas de B não exibiu as publicações de A. Nenhum botão inexistente foi acionado. A área privada B foi examinada na aba de ativas; outros estados não foram testados para esse fim.

## Evidências e privacidade

A captura PNG acima foi inspecionada e não apresenta credenciais ou dados pessoais. Os vídeos brutos e diagnósticos estão fora do repositório em `C:/Users/vitor/.codex/visualizations/2026/12/07/01a25183-be43-7131-bab6-1b04b114bc22/task-333-brutos/`. Um trecho registrou outro aplicativo e há trechos de perfil nas gravações. Todos os seis MP4 foram decodificados por FFmpeg com código zero; isso não constitui revisão visual integral. Os brutos completos não foram copiados ao repositório. Foram liberados 12 recortes MP4 com miniaturas clicáveis no registro; os 11 novos recortes foram codificados a 1 quadro por segundo e todos os quadros finais foram inspecionados. Três vídeos da conta B receberam faixa preta de 65 pixels no topo para ocultar notificações. O [manifesto](manifesto-evidencias.json) registra metadados e hashes dos brutos; a [matriz](matriz-ct28.json) contém os 12 cenários.

**CT-28: APROVADO funcionalmente.** Na retomada foram criadas três novas publicações de teste pela API; a proprietária editou e cancelou cada uma pela interface, com confirmações de salvamento e nos modais. Depois de reiniciar o Expo Go, a lista apresentou as três canceladas com os títulos editados; o detalhe pela API retornou HTTP 200, CANCELADA e histórico. Os vídeos finais mostram trechos das interações e não constituem gravação completa de cada fluxo. Nenhum bug de autorização foi observado. Nenhuma fonte foi modificada.

## Retomada dos controles de interface

Os [registros sanitizados](api/controles-interface.json) identificam as três novas publicações. A [captura após reabertura](screenshots/ct28-apos-reabertura.png) mostra o estado final. A gravação bruta adicional permanece fora do repositório. Um trecho de 2,6 s, extraído entre 612 e 615 s e recodificado sem áudio, foi revisado em todos os 18 quadros e mostra somente a lista final: [vídeo](../../videos-teste-CT-28/CT-28-01-persistencia-apos-reabertura-android.mp4). Os recortes adicionais das edições, dos modais e da navegação da conta B estão na pasta VIDEOS-FINAIS/CT-28 e são vinculados pelo Registro de Testes. A confirmação final de criação da campanha não foi gravada; sua criação foi observada e confirmada pela API.

Os recortes da edição de oferta e campanha mostram o salvamento e sua confirmação, mas não o título alterado; a API e a lista após reabertura fornecem a verificação complementar. Os originais, inclusive a gravação de outro aplicativo e telas de perfil, permanecem apenas fora do repositório. Metadados, hashes, fonte e intervalos estão no manifesto. A geração dos recortes não constitui nova execução de teste.
