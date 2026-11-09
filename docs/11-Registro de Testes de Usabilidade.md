# Registro de Testes de Usabilidade

Baseado no [Plano de Testes de Usabilidade](10-Plano%20de%20Testes%20de%20Usabilidade.md). Acompanhamento: [issue #127](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/127).

## Sessão e participantes

Em 08/11/2026, no simulador iPhone 16e com iOS 26.3, uma participante acompanhou e interagiu com os fluxos de cadastro e login da `release`. As identidades “Ana”, pessoa física, e “Instituto Horizonte”, ONG, são **personas fictícias usadas como dados de teste**, não participantes adicionais. A execução foi assistida: a pessoa responsável pelo registro preencheu campos não sensíveis, enquanto a participante definiu a senha, aceitou os termos e submeteu os cadastros. Não foram medidos tempos de tarefa nem contagem total de cliques; a duração dos vídeos inclui esperas e interações de apoio. A sessão, portanto, não serve para calcular a meta de 80% de tarefas sem ajuda prevista no plano.

## TU-01 — Cadastro de usuário

| Campo | Registro |
| --- | --- |
| Tarefa | Entrar no aplicativo, escolher o tipo de conta e concluir o cadastro de pessoa física e ONG. |
| Conclusão observada | As contas fictícias com CPF e CNPJ foram criadas e confirmadas por código de e-mail; a conta de pessoa física abriu a tela inicial. A persistência foi verificada no [registro funcional CT-01/CT-02](09-Registro%20de%20Testes%20de%20Software.md). |
| Facilidade e clareza | A participante relatou que todos os campos estavam bem apresentados e que foi rápido clicar. Não relatou dificuldade para localizar o cadastro ou compreender os campos. |
| Dificuldade observada | No cadastro da ONG, houve espera antes da tela do código. A participante tocou três vezes em **Criar conta** e recebeu três códigos. Sugeriu bloquear o botão enquanto a solicitação carrega. **Será corrigido.** |
| Ajuda e medidas | Sessão assistida; não houve medição confiável de tempo de tarefa ou cliques totais. O feedback registra três toques no botão da ONG. |
| Satisfação | A participante deu **5/5 no geral**, ou **4,5/5** considerando a demora e os códigos repetidos. |
| Situação | **Executado com melhoria identificada** para o fluxo de cadastro acompanhado. A avaliação não representa uma amostra de múltiplos usuários. |
| Evidência | [Vídeo do cadastro de pessoa física](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4) e [vídeo do cadastro de ONG](evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4); feedback da participante registrado nesta sessão. |

## TU-02 — Acesso e recuperação de senha

| Campo | Registro |
| --- | --- |
| Tarefa aferida | Realizar login com uma conta já confirmada. |
| Obtido | A participante informou que, após preencher a senha e tocar **Entrar**, a tela inicial abriu. O [CT-04](09-Registro%20de%20Testes%20de%20Software.md) registra a execução funcional correspondente no simulador. Não houve avaliação subjetiva adicional de clareza, satisfação ou tempo para o login. |
| Situação | **Login aferido.** A recuperação de senha e os demais aspectos do TU-02 ainda estão em implementação e não foram avaliados por completo. |
| Evidência | [Vídeo do login](evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4). |

## Cenários ainda em implementação

| Cenários | Situação |
| --- | --- |
| TU-03 a TU-11 | Funcionalidades correspondentes ainda em implementação na `release`. |
| TU-12 — Gerenciamento de conta | Integração do perfil e gerenciamento da conta ainda em implementação. |

As gravações estão vinculadas aos casos funcionais. O mesmo formato de link direto usado no [vídeo de apresentação do projeto](04-Projeto%20de%20Interface.md) foi aplicado no [Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md), com links de abertura como alternativa.
