# Registro de Testes de Usabilidade

Baseado no [Plano de Testes de Usabilidade](10-Plano%20de%20Testes%20de%20Usabilidade.md). Acompanhamento: [issue #127](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/127).

## Sessão e participantes — TU-01 e TU-02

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

## TU-04 — Pesquisa e filtros

| Campo | Registro |
| --- | --- |
| Sessão e participante | Sessão assistida com uma participante adulta de 26 anos, em emulador Android. A data de execução, versão/commit do aplicativo, modelo do emulador, perfil da conta e tipo de ambiente (integrado ou simulado) não foram confirmados no registro original; permanecem pendentes de confirmação pelo executor. [Issue #236](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/236). |
| Tarefa | Pesquisar no Explorar a publicação de uma ONG e a publicação de uma cesta, e limpar os filtros aplicados. |
| Conclusão observada | **3/3 tarefas concluídas sem erro:** localizar a publicação da ONG, localizar a publicação da cesta e limpar os filtros, com a lista retornando ao estado original. |
| Facilidade e clareza | A participante, de 26 anos, achou a navegação didática e fluida. |
| Dificuldade observada | Nenhuma dificuldade observada nesta sessão. |
| Tempo e cliques | Tempo informado: **56 segundos**. Contagem parcial informada: **5 toques** (3 de login, 1 para abrir o Explorar e 1 para acessar a barra de pesquisa). Os toques de pesquisa, aplicação e limpeza dos filtros não foram contabilizados; total da tarefa pendente de aferição pela gravação. |
| Ajuda | Sessão assistida, sem intervenção durante a execução. |
| Satisfação | **5/5.**  |
| Situação | **Execução reportada sem falhas; registro pendente de validação.** Faltam os metadados da sessão e a contagem integral de toques. A avaliação não representa uma amostra de múltiplos usuários. |
| Evidência | [Vídeo da sessão TU-04 no emulador Android](evidencias-testes/TU-04-FILTRO-PESQUISA.mp4). |

## Cenários ainda em implementação

| Cenários | Situação |
| --- | --- |
| TU-03 — Localização de necessidades | Em implementação. |
| TU-05 — Consulta de detalhes e mapa | Em implementação. |
| TU-06 — Criação de publicação | Em implementação. |
| TU-07 — Criação de campanha | Em implementação. |
| TU-08 — Gerenciamento de publicações | Em implementação. |
| TU-09 — Comunicação entre usuários | Em implementação. |
| TU-10 — Acompanhamento de doações | Em implementação. |
| TU-11 — Avaliação e reporte | Em implementação. |
| TU-12 — Gerenciamento de conta | Integração do perfil e gerenciamento da conta ainda em implementação. |
