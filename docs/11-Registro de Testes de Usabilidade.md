# Registro de Testes de Usabilidade

Baseado no [Plano de Testes de Usabilidade](10-Plano%20de%20Testes%20de%20Usabilidade.md). Acompanhamento: [issue #127](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/127).

## Sessão e participantes

Sessão assistida em 08/11/2026, no simulador iPhone 16e, com uma participante e duas personas fictícias: pessoa física e ONG. Os tempos correspondem às gravações; os cliques, ao roteiro assistido.

## TU-01 — Cadastro de usuário

| Campo | Registro |
| --- | --- |
| Tarefa | Entrar no aplicativo, escolher o tipo de conta e concluir o cadastro de pessoa física e ONG. |
| Conclusão observada | **2/2 cadastros concluídos.** As contas fictícias com CPF e CNPJ foram criadas e confirmadas por código de e-mail; a conta de pessoa física abriu a tela inicial. A persistência foi verificada no [registro funcional CT-01/CT-02](09-Registro%20de%20Testes%20de%20Software.md). |
| Facilidade e clareza | A participante relatou que todos os campos estavam bem apresentados e que foi rápido clicar. Não relatou dificuldade para localizar o cadastro ou compreender os campos. |
| Dificuldade observada | No cadastro da ONG, houve espera antes da tela do código. A participante tocou três vezes em **Criar conta** e recebeu três códigos. **Severidade moderada.** Sugeriu bloquear o botão enquanto a solicitação carrega; será corrigido. |
| Tempo e cliques | Pessoa física: **2min57s e 20 cliques**. ONG: **2min34s e 22 cliques**. |
| Ajuda | Sessão assistida. No cadastro da ONG, três dos cliques foram no botão **Criar conta**. |
| Satisfação | A participante deu **5/5 no geral**, ou **4,5/5** considerando a demora e os códigos repetidos. |
| Situação | **Executado com melhoria identificada** para o fluxo de cadastro acompanhado. A avaliação não representa uma amostra de múltiplos usuários. |
| Evidência | [CT-01 e CT-02 no Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md); feedback da participante registrado nesta sessão. |

## TU-02 — Acesso e recuperação de senha

| Campo | Registro |
| --- | --- |
| Tarefa aferida | Realizar login com uma conta já confirmada. |
| Obtido | **1/1 login concluído.** A participante informou que, após preencher a senha e tocar **Entrar**, a tela inicial abriu. O [CT-04](09-Registro%20de%20Testes%20de%20Software.md) registra a execução funcional correspondente no simulador. Não houve avaliação subjetiva adicional de clareza ou satisfação para o login. |
| Tempo e cliques | **44s e 4 cliques** para o fluxo de login gravado. |
| Situação | **Login aferido.** A recuperação de senha e os demais aspectos do TU-02 ainda estão em implementação e não foram avaliados por completo. |
| Evidência | [CT-04 no Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md). |

#### Complemento iOS — recuperação assistida em 10/12/2026

| Campo | Registro |
| --- | --- |
| Perfil e tarefa | Conta PF fictícia, usuária observadora; recuperar acesso e entrar com a nova senha. Agente conduziu a navegação inicial e verificações posteriores; código real e definição da senha realizados pessoalmente pela usuária, fora de gravação. |
| Ambiente e versões | simulador iPhone 16e, iOS 26.3, Expo Go; backend Go 8091 em b4ad19131c7ae06f55ea581ab93ce243fff29ea6; frontend servido pelo Metro 8082, checkout docs/video-apresentacao-projeto 2bdfe52d5023d3c0345214feba521409637a37f2. |
| Conclusão | Recuperação concluída segundo relato da usuária; verificação gravada confirmou rejeição da senha anterior e entrada com a nova. |
| Clareza, dificuldades e satisfação | Usuária: tudo claro, sem dificuldade, **5/5**. Feedback positivo e revisão dos vídeos confirmados. |
| Tempo, toques e ajuda | Tempo total e toques humanos não aferidos. Sessão assistida; sem métricas humanas independentes. |
| Situação e encaminhamento | **PARCIAL** no protocolo de usabilidade: objetivo concluído em sessão assistida, etapa sensível manual não gravada. Sem dificuldade relatada ou severidade atribuída. Preservar distinção entre operação do agente e retorno humano; sessão independente segue fora do escopo. |
| Evidências | Mesmas gravações do CT-05, reutilizadas sem duplicação; revisão integral confirmada pela usuária. |

| Prévia clicável | Cenário | Resultado e arquivo |
| --- | --- | --- |
| [![CT05-N01](./evidencias-testes/ct05-tu02-ios-2026-12-10/miniaturas/ct05-01.png)](./evidencias-testes/ct05-tu02-ios-2026-12-10/VIDEOS-FINAIS/ct05-01-codigo-invalido-reenvio.mp4) | Código inválido e reenvio | PARCIAL global. [Assistir / baixar MP4](./evidencias-testes/ct05-tu02-ios-2026-12-10/VIDEOS-FINAIS/ct05-01-codigo-invalido-reenvio.mp4) |

Cópia final 720 pixels de largura, 30 fps, sem áudio. Faixa preta em y=1000..1399 do original durante todo o vídeo para ocultar o endereço de e-mail; sem cortes temporais solicitados. Originais somente locais. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação.

##### Continuação após redefinição manual

A usuária informou que conseguiu redefinir a senha. A definição e o código real ficaram fora da gravação. O agente conferiu o preenchimento exato das credenciais antes de gravar as tentativas, sem expor seus valores nas evidências.

| Cenário | Obtido | Situação |
| --- | --- | --- |
| Senha anterior | Não foi possível entrar / E-mail ou senha incorretos | APROVADO no cenário |
| Senha redefinida | Login abriu Início com Olá, Anna!, sessão ativa | APROVADO no cenário |
| TU-02, feedback | Usuária relatou que tudo ficou claro, não houve dificuldade; satisfação 5/5 | Recuperação concluída em sessão assistida, com etapa sensível manual não gravada |

| Prévia clicável | Cenário | Arquivo |
| --- | --- | --- |
| [![CT05-N03](./evidencias-testes/ct05-tu02-ios-2026-12-10/miniaturas/ct05-02.png)](./evidencias-testes/ct05-tu02-ios-2026-12-10/VIDEOS-FINAIS/ct05-02-senha-anterior.mp4) | Rejeição da senha anterior | [Assistir / baixar](./evidencias-testes/ct05-tu02-ios-2026-12-10/VIDEOS-FINAIS/ct05-02-senha-anterior.mp4) |
| [![CT05-N04](./evidencias-testes/ct05-tu02-ios-2026-12-10/miniaturas/ct05-03.png)](./evidencias-testes/ct05-tu02-ios-2026-12-10/VIDEOS-FINAIS/ct05-03-login-nova-senha.mp4) | Login com senha redefinida e sessão ativa | [Assistir / baixar](./evidencias-testes/ct05-tu02-ios-2026-12-10/VIDEOS-FINAIS/ct05-03-login-nova-senha.mp4) |

Tratamento adicional: vídeo 02 recebeu faixa opaca y=800..1099 do original para ocultar o e-mail. Vídeo 03 recebeu faixa y=800..1549 para ocultar o e-mail no login e no aviso de atualização do preenchimento automático; foto de perfil oculta em x=950..1149, y=150..359. O aviso do sistema foi dispensado por Agora Não, sem salvar a nova senha no preenchimento automático. Captura complementar de reenvio retirada desta entrega por apontamento de exposição residual; demais mídias não reinspecionadas nesta revisão. Não há valores de senha nem códigos reais neste registro. Originais somente locais. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação.

Feedback final da usuária: positivo, satisfação 5/5; vídeos finais integralmente revisados e publicação autorizada em 10/12/2026.

VIDEOS-FINAIS/ct05-01-codigo-invalido-reenvio.mp4: 87.366667 s; 649912 bytes.

VIDEOS-FINAIS/ct05-02-senha-anterior.mp4: 24.4 s; 215987 bytes.

VIDEOS-FINAIS/ct05-03-login-nova-senha.mp4: 62.3 s; 504995 bytes.

## TU-04 — Pesquisa e filtros

| Campo | Registro |
| --- | --- |
| Sessão e participante | Sessão assistida com uma participante adulta de 26 anos, em emulador Android. O último teste funcional localizado do mesmo executor (CT-13, PR #305, integrado em 29/11/2026) não registra data da execução, versão testada, modelo, perfil nem ambiente; esses campos não podem ser recuperados por essa referência. Permanecem não confirmados. A evidência foi versionada em 06/12/2026 às 20h40 (horário de Brasília), commit [`be5ff70`](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/be5ff705add470ef0a3cdf3a84f222ff4d9d655f); o registro original foi commitado às 20h44 do mesmo dia ([`27f0d37`](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/27f0d371476ac9345edba6064f5caa83c1fea85e)). Essas datas e commits identificam a publicação documental, não a execução nem a versão do aplicativo testado. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236). |
| Tarefa | Pesquisar no Explorar a publicação de uma ONG e a publicação de uma cesta, e limpar os filtros aplicados. |
| Conclusão observada | **3/3 tarefas concluídas sem erro:** localizar a publicação da ONG, localizar a publicação da cesta e limpar os filtros, com a lista retornando ao estado original. |
| Facilidade e clareza | A participante, de 26 anos, achou a navegação didática e fluida. |
| Dificuldade observada | Nenhuma dificuldade observada nesta sessão. |
| Tempo e cliques | Tempo informado: **56 segundos**. Contagem parcial informada: **5 toques** (3 de login, 1 para abrir o Explorar e 1 para acessar a barra de pesquisa). Os toques de pesquisa, aplicação e limpeza dos filtros não foram contabilizados no registro original; a gravação não pôde ser reproduzida nesta revisão. **Simulação de referência (não aferida):** a partir dos 5 toques informados, considerar tocar no campo de busca para substituir a primeira consulta (1), abrir Filtros (1), selecionar uma opção (1), aplicar (1), reabrir Filtros (1), tocar em Limpar (1) e aplicar novamente (1): 7 interações adicionais, total estimado de 12 toques de controles, incluindo login. A digitação, eventuais ações de teclado e outras seleções não estão incluídas. A busca é aplicada automaticamente após digitação; Limpar é confirmado por Aplicar filtros. O roteiro é hipotético, baseado no código da release atual, não uma contagem observada na sessão. |
| Ajuda | Sessão assistida, sem intervenção durante a execução. |
| Satisfação | **5/5.**  |
| Situação | **PARCIAL — execução reportada sem falhas.** Metadados da sessão e contagem integral observada não confirmados; estimativa separada do resultado observado. A avaliação não representa uma amostra de múltiplos usuários. Aferição real e identificação completa da sessão permanecem pendentes; recuperar os dados do executor ou realizar reteste documentado para atender integralmente à #236. |
| Evidência | [Vídeo da sessão TU-04 no emulador Android](evidencias-testes/TU-04-FILTRO-PESQUISA.mp4). |

## TU-06 — Criação de publicação

| Campo | Registro |
| --- | --- |
| Sessão e participante | 06/12/2026 · Integrante da equipe no perfil pessoa física doadora (persona Mariana Costa). Aplicativo integrado com backend local, emulador `sdk_gphone64_x86_64`, Android 17 e Expo Go 57.0.9. Branch `task-TEST-TU06-registro-criacao-publicacao`, commit `7705a1f`. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236) |
| Tarefa | Criar uma oferta de três cadernos novos que sobraram de uma compra, com retirada a combinar. Título `TESTE TU06 Cadernos para doacao`. |
| Obtido | **1/1 tarefa concluída sem ajuda.** Mariana abriu **Doar ou receber**, selecionou **Quero doar** e preencheu título, descrição, categoria **Educação**, item **Caderno**, quantidade **3** e condição **Novo**. A confirmação exibiu **Oferta publicada**, com o título e a quantidade informados. |
| Tentativas e erros de preenchimento | **1 tentativa de publicação** e **0 erros de preenchimento observados**. |
| Validações exibidas | Nenhum aviso de validação de campo foi exibido durante o preenchimento ou no envio. |
| Facilidade e clareza | Nenhum campo gerou dúvida observável. **Condição**, **Local de retirada** e **Fotos da publicação** estavam identificados como opcionais. Mariana selecionou **Novo** e deixou localização e fotos em branco. |
| Dificuldade observada | Ao abrir **Nova publicação**, **Preciso receber** já vinha marcado (0:14 do vídeo). Foi preciso trocar para **Quero doar**, com risco de publicar o tipo errado caso a seleção inicial passe despercebida. Também foi preciso rolar a tela inicial para encontrar **Doar ou receber**, a seleção de tipo para acessar **Continuar** e o formulário para chegar a **Publicar oferta**. **Severidade leve**. A tarefa foi concluída sem ajuda. |
| Tempo | 1min41s, incluindo as pausas de leitura e anotação durante a execução. |
| Toques | **Toques: 12 (navegação 2, preenchimento 9, envio 1)**. Contagem inferida pelas mudanças visíveis na gravação, sem incluir digitação ou teclas do Android. Foram observadas **3 rolagens**, contabilizadas à parte. |
| Ajuda | A tarefa foi concluída sem orientação de navegação ou preenchimento. |
| Satisfação | **4/5.** Fluxo simples e formulário claro, com os campos opcionais bem identificados. A nota foi reduzida porque “Preciso receber” já vem selecionado e foi preciso trocar para “Quero doar”, além de rolar a tela para encontrar os botões de continuar e publicar. |
| Situação | **Executado com melhoria identificada.** A oferta foi publicada na primeira tentativa, sem ajuda. |
| Evidência | [Vídeo integral do TU-06](evidencias-testes/tu06-criacao-publicacao-android-2026-12-06.mp4) · MP4 vertical, 720 × 1600, 30 fps, sem cortes, 1min41s, 3 345 949 bytes. |

## TU-07 — Criação de campanha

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
| Evidência | [Vídeo](./evidencias-testes/tu07-ios-2026-12-10/VIDEOS-FINAIS/tu07-01-criacao-campanha.mp4); [matriz](./evidencias-testes/tu07-ios-2026-12-10/matriz-cenarios.json) e [manifesto](./evidencias-testes/tu07-ios-2026-12-10/manifesto-evidencias.json). Issue #236. |

### Evidências em vídeo — TU-07

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia TU07-01](./evidencias-testes/tu07-ios-2026-12-10/miniaturas/tu07-01.png)](./evidencias-testes/tu07-ios-2026-12-10/VIDEOS-FINAIS/tu07-01-criacao-campanha.mp4) | Criação de campanha, sessão assistida | PARCIAL. [Assistir / baixar MP4](./evidencias-testes/tu07-ios-2026-12-10/VIDEOS-FINAIS/tu07-01-criacao-campanha.mp4) · 152.466667 s · 2069790 bytes |

Cópia final em 720 pixels de largura, 30 fps, sem áudio. Sem cortes temporais solicitados; pausas da ferramenta preservadas. Originais somente locais. Metadados e decodificação integral no manifesto. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026; imagens complementares e miniatura inspecionadas pelo agente.

Integração: [logs sanitizados](./evidencias-testes/tu07-ios-2026-12-10/logs-api-sanitizados.txt), com POST 201 e GETs de listagem e detalhe 200. Durações do handler não equivalem a latência pura de rede ou banco.


## TU-08 — Gerenciamento de publicações

| Campo | Registro |
| --- | --- |
| Sessão e participante | 08/12/2026 · Integrante da equipe no perfil pessoa física doadora (persona Mariana Costa). Aplicativo integrado com backend local, emulador `sdk_gphone64_x86_64`, Android 17 e Expo Go 57.0.9. Branch `task-TEST-TU08-registro-gerenciamento-publicacoes`, commit `4f9b84d`. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236) |
| Tarefa | Localizar a oferta própria `TESTE TU08 Lapis de cor`, acrescentar `TESTE TU08` ao fim da descrição, salvar e desistir do cancelamento antes de confirmar. |
| Passo de apoio | Fora da gravação, foi criada com a conta B uma oferta de **2 caixas de lápis de cor**, categoria **Educação**, condição **Novo** e retirada no endereço principal fictício da conta, em **Copacabana, Rio de Janeiro**. |
| Obtido — Edição | Mariana encontrou a oferta em **Minhas publicações → Ativas** e abriu a edição pelo atalho do cartão. O texto entrou inicialmente no meio da descrição e foi corrigido antes do envio. O app exibiu **Alterações salvas** no primeiro envio. |
| Obtido — Cancelamento e desistência | Nos detalhes, Mariana abriu **Cancelar publicação**. O aviso informou que a publicação deixaria de aparecer para outras pessoas e que a ação não poderia ser desfeita nesse fluxo. Ela escolheu **Manter publicação**. Ao reabrir o formulário, conferiu `TESTE TU08` ao fim da descrição e, ao voltar à lista, encontrou a oferta **Disponível** em **Ativas**. |
| Toques | **Toques: 13 (navegação 10, preenchimento 2, envio 1)**. **3 rolagens** à parte. A contagem cobre o reteste e exclui a digitação e as teclas do Android. |
| Dificuldade observada | **Leve.** Foi preciso rolar o formulário para localizar **Salvar alterações** e retornar à descrição para corrigir o ponto de inserção do texto. No formulário, **Cancelar edição** e **Cancelar publicação** ficam um abaixo do outro e os textos começam da mesma forma. Quem quer só desistir da edição pode tocar em **Cancelar publicação** por engano. O aviso de confirmação evita o cancelamento imediato. A tarefa foi concluída sem ajuda. |
| Observação da primeira tentativa | Na oferta `TESTE TU10 Cadernos`, que já tinha uma doação vinculada, **Editar publicação** aparecia desabilitado. A regra de bloqueio é intencional, mas a tela não indicava o motivo. **Observação leve de clareza da interface.** [Vídeo da primeira tentativa](evidencias-testes/tu08-gerenciamento-publicacoes-tentativa-inicial-android-2026-12-08.mp4) |
| Tempo | **3min34s** no vídeo do reteste, incluindo as pausas de leitura e anotação. |
| Ajuda | Nenhuma orientação foi necessária durante o reteste. |
| Satisfação | **4/5.** Foi fácil encontrar a publicação, editar e desistir do cancelamento, e o aviso de confirmação deixa claro o que acontece. A nota foi reduzida porque foi preciso rolar até **Salvar alterações**, os botões de **Cancelar edição** e **Cancelar publicação** ficam juntos e parecidos, e **Editar publicação** aparece desabilitado sem explicar o motivo quando já há doação vinculada. |
| Situação | **Executado com melhoria identificada.** Edição, desistência e permanência da oferta em **Ativas** verificadas no reteste. |
| Evidência | [Reteste, evidência principal](evidencias-testes/tu08-gerenciamento-publicacoes-android-2026-12-08.mp4) · 3min33,50s, 4 516 076 bytes. [Primeira tentativa](evidencias-testes/tu08-gerenciamento-publicacoes-tentativa-inicial-android-2026-12-08.mp4) · 2min20,10s, 1 764 824 bytes. Ambos integrais, sem cortes, em MP4 vertical, 720 × 1600, 30 fps, com toques visíveis. |

## TU-09 — Comunicação entre usuários

| Campo | Registro |
| --- | --- |
| Sessão e participante | 06/12/2026 · Integrante da equipe no perfil pessoa física doadora (persona Mariana Costa). Aplicativo integrado com backend local, emulador `sdk_gphone64_x86_64`, Android 17 e Expo Go 57.0.9. Branch `task-TEST-TU09-registro-comunicacao`, commit `3c7b2d2`. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236) |
| Tarefa | Perguntar ao responsável pela publicação **Arroz e feijão para as cestas da semana** se o arroz ainda é necessário e localizar novamente a conversa. |
| Obtido | **1/1 tarefa concluída sem ajuda.** Mariana abriu **Chat** nos detalhes da publicação e enviou `TESTE TU09 - Ola! Voces ainda precisam de arroz?`. Depois, saiu do chat, voltou à navegação principal e abriu **Mensagens**. A conversa apareceu com o título da publicação e a prévia do texto enviado. Ao reabri-la, a mensagem permaneceu visível. |
| Tentativas e erros | **1 tentativa de envio**, **0 erros de preenchimento**, **0 mensagens de validação** e **1 localização da conversa** pela lista de mensagens. |
| Facilidade e clareza | O botão **Chat** ficou visível na seção **Contato** após rolar os detalhes. A lista de mensagens mostrou o título da publicação e a prévia da mensagem, permitindo identificar a conversa. |
| Dificuldade observada | **Achado de acessibilidade de severidade leve.** A seta de volta tem o rótulo “Voltar para mensagens”, anunciado por leitores de tela. Esse texto fica fora da interface visual. A ação retorna aos detalhes da publicação, tela pela qual o chat foi aberto. Esse retorno é o comportamento esperado na navegação visual. |
| Observação de ambiente | Na preparação, a busca no **Explorar** exibiu **Não foi possível carregar** e retornou resultados após **Tentar novamente**. A gravação da tarefa começa no Explorar, com a publicação escolhida disponível. A falha intermitente está registrada na [#311](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/311). |
| Tempo | 2min07s, incluindo as pausas de leitura e anotação durante a execução. |
| Toques | **Toques: 8 (navegação 6, preenchimento 1, envio 1)**. Contagem inferida pelas mudanças visíveis na gravação, sem incluir digitação ou teclas do Android. Foi observada **1 rolagem**, contabilizada à parte. |
| Ajuda | Nenhuma orientação foi necessária para enviar a mensagem ou reencontrar a conversa. |
| Satisfação | **5/5.** Fluxo tranquilo: foi fácil encontrar o chat, enviar a mensagem e localizar a conversa depois. |
| Situação | **Executado com melhoria identificada (acessibilidade).** |
| Evidência | [Vídeo integral do TU-09](evidencias-testes/tu09-comunicacao-android-2026-12-06.mp4) · MP4 vertical, 720 × 1600, 30 fps, sem cortes, 2min06,50s, 2 405 232 bytes. |

## TU-10 — Acompanhamento de doações

| Campo | Registro |
| --- | --- |
| Sessão e participante | 06 e 08/12/2026 · Integrante da equipe no perfil pessoa física donatária (persona João Alves). Aplicativo integrado com backend local, emulador `sdk_gphone64_x86_64`, Android 17 e Expo Go 57.0.9. Branch `task-TEST-TU10-registro-acompanhamento-doacoes`, commit `be5ff70`. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236) |
| Tarefa | Iniciar a negociação de 1 caderno da oferta **TESTE TU10 Cadernos**, acompanhar a situação, confirmar o recebimento e localizar a doação concluída no histórico. |
| Obtido | **1/1 tarefa concluída sem ajuda.** João abriu a oferta no **Explorar**, iniciou a negociação e combinou a retirada para **06/12/2026**. A situação passou para **Aguardando entrega**. Após Mariana informar a entrega, João encontrou a doação em **Aguardando confirmação**, selecionou **Concluída** e confirmou o recebimento. Em **Histórico → Recebidas**, localizou o registro e conferiu novamente a situação **Concluída** nos detalhes. |
| Passos de apoio | Com a conta B, Mariana publicou a oferta de 3 cadernos novos, categoria **Educação**, com retirada em **Copacabana, Rio de Janeiro**. A preparação ocorreu fora da gravação da tarefa. Em trecho separado, Mariana informou a entrega de 1 caderno. A data combinada foi preservada, e a situação passou para **Aguardando confirmação**. |
| Toques — João | **Toques: 25 (navegação 14, preenchimento 5, envio 6)**. Iniciar negociação, **4**. Acompanhar a situação e combinar retirada, **12**. Confirmar recebimento, **6**. Consultar histórico, **3**. Foram registradas **8 rolagens** à parte. A contagem começa no resultado do **Explorar** e exclui a digitação e as teclas do Android. |
| Toques — apoio de Mariana | **Toques: 3 (navegação 2, preenchimento 0, envio 1)**. Abertura da doação e do diálogo de atualização, seguida da confirmação da entrega. Contagem separada da tarefa de João. |
| Dificuldade observada | O campo de data aceitou `06122026` sem inserir as barras e exibiu **Data inválida** ao salvar. O aviso indicou `DD/MM/AAAA`, e João corrigiu o valor para `06/12/2026`. **Severidade leve.** A tarefa prosseguiu sem ajuda. |
| Observação de ambiente | Após o primeiro envio da combinação exibir “Não foi possível atualizar”, a tela mostrou “Doação indisponível — Não foi possível concluir a operação” por cerca de 1 minuto (2:25 a 3:25 do vídeo de negociação), até **Tentar novamente** recuperar os detalhes. O envio seguinte salvou a combinação. A causa não foi identificada porque o log do backend não estava sendo gravado nessa sessão. |
| Tempo | **7min11s** nos dois vídeos de João, incluindo as pausas de leitura e anotação. O trecho de apoio de Mariana durou **47s**. Os intervalos entre as gravações ficaram fora da medição. |
| Ajuda | Nenhuma orientação foi necessária para João concluir a tarefa. |
| Satisfação | **4/5.** As etapas da doação são fáceis de acompanhar e a confirmação do recebimento é clara, com o histórico separado em abas. A nota foi reduzida pela data que não aceita digitação sem barras e pela falha ao salvar a combinação, que exigiu nova tentativa. |
| Situação | **Executado com melhoria identificada** no preenchimento da data. |
| Evidência | [João — negociação e acompanhamento](evidencias-testes/tu10-acompanhamento-doacoes-joao-negociacao-android-2026-12-06.mp4) · 4min47,70s, 4 877 560 bytes. [Mariana — apoio](evidencias-testes/tu10-acompanhamento-doacoes-mariana-apoio-android-2026-12-08.mp4) · 47s, 788 604 bytes. [João — recebimento e histórico](evidencias-testes/tu10-acompanhamento-doacoes-joao-recebimento-android-2026-12-08.mp4) · 2min23,75s, 2 539 096 bytes. Três vídeos integrais em MP4 vertical, 720 × 1600, 30 fps, com toques visíveis. Os logins ficaram fora das gravações. |

## TU-11 — Avaliação e reporte

| Campo | Registro |
| --- | --- |
| Sessão e participante | 08/12/2026 · Integrante da equipe no perfil pessoa física donatária (persona João Alves). Aplicativo integrado com backend local, emulador `sdk_gphone64_x86_64`, Android 17 e Expo Go 57.0.9. Branch `task-TEST-TU11-registro-avaliacao-denuncia`, commit `4f9b84d`. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236) |
| Tarefa | Avaliar uma doação concluída, avaliar uma instituição e denunciar uma publicação de teste de outra conta, em três tarefas separadas. |
| Obtido — Avaliação da doação | João localizou em **Histórico → Recebidas** a doação concluída de **1 caderno** da oferta `TESTE TU10 Cadernos`. Abriu **Avaliar doação**, selecionou **5 estrelas** e escreveu `TESTE TU11 - Avaliacao ficticia da doacao de um caderno`. O app exibiu **Avaliação registrada com sucesso**. |
| Obtido — Avaliação da instituição | João localizou **ONG Teste Principal 2211** pelo filtro **Instituições**, abriu **Avaliar instituição**, selecionou **4 estrelas** e escreveu `TESTE TU11 - Avaliacao ficticia da instituicao`. O app exibiu **Avaliação registrada com sucesso**. |
| Obtido — Denúncia | João encontrou `TESTE TU10 Cadernos` no **Explorar**, abriu **Reportar publicação**, selecionou **Outro** e escreveu `TESTE TU11 - Relato ficticio para validar o reporte`. O app exibiu **Denúncia registrada com sucesso**. |
| Tentativas e erros | **3/3 tarefas concluídas sem ajuda**, com **1 envio por tarefa**. Nenhuma mensagem de validação de campo ou erro de envio foi observada. |
| Toques | Doação — **Toques: 7 (navegação 4, preenchimento 2, envio 1)**. Instituição — **Toques: 7 (navegação 3, preenchimento 3, envio 1)**. Denúncia — **Toques: 7 (navegação 2, preenchimento 4, envio 1)**. **Toques: 21 (navegação 9, preenchimento 9, envio 3)** no total. A digitação e as teclas do Android ficaram fora da contagem. À parte, houve **1 rolagem** na doação, **0** na instituição e **2 gestos de rolagem** na denúncia, um deles durante o carregamento dos detalhes. |
| Facilidade e clareza | As duas telas de avaliação identificaram o comentário como opcional. Na denúncia, os motivos foram apresentados antes do campo de detalhes. As três telas mostraram uma confirmação após o envio. |
| Dificuldade observada | **Reportar publicação** ficou abaixo da área inicialmente visível nos detalhes da oferta. Foi preciso rolar após o carregamento para encontrar a ação. **Severidade leve.** A tarefa prosseguiu sem ajuda. |
| Tempo | Doação, **1min22s**. Instituição, **1min08s**. Denúncia, **1min33s**. As durações incluem as pausas de leitura e anotação. |
| Ajuda | Nenhuma orientação foi necessária para concluir as tarefas. |
| Satisfação | **5/5.** As três tarefas foram diretas: os botões de avaliar e reportar têm nomes claros, as opções são fáceis de entender e cada envio mostra uma confirmação. O único ponto foi precisar rolar os detalhes para encontrar Reportar publicação. |
| Situação | **Executado com melhoria identificada** na localização da ação de reporte. |
| Evidência | [Avaliação da doação](evidencias-testes/tu11-avaliacao-doacao-android-2026-12-08.mp4) · 1min22,21s, 1 540 141 bytes. [Avaliação da instituição](evidencias-testes/tu11-avaliacao-instituicao-android-2026-12-08.mp4) · 1min07,90s, 1 342 513 bytes. [Denúncia da publicação](evidencias-testes/tu11-denuncia-android-2026-12-08.mp4) · 1min32,60s, 1 707 683 bytes. Três MP4 integrais, sem cortes, em 720 × 1600 e 30 fps, com toques visíveis. |

## TU-12 — Gerenciamento de conta

| Campo | Registro |
| --- | --- |
| Sessão e participante | 06/12/2026 · Integrante da equipe no perfil pessoa física doadora (persona Mariana Costa). Aplicativo integrado com backend local, emulador `sdk_gphone64_x86_64`, Android 17 e Expo Go 57.0.9. Branch `task-TEST-TU12-registro-gerenciamento-conta`, commit `3c7b2d2`. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236) |
| Tarefa | Editar um dado reversível do perfil, localizar as opções de segurança, alterar e restaurar a preferência de localização e abrir a exclusão de conta para desistir antes de confirmar. |
| Obtido — Perfil e segurança | Mariana alterou um dígito do telefone fictício, salvou e reabriu o formulário para conferir o valor. Em seguida, restaurou o telefone original e confirmou o valor em **Meu perfil**. Localizou **Alterar senha** e **Alterar e-mail** em **Acessos rápidos**. |
| Obtido — Privacidade e localização | **Usar minha localização** e **Aparecer no mapa** estavam desligados. Mariana ativou **Usar minha localização** com permissão aproximada e pontual no Android e depois desligou a opção. Ao reabrir a tela, conferiu que ambas estavam desligadas. |
| Obtido — Exclusão e desistência | Na gravação inicial, a tela informou que a exclusão estava desabilitada no ambiente. Na execução complementar, com a funcionalidade habilitada, Mariana abriu **Excluir conta** a partir de **Meu perfil**. A tela avisou que a ação é irreversível, que as publicações ativas deixariam de aparecer e que a conta perderia acesso ao histórico. Ao encontrar o campo de senha e a caixa de ciência de que a ação é permanente, Mariana escolheu **Manter minha conta**, sem preencher a senha, marcar a caixa ou confirmar a exclusão. O app retornou ao perfil, e a tela **Início** confirmou que a sessão permanecia ativa. |
| Dificuldade observada | Foi preciso rolar **Meu perfil** para localizar os atalhos de segurança, privacidade e exclusão. **Severidade leve.** A navegação prosseguiu sem ajuda. |
| Observação de ambiente | No primeiro carregamento, **Meu perfil** exibiu “Serviço de autenticação temporariamente indisponível” e **Privacidade e localização** exibiu “Não foi possível acessar suas preferências”. As duas telas carregaram após **Tentar novamente**. Falha intermitente registrada na [#311](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/311). |
| Tempo | 5min39s no vídeo inicial, incluindo cerca de 25 s de erro de carregamento e as pausas de leitura e anotação; 26 s no vídeo complementar da exclusão. |
| Toques | Vídeo inicial — **Toques: 18 (navegação 10, preenchimento 6, envio 2)**, com **2 gestos de rolagem** à parte (um revelou **Acessos rápidos** e o outro foi feito com a seção já visível). Vídeo complementar — **Toques: 3 (navegação 3, preenchimento 0, envio 0)**, com **0 rolagens**. Total — **Toques: 21 (navegação 13, preenchimento 6, envio 2)**. Contagem inferida pelas mudanças visíveis nas gravações, sem incluir digitação ou teclas do Android. No vídeo inicial, **2 toques em Tentar novamente** foram contabilizados à parte, fora do total da tarefa. |
| Ajuda | Nenhuma orientação foi necessária durante a jornada. |
| Satisfação | **4/5.** As opções de conta são fáceis de entender, e os avisos da exclusão deixam claro que a ação é permanente, com a saída por **Manter minha conta** bem visível. A nota foi reduzida porque foi preciso rolar o perfil para encontrar segurança, privacidade e exclusão, e porque o perfil e as preferências falharam ao carregar na primeira tentativa. |
| Situação | **Executado.** A exclusão foi avaliada em execução complementar, depois de habilitada no ambiente. |
| Evidência | [Vídeo inicial do TU-12](evidencias-testes/tu12-gerenciamento-conta-android-2026-12-06.mp4) · 5min39,13s, 5 084 616 bytes. [Vídeo complementar da exclusão](evidencias-testes/tu12-gerenciamento-conta-exclusao-android-2026-12-06.mp4) · 26,13s, 696 137 bytes. Ambos integrais, sem cortes. |

## Cenários ainda em implementação

| Cenários | Situação |
| --- | --- |
| TU-03 — Localização de necessidades | Execução assistida registrada em 10/12/2026 — **PARCIAL**, satisfação 5/5; limitações na seção correspondente. |
| TU-04 — Pesquisa e filtros | **PARCIAL** — execução reportada, satisfação 5/5; metadados e contagem observada não confirmados. |
| TU-05 — Consulta de detalhes e mapa | Execução assistida registrada em 10/12/2026 — **PARCIAL**, satisfação 5/5; limitações na seção correspondente. |
| TU-07 — Criação de campanha | Parcial — sessão assistida no iOS em 10/12/2026, com criação e reconsulta; limitações no registro. |

## TU-03 — Localização de necessidades

Sessão assistida no simulador iPhone 16e (iOS 26.3), com navegação automatizada pelo agente representando a persona e acompanhamento da usuária como observadora. Clareza, dificuldades relatadas e satisfação são feedbacks reais da observadora. Tempos e ações da automação são identificados separadamente; não representam métricas de um participante operando o app.

| Campo | Registro |
| --- | --- |
| Ambiente e versão | 10/12/2026; iPhone 16e / iOS 26.3, Expo Go; release `3d4cacb46d2abec3d7a07d196c6dbab77d9153bf`; API Go 8091 e Expo 8082; dados fictícios |
| Perfil | Pessoa física doadora; conta fictícia fornecida pela usuária. Login fora da gravação; credenciais omitidas. |
| Tarefa | Partindo da tela Início autenticada, encontrar uma necessidade relacionada a arroz para doar. |
| Conclusão observada | **1/1 jornada de localização concluída.** A pesquisa por arroz retornou 3 oportunidades; Pedidos reduziu para 2. O detalhe de Preciso de arroz abriu com categoria Alimentos, situação Aberto, urgência Urgente, 1 un. e local Estoril, Bh, MG. |
| Facilidade e clareza | Feedback positivo informado pela observadora após acompanhar e revisar os vídeos. |
| Dificuldade observada | Nenhum desvio de navegação foi observado na jornada gravada. Após o clique no resultado, uma leitura ainda mostrou a lista e a seguinte confirmou o detalhe. Sem novo defeito confirmado. |
| Tempo e cliques | Intervalo observado de **77,674 s**, de 13:00:20.203Z a 13:01:37.877Z. **4 comandos de clique e 1 entrada de texto**, além das leituras de estado. Inclui ferramenta e pausas; não equivale a tempo e toques humanos. |
| Ajuda | Sessão assistida, com navegação conduzida pelo agente. Não foi aferida descoberta independente por participante humano. |
| Satisfação | A observadora atribuiu **5/5**, em resposta real nesta conversa. |
| Situação | **PARCIAL** — objetivo de localização exercitado no iOS no escopo assistido. A condição original de participante diferente de quem preparou o teste não foi exercitada de forma independente. |
| Limitações e encaminhamento | Usada publicação fictícia já existente, sem executar SQL. As oito publicações da preparação #341 não foram verificadas neste ambiente. O tempo inclui automação. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação. |
| Evidência | [Vídeo](./evidencias-testes/tu03-ios-2026-12-10/VIDEOS-FINAIS/tu03-01-localizacao-necessidade.mp4); [matriz](./evidencias-testes/tu03-ios-2026-12-10/matriz-cenarios.json) e [manifesto](./evidencias-testes/tu03-ios-2026-12-10/manifesto-evidencias.json). Issue #236. |

##### Evidências em vídeo

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia TU03-01](./evidencias-testes/tu03-ios-2026-12-10/miniaturas/tu03-01.png)](./evidencias-testes/tu03-ios-2026-12-10/VIDEOS-FINAIS/tu03-01-localizacao-necessidade.mp4) | Localização de necessidades, sessão assistida | PARCIAL. [Assistir / baixar MP4](./evidencias-testes/tu03-ios-2026-12-10/VIDEOS-FINAIS/tu03-01-localizacao-necessidade.mp4) · 70.766667 s · 884951 bytes |

Cópia final em 720 pixels de largura, 30 fps, sem áudio. Sem cortes temporais solicitados; pausas da ferramenta preservadas. Originais somente locais. Metadados e decodificação integral no manifesto. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação.

## TU-05 — Consulta de detalhes e mapa

Sessão assistida no simulador iPhone 16e (iOS 26.3), com navegação automatizada pelo agente representando a persona e acompanhamento da usuária como observadora. Clareza, dificuldades relatadas e satisfação são feedbacks reais da observadora. Tempos e ações da automação são identificados separadamente; não representam métricas de um participante operando o app.

| Campo | Registro |
| --- | --- |
| Ambiente e versão | 10/12/2026; iPhone 16e / iOS 26.3, Expo Go; release `3d4cacb46d2abec3d7a07d196c6dbab77d9153bf`; API Go 8091 e Expo 8082; dados fictícios |
| Perfil | Consulta com conta institucional fictícia Igreja da Boa Vontade. O perfil público visitado pertence à mesma conta. |
| Tarefa | Consultar uma publicação, descobrir sua localização e consultar o perfil público da instituição responsável. |
| Conclusão observada | **3/3 operações concluídas no escopo assistido:** detalhes de Arroz e feijão para as cestas da semana; perfil público de Igreja da Boa Vontade; ponto da publicação no mapa. Detalhe e cartão mostraram Cidade Nova, Belo Horizonte, MG. O cartão do marcador abriu novamente o detalhe. |
| Facilidade e clareza | A observadora relatou que acompanhou tudo, achou o fluxo bem claro e conseguiu compreender todos os pontos. |
| Dificuldade observada | A tentativa inicial com Roupas de inverno mostrou publicação de pessoa física, sem perfil institucional; a massa foi trocada e a tentativa foi preservada. Um índice de controle da automação ficou inválido e foi recuperado por nova leitura. Não foram identificados como erro humano ou defeito do app. |
| Tempo e cliques | Intervalo observado de **478,723 s**, de 12:22:22.761Z a 12:30:21.484Z, incluindo ferramenta, pausas e troca da massa. Cliques não aferidos com precisão; não atribuir contagem humana. |
| Ajuda | Sessão assistida. Navegação e escolha da massa conduzidas pelo agente, com acompanhamento da observadora. |
| Satisfação | A observadora atribuiu **5/5**. |
| Situação | **PARCIAL** — detalhes, perfil e mapa exercitados no iOS no escopo assistido; feedback real registrado. Limitações de conta e método preservadas. |
| Limitações e encaminhamento | Foi visitado o próprio perfil institucional, sem verificar outra conta. Massa diferente da preparação da #366, consultada antes do teste. Não houve SQL de preparação. Sem medição humana independente. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação. |
| Evidência | [Vídeo](./evidencias-testes/tu05-ios-2026-12-10/VIDEOS-FINAIS/tu05-01-detalhes-mapa-perfil.mp4); [matriz](./evidencias-testes/tu05-ios-2026-12-10/matriz-cenarios.json) e [manifesto](./evidencias-testes/tu05-ios-2026-12-10/manifesto-evidencias.json). Issue #236. |

##### Evidências em vídeo

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia TU05-01](./evidencias-testes/tu05-ios-2026-12-10/miniaturas/tu05-01.png)](./evidencias-testes/tu05-ios-2026-12-10/VIDEOS-FINAIS/tu05-01-detalhes-mapa-perfil.mp4) | Consulta de detalhes e mapa, sessão assistida | PARCIAL. [Assistir / baixar MP4](./evidencias-testes/tu05-ios-2026-12-10/VIDEOS-FINAIS/tu05-01-detalhes-mapa-perfil.mp4) · 515.8 s · 5373660 bytes |

Cópia final em 720 pixels de largura, 30 fps, sem áudio. Sem cortes temporais solicitados; pausas da ferramenta preservadas. Originais somente locais. Metadados e decodificação integral no manifesto. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação.
