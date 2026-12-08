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
| TU-03 — Localização de necessidades | Em implementação. |
| TU-04 — Pesquisa e filtros | Em implementação. |
| TU-05 — Consulta de detalhes e mapa | Em implementação. |
| TU-06 — Criação de publicação | Em implementação. |
| TU-07 — Criação de campanha | Em implementação. |
| TU-08 — Gerenciamento de publicações | Em implementação. |
| TU-09 — Comunicação entre usuários | Em implementação. |
| TU-10 — Acompanhamento de doações | Em implementação. |
| TU-11 — Avaliação e reporte | Em implementação. |
