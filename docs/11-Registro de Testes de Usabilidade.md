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
| TU-12 — Gerenciamento de conta | Integração do perfil e gerenciamento da conta ainda em implementação. |
