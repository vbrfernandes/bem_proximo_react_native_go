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

## Cenários ainda em implementação

| Cenários | Situação |
| --- | --- |
| TU-03 — Localização de necessidades | Em implementação. |
| TU-04 — Pesquisa e filtros | Em implementação. |
| TU-05 — Consulta de detalhes e mapa | Em implementação. |
| TU-06 — Criação de publicação | Em implementação. |
| TU-07 — Criação de campanha | Em implementação. |
| TU-09 — Comunicação entre usuários | Em implementação. |
| TU-10 — Acompanhamento de doações | Em implementação. |
| TU-11 — Avaliação e reporte | Em implementação. |
| TU-12 — Gerenciamento de conta | Integração do perfil e gerenciamento da conta ainda em implementação. |
