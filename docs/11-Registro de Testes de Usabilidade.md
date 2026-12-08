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
| TU-11 — Avaliação e reporte | Em implementação. |
| TU-12 — Gerenciamento de conta | Integração do perfil e gerenciamento da conta ainda em implementação. |
