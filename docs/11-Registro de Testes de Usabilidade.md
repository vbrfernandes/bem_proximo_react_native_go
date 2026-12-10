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

## Cenários ainda em implementação

| Cenários | Situação |
| --- | --- |
| TU-03 — Localização de necessidades | Preparado — pendente de execução. Ver [preparação](tu-03-preparacao.md); acompanhamento na [issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236). |
| TU-04 — Pesquisa e filtros | Em implementação. |
| TU-05 — Consulta de detalhes e mapa | Em implementação. |
| TU-07 — Criação de campanha | Em implementação. |
| TU-08 — Gerenciamento de publicações | Em implementação. |
| TU-10 — Acompanhamento de doações | Em implementação. |
| TU-11 — Avaliação e reporte | Em implementação. |
| TU-12 — Gerenciamento de conta | Integração do perfil e gerenciamento da conta ainda em implementação. |
