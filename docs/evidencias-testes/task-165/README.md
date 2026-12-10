# Evidências RF-12 — issue #165

## Objetivo

Registrar CT-19 e CT-20 do RF-12 e suas limitações.

## Ambiente de testes

Execução em 07/12/2026, branch `task-TEST-RF12-registro-conversas`, commit `e34feec02d73779473bd95429ec3db9b67810478`. A branch foi criada a partir da `release`, sincronizada com `origin/release` após fetch. Ambiente: Windows, backend e Expo já em execução, ADB e scrcpy 5.0.1; dois aparelhos Android físicos: Samsung SM-M305M, Android 10, 1080×2340 (USB), e SM-S721B, Android 17, 1080×2340 (Wi-Fi). O terceiro identificador ADB apresentou o mesmo número de série do aparelho Wi-Fi.

## Massa de testes fictícia

Três contas de teste e uma publicação fictícia foram usadas. Isso não comprova que informações incidentais nas gravações sejam fictícias.

## Preparação

As contas de teste fornecidas foram autenticadas, instituição no USB e pessoa física no Wi-Fi. A instituição criou pelo aplicativo a necessidade fictícia **Teste RF12 - Issue 165**, categoria Alimentos, um item fictício, urgência baixa, sem localização e sem fotos. O aplicativo confirmou a publicação como ativa; a conta interessada a encontrou na listagem e abriu os detalhes. A publicação e as mensagens foram preservadas.

## Execução CT-19 — APROVADO com ressalva de execução

**Esperado:** mensagens registradas e apresentadas na conversa correspondente. **Observado:** a conta B abriu o chat da publicação e enviou mensagem; ela apareceu na lista e no chat da conta A. A resposta de A apareceu no chat de B; B enviou outra mensagem. Após sair e reabrir pela lista, B visualizou as três mensagens, com identificação de remetente e horários, na ordem cronológica de envio. A listagem indicou a última mensagem.

As mensagens foram digitadas sem acentos por limitação do método de entrada usado. A primeira mensagem continha ainda o sufixo acidental `gesta disponivel?` após o texto pretendido, decorrente de edição incompleta por ADB. Isso é uma diferença de procedimento, não um defeito identificado do produto; a mensagem efetivamente enviada foi apresentada integralmente. A persistência verificada é a reabertura da tela, não reinstalação ou reinício do aplicativo.

## Execução CT-20 — APROVADO

**Esperado:** conversas distintas sobre a mesma publicação, com históricos independentes e acesso restrito. A conta B enviou `CT20-AB: Mensagem exclusiva da conversa A-B.` e A a recebeu. A terceira conta de teste foi fornecida posteriormente e acessada pelo fluxo normal. C abriu a mesma publicação e enviou `CT20-AC: Mensagem exclusiva da conversa A-C.`. A lista de A exibiu duas conversas distintas, e, ao abrir cada uma, o marcador observado correspondia ao respectivo interessado. A respondeu separadamente com identificadores AB e AC. C recebeu a resposta AC; após nova troca de sessão, B recebeu a resposta AB. Cada lista de B e C mostrou apenas sua própria conversa relativa à publicação de teste. Não houve mistura de mensagens observada nos históricos examinados.

## Validação pela API — APROVADA

As duas contas foram autenticadas normalmente, sem credenciais administrativas. As listagens retornaram HTTP 200 e identificaram duas conversas distintas para a mesma publicação. Em ambas as rotas abaixo, a conta B recebeu 200 ao acessar A-B e C recebeu 200 ao acessar A-C. Nas consultas cruzadas, B acessando A-C e C acessando A-B receberam 404 `CONVERSATION_NOT_FOUND`:

| Rota | Própria conversa | Conversa de outro participante |
| --- | --- | --- |
| `GET /conversas/{id}` | HTTP 200 (B e C) | HTTP 404 `CONVERSATION_NOT_FOUND` (B e C) |
| `GET /conversas/{id}/mensagens` | HTTP 200 (B e C) | HTTP 404 `CONVERSATION_NOT_FOUND` (B e C) |

Foram usados apenas identificadores obtidos nas listagens legítimas das contas de teste. Nenhum token ou cabeçalho foi registrado.

## Resultados

CT-19 aprovado com ressalva de procedimento; CT-20 e autorização pela API aprovados na execução documentada.

## Evidências

Os cinco originais e duas cópias anteriormente recortadas permanecem no backup privado. Duas miniaturas foram recuperadas após inspeção integral das imagens: [CT19-V01](miniaturas/ct19-v01.png) e [CT20-V01](miniaturas/ct20-v01.png). As outras três permanecem retidas por exibirem ícones de aplicativos externos cuja origem não foi confirmada. A [matriz](matriz-ct19-ct20.json) relaciona cenários e limitações.

## Ressalvas e limitações

Os cinco originais foram preservados. A decodificação integral com FFmpeg terminou com código zero; houve avisos de timestamps não monotônicos. Uma inspeção visual amostrada a cada três segundos identificou notificação de outro aplicativo no início do vídeo CT-19 do dispositivo B e dados de perfil ao final do vídeo CT-20 da conta C. A inspeção não foi uma revisão visual integral, portanto nenhum vídeo foi liberado para compartilhamento e não há links para os originais nesta apresentação. Os vídeos e as três miniaturas retidas não estão na árvore de trabalho, mas permanecem em commits anteriores já enviados.

O arquivo chamado `CT-20-dispositivo-A.mp4` mostra a conta B no dispositivo Wi-Fi, não o dispositivo A. Ele cobre o início A–B; não há gravação identificada do aparelho A durante o CT-20. Os nomes originais foram preservados. As cinco miniaturas foram inspecionadas como imagens estáticas; duas foram recuperadas e nenhuma representa nova execução. Tamanhos, durações, hashes e momentos das capturas estão no [manifesto](manifesto-evidencias.json).

As mensagens nos quadros selecionados são legíveis na resolução original. A revisão de privacidade e a reprodução visual integral dos vídeos permanecem pendentes; não há links para vídeos não liberados. Nenhum bug de produto foi comprovado.

Foram criadas duas cópias em `sanitizados/`: CT-19 B sem os primeiros 5 s e CT-20 C sem os primeiros 5 s e com término aos 122 s do original. Ambas foram recodificadas sem áudio e decodificadas integralmente. Os recortes removem os trechos de notificação e perfil identificados por amostragem, mas não substituem a revisão visual integral; as cópias ainda não estão liberadas para compartilhamento. O manifesto contém os hashes e metadados.

## Situação da revisão de privacidade

Revisão visual integral e decisão de liberação dos sete vídeos permanecem pendentes. As três miniaturas com ícones externos permanecem retidas; as outras duas foram revisadas integralmente como imagens estáticas. A notificação externa e os dados de perfil exigem avaliação; não se concluiu se são reais. O histórico remoto ainda contém as mídias.

## Conclusão

Os resultados funcionais documentados são preservados com as limitações acima; a entrega não está pronta para compartilhamento dos vídeos nem para aprovação da revisão de privacidade.

Em 10/12/2026, FFmpeg decodificou integralmente os sete arquivos com saída zero. Avisos de timestamps não monotônicos foram observados. Isso não constitui revisão visual integral nem prova ausência de informações privadas.
