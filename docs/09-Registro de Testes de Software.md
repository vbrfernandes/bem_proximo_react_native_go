# Registro de Testes de Software

Pré-requisitos: [Projeto de Interface](04-Projeto%20de%20Interface.md) e [Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md). Acompanhamento: [issue #125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).

## Ambiente e evidência

Os primeiros testes foram realizados em 08/11/2026 no simulador iPhone 16e (iOS 26.3); os registros posteriores indicam a data e a plataforma usadas. Os cadastros usaram dados fictícios e e-mails temporários do Invertexto. As evidências estão indicadas em cada CT.

## Casos de teste

### CT-01 — Cadastrar pessoa física

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Cadastrar uma pessoa física com CPF válido, confirmar o e-mail e persistir os dados da conta e endereço. |
| Obtido | O formulário aceitou dados fictícios válidos e enviou o código para `testebpct01@uorak.com`. O código recebido no Invertexto ativou a conta; o app abriu a tela inicial com “Olá, Ana!”. No Supabase, o e-mail consta confirmado e os dados fictícios da conta, CPF e endereço constam nas tabelas correspondentes. |
| Situação | **Aprovado** para cadastro, confirmação e persistência. |
| Evidência | [Vídeo do CT-01](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4) e consulta de leitura ao Supabase após a execução.|

https://github.com/user-attachments/assets/56bc58f1-5583-4f73-9103-abcfdcb3ce7c

### CT-02 — Cadastrar ONG com CNPJ

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Cadastrar empresa, ONG ou instituição com CNPJ válido e registrar a conta de acordo com o tipo selecionado. |
| Obtido | A opção ONG aceitou CNPJ e dados fictícios válidos; o código enviado para `testebpct02@uorak.com` ativou o e-mail. O Supabase registrou a conta confirmada, o CNPJ, a razão social, o tipo `ONG`, o responsável e o endereço. |
| Situação | **Aprovado** para cadastro, confirmação e persistência da ONG. A tela inicial manteve “Olá, Ana!” da sessão anterior após a confirmação; esse estado visual não corresponde à nova ONG e requer investigação do fluxo de sessão. |
| Evidência | [Vídeo do CT-02](evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4) e consulta de leitura ao Supabase após a execução. |

https://github.com/user-attachments/assets/be73ebae-d221-4421-98d5-18c91cbbef25

### CT-03 — Validações de cadastro

| Campo | Registro |
| --- | --- |
| Requisito e issues | RF-01; implementação [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154); correção [#214](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/214) |
| Esperado | Impedir cadastros inválidos e orientar a correção. |
| Obtido | Na primeira execução (08/11/2026), o cadastro com o CPF já usado no CT-01 só foi recusado depois da confirmação do código, deixando uma conta confirmada sem perfil. Após a correção, o cadastro com CPF e CNPJ já utilizados passou a ser rejeitado no próprio formulário, antes da confirmação, sem criar conta (verificação de 22/11/2026, em “Validação da correção #249”). Campos vazios e documentos inválidos foram verificados no CT-26. |
| Situação | **Aprovado** após a correção (#214 e #249). |
| Evidência | [Vídeo da execução inicial, que registrou a falha corrigida depois](evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4) e verificação posterior descrita na seção #249. |

https://github.com/user-attachments/assets/abbf7379-3c70-49b0-88a1-ccb78cd405b2

### CT-04 — Confirmar e-mail e entrar com a conta

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-02; [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| Esperado | Confirmar o e-mail cadastrado e acessar o aplicativo com credenciais corretas. |
| Obtido | Em 08/11/2026, o e-mail confirmado no CT-01 e a senha cadastrada abriram a tela inicial com “Olá, Ana!”. Em 27/11/2026, no iPhone 16e (iOS 26.3), o código de confirmação recebido por e-mail foi aceito e a tela inicial exibiu “Olá, Juliana!”; depois de sair, o login com e-mail e senha corretos levou novamente à tela inicial. |
| Situação | **Aprovado** para confirmação e login com a conta válida. |
| Evidência | [Vídeo do cadastro e confirmação](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4), [vídeo do login](evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4) e [vídeo da confirmação e do novo login](evidencias-testes/ct04-confirmacao-login-ios-2026-11-27.mp4), em que o trecho com o código de acesso foi removido. |

https://github.com/user-attachments/assets/2c2d6212-01d9-4312-ae8f-3635eb21a4fc

### CT-05 — Senha incorreta e início da recuperação

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-02; [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| Esperado | Informar a falha de autenticação e permitir iniciar a recuperação de acesso. |
| Obtido | Em 27/11/2026, no iPhone 16e (iOS 26.3), o login com senha incorreta foi rejeitado com “Não foi possível entrar” e “E-mail ou senha incorretos.”. A opção Esqueci minha senha abriu a recuperação e, após o envio do e-mail, o aplicativo exibiu “Confirme o código” com a contagem para reenvio. |
| Situação | **Aprovado** para senha incorreta e envio do código de recuperação. O código inválido ou expirado não foi exercitado. |
| Evidência | [Vídeo da execução do CT-05](evidencias-testes/ct05-login-incorreto-recuperacao-ios-2026-11-27.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

#### Complemento iOS — 10/12/2026

| Campo | Registro |
| --- | --- |
| Requisito/issues | RF-02 / #155; TU-02 / #236 |
| Data/ambiente | 10/12/2026; simulador iPhone 16e / iOS 26.3, Expo Go; backend Go 8091 saudável; Expo 8082 |
| Versões | Backend iniciado na release b4ad19131c7ae06f55ea581ab93ce243fff29ea6. Checkout servido pelo Metro na preparação: docs/video-apresentacao-projeto, 2bdfe52d5023d3c0345214feba521409637a37f2. Versões posteriores não foram retestadas nesta gravação |
| Massa | Conta PF de teste fornecida pela usuária. Máscaras de e-mail aplicadas; captura complementar de reenvio retirada por apontamento de exposição residual. Nenhuma senha ou código recebido por e-mail foi gravado |
| Obtido — inválido | Código fictício 000000 rejeitado com Código incorreto, expirado ou já utilizado. Confira o e-mail ou peça um novo código. A etapa de nova senha não foi liberada |
| Obtido — reenvio | Reenviar código exibiu Aguarde e voltou à etapa de código com contador; primeira observação após término mostrou 50s. Configuração do cliente usa 60s |
| Situação | PARCIAL no CT-05; recuperação concluída com etapa sensível manual não gravada e verificação posterior dos logins |
| Pendências | Código realmente expirado, reutilização e controle de outra conta ainda não executados. Mensagem conjunta do código inválido não comprova esses cenários |
| TU-02 | Sessão assistida: usuária informou ter validado o código e redefinido a senha pessoalmente, fora de gravação. Agente verificou depois o login com a nova senha e rejeição da anterior. Feedback real: tudo claro, sem dificuldade, satisfação 5/5. Tempo total e toques humanos não aferidos; não inventados. |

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

### CT-06 — Visualizar e editar perfil, alterar senha e confirmar troca de e-mail

**Gerenciamento de conta — CT-06 e CT-07 (#156)**

Execução de 06/12/2026 da [issue #156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156), com retomada das evidências existentes. O registro anterior indicava esses casos como não executados e relacionava o impedimento à [#288](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/288). A correção da [PR #318](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/318) está integrada; o histórico desse defeito permanece nas referências. A combinação de flags desativadas não foi novamente exercitada.

**Consolidação original preservada.** Foram registradas **38 verificações aprovadas**, **13 arquivos de vídeo validados** e **241 hashes verificados sem divergências**. Houve **um bloqueio de carregamento posteriormente recuperado** e **uma verificação histórica não executada por ausência de dados**. Esses números descrevem a execução original; a geração de miniaturas e a conferência atual dos arquivos não adicionam testes ou aprovações.

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-03 · [#156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156) |
| Ambiente | 06/12/2026 · Celular físico Samsung Galaxy S24 FE, SM-S721B, Android 17/API 37, 1080×2340, 450 dpi, Expo Go e backend Go em Docker integrado ao PostgreSQL e Supabase Auth reais. Automação por ADB, UI Automator e Scrcpy. Branch `task-TEST-RF03-registro-gerenciamento-conta`, commit `656ec66a0b0ef8b2d0091ff44f6f24fff1f8822a`. |
| Dados de teste | Conta A de controle e conta C temporária para e-mail, fornecidas pelo operador. Identidades e UUIDs conferidos no relatório local. A senha inicial de A foi restaurada; C terminou no endereço original. |
| Esperado | Visualizar e editar o perfil, persistir alterações válidas, alterar senha e confirmar a troca de e-mail no endereço atual e no novo, permitindo acesso pelas credenciais atualizadas. |
| Obtido — Perfil | Login válido abriu o perfil correspondente. Nome e telefone estavam editáveis; documento e e-mail, somente leitura nesse formulário. Descartar preservou o nome original. Nome de um caractere e telefone de um dígito foram rejeitados. O nome válido salvo reapareceu ao retornar ao perfil e após encerrar e reabrir o Expo Go. A API registrou PATCH e novas consultas com HTTP 200. |
| Obtido — Senha | Campos vazios, senha fraca, confirmação divergente e senha atual incorreta foram rejeitados. A alteração válida foi confirmada; a senha anterior foi recusada e a nova abriu a área autenticada. Depois, a senha inicial da conta de controle foi restaurada. |
| Obtido — E-mail | A troca inicial de C para o endereço alternativo teve confirmação manual do operador. Na retomada, o retorno foi automatizado pelo app: o operador apenas forneceu os dois códigos recentes. Após confirmar o primeiro, o Auth manteve o endereço atual e `email_change_confirm_status=1`. Após o segundo, Auth e perfil persistido passaram ao endereço original, sem alteração pendente. Logout e novo login com esse endereço funcionaram no celular. Nenhuma caixa de e-mail foi acessada pelo agente. |
| Situação | **APROVADO** para os cenários funcionais descritos. A ocorrência complementar de carregamento abaixo ficou **BLOQUEADA** naquela tentativa; a conclusão posterior não comprova robustez diante de falhas do Auth. |
| Ocorrência e recuperação | A tela **Alterar e-mail** permaneceu em **Carregando e-mail atual**, com envio desabilitado por mais de 40 s, inclusive após reentrada. A causa não foi isolada. Reiniciar somente o Expo Go recuperou o fluxo, sem reiniciar serviços. O trecho de carregamento em `AlterarEmailScreen.tsx:40–49`, sua apresentação em `:142` e o bloqueio em `:185` são pontos de investigação para tratamento de erro, timeout e nova tentativa. Código produtivo não foi alterado. |
| Screenshots | [Confirmação da senha](./evidencias-testes/rf03-156-android-2026-12-06/ct06-senha-confirmada.png), [perfil com e-mail restaurado, com dados ocultos](./evidencias-testes/rf03-156-android-2026-12-06/ct06-email-restaurado.png) e [carregamento observado](./evidencias-testes/rf03-156-android-2026-12-06/ct06-carregamento-observado.png). As duas confirmações e as verificações de persistência estão descritas neste registro; os vídeos abaixo demonstram a interface sem expor os códigos. |

#### Evidências em vídeo — CT-06

Clique na miniatura ou em **Assistir / baixar MP4** para abrir o arquivo do repositório. Os identificadores com `V` numeram os arquivos; os códigos da matriz identificam os cenários originais.

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia de CT06-V01 — Senha atual incorreta](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v01.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/01%20-%20Altera%C3%A7%C3%A3o%20rejeitada%20com%20senha%20atual%20incorreta.mp4) | **CT06-V01 — Senha atual incorreta**<br>Matriz: `CT06-12`.<br>Tenta alterar a senha informando uma senha atual incorreta. | **APROVADO** — a senha atual foi recusada e a alteração não foi confirmada.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/01%20-%20Altera%C3%A7%C3%A3o%20rejeitada%20com%20senha%20atual%20incorreta.mp4) · 29 s · 210 721 bytes. |
| [![Prévia de CT06-V02 — Alteração válida de senha](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v02.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/02%20-%20Altera%C3%A7%C3%A3o%20de%20senha%20confirmada.mp4) | **CT06-V02 — Alteração válida de senha**<br>Matriz: `CT06-13`.<br>Envia uma nova senha válida e apresenta a confirmação de salvamento. | **APROVADO** — o app confirmou a nova senha salva.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/02%20-%20Altera%C3%A7%C3%A3o%20de%20senha%20confirmada.mp4) · 19 s · 526 863 bytes. |
| [![Prévia de CT06-V03 — Senha anterior rejeitada](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v03.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/03%20-%20Login%20com%20senha%20anterior%20rejeitado.mp4) | **CT06-V03 — Senha anterior rejeitada**<br>Matriz: `CT06-14`.<br>Tenta entrar com a senha anterior após a alteração. | **APROVADO** — o login com a senha anterior foi rejeitado.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/03%20-%20Login%20com%20senha%20anterior%20rejeitado.mp4) · 24 s · 906 343 bytes. |
| [![Prévia de CT06-V04 — Login com nova senha](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v04.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/04%20-%20Login%20com%20nova%20senha%20aprovado.mp4) | **CT06-V04 — Login com nova senha**<br>Matriz: `CT06-15`.<br>Entra com a senha recém-alterada. | **APROVADO** — a área autenticada foi aberta.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/04%20-%20Login%20com%20nova%20senha%20aprovado.mp4) · 24 s · 1 993 833 bytes. |
| [![Prévia de CT06-V05 — Solicitação de retorno ao e-mail original](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v05.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/05%20-%20Solicita%C3%A7%C3%A3o%20de%20retorno%20ao%20e-mail%20original.mp4) | **CT06-V05 — Solicitação de retorno ao e-mail original**<br>Matriz: `CT06-RETORNO-01`.<br>Solicita a restauração do endereço original e abre a confirmação por dois códigos. | **APROVADO** para a solicitação; a confirmação dos códigos não aparece neste trecho.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/05%20-%20Solicita%C3%A7%C3%A3o%20de%20retorno%20ao%20e-mail%20original.mp4) · 24 s · 265 806 bytes. |
| [![Prévia de CT06-V06 — Cópia recuperada da solicitação de e-mail](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v06.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/06%20-%20Retorno%20ao%20e-mail%20original%20-%20c%C3%B3pia%20recuperada.mp4) | **CT06-V06 — Cópia recuperada da solicitação de e-mail**<br>Matriz: `CT06-RETORNO-01`.<br>Apresenta a cópia recuperada do mesmo arquivo de CT06-V05, sem segundo crop. | Mesmo conteúdo e SHA-256 de CT06-V05; não é outro teste nem outra aprovação.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/06%20-%20Retorno%20ao%20e-mail%20original%20-%20c%C3%B3pia%20recuperada.mp4) · 24 s · 265 806 bytes. |
| [![Prévia de CT06-V07 — Solicitação de e-mail na retomada](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v07.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/07%20-%20Solicita%C3%A7%C3%A3o%20de%20troca%20de%20e-mail%20na%20retomada.mp4) | **CT06-V07 — Solicitação de e-mail na retomada**<br>Matriz: `CT06-RETOMADA-SOLICITACAO`.<br>Solicita novamente o retorno ao endereço original na retomada controlada. | **APROVADO** para a solicitação. Os códigos foram confirmados separadamente, sem gravá-los.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/07%20-%20Solicita%C3%A7%C3%A3o%20de%20troca%20de%20e-mail%20na%20retomada.mp4) · 24 s · 249 611 bytes. |
| [![Prévia de CT06-V08 — Login com e-mail restaurado](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct06-v08.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/08%20-%20Login%20com%20e-mail%20restaurado%20aprovado.mp4) | **CT06-V08 — Login com e-mail restaurado**<br>Matriz: `CT06-20`.<br>Entra com o endereço original restaurado e a senha vigente. | **APROVADO** — o acesso funcionou após as duas confirmações de e-mail.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/08%20-%20Login%20com%20e-mail%20restaurado%20aprovado.mp4) · 14 s · 886 643 bytes. |

### CT-07 — Desistir e confirmar a exclusão da conta

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-03 · [#156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156) |
| Ambiente | Mesmo celular físico, branch, commit e serviços do CT-06. Exclusão habilitada no backend e efetivamente carregada pelo mobile; nenhuma flag foi alterada durante os testes. |
| Dados de teste | Somente a conta B expressamente autorizada para exclusão. O UUID retornado por autenticação real coincidiu com o perfil da API; o e-mail da conta autenticada no app foi conferido antes de abrir a exclusão. A conta A de controle e a conta C do e-mail foram preservadas. |
| Esperado | Desistir deve preservar a conta; confirmar deve executar a exclusão, encerrar a sessão e impedir novo acesso. |
| Obtido — Validações e desistência | O app apresentou as consequências da ação permanente. O botão ficou desabilitado sem senha, mesmo com ciência marcada, e com senha sem ciência marcada. **Manter minha conta** cancelou a operação; novo login válido confirmou a conta ativa. Senha incorreta foi rejeitada e outro login válido confirmou sua preservação. Senha válida abriu o aviso final, cujo cancelamento também não excluiu a conta. |
| Obtido — Exclusão confirmada | A confirmação final pelo app produziu **DELETE /usuarios/me HTTP 204**, registrado no backend. A sessão foi encerrada e a tela de login apareceu. Nova tentativa com as credenciais vigentes antes da exclusão foi rejeitada no celular; autenticação de diagnóstico também respondeu HTTP 400. |
| Obtido — Persistência e outras contas | SELECTs mostraram `public.usuario.status=EXCLUIDA`, `excluido_em` e `auth.users.deleted_at` preenchidos para o UUID autorizado, com zero sessões restantes. O endereço e o registro `usuario_cnpj` vinculados foram mantidos. Controle e conta de e-mail continuaram ATIVAS; o controle ainda autenticou com HTTP 200 e consultou o perfil com HTTP 200. Nenhuma escrita SQL nem exclusão administrativa direta foi usada pelo agente. |
| Situação | **APROVADO** para desistência, validações, reautenticação, exclusão real, encerramento da sessão e bloqueio de acesso. |
| Limitação do histórico | **NÃO EXECUTADO** para preservação de conteúdo de doações, mensagens e publicações: a conta não tinha esses registros antes da exclusão. Contagens zero não demonstram preservação de conteúdo histórico; não foram criados dados para simular essa verificação. |
| Screenshots | [Avisos e formulário](./evidencias-testes/rf03-156-android-2026-12-06/ct07-aviso.png), [confirmação final](./evidencias-testes/rf03-156-android-2026-12-06/ct07-confirmacao.png) e [retorno ao login](./evidencias-testes/rf03-156-android-2026-12-06/ct07-retorno-login.png). Os vídeos abaixo complementam as capturas e estão associados à matriz consolidada. |

#### Evidências em vídeo — CT-07

Clique na miniatura ou em **Assistir / baixar MP4** para abrir o arquivo do repositório. Os identificadores com `V` numeram os arquivos; os códigos da matriz identificam os cenários originais.

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia de CT07-V01 — Avisos e campos obrigatórios](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct07-v01.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/01%20-%20Avisos%20e%20valida%C3%A7%C3%A3o%20dos%20campos%20obrigat%C3%B3rios.mp4) | **CT07-V01 — Avisos e campos obrigatórios**<br>Matriz: `CT07-01`.<br>Exibe as consequências da exclusão e verifica a obrigatoriedade da senha e da ciência. | **APROVADO** — a exclusão permaneceu desabilitada sem os requisitos.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/01%20-%20Avisos%20e%20valida%C3%A7%C3%A3o%20dos%20campos%20obrigat%C3%B3rios.mp4) · 29 s · 228 909 bytes. |
| [![Prévia de CT07-V02 — Senha incorreta na exclusão](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct07-v02.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/02%20-%20Exclus%C3%A3o%20rejeitada%20por%20senha%20incorreta.mp4) | **CT07-V02 — Senha incorreta na exclusão**<br>Matriz: `CT07-03`.<br>Tenta confirmar a exclusão com uma senha incorreta. | **APROVADO** — a reautenticação foi rejeitada sem concluir a exclusão.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/02%20-%20Exclus%C3%A3o%20rejeitada%20por%20senha%20incorreta.mp4) · 14 s · 272 091 bytes. |
| [![Prévia de CT07-V03 — Reautenticação e cancelamento final](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct07-v03.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/03%20-%20Reautentica%C3%A7%C3%A3o%20e%20cancelamento%20da%20confirma%C3%A7%C3%A3o%20final.mp4) | **CT07-V03 — Reautenticação e cancelamento final**<br>Matriz: `CT07-05`, `CT07-06`.<br>Confirma uma senha válida, abre o aviso final e cancela a ação. | **APROVADO** — o aviso final foi cancelado e a conta foi preservada.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/03%20-%20Reautentica%C3%A7%C3%A3o%20e%20cancelamento%20da%20confirma%C3%A7%C3%A3o%20final.mp4) · 25 s · 1 034 572 bytes. |
| [![Prévia de CT07-V04 — Exclusão e retorno ao login](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct07-v04.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/04%20-%20Exclus%C3%A3o%20confirmada%20e%20retorno%20ao%20login.mp4) | **CT07-V04 — Exclusão e retorno ao login**<br>Matriz: `CT07-07`, `CT07-08`.<br>Confirma a exclusão da conta autorizada e retorna à tela de login. | **APROVADO** — sessão encerrada; HTTP 204 e exclusão lógica verificados separadamente no registro.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/04%20-%20Exclus%C3%A3o%20confirmada%20e%20retorno%20ao%20login.mp4) · 34 s · 1 707 610 bytes. |
| [![Prévia de CT07-V05 — Login da conta excluída](./evidencias-testes/rf03-156-android-2026-12-06/miniaturas/ct07-v05.png)](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/05%20-%20Login%20da%20conta%20exclu%C3%ADda%20rejeitado.mp4) | **CT07-V05 — Login da conta excluída**<br>Matriz: `CT07-11`.<br>Tenta autenticar novamente com as credenciais anteriores à exclusão. | **APROVADO** — o acesso à conta excluída foi rejeitado.<br>[Assistir / baixar MP4](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/05%20-%20Login%20da%20conta%20exclu%C3%ADda%20rejeitado.mp4) · 24 s · 979 140 bytes. |

**Origem e tratamento das evidências.** Os 13 arquivos MP4 e os seis screenshots desta apresentação estão no [diretório de evidências](./evidencias-testes/rf03-156-android-2026-12-06/), divididos entre [CT-06](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-06/) e [CT-07](./evidencias-testes/rf03-156-android-2026-12-06/VIDEOS-FINAIS/CT-07/). O [manifesto de evidências](./evidencias-testes/rf03-156-android-2026-12-06/manifesto-evidencias.json) registra cenários, tamanhos, SHA-256, quadros usados nas miniaturas e a origem das cópias. A [matriz consolidada](./evidencias-testes/rf03-156-android-2026-12-06/matriz-rf03-consolidada.json) preserva os resultados originais com identidades anonimizadas. Os vídeos originais foram preservados fora do repositório; somente três cópias de publicação foram anonimizadas, e os seis screenshots foram preservados; as miniaturas foram extraídas dos próprios MP4. CT06-V06 é a cópia recuperada de CT06-V05, com o mesmo hash, e não representa nova execução. Nenhum teste foi repetido para preparar esta apresentação.

**Acesso e tamanho para o GitHub.** A apresentação usa [imagens e links relativos suportados pelo Markdown do GitHub](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#relative-links), sem depender de player embutido ou publicação de anexos. As miniaturas têm 144×282 px; os links textuais permitem abrir ou baixar os MP4. Os vídeos somam **9 527 948 bytes**; o maior tem **1 993 833 bytes**. A pasta completa, incluindo seis screenshots, 13 miniaturas e os dois metadados JSON, soma **10 949 375 bytes** (10,44 MiB). Todos os arquivos ficam abaixo do limite de 25 MiB para inclusão pelo navegador e do limite de 100 MiB por arquivo em Git comum; não foi necessário Git LFS; somente as três cópias anonimizadas foram recodificadas. Consulte os [limites oficiais de arquivos do GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github).

**Privacidade das evidências.** As versões de publicação CT06-V05, CT06-V06 e CT06-V07 receberam uma faixa opaca em toda a largura, entre as linhas 600 e 1899, durante todos os quadros, ocultando os endereços de e-mail tanto no formulário quanto na confirmação. A região central fica intencionalmente oculta para impedir exposição dos dados; os nomes e links foram mantidos. Os originais foram preservados fora do repositório. As miniaturas e os screenshots associados permanecem com os dados ocultos. As três cópias processadas passaram por decodificação integral, com duração preservada e hashes atualizados no manifesto. A pendência de privacidade desses endereços foi resolvida, sem repetir testes funcionais.

**Recuperação do vídeo.** O vídeo recuperado da solicitação de e-mail possui 1080×2112 e 24 s e já saiu recortado do Scrcpy. Foi decodificado e reproduzido integralmente, preservando o original e uma cópia separada sem segundo crop. As dimensões de textura relatadas não foram tratadas como resolução do MP4. Os logs localizados não demonstram a causa do erro de crop informado; essa causa permanece **inconclusiva**. A retomada produziu nova evidência da solicitação e do login com e-mail restaurado. Não foi necessário instalar FFmpeg.

**Verificações distintas do E2E.** TypeScript passou na rodada anterior. O lint ficou bloqueado por ausência de configuração e dependências; sua tentativa de instalação automática foi interrompida e as entradas adicionadas removidas. O `npm audit --json` anterior registrou 16 entradas, incluindo uma crítica, com análise preservada e sem `audit fix`. Os quatro workflows aprovados informados no contexto não foram reexecutados nem usados como prova dos fluxos no aparelho. Testes unitários e de integração isolada não foram reexecutados nesta retomada. Nenhum código produtivo, regra de autenticação, dependência ou migration foi alterado.

### CT-08 — Cadastrar necessidade

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-04 · [#157](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/157) |
| Ambiente | 29/11/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64`, Android 17, Expo Go 57.0.9 e backend local integrado. Branch `task-TEST-RF04-06-registro-criacao`, commit `4ce5670`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia A. Título `TESTE CT08 Kit de higiene`, descrição `Pedido ficticio de sabonetes para validar o cadastro.`, categoria **Higiene**, 4 unidades de **Sabonete**, urgência **Média**, recorrência **Recorrente** e sem localização. |
| Esperado | A necessidade deve ser cadastrada com as informações fornecidas. |
| Obtido | O app exibiu **Necessidade publicada** na primeira tentativa. O registro apareceu em **Minhas publicações → Ativas**. Os detalhes exibiram o título, a categoria, a quantidade, a urgência e a recorrência informados. A descrição cadastrada foi conferida ao reabrir o formulário de edição, sem alterar a publicação. |
| Situação | **Aprovado** para cadastro e conferência dos dados registrados. |
| Observação | Os detalhes exibem “Seu pedido está visível para pessoas próximas” mesmo com “Sem localização”, comportamento registrado na [#312](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/312). |
| Evidência | [Vídeo do CT-08](evidencias-testes/ct08-cadastro-necessidade-android-2026-11-29.mp4) · 35,57 s, 2 271 367 bytes. |

### CT-09 — Cadastrar oferta

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-05 · [#158](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/158) |
| Ambiente | 29/11/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64`, Android 17, Expo Go 57.0.9 e backend local integrado. Branch `task-TEST-RF04-06-registro-criacao`, commit `4ce5670`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia A. Título `TESTE CT09 Material escolar`, descrição `Oferta ficticia de cadernos para validar o cadastro.`, categoria **Educação**, 5 unidades de **Caderno**, condição não informada e sem localização. |
| Esperado | A oferta deve ser registrada e disponibilizada para consulta. |
| Obtido | O app exibiu **Oferta publicada** na primeira tentativa. A oferta apareceu em **Minhas publicações → Ativas**, e os detalhes exibiram o título, a categoria e as 5 unidades de caderno. A busca por `TESTE CT09` no **Explorar** retornou a oferta. Ao abrir o resultado, foi possível conferir a descrição, a categoria e a quantidade informadas. |
| Situação | **Aprovado** para cadastro e disponibilização da oferta para consulta. |
| Observação | Os detalhes exibem “Sua oferta está visível para pessoas próximas” mesmo com “Sem localização”, comportamento registrado na [#312](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/312). |
| Evidência | [Vídeo do CT-09](evidencias-testes/ct09-cadastro-oferta-android-2026-11-29.mp4) · 31,13 s, 1 864 330 bytes. |

### CT-10 — Criar campanha de arrecadação

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-06 · [#159](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/159) |
| Ambiente | 29/11/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64`, Android 17, Expo Go 57.0.9 e backend local integrado. Branch `task-TEST-RF04-06-registro-criacao`, commit `4ce5670`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia A. Título `TESTE CT10 Campanha de cobertores`, descrição `Campanha ficticia de arrecadacao de cobertores para validar o cadastro.`, período de 30/11/2026 a 18/12/2026, categoria **Roupas**, 6 unidades de **Cobertor**, forma de entrega **Entrega combinada com o responsável** e sem localização. |
| Esperado | A campanha deve ser cadastrada com as informações corretas. |
| Obtido | O app exibiu **Campanha publicada** na primeira tentativa. A campanha apareceu em **Minhas publicações → Ativas**. Os detalhes exibiram o título, a categoria, o prazo, a quantidade e a forma de entrega informados. A descrição e as duas datas do período foram conferidas ao reabrir o formulário de edição, sem alterar a publicação. |
| Situação | **Aprovado** para criação e conferência dos dados registrados. |
| Observação | Os detalhes exibem “Sua campanha está visível para pessoas próximas” mesmo com “Sem localização”, comportamento registrado na [#312](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/312). |
| Observação de ambiente | Antes da gravação, **Meu perfil** exibiu “Erro interno do servidor” no primeiro carregamento e abriu após **Tentar novamente**. A falha foi registrada na [#311](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/311). A criação da campanha foi concluída na primeira tentativa, sem erro no envio. |
| Evidência | [Vídeo do CT-10](evidencias-testes/ct10-criacao-campanha-android-2026-11-29.mp4) · 31,47 s, 1 995 556 bytes. |

**Tratamento das evidências dos CT-08, CT-09 e CT-10.** As gravações começam em **Minhas publicações**. Foram convertidas para MP4 vertical de 720 × 1600, com 30 fps constantes, e as pausas sem ação foram encurtadas para no máximo 1,5 s, com todos os passos preservados. Durante a execução, essas pausas correspondiam ao tempo que o agente usava para ler a tela e decidir a próxima ação. As durações acima descrevem os arquivos editados e ficam fora das métricas de tempo de tarefa, desempenho do app e hesitação, inclusive no TU-08.

### CT-11 — Editar publicação própria

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-07 · [#160](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/160) |
| Ambiente | 29/11/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64` com Android 17, Expo Go 57.0.9 e backend local integrado. Branch `release`, commit `c43b04e`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia A, proprietária da necessidade ativa `TESTE CT11 Cesta solidaria`, com 2 unidades de arroz e sem localização cadastrada na publicação. |
| Esperado | As informações atualizadas devem ser salvas e exibidas corretamente. |
| Obtido | Em **Minhas publicações**, o título foi alterado para `TESTE CT11 Cesta solidaria revisada`. O app exibiu **Alterações salvas**. O novo título apareceu na lista de publicações ativas e nos detalhes. Após fechar e reabrir o app, o título revisado continuou em **Ativas**. |
| Situação | **Aprovado** para edição, exibição e persistência da alteração. |
| Observação | O detalhe da necessidade exibe “Seu pedido está visível para pessoas próximas” mesmo com “Sem localização”. Observação de interface sem impacto no resultado do caso, registrada na [#312](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/312). |
| Evidência | [Vídeo do CT-11](evidencias-testes/ct11-edicao-publicacao-android-2026-11-29.mp4) · MP4, 720p, 30 fps constantes, 30,567 s, 372 216 bytes. |

### CT-12 — Cancelar publicação própria

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-07 · [#160](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/160) |
| Ambiente | 29/11/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64` com Android 17, Expo Go 57.0.9 e backend local integrado. Branch `release`, commit `c43b04e`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia A, proprietária da campanha `TESTE CT12 Campanha de agasalhos`, inicialmente **Aberta**. |
| Esperado | O aplicativo deve solicitar confirmação e atualizar a situação da publicação após o cancelamento. |
| Obtido | Em **Minhas publicações**, a opção **Cancelar publicação** abriu o aviso de confirmação. **Manter publicação** fechou o aviso sem cancelar, e a campanha continuou **Aberta**. Após reabrir o aviso e confirmar, o app exibiu **Publicação cancelada**. A campanha saiu de **Ativas** e apareceu em **Canceladas**, com situação **Cancelada** nos detalhes. Após fechar e reabrir o app, a campanha continuou em **Canceladas**. |
| Situação | **Aprovado** para confirmação, cancelamento e persistência da situação. |
| Evidência | [Vídeo do CT-12](evidencias-testes/ct12-cancelamento-publicacao-android-2026-11-29.mp4) · MP4, 720p, 30 fps constantes, 33,400 s, 499 101 bytes. |

**Tratamento das evidências dos CT-11 e CT-12.** As gravações começam em **Minhas publicações**. As pausas sem ação foram encurtadas para no máximo 1,5 s, com todos os passos preservados. Durante a execução, essas pausas correspondiam ao tempo que o agente usava para ler a tela e decidir a próxima ação. As durações acima descrevem os arquivos editados e ficam fora das métricas de tempo de tarefa, desempenho do app e hesitação, inclusive no TU-08.

### CT-13 — Consulta de detalhes das publicações

**Registro a completar**

O CT-13 mantém o modelo de registro; os campos Obtido e Evidência ainda devem ser preenchidos com a execução ([#161](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/161)).

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-08; [#161](https://github.com/orgs/ICEI-PUC-Minas-PMV-ADS/projects/3005/views/1?pane=issue&itemId=287757672&issue=ICEI-PUC-Minas-PMV-ADS%7Cpmv-ads-2026-2-e3-proj-mov-t4-bemproximo%7C161) |
| Esperado | Permitir a consulta dos detalhes de necessidades, ofertas e campanhas, apresentando corretamente as informações dos itens e suas quantidades, os dados do responsável, a localização e a situação atual da publicação. As informações devem corresponder aos dados cadastrados nas publicações de teste. |
| Obtido | A preencher após a execução, registrando as informações efetivamente exibidas, incluindo itens, quantidades, responsável, localização e situação da publicação selecionada.|
| Situação | **Aprovado** |
| Evidência | Vídeo da execução do CT-13 dos detalhes consultados. |

https://github.com/user-attachments/assets/01b0d272-4852-4413-af63-8fd454ae5ada

### CT-14 — Listar publicações e instituições

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-09 · [#162](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/162) |
| Ambiente | 29/11/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador `sdk_gphone64_x86_64` com Android 17, Expo Go 57.0.9 e backend local integrado. Branch `task-TEST-RF09-registro-listagens`, commit `4f04a0d`. Consulta com a conta fictícia B. |
| Esperado | As informações disponíveis devem ser apresentadas corretamente nas listagens de necessidades, ofertas, campanhas e instituições. |
| Obtido — Necessidades | O filtro **Pedidos** exibiu 3 registros, incluindo `TESTE CT11 Cesta solidaria revisada`. O cartão mostrou **Local não informado** e prioridade **Baixa**. Os detalhes mostraram **2 un.**, conforme os dados de preparação. |
| Obtido — Ofertas | O filtro **Ofertas** exibiu 2 registros, incluindo `TESTE CT28 Oferta de cadernos`. O cartão mostrou **Local não informado** e os detalhes exibiram **2 un.**, conforme os dados de preparação. |
| Obtido — Campanhas | O filtro **Campanhas** exibiu `[TESTE UI 296] Campanha do agasalho` como **Ativa**. Título e local (**Centro, Belo Horizonte, MG**) coincidiram entre lista e detalhe. A campanha cancelada no CT-12 ficou fora da listagem. A conferência da campanha ativa se limitou aos campos exibidos pelo app. |
| Obtido — Instituições | O filtro **Instituições** exibiu **ONG Teste Principal 2211** e **Horizonte Testes**. Nos dois detalhes, o nome e o local (**Centro, Belo Horizonte, MG**) coincidiram com a listagem. Categoria aprovada para listagem e consistência entre lista e detalhe. |
| Observação | 1ª tentativa: ao abrir o filtro **Instituições**, a lista exibiu “Erro interno do servidor”. 2ª tentativa: depois de tocar em **Tentar novamente**, a lista carregou normalmente. A falha está registrada para investigação na [#311](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/311). |
| Situação | **Aprovado** para as quatro listagens no escopo dos registros e campos conferidos. |
| Evidência | [Vídeo do CT-14](evidencias-testes/ct14-listagem-publicacoes-instituicoes-android-2026-11-29.mp4) · MP4, 720p, 30 fps, 42,9 s, 624 155 bytes. |

**Tratamento da evidência do CT-14.** As duas gravações foram unidas. As pausas sem ação foram encurtadas para no máximo 1,5 s, e o trecho em que um termo de busca inválido foi digitado por engano foi removido. Todos os passos do teste foram preservados.

### CT-15 — Pesquisa e filtros de publicações

**Casos executados em versões em revisão**

Os casos abaixo foram executados em versões ainda em revisão; o reteste após a integração está pendente.

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-10; [#163](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/163) |
| Esperado | Pesquisar publicações por palavra-chave e aplicar filtros por categoria, prioridade e localização, apresentando resultados compatíveis com os critérios selecionados. |
| Obtido | Em 29/11/2026, no iPhone 16e (simulador), com contas e publicações fictícias. A pesquisa pela palavra-chave `CT15ZEBRA` retornou apenas as 3 publicações correspondentes, sem o registro de contraste. Os filtros de categoria (Alimentos), prioridade (Urgente), localização (Savassi) e a combinação deles retornaram só os registros esperados; sem correspondência, o app exibiu “Nenhuma oportunidade encontrada”, e “Limpar” restaurou a listagem geral (12 itens). O filtro de categoria também lista “Vestuário” e “ONG”, que não fazem parte das sete categorias existentes. |
| Situação | **Aprovado**. |
| Evidência | [Vídeo da execução do CT-15 das pesquisas e filtros](evidencias-testes/ct15-pesquisa-filtros-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

### CT-16 — Ordenação por proximidade

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-10; [#163](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/163) |
| Esperado | Ordenar publicações por proximidade e limpar os filtros aplicados, retornando à listagem geral quando os filtros forem removidos. |
| Obtido | Em 29/11/2026, no iPhone 16e (simulador), com contas e publicações fictícias, com a posição definida no simulador (Belo Horizonte). “Mais próximos” ordenou em ordem crescente de distância as publicações que tinham distância, também combinado ao filtro de categoria, e “Limpar” voltou à listagem geral. As publicações criadas para o teste não exibiram distância, então não foi possível comparar com distâncias conhecidas. |
| Situação | **Bloqueado** na comparação com distâncias conhecidas; ordenação e limpeza observadas. |
| Evidência | [Vídeo da execução do CT-16 da ordenação por proximidade](evidencias-testes/ct16-ordenacao-proximidade-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

#### Complemento iOS — 10/12/2026

| Campo | Registro |
| --- | --- |
| Requisito/issue | RF-10 / #163 |
| Data/versão | 10/12/2026; release b4ad19131c7ae06f55ea581ab93ce243fff29ea6; backend reiniciado nessa versão |
| Ambiente | iPhone 16e, iOS 26.3, Expo Go; API 8091 e Metro 8082; conta PF fictícia |
| Massa e método | 26 registros consultados somente por SELECT; 11 pontos públicos distintos. Distâncias calculadas com ST_Distance geography e a mesma regra de ponto público da implementação. Nenhuma escrita no banco |
| Posição solicitada no simulador | Latitude -19.92, longitude -43.94 |
| Esperado | Ordem crescente e valores compatíveis com as distâncias calculadas para a posição efetivamente usada pelo app |
| Obtido | O app mostrou Mais próximos e distâncias, porém não foi possível confirmar que a posição solicitada foi a efetivamente utilizada. Calças jeans femininas tamanho 38: esperado 3482,251 m para a posição solicitada; exibido 2,4 km. Agasalho Solidário: esperado 4670,002 m; exibido 3,5 km. O valor da publicação intermediária ficou truncado |
| Retentativa | Alternada ordenação Mais recentes → Mais próximos para solicitar nova posição; valores permaneceram. Tentativa preservada no vídeo |
| Situação | BLOQUEADO na comparação quantitativa: origem da coordenada usada pelo app não confirmada. Não é conclusão de defeito nem aprovação do cálculo |
| O que falta | Confirmar a coordenada efetivamente entregue ao app e então comparar pelo menos três pontos; não repetir somente ordenação/limpeza já registradas |
| Evidências | Vídeo, miniatura, captura, distancias-esperadas.json, matriz e manifesto nesta pasta |

| Prévia clicável | Cenário | Resultado e arquivo |
| --- | --- | --- |
| [![CT16-01](./evidencias-testes/ct16-ios-2026-12-10/miniaturas/ct16-01.png)](./evidencias-testes/ct16-ios-2026-12-10/VIDEOS-FINAIS/ct16-01-distancias.mp4) | Tentativa de comparação quantitativa e retentativa | BLOQUEADO. [Assistir / baixar](./evidencias-testes/ct16-ios-2026-12-10/VIDEOS-FINAIS/ct16-01-distancias.mp4). Metadados no manifesto |

Sem credenciais na gravação. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026. Não altera o registro histórico nem declara aprovação global.

Ao final, a interface mostrou **Mais recentes (sem GPS)** e a orientação para ativar a localização/tentar novamente. Isso reforça o impedimento de confirmar a posição efetiva; os valores anteriores não são prova de erro de cálculo.

Arquivo VIDEOS-FINAIS/ct16-01-distancias.mp4: 358.633333 s; 4155813 bytes.

[Matriz de cenários](./evidencias-testes/ct16-ios-2026-12-10/matriz-cenarios.json) · [Manifesto de evidências](./evidencias-testes/ct16-ios-2026-12-10/manifesto-evidencias.json).


### CT-17 — Mapa com localização autorizada

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-11; [#164](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/164) |
| Esperado | Exibir o mapa com a localização autorizada pelo usuário, com os marcadores das publicações ativas e acesso ao detalhe de cada uma. |
| Obtido | Em 29/11/2026, no iPhone 16e (simulador), com contas e publicações fictícias, com a posição definida no simulador. O app pediu o consentimento e, em seguida, a permissão do sistema, concedida durante o uso. O mapa exibiu os marcadores das publicações (7 pontos, com um grupo de 4), e o marcador aberto mostrou o título, a distância (1,5 km) e o detalhe correspondente. O mapa não desenha a posição do usuário, apenas a usa para distâncias e filtros. |
| Situação | **Aprovado**. |
| Evidência | [Vídeo da execução do CT-17 do mapa com localização autorizada](evidencias-testes/ct17-mapa-localizacao-autorizada-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

### CT-18 — Localização negada

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-11; [#164](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/164) |
| Esperado | Respeitar a negativa de localização, orientando o usuário e sem usar a posição atual; a busca manual deve continuar disponível. |
| Obtido | Em 29/11/2026, no iPhone 16e (simulador), com contas e publicações fictícias. Com a permissão do sistema negada, o app orientou “Permissão negada. Você pode continuar pela busca manual…” e seguiu sem localização. A busca manual por “Savassi” no mapa retornou a publicação, sem distância, e o detalhe abriu normalmente. Após fechar e reabrir o app, a negativa foi mantida, sem novo pedido. O app também detectou a permissão revogada e desligou o uso da localização. |
| Situação | **Aprovado**. |
| Evidência | [Vídeo da execução do CT-18 da localização negada](evidencias-testes/ct18-localizacao-negada-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

### CT-19 — Iniciar uma conversa e enviar mensagens

**Conversas e mensagens — CT-19 e CT-20 (#165)**

Execução de 07/12/2026 da [issue #165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165), RF-12, em dois aparelhos físicos Android, com três contas e publicação fictícias. Branch `task-TEST-RF12-registro-conversas`, commit `e34feec02d73779473bd95429ec3db9b67810478`. A preparação das miniaturas não representa novas execuções.

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-12 · [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| Ambiente | Samsung SM-M305M Android 10 e SM-S721B Android 17; Expo Go, backend em execução, ADB e scrcpy. |
| Esperado | Registrar e apresentar mensagens na conversa da publicação. |
| Obtido | B abriu a conversa da publicação de teste; A recebeu e respondeu; B recebeu e enviou outra mensagem. Ao reabrir, o histórico apresentou remetentes e ordem. |
| Ressalva | A primeira mensagem teve texto adicional por erro de entrada ADB e foi digitada sem acentos; o texto efetivamente enviado apareceu na conversa. |
| Situação | **APROVADO**, com a ressalva de procedimento. |

#### Evidências em vídeo — CT-19

Os vídeos estão retidos no backup privado; duas imagens estáticas foram revisadas e recuperadas, sem liberar seus vídeos; veja o [manifesto](./evidencias-testes/task-165/manifesto-evidencias.json).

| Prévia | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![CT19-V01](./evidencias-testes/task-165/miniaturas/ct19-v01.png)](./evidencias-testes/task-165/miniaturas/ct19-v01.png) | **CT19-V01 — Conta A.** Histórico de três mensagens. | **APROVADO** · 180,39 s · 1 184 530 bytes. Vídeo retido para revisão de privacidade. |
| Miniatura retida para revisão de privacidade | **CT19-V02 — Conta B.** Reabertura do histórico. | **APROVADO** · 180,03 s · 4 347 211 bytes. Vídeo retido: notificação de outro aplicativo no início. |

### CT-20 — Independência e privacidade das conversas

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-12 · [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| Esperado | Conversas independentes para interessados distintos na mesma publicação. |
| Obtido | A viu duas conversas e respondeu separadamente; B e C receberam suas respostas e viram suas respectivas conversas. As etapas observadas no aparelho A após o início não possuem gravação identificada. |
| Situação | **APROVADO** na execução funcional observada. |
| Limitação da gravação | O arquivo denominado `CT-20-dispositivo-A.mp4`, anteriormente descrito como aparelho A no início A–B, mostra na verdade a conta B no aparelho Wi-Fi, enviando o marcador A–B. Não há gravação identificada do aparelho A no CT-20. |

#### Evidências em vídeo — CT-20

| Prévia | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![CT20-V01](./evidencias-testes/task-165/miniaturas/ct20-v01.png)](./evidencias-testes/task-165/miniaturas/ct20-v01.png) | **CT20-V01 — Início A–B.** Arquivo originalmente rotulado dispositivo A; a tela é da conta B. | **APROVADO** para a etapa exibida · 20,75 s · 564 492 bytes. Vídeo retido para revisão de privacidade. |
| Miniatura retida para revisão de privacidade | **CT20-V02 — Conta B.** Resposta exclusiva após retorno à sessão. | **APROVADO** para a etapa exibida · 25,14 s · 621 987 bytes. Vídeo retido para revisão de privacidade. |
| Miniatura retida para revisão de privacidade | **CT20-V03 — Conta C.** Marcador e resposta exclusivos A–C. | **APROVADO** para a etapa exibida · 132,79 s · 3 711 744 bytes. Vídeo retido: dados de perfil aparecem ao final. |

### Validação de autorização pela API

| Consulta | Participante autorizado | Não participante |
| --- | --- | --- |
| `GET /conversas/{id}` | B em A–B e C em A–C: HTTP 200 | B em A–C e C em A–B: HTTP 404 `CONVERSATION_NOT_FOUND` |
| `GET /conversas/{id}/mensagens` | B em A–B e C em A–C: HTTP 200 | B em A–C e C em A–B: HTTP 404 `CONVERSATION_NOT_FOUND` |

**APROVADO.** Foram usadas sessões legítimas e IDs obtidos das listagens das contas de teste, sem registrar tokens. Os vídeos foram decodificados integralmente; a revisão visual foi amostrada, não integral. Avisos de timestamps foram emitidos pelo FFmpeg. Durações, hashes, quadros e limites da revisão constam no [manifesto](./evidencias-testes/task-165/manifesto-evidencias.json) e no [README](./evidencias-testes/task-165/README.md).
### CT-21 — Registro da entrega e confirmação do recebimento

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-13; [#166](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/166) |
| Ambiente | 03/12/2026, código do commit `830d09b`. App Expo na versão web (Microsoft Edge), backend Go em Docker e Supabase local descartável. Para o teste, sem alterar o código, foram usados um proxy HTTPS entre o backend e o Supabase local e um proxy de CORS entre o app web e o backend. Não houve execução em Android ou iOS. |
| Operação utilizada | Oferta fictícia `TESTE CT21 Doacao de arroz`, com 10 kg de arroz, e doação de 3 kg entre uma conta doadora e uma recebedora, além de uma terceira conta sem participação. Contas, publicação e conversa foram criadas pela API; a doação foi iniciada e a retirada combinada pela interface. |
| Esperado | A entrega deve aguardar confirmação; o recebimento confirmado deve concluir a doação, sem permitir antecipação ou confirmação por terceiros. |
| Situação anterior e posterior | Em negociação (`EM_NEGOCIACAO`) → aguardando entrega (`AGUARDANDO_ENTREGA`, pela API) → aguardando confirmação (`AGUARDANDO_CONFIRMACAO`, entrega informada pelo doador, pela API) → concluída (`CONCLUIDA`, recebimento confirmado pelo recebedor, pela interface). |
| Obtido — Confirmação | Em aguardando entrega, o botão “Atualizar situação” estava desabilitado para o recebedor. Em aguardando confirmação, a tela de confirmação do doador não oferecia a opção “Concluída”. O recebedor selecionou “Concluída”, registrou uma observação e confirmou; a tela passou a mostrar “Situação: Concluída”. |
| Obtido — Registro | A API retornou a doação como `CONCLUIDA`, com data de conclusão. Ela apareceu como concluída no histórico do recebedor (“Recebidas”) e no do doador (“Realizadas”). |
| Obtido — Antecipação | Tentativas pela API, com a versão e a situação atuais do registro: concluir pelo recebedor em negociação e em aguardando entrega, informar a entrega pelo recebedor e concluir pelo doador em aguardando confirmação. Todas retornaram 409 e não alteraram a doação. |
| Obtido — Terceiros | Nas quatro situações, a terceira conta recebeu 404 ao consultar a doação e ao tentar defini-la como concluída; o registro não mudou. |
| Obtido — Após a conclusão | Repetir a confirmação pelo recebedor retornou 200 sem alterar a versão nem a data de conclusão. A tentativa do doador de voltar para aguardando confirmação retornou 409. |
| Limitação observada | Na versão web, em negociação, o botão “Atualizar situação” não abriu o diálogo. Pela leitura do código, o mesmo ocorre em aguardando entrega, porque `Alert.alert` não tem efeito no `react-native-web`. Por isso as duas primeiras mudanças de situação foram feitas pela API; esses diálogos não foram verificados. |
| Situação | **Aprovado** na versão web, com a ressalva acima. |
| Evidência | Capturas: [em negociação](evidencias-testes/ct21-01-em-negociacao-recebedor.png), [aguardando entrega](evidencias-testes/ct21-02-aguardando-entrega-recebedor.png), [aguardando confirmação](evidencias-testes/ct21-03-aguardando-confirmacao-recebedor.png), [tela de confirmação do doador](evidencias-testes/ct21-04-tela-confirmar-doador.png), [confirmação pelo recebedor](evidencias-testes/ct21-05-confirmacao-recebedor.png), [doação concluída](evidencias-testes/ct21-06-concluida-recebedor.png), [histórico do recebedor](evidencias-testes/ct21-07-historico-recebidas.png) e [histórico do doador](evidencias-testes/ct21-08-historico-realizadas.png). [Tentativas pela API](evidencias-testes/ct21-tentativas-api-2026-12-03.txt) e [testes automatizados do CI](evidencias-testes/ct21-confirmacao-doacao-ci-2026-12-03.txt) como apoio. |

### CT-22 — Acompanhamento de situações

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-14; [#167](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/167) |
| Ambiente | 03/12/2026, código do commit `1e6b0db`. App Expo na versão web (Microsoft Edge), backend Go em Docker e Supabase local descartável, com proxies locais de HTTPS e CORS usados só no teste. Não houve execução em Android ou iOS. |
| Operação verificada | Quatro necessidades, seis ofertas e quatro campanhas de uma instituição fictícia, com seis doações feitas com uma segunda conta. Registros e mudanças de situação foram criados pela API; a oferta pausada, a campanha expirada e a campanha encerrada foram ajustadas direto no banco local, sem testar um fluxo do app que leve a elas. As telas foram consultadas pela interface. |
| Esperado | O aplicativo deve apresentar corretamente a situação atual de cada registro. |
| Obtido — Necessidades | Em “Minhas publicações” e no detalhe: aberta como “Aberto”, com doação em negociação como “Em andamento”, com doação concluída da quantidade total como “Atendido” e cancelada como “Cancelada”, com o motivo no histórico. Conforme o esperado. |
| Obtido — Ofertas | Sem doação em andamento (sem doação ou com a doação cancelada) como “Disponível”; aguardando entrega e aguardando confirmação como “Em andamento”; doada por inteiro como “Concluída”; pausada como “Pausada”. Conforme o esperado. |
| Obtido — Campanhas | “Aberta”, “Cancelada”, “Expirada” (prazo em 30/11/2026) e “Encerrada”. Conforme o esperado. |
| Obtido — Abas | “Ativas” reuniu abertas, disponíveis, em andamento e a pausada; “Concluídas” reuniu atendida, concluída, encerrada e expirada; “Canceladas”, as duas canceladas. |
| Obtido — Doações | “Em negociação”, “Aguardando entrega”, “Aguardando confirmação”, “Concluída” (duas) e “Cancelada” no detalhe. No histórico das duas contas, cada uma apareceu na aba correspondente, com “Realizadas” e “Recebidas” invertidas entre doadora e donatária. |
| Divergência entre telas | Com doação em andamento, o proprietário vê “Em andamento”, mas as telas públicas não indicam isso: em “Explorar”, as ofertas aparecem como “Ativa” e a necessidade mostra só a urgência (“Alta”); o detalhe público mostra “Disponível” na oferta e “Aberto” na necessidade conferidas. Nesses registros só parte da quantidade está em doação, então pode ser intencional; fica registrado para avaliação do grupo. |
| Registros indisponíveis e limitações | Publicações concluídas, canceladas, pausadas e expiradas não apareceram em “Explorar”; o detalhe público da oferta concluída informou “Publicação indisponível”. Na doação cancelada, o app informa que a etapa anterior ao cancelamento não está disponível. Não foram verificados o mapa, a tela inicial nem as mudanças de situação em tempo real. |
| Situação | **Aprovado** na versão web, nas telas de acompanhamento (“Minhas publicações”, detalhes e histórico de doações), com a divergência acima nas telas públicas. |
| Evidência | Minhas publicações: [ativas](evidencias-testes/ct22-01-minhas-publicacoes-ativas.png), [concluídas](evidencias-testes/ct22-02-minhas-publicacoes-concluidas.png), [canceladas](evidencias-testes/ct22-03-minhas-publicacoes-canceladas.png) e [detalhe de oferta em andamento](evidencias-testes/ct22-04-detalhe-oferta-em-andamento.png). Doações: histórico [em andamento](evidencias-testes/ct22-05-historico-em-andamento.png), [realizadas](evidencias-testes/ct22-06-historico-realizadas.png), [recebidas](evidencias-testes/ct22-07-historico-recebidas.png) e [canceladas](evidencias-testes/ct22-08-historico-canceladas.png); detalhe [aguardando confirmação](evidencias-testes/ct22-09-doacao-aguardando-confirmacao.png) e [cancelada](evidencias-testes/ct22-10-doacao-cancelada.png). Telas públicas: [Explorar](evidencias-testes/ct22-11-explorar.png), [oferta em andamento](evidencias-testes/ct22-12-publico-oferta-em-andamento.png), [necessidade em andamento](evidencias-testes/ct22-13-publico-necessidade-em-andamento.png) e [oferta concluída indisponível](evidencias-testes/ct22-14-publico-oferta-concluida-indisponivel.png). [Situações pela API e texto das telas de detalhe](evidencias-testes/ct22-situacoes-2026-12-03.txt). |


#### Complemento iOS — 10/12/2026

| Campo | Registro |
| --- | --- |
| Requisito/issue | RF-14 / #167 |
| Data/versão | 10/12/2026; release b4ad19131c7ae06f55ea581ab93ce243fff29ea6 |
| Ambiente | Simulador iOS (iPhone 16e, iOS 26.3), Expo Go; backend Go 8091 reiniciado na release atual; Metro 8082 |
| Massa | 13 publicações fictícias das contas PF/PJ consultadas somente por SELECT, sem alterações. Esperados em massa-estados-esperados.json. Credenciais fora das gravações |
| Esperado | Apresentar situação compatível com o tipo de publicação, respeitando diferenças de rótulos entre telas públicas e privadas |
| Obtido — Busca pública | Agasalhos para o inverno, necessidade CONCLUIDA no banco, retornou 0 oportunidades; compatível com ausência de publicações concluídas na busca pública |
| Obtido — Oferta privada | Blusas femininas de meia-estação tamanho M, ATIVA e sem doação em andamento no banco, apareceu em Ativas com detalhe Disponível |
| Obtido — Necessidade concluída | Agasalhos para o inverno apareceu em Concluídas; detalhe Atendido e Esta publicação foi concluída; editar/cancelar desabilitados; histórico mostrou Publicada, Em andamento e Atendido |
| Obtido — Campanha | Agasalho Solidário: compartilhe o cuidado, ATIVA no banco, apareceu em Ativas e no detalhe como Aberta, prazo 31/01/2027 |
| Situação | APROVADO nos quatro cenários observados; CT-22 global PARCIAL. Não houve escrita, edição, cancelamento ou transição de doação nesta rodada |
| Pendências | Estados pausado, cancelado, expirado e em andamento de publicações ainda sem nova evidência mobile nesta rodada. Selo da #329 não retestado nesta versão; o TU-10/#362 cobre um fluxo específico de doações em Android, sem comprovar todos os estados no iOS |

##### Evidências em vídeo — CT-22

| Prévia clicável | Cenário | Resultado e arquivo |
| --- | --- | --- |
| [![CT22-01](./evidencias-testes/ct22-ios-2026-12-10/miniaturas/ct22-01.png)](./evidencias-testes/ct22-ios-2026-12-10/VIDEOS-FINAIS/ct22-01-publico-pf.mp4) | Busca pública sem concluída e navegação à oferta (estado Disponível em captura complementar) | APROVADO no escopo observado. [Assistir / baixar](./evidencias-testes/ct22-ios-2026-12-10/VIDEOS-FINAIS/ct22-01-publico-pf.mp4) |
| [![CT22-02](./evidencias-testes/ct22-ios-2026-12-10/miniaturas/ct22-02.png)](./evidencias-testes/ct22-ios-2026-12-10/VIDEOS-FINAIS/ct22-02-necessidades-concluidas.mp4) | Necessidade Atendido e campanha Aberta | APROVADO no escopo observado. [Assistir / baixar](./evidencias-testes/ct22-ios-2026-12-10/VIDEOS-FINAIS/ct22-02-necessidades-concluidas.mp4) |

Cópias finais em 720 pixels de largura, 30 fps e sem áudio. Vídeo CT22-01 tem máscara preta integral de 28 a 48 s para ocultar a passagem pelo perfil PF; tempo preservado, sem remover falha do produto. Logins ficaram fora das gravações. CT22-02 preserva tentativa de navegação final interrompida por erro de captura da ferramenta, após a conferência dos estados. Revisão visual integral das cópias finais confirmada pela usuária em 10/12/2026. Originais permanecem somente locais.

A captura screenshots/ct22-oferta-disponivel.png complementa o estado privado da oferta; a miniatura CT22-01 mostra a ausência da necessidade concluída na busca pública.

Arquivo VIDEOS-FINAIS/ct22-01-publico-pf.mp4: 73.0 s; 684474 bytes.

Arquivo VIDEOS-FINAIS/ct22-02-necessidades-concluidas.mp4: 86.866667 s; 958891 bytes.

[Matriz de cenários](./evidencias-testes/ct22-ios-2026-12-10/matriz-cenarios.json) · [Manifesto de evidências](./evidencias-testes/ct22-ios-2026-12-10/manifesto-evidencias.json).


### CT-23 — Histórico de doações

| **Campo** | **Registro** |
|---|---|
| Requisito e issues | RF-15; registro dos testes [#168](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/168). |
| Esperado | Permitir que o usuário consulte o histórico de doações realizadas e recebidas, apresentando os registros associados corretamente à conta autenticada e suas respectivas situações. |
| Obtido |  O aplicativo permitiu consultar os históricos de doações realizadas e recebidas, apresentando os registros associados corretamente à conta autenticada e suas respectivas situações, conforme esperado no RF-15. |
| Situação | **Aprovado.** |
| Evidência | [Vídeo do CT-23](https://github.com/user-attachments/assets/322c3986-0ed1-4d2c-bf55-d6e1c1bd532d). |

### CT-24 — Registrar denúncia de publicação

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-16 · [#169](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/169) |
| Ambiente | 03/12/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64`, Android 17, Expo Go 57.0.9 e backend local integrado. Branch `task-TEST-RF16-17-registro-denuncia-avaliacao`, commit `830d09b`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia B. Publicação `TESTE CT08 Kit de higiene`, da conta fictícia A. Motivo **Outro** e relato `TESTE CT24 - Relato ficticio para validar o fluxo de denuncia`. |
| Esperado | A denúncia deve ser registrada e o aplicativo deve apresentar uma confirmação. |
| Obtido | No **Explorar**, B abriu a publicação e selecionou **Reportar publicação**. Após informar o motivo e o relato, enviou a denúncia. Na primeira tentativa, o app exibiu “Denúncia registrada com sucesso.” |
| Situação | **Aprovado** para registro da denúncia e confirmação no aplicativo. |
| Observação | A persistência foi confirmada pela resposta de sucesso da API, que só ocorre após a gravação e retorna o ID da denúncia persistida. |
| Evidência | [Vídeo do CT-24](evidencias-testes/ct24-denuncia-publicacao-android-2026-12-03.mp4) · 18,53 s, 784 958 bytes. |

### CT-25 — Avaliar instituição e doação

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-17 · [#170](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/170) |
| Ambiente | 03/12/2026 · Execução automatizada via `adb`, acompanhada pela equipe, no emulador Android `sdk_gphone64_x86_64`, Android 17, Expo Go 57.0.9 e backend local integrado. Branch `task-TEST-RF16-17-registro-denuncia-avaliacao`, commit `830d09b`. Cobertura restrita ao emulador Android, sem execução em celular físico ou iOS. |
| Dados de teste | Conta fictícia B como avaliadora e recebedora. **ONG Teste Principal 2211**, 5 estrelas, com o comentário `TESTE CT25 - Avaliacao ficticia para validar o registro institucional`. **Horizonte Testes**, 4 estrelas, sem comentário. Doação de 1 caderno da oferta `TESTE CT09 Material escolar`, da conta fictícia A, com retirada combinada para 03/12/2026. Avaliação da doação com 5 estrelas e o comentário `TESTE CT25 - Avaliacao ficticia da doacao de um caderno`. |
| Esperado | A avaliação deve ser associada ao autor e ao destino corretos; tentativas inelegíveis ou duplicadas devem respeitar as regras de avaliação. |
| Obtido — Instituições | B enviou as duas avaliações e o app confirmou cada registro. Após a avaliação, o perfil da **ONG Teste Principal 2211** passou a exibir média **5,0/5**, **1 avaliação** e o comentário em **Avaliações recentes**. Ao reabrir a avaliação da ONG com B, o app recuperou o comentário salvo, exibiu “Você já avaliou esta instituição” e deixou o envio indisponível. |
| Obtido — Doação | B iniciou a doação de 1 caderno da oferta de A. Em **Aguardando entrega**, a ação de avaliar estava indisponível. A informou a entrega e B confirmou o recebimento. Com a doação **Concluída**, o app habilitou a avaliação e confirmou o envio. Ao reabrir pelo histórico com B, o app recuperou o comentário, exibiu o nome da oferta e da contraparte A e informou “Você já avaliou esta doação”. |
| Situação | **Aprovado** para avaliações institucionais com e sem comentário, avaliação de doação concluída e verificação, pela interface, da indisponibilidade antes da conclusão e do bloqueio de um segundo envio. |
| Observação | O campo de data aceitou a digitação apenas dos dígitos, sem inserir as barras automaticamente. Ao salvar nesse formato, o app exibiu **Data inválida**. A combinação foi salva após informar `03/12/2026`. |
| Observação | Ao abrir os detalhes da doação, durante o carregamento a tela exibiu “Não foi possível consultar esta doação” com as opções **Tentar novamente** e **Voltar**, antes de carregar normalmente. O comportamento aparece em 0:11, 0:27, 0:36 e 0:50 do vídeo da doação. Segundo o log do backend, todos os `GET /doacoes/{id}` retornaram HTTP 200. Foi um problema de exibição durante o carregamento, sem impacto no resultado do caso. O comportamento foi reproduzido manualmente pela equipe em Perfil > Histórico > Recebidas. Registrado na [#321](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/321). |
| Evidência | [Avaliações institucionais](evidencias-testes/ct25-avaliacao-instituicoes-android-2026-12-03.mp4) · 27,90 s, 781 059 bytes. [Doação e avaliação](evidencias-testes/ct25-avaliacao-doacao-android-2026-12-03.mp4) · 55,97 s, 2 781 411 bytes. |

**Tratamento das evidências dos CT-24 e CT-25.** Os vídeos foram convertidos para MP4 vertical de 720 × 1600, com 30 fps constantes. As pausas sem ação foram encurtadas para no máximo 1,5 s, com os passos dos testes preservados. No CT-24, a confirmação final ficou visível por cerca de 2,5 s. No CT-25, os logins ficaram fora das gravações, e os trechos das contas A e B foram unidos no vídeo da doação. O aviso **Data inválida** foi preservado. Durante a execução, as pausas correspondiam ao tempo que o agente usava para ler a tela e decidir a próxima ação. As durações acima descrevem os arquivos editados e ficam fora das métricas de tempo de tarefa, desempenho do app e hesitação, inclusive no TU-08.

### CT-26 — Mensagens de erro nos formulários

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-05; [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| Esperado | Campos obrigatórios vazios ou inválidos devem impedir o envio e orientar a correção. |
| Obtido | No iOS, login vazio indicou e-mail e senha ausentes; recuperação vazia ou com e-mail malformado indicou o problema. O cadastro de pessoa física exibiu erros para nome, e-mail, CPF, senha, confirmação, CEP e aceite dos termos; CPF `111.111.111-11` e CEP com cinco dígitos foram rejeitados. O cadastro de organização exibiu erros para razão social, nome fantasia, CNPJ, responsável, e-mail, senha, confirmação, CEP e termos; CNPJ `11.111.111/1111-11` foi rejeitado. |
| Situação | **Aprovado** nos formulários de acesso e cadastro implementados na `release`. Formulários de funcionalidades futuras serão avaliados quando estiverem disponíveis. |
| Evidência | [Vídeo do CT-26](evidencias-testes/ct26-validacoes-formularios-ios-2026-11-08.mp4). |

https://github.com/user-attachments/assets/e212527e-3647-42bc-b334-7de79106b09b


#### Complemento iOS — 10/12/2026

| Campo | Registro |
| --- | --- |
| Requisito/issues | RNF-05; #125 / #234 |
| Data, versão | 10/12/2026; release `3d4cacb46d2abec3d7a07d196c6dbab77d9153bf` |
| Ambiente | iPhone 16e, iOS 26.3, Expo Go, API Go 8091, Metro 8082; conta institucional e dados fictícios |
| Escopo | Lacunas posteriores aos formulários de acesso/cadastro do registro inicial. Validações já comprovadas de perfil, senha, quantidades e elegibilidade de avaliações não repetidas |
| Esperado | Rejeitar obrigatórios vazios, data inexistente e período invertido, com orientação, sem confirmação indevida |
| Situação | APROVADO nos seis cenários de interface abaixo; CT-26 global permanece PARCIAL para demais formulários não exercitados nesta rodada |
| Limitações | Não houve consulta SQL ou prova de ausência de gravação no banco por cada ação; nenhuma tela confirmou publicação/denúncia. Datas testadas com outros obrigatórios vazios, validando mensagens específicas de data. Rascunhos não enviados. Um bloqueio de foco da ferramenta foi recuperado, preservado no vídeo |

| Cenário | Entrada | Obtido |
| --- | --- | --- |
| CT26-01 | Denúncia sem motivo | Selecione um motivo para a denúncia. |
| CT26-02 | Pedido vazio | Informe um título; Escreva uma descrição; Escolha a categoria; Informe o item; Informe a quantidade; Escolha a urgência; Revise os campos destacados. |
| CT26-03 | Oferta vazia | Informe um título; Escreva uma descrição; Escolha a categoria; Informe o item; Informe a quantidade; Revise os campos destacados. |
| CT26-04 | Campanha vazia | Campos obrigatórios destacados, datas válidas e forma de entrega exigidas; Revise os campos destacados. |
| CT26-05 | Início 31/11/2026 | Use uma data válida (DD/MM/AAAA). |
| CT26-06 | Início 20/12 e fim 10/12/2026 | A data final deve ser igual ou depois da inicial. |

##### Evidências em vídeo — CT-26

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia CT26-01](./evidencias-testes/ct26-ios-2026-12-10/miniaturas/ct26-01.png)](./evidencias-testes/ct26-ios-2026-12-10/VIDEOS-FINAIS/ct26-01-formularios-integrados.mp4) | Denúncia, pedido, oferta, campanha e datas inválidas | Cenários de interface aprovados; caso global parcial. [Assistir / baixar MP4](./evidencias-testes/ct26-ios-2026-12-10/VIDEOS-FINAIS/ct26-01-formularios-integrados.mp4). 184.6 s · 3075671 bytes · metadados no manifesto |

Cópia final em 720 pixels de largura, 30 fps; sem áudio; sem cortes temporais solicitados ou remoção de tentativas. Revisão visual integral da cópia final confirmada pela usuária em 10/12/2026; imagens complementares e miniatura inspecionadas pelo agente.

[Matriz de cenários](./evidencias-testes/ct26-ios-2026-12-10/matriz-cenarios.json) · [Manifesto de evidências](./evidencias-testes/ct26-ios-2026-12-10/manifesto-evidencias.json).

Sobreposições excluídas: validações de perfil/senha já documentadas no CT-06, quantidade em doações coberta pela PR #360 e data de combinação já observada no TU-10. Os cenários deste complemento tratam de criação de publicações, denúncia sem motivo e datas de campanha.


### CT-27 — Tratamento das credenciais

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-08; [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| Esperado | Senhas não devem ser armazenadas em texto simples nem expostas indevidamente. |
| Obtido | O cadastro envia a senha ao Supabase Auth, mas o corpo do perfil e o rascunho local não a incluem. O login usa `signInWithPassword` sem gravar a senha. Consulta de leitura em `auth.users` para as contas fictícias confirmadas encontrou `encrypted_password` com formato de hash bcrypt, e o esquema público não contém colunas de senha. |
| Situação | **Aprovado** para o critério de armazenamento e exposição de senha previsto no plano. A sessão de autenticação é persistida no `AsyncStorage`; o armazenamento de tokens merece revisão de segurança separada. |
| Evidência | Inspeção de `cadastro.ts`, `login.ts`, `supabaseClient.ts` e do rascunho de cadastro; consulta de leitura ao Supabase. Não é teste de interface, portanto não há vídeo do simulador. |

### CT-28 — Edição e cancelamento por usuários não proprietários

**Autorização de publicações — CT-28 (#333)**

Execução em 07/12/2026 da [issue #333](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/333), na branch `task-TEST-RNF09-autorizacao-publicacoes`, commit `e34feec02d73779473bd95429ec3db9b67810478`. Foram utilizadas duas contas de teste e três publicações fictícias, criadas no aplicativo; [dados e UUIDs](./evidencias-testes/task-333/README.md).

| Campo | Registro |
| --- | --- |
| Requisito | RNF-09; impedir alterações de publicações alheias. |
| Ambiente | Samsung SM-M305M, Android 10, e SM-S721B, Android 17; ADB, Expo Go e backend real. Arquivos versionados do backend em execução conferidos por hash com o checkout. |
| Pré-condições | Três publicações de teste ativas, sem localização ou doações vinculadas; proprietária A e não proprietária B. |
| Situação | **APROVADO funcionalmente**: seis testes de autorização e controles positivos pela API e interface confirmados. A apresentação em vídeo permanece incompleta. |

#### Cenários executados pela interface

B abriu os detalhes públicos das três publicações; não foram observados controles de edição ou cancelamento. A aba de publicações ativas de B não exibiu as publicações de A. Nenhuma tentativa de clicar em controle inexistente foi registrada.

#### Validação de autorização pela API

| Cenários | Tipo | Edição por B | Cancelamento por B | Detalhe privado por B |
| --- | --- | --- | --- | --- |
| CT28-01–02 | Necessidade | 404 `PUBLICATION_NOT_FOUND` | 404 `PUBLICATION_NOT_FOUND` | 404 `PUBLICATION_NOT_FOUND` |
| CT28-03–04 | Oferta | 404 `PUBLICATION_NOT_FOUND` | 404 `PUBLICATION_NOT_FOUND` | 404 `PUBLICATION_NOT_FOUND` |
| CT28-05–06 | Campanha | 404 `PUBLICATION_NOT_FOUND` | 404 `PUBLICATION_NOT_FOUND` | 404 `PUBLICATION_NOT_FOUND` |

Todos os seis cenários negativos foram **APROVADOS**. Corpos válidos usaram o tipo e os itens existentes; somente o título da tentativa foi alterado. [Resultados sanitizados](./evidencias-testes/task-333/api/autorizacao-e-preservacao.json).

#### Preservação dos registros

Depois de cada tentativa, A obteve HTTP 200 no detalhe próprio e os campos de referência, inclusive título, descrição, itens, situação, motivo de cancelamento, histórico e data de atualização, permaneceram iguais. [Estado inicial](./evidencias-testes/task-333/api/estado-original.json).

#### Controle positivo — proprietário

| Cenário | Publicação | Operação pela API | Resultado |
| --- | --- | --- | --- |
| CT28-07 | Necessidade | Editar | **APROVADO** — PUT 200 e GET 200 com valores esperados. |
| CT28-08 | Oferta | Editar | **APROVADO** — PUT 200 e GET 200 com valores esperados. |
| CT28-09 | Campanha | Editar | **APROVADO** — PUT 200 e GET 200 com valores esperados. |
| CT28-10 | Necessidade | Cancelar | **APROVADO** — POST 200; GET 200, CANCELADA e histórico. |
| CT28-11 | Oferta | Cancelar | **APROVADO** — POST 200; GET 200, CANCELADA e histórico. |
| CT28-12 | Campanha | Cancelar | **APROVADO** — POST 200; GET 200, CANCELADA e histórico. |

Na retomada, três novas publicações foram criadas pela API para o controle de interface. A proprietária editou os títulos, recebeu confirmação de salvamento, confirmou os três cancelamentos nos modais e reabriu o Expo Go. A lista apresentou os três registros editados como cancelados; consultas à API retornaram HTTP 200, status CANCELADA e histórico. [Resultados dos controles de interface](./evidencias-testes/task-333/api/controles-interface.json) e [captura após a reabertura](./evidencias-testes/task-333/screenshots/ct28-apos-reabertura.png). Os controles anteriores foram executados pela API: [resultados](./evidencias-testes/task-333/api/controles-positivos.json).

#### Evidências em vídeo — CT-28

Clique na miniatura ou em **Assistir / baixar MP4** para abrir o arquivo. Os recortes mostram as etapas indicadas; a criação completa dos três tipos não é mostrada em um único vídeo.

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia CT28-V02](./evidencias-testes/task-333/miniaturas/ct28-v02.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/01-necessidade-criada.mp4) | **CT28-V02 — Confirmação de criação da necessidade.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/01-necessidade-criada.mp4) · 21 s · 135 875 bytes. |
| [![Prévia CT28-V03](./evidencias-testes/task-333/miniaturas/ct28-v03.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/01b-oferta-criada.mp4) | **CT28-V03 — Confirmação de criação da oferta.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/01b-oferta-criada.mp4) · 15 s · 47 170 bytes. |
| [![Prévia CT28-V04](./evidencias-testes/task-333/miniaturas/ct28-v04.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/02-necessidade-nao-proprietario.mp4) | **CT28-V04 — Conta B visualiza a necessidade e suas ações públicas.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/02-necessidade-nao-proprietario.mp4) · 18 s · 238 730 bytes. |
| [![Prévia CT28-V05](./evidencias-testes/task-333/miniaturas/ct28-v05.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/03-oferta-nao-proprietario.mp4) | **CT28-V05 — Conta B visualiza a oferta e suas ações públicas.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/03-oferta-nao-proprietario.mp4) · 18 s · 187 198 bytes. |
| [![Prévia CT28-V06](./evidencias-testes/task-333/miniaturas/ct28-v06.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/04-campanha-nao-proprietario.mp4) | **CT28-V06 — Conta B visualiza a campanha e suas ações públicas.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/04-campanha-nao-proprietario.mp4) · 20 s · 138 290 bytes. |
| [![Prévia CT28-V07](./evidencias-testes/task-333/miniaturas/ct28-v07.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/05-edicao-necessidade.mp4) | **CT28-V07 — Necessidade editada: salvar e confirmação.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/05-edicao-necessidade.mp4) · 23 s · 315 238 bytes. |
| [![Prévia CT28-V08](./evidencias-testes/task-333/miniaturas/ct28-v08.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/06-edicao-oferta.mp4) | **CT28-V08 — Oferta: salvar e confirmação; título editado não aparece neste recorte.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/06-edicao-oferta.mp4) · 25 s · 168 033 bytes. |
| [![Prévia CT28-V09](./evidencias-testes/task-333/miniaturas/ct28-v09.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/07-edicao-campanha.mp4) | **CT28-V09 — Campanha: salvar e confirmação; título editado não aparece neste recorte.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/07-edicao-campanha.mp4) · 25 s · 196 692 bytes. |
| [![Prévia CT28-V10](./evidencias-testes/task-333/miniaturas/ct28-v10.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/08-cancelamento-necessidade.mp4) | **CT28-V10 — Necessidade: modal  confirmação e sucesso.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/08-cancelamento-necessidade.mp4) · 24 s · 129 060 bytes. |
| [![Prévia CT28-V11](./evidencias-testes/task-333/miniaturas/ct28-v11.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/09-cancelamento-oferta.mp4) | **CT28-V11 — Oferta: modal  confirmação e sucesso.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/09-cancelamento-oferta.mp4) · 22 s · 210 119 bytes. |
| [![Prévia CT28-V12](./evidencias-testes/task-333/miniaturas/ct28-v12.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/10-cancelamento-campanha.mp4) | **CT28-V12 — Campanha: modal  confirmação e sucesso.** | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/10-cancelamento-campanha.mp4) · 21 s · 127 706 bytes. |
| [![Prévia CT28-V01](./evidencias-testes/task-333/miniaturas/ct28-v01.png)](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/01-persistencia-apos-reabertura.mp4) | **CT28-V01 — Persistência após reabertura.** Lista dos três registros editados e cancelados. | **APROVADO** para a etapa exibida.<br>[Assistir / baixar MP4](./evidencias-testes/task-333/VIDEOS-FINAIS/CT-28/01-persistencia-apos-reabertura.mp4) · 2,6 s · 60 570 bytes. |

Os arquivos foram recortados das gravações originais, sem áudio; os novos recortes foram codificados a 1 quadro por segundo. A faixa superior dos vídeos da conta B foi ocultada para proteger notificações. Todos os quadros dos arquivos finais foram inspecionados e os vídeos foram decodificados integralmente. As confirmações de criação da necessidade e da oferta aparecem em vídeos separados; a confirmação final de criação da campanha não foi gravada, embora a criação tenha sido observada no aplicativo e confirmada pela API. Os recortes de edição da oferta e campanha mostram o salvamento e a confirmação, sem exibir o título alterado. As tentativas de autorização e a preservação são documentadas pelos registros sanitizados da API. Consulte o [manifesto](./evidencias-testes/task-333/manifesto-evidencias.json).

#### Resultados e limitações

Os seis testes de autorização e os controles positivos pela API e pela interface foram aprovados. O CT-28 está **APROVADO funcionalmente**; não foi detectado defeito de autorização. Os vídeos disponíveis mostram os recortes descritos acima; a confirmação final da criação da campanha não foi gravada.

### CT-29 — Privacidade de localização (RNF-10)

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-10; [#334](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/334) |
| Data, versão e ambiente | 08/12/2026; código da `release` no commit `5ccdc3c`, build de depuração; emulador Android 17 (API 37); backend e Supabase locais. |
| Dados | Conta fictícia de pessoa física `ct22.parceiro@example.com` e posição simulada no emulador. |
| Esperado | Respeitar a permissão do aparelho e a preferência salva, sem compartilhar a localização quando desativada. |
| Obtido — permissão negada | Ao ligar **Usar minha localização** e recusar o pedido do Android, o app exibiu "Permissão negada", manteve o controle desligado e não gravou preferência no banco. O mapa informou "Localização indisponível" e ofereceu a busca por bairro ou cidade. |
| Obtido — preferência desativada | Com a permissão do aparelho concedida, os controles **Usar minha localização** e **Aparecer no mapa** foram desligados e gravados como `false`. No Mapa e no Explorar, nenhuma requisição levou latitude ou longitude e o app não tentou obter a posição. O botão **Próximos** abriu a tela de autorização. |
| Obtido — reabertura | Após forçar o encerramento e reabrir o app, os dois controles continuaram desligados, na tela e no banco, embora a permissão do aparelho seguisse concedida. |
| Situação | **Aprovado** nos três cenários do caso. Um defeito foi observado com a preferência ativada (abaixo). |
| Evidência | [Pedido de permissão](evidencias-testes/ct29-android-2026-12-08/01-pedido-de-permissao.png), [permissão negada](evidencias-testes/ct29-android-2026-12-08/02-permissao-negada.png), [mapa com permissão negada](evidencias-testes/ct29-android-2026-12-08/03-mapa-permissao-negada.png), [preferências desativadas](evidencias-testes/ct29-android-2026-12-08/04-preferencias-desativadas.png), [mapa com preferência desativada](evidencias-testes/ct29-android-2026-12-08/05-mapa-preferencia-desativada.png), [após reabrir](evidencias-testes/ct29-android-2026-12-08/06-preferencias-apos-reabrir.png) e [registro das requisições](evidencias-testes/ct29-android-2026-12-08/requisicoes.txt) (horários em UTC). |

#### Evidências em vídeo — CT-29

Clique na miniatura ou em **Assistir / baixar MP4** para abrir o arquivo do repositório. Os vídeos foram gravados no mesmo dia, em uma segunda passagem pelos três cenários, com a permissão do aparelho revogada antes do primeiro. O registro das requisições acima é da primeira passagem. As pausas vêm da automação dos comandos no emulador e não medem tempo de tarefa.

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia de CT29-V01 — Permissão negada](./evidencias-testes/ct29-android-2026-12-08/miniaturas/ct29-v01.png)](./evidencias-testes/ct29-android-2026-12-08/ct29-v01-permissao-negada.mp4) | **CT29-V01 — Permissão negada**<br>Liga o uso da localização, recusa o pedido do Android e abre o Mapa. | **APROVADO** — o controle ficou desligado e o app ofereceu a busca manual.<br>[Assistir / baixar MP4](./evidencias-testes/ct29-android-2026-12-08/ct29-v01-permissao-negada.mp4) · 51 s · 2 092 664 bytes. |
| [![Prévia de CT29-V02 — Preferência desativada](./evidencias-testes/ct29-android-2026-12-08/miniaturas/ct29-v02.png)](./evidencias-testes/ct29-android-2026-12-08/ct29-v02-preferencia-desativada.mp4) | **CT29-V02 — Preferência desativada**<br>Concede a permissão, desliga os dois controles e usa Mapa, Explorar e **Próximos**. | **APROVADO** — os controles ficaram desligados e **Próximos** pediu autorização.<br>[Assistir / baixar MP4](./evidencias-testes/ct29-android-2026-12-08/ct29-v02-preferencia-desativada.mp4) · 105 s · 3 459 586 bytes. |
| [![Prévia de CT29-V03 — Persistência após reabrir](./evidencias-testes/ct29-android-2026-12-08/miniaturas/ct29-v03.png)](./evidencias-testes/ct29-android-2026-12-08/ct29-v03-persistencia-apos-reabrir.mp4) | **CT29-V03 — Persistência após reabrir**<br>Encerra o app à força, reabre e consulta a privacidade. | **APROVADO** — os dois controles continuaram desligados.<br>[Assistir / baixar MP4](./evidencias-testes/ct29-android-2026-12-08/ct29-v03-persistencia-apos-reabrir.mp4) · 61 s · 2 446 899 bytes. |

**Defeito observado ([#358](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/358)).** Com a preferência ativada, a permissão concedida e a "precisão de localização" do Google desligada no aparelho, abrir o Mapa mostra o aviso do sistema para ligá-la. Ao tocar em **No thanks**, o app pede a posição de novo e o aviso reabre; isso se repetiu nas três tentativas contadas, e foi preciso encerrar o app. [Captura](evidencias-testes/ct29-android-2026-12-08/07-defeito-aviso-reaberto.png). A causa provável, lida no código e não confirmada em depuração, é o efeito de foco em `MapaScreen.tsx` chamar `obterPosicao` novamente quando as preferências são recarregadas na volta do app ao primeiro plano.

**Limites desta execução.** Foi usado um emulador, não um aparelho físico. A posição nunca chegou a ser obtida com a preferência ativada, porque a precisão do Google não foi aceita; por isso não há comparação com o envio de coordenadas no estado ativado. O efeito de **Aparecer no mapa** para outros usuários não foi verificado, pois os dados de teste não geram pontos no mapa. Os testes foram conduzidos por comandos no emulador, e os tempos não valem como medida de usabilidade.

### CT-30 — Quantidades inválidas

**Integridade de quantidades — CT-30 e CT-31 (#335)**

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-11 · [#335](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/335) |
| Ambiente | 08/12/2026 · Mobile 1.0.0, Expo 57, Samsung SM-S721B, Android 17; branch `task-TEST-RNF11-integridade-quantidades`, commit `5ccdc3c1242572ced24ff2b446e2a21e9b52d6c6`. |
| Dados de teste | Conta fictícia C (`kokoyo8124@kruat.com`, Italo Fernild) proprietária; tentativa de excesso pela conta fictícia B (`cepel99604@meetincome.com`, Paula Putnisk) na publicação `TESTE CT31 PARCIAIS 3351208`, com 3 unidades de arroz disponíveis. |
| Esperado | Impedir quantidades inválidas e rejeitar doação acima do saldo disponível, preservando-o. |
| Obtido — CT30-01 | Zero foi recusado; a consulta de publicações ativas não mostrou publicação indevida. |
| Obtido — CT30-02 | O campo removeu o sinal negativo e manteve o dígito positivo 1, que não foi enviado. |
| Obtido — CT30-03 | Campo vazio foi recusado; a consulta de ativas não mostrou publicação indevida. |
| Obtido — CT30-04 | Tentativa de doar 4 com 3 disponíveis rejeitada com “A situação ou disponibilidade mudou. Recarregue antes de tentar novamente”; após recarga, continuavam 3 disponíveis. É a mesma execução de CT31-04. |
| Situação | **Aprovado nos limites da interface e das consultas registradas.** |
| Limitações | A entrada negativa não foi enviada; os resultados não comprovam validação de backend. A ausência de registro decorrente da tentativa excedente não foi comprovada por auditoria independente completa; não houve consulta direta à API ou ao banco. |
| Evidências | Vídeos e miniaturas abaixo; [matriz](./evidencias-testes/rnf11-335-android-2026-12-08/matriz-ct30-ct31.json) e [manifesto](./evidencias-testes/rnf11-335-android-2026-12-08/manifesto-evidencias.json). |

#### Evidências em vídeo — CT-30

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia CT30-01 — Zero](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct30-01-reteste.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-01-reteste.mp4) | **CT30-01 — Zero**<br>Campo zero, envio, validação e consulta posterior. | **APROVADO na interface e lista de ativas.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-01-reteste.mp4) · 89.997 s · 21,288,933 bytes. |
| [![Prévia CT30-02 — Negativa](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct30-02-negativo.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-02-negativo.mp4) | **CT30-02 — Negativa**<br>Tentativa de inserir sinal e dígito; o sinal foi removido, restando 1, que não foi enviado. | **APROVADO para proteção de entrada; backend não testado.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-02-negativo.mp4) · 75.392 s · 2,043,854 bytes. |
| [![Prévia CT30-03 — Campo vazio](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct30-03-vazio.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-03-vazio.mp4) | **CT30-03 — Campo vazio**<br>Tentativa com campo vazio e mensagem de obrigatoriedade. | **APROVADO na interface e consulta de ativas.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-03-vazio.mp4) · 44.471 s · 7,575,505 bytes. |
| [![Prévia CT30-04 / CT31-04 — Excesso](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct30-04-ct31-04-excesso.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct30-04-ct31-04-excesso.mp4) | **CT30-04 / CT31-04 — Excesso**<br>Única tentativa de 4 com 3 disponíveis; resposta e recarga. | **APROVADO; rejeição e saldo 3 preservado na tela.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct30-04-ct31-04-excesso.mp4) · 178.549 s · 12,903,250 bytes. |

Os vídeos anteriores de CT30-01 foram preservados: [parte 1](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-01-parte1.mp4) e [parte 2](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-30/ct30-01-parte2.mp4). O reteste é uma nova execução contínua, não a junção das partes.

### CT-31 — Doações parciais e persistência

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-11 · [#335](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/335) |
| Ambiente | 08/12/2026 · Mobile 1.0.0, Expo 57, Samsung SM-S721B, Android 17; branch `task-TEST-RNF11-integridade-quantidades`, commit `5ccdc3c1242572ced24ff2b446e2a21e9b52d6c6`. |
| Dados de teste | Publicação `TESTE CT31 PARCIAIS 3351208`, arroz, sem localização, quantidade original de **10 unidades**; ID não obtido. Conta fictícia C (`kokoyo8124@kruat.com`, Italo Fernild), proprietária; A (`jimococ533@kruat.com`, nova igreja sao jose) e B (`cepel99604@meetincome.com`, Paula Putnisk), doadoras. |
| Esperado | Registrar as doações parciais, reduzir o saldo disponível, rejeitar excesso e manter estados e disponibilidade após reinício. |
| Obtido — CT31-01 | Necessidade de 10 unidades criada e consultada novamente; 10 unidades iniciais. |
| Obtido — CT31-02 | A doou 3 unidades, em negociação; B consultou saldo de 7. |
| Obtido — CT31-03 | B doou 4 unidades e C concluiu a doação no fluxo fictício; saldo 3 consultado por B. |
| Obtido — CT31-04 | Tentativa de B de doar 4 com 3 disponíveis foi rejeitada; a recarga mostrou saldo 3. É a única execução compartilhada com CT30-04. |
| Obtido — CT31-05 | Após reinício, o histórico de C mostrou A com **3 em negociação** e B com **4 concluídas**. Em outra gravação contínua, a sessão de B, autenticada antes de gravar, foi restaurada após reinício e uma nova consulta mostrou **3 disponíveis**. A tela da publicação mostra **10 originais**, não o saldo. Persistência comprovada pela interface. |
| Situação | **CT31-01 a CT31-05 aprovados pela interface**, com as limitações registradas. |
| Limitações | No histórico de B havia nenhuma doação em andamento, uma realizada de 4 e nenhuma cancelada ([captura das canceladas](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-05-historico-b-canceladas.png)). A ausência de registro adicional decorrente do excesso não foi comprovada por auditoria independente completa. Não houve consulta direta à API ou ao banco. |
| Evidências | Vídeos e miniaturas abaixo; [matriz](./evidencias-testes/rnf11-335-android-2026-12-08/matriz-ct30-ct31.json) e [manifesto](./evidencias-testes/rnf11-335-android-2026-12-08/manifesto-evidencias.json). |

#### Evidências em vídeo — CT-31

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia CT31-01 — Criação](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-01-criacao.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-01-criacao.mp4) | **CT31-01 — Criação**<br>Necessidade de 10 unidades, confirmação e reabertura. | **APROVADO; 10 unidades iniciais.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-01-criacao.mp4) · 118.322 s · 10,073,878 bytes. |
| [![Prévia CT31-02 — Primeira doação](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-02-doadora-a.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-02-doadora-a.mp4) | **CT31-02 — Primeira doação**<br>Conta A inicia doação de 3 de 10 unidades. | **APROVADO; em negociação; saldo 7 consultado em vídeo de B.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-02-doadora-a.mp4) · 165.728 s · 7,714,214 bytes. |
| [![Prévia CT31-03 — Segunda doação](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-03-doadora-b.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-03-doadora-b.mp4) | **CT31-03 — Segunda doação**<br>Conta B consulta 7 disponíveis e inicia doação de 4. | **APROVADO; saldo 3 verificado no vídeo de excesso.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-03-doadora-b.mp4) · 164.297 s · 8,776,572 bytes. |
| [![Prévia CT31-03 — Etapas B](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-03-etapas.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-03-etapas.mp4) | **CT31-03 — Etapas B**<br>Combinação de retirada e atualização da situação. | **Fluxo fictício; confirmação final em vídeo de C.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-03-etapas.mp4) · 117.619 s · 6,571,626 bytes. |
| [![Prévia CT31-03 — Confirmação C](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-confirmacao-c.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-confirmacao-c.mp4) | **CT31-03 — Confirmação C**<br>Proprietária consulta doações e confirma a de B. | **B concluída; A em negociação.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-confirmacao-c.mp4) · 165.631 s · 12,076,502 bytes. |
| [![Prévia CT30-04 / CT31-04 — Excesso](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct30-04-ct31-04-excesso.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct30-04-ct31-04-excesso.mp4) | **CT30-04 / CT31-04 — Excesso**<br>Única tentativa de 4 com 3 disponíveis; resposta e recarga. | **APROVADO; rejeição e saldo 3 preservado na tela.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct30-04-ct31-04-excesso.mp4) · 178.549 s · 12,903,250 bytes. |
| [![Prévia CT31-05 — Persistência](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-05-persistencia.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-05-persistencia.mp4) | **CT31-05 — Persistência**<br>Fechamento e reabertura; histórico da proprietária e publicação. | **APROVADO: histórico C persistiu; saldo após reinício confirmado no vídeo adicional de B.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-05-persistencia.mp4) · 160.089 s · 13,714,597 bytes. |
| [![Prévia CT31-05 — Saldo após reinício](./evidencias-testes/rnf11-335-android-2026-12-08/miniaturas/ct31-05-saldo-apos-reinicio.png)](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-05-saldo-apos-reinicio.mp4) | **CT31-05 — Consulta após reinício**<br>Fechamento e reabertura com sessão B restaurada; consulta da publicação e histórico. | **APROVADO; 3 unidades disponíveis após reinício, B concluída com 4.**<br>[Assistir / baixar MP4](./evidencias-testes/rnf11-335-android-2026-12-08/VIDEOS-FINAIS/CT-31/ct31-05-saldo-apos-reinicio.mp4) · 177.404 s · 19,753,449 bytes. |

Os arquivos são gravações originais sem edição, decodificadas integralmente pelo FFmpeg com avisos de DTS repetidos na saída null. A inspeção dos pacotes encontrou DTS crescentes em todos os vídeos e intervalos variáveis entre quadros, alguns longos; a decodificação e a inspeção por amostras não garantem reprodução perfeita nem excluem travamentos ou saltos em todos os pontos. As miniaturas foram extraídas dos próprios arquivos. A matriz e o manifesto registram os resultados, metadados e hashes.

### CT-32 — Conectividade e recuperação

**Conectividade e APIs externas — issue #336**

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-05 e RNF-12; [#336](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/336). |
| Data, branch e commit | 08/12/2026; `task-TEST-RNF05-12-14-conectividade-apis`; `4f9b84da54751dc00aab8d7123362f023b6b8a92`. |
| Ambiente | Android SM-M305M, USB `3200758a4dba56cb`, Expo Go, conta fictícia C; backend e Metro locais. |
| Serviço avaliado | Backend do aplicativo, consultas de Explorar e publicação. |
| Dados fictícios | Conta C; execução inicial `TESTE CT32 336 20261208-1930` e reteste `TESTE CT32 336 RETESTE 20261208 224501`, item Arroz, 1 unidade. |
| Condição e método | Wi-Fi e dados móveis desligados no aparelho USB e restaurados ao fim de cada falha; não havia adb reverse. O Expo CLI exibiu aviso de desconexão. |
| Esperado | Comunicar falha, preservar formulário e recuperar consulta e envio após reconexão. |
| Observado | CT32-01: Sem conexão e Tentar novamente ao trocar categoria. CT32-02: na execução inicial, troca de categoria retornou 7 pedidos; no reteste, o botão Tentar novamente retornou 7 ofertas sem reiniciar. CT32-03: mensagem de erro e formulário preservado; oferecida ação Verificar envio. CT32-04: essa ação mostrou confirmação; o código prevê reenvio com o mesmo identificador, sem captura de tráfego; a execução inicial mostrou um resultado na busca e o reteste verificou um registro por consulta independente após a recuperação e reabertura. |
| Situação | CT32-01 e CT32-02 aprovados com limitações; CT32-03 e CT32-04 aprovados para a massa do reteste. A execução inicial de envio permanece parcial. |
| Recuperação e persistência | Uma ocorrência na busca exibida após reabertura. Na primeira execução não foi consultado independentemente o estado anterior à ação. No reteste, a consulta restrita ao título e proprietária retornou 0 antes do envio e após a falha, e 1 após a recuperação e reabertura. |
| Limitações | Na primeira execução não foi comprovada contagem no banco; no reteste, a contagem no PostgreSQL restringe-se ao título e proprietária. Não se afirma ausência global de duplicidade. A primeira tentativa tocou o campo de busca e não acionou consulta. Aviso do Expo não é falha do backend. |
| Evidências | [Matriz](./evidencias-testes/conectividade-336-android-2026-12-08/matriz-ct32-ct37.json) e [manifesto](./evidencias-testes/conectividade-336-android-2026-12-08/manifesto-evidencias.json). |

#### Evidências em vídeo — CT-32

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-consulta-tentativa2.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-consulta-tentativa2.mp4) | **CT32-01** — consulta sem conexão após troca de categoria | Mensagem Sem conexão e opção Tentar novamente.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-consulta-tentativa2.mp4) · 36.6 s · 595593 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-02-tentar-novamente-reteste.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-02-tentar-novamente-reteste.mp4) | **CT32-02** — reconectar e pressionar Tentar novamente | Sete ofertas; recuperação sem reinício.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-02-tentar-novamente-reteste.mp4) · 42.1 s · 672120 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-03-reteste-envio.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-03-reteste-envio.mp4) | **CT32-03** — envio da nova massa sem conexão | Erro de conexão e formulário preservado; consulta independente antes da recuperação retornou zero.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-03-reteste-envio.mp4) · 40.4 s · 344044 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-04-reteste-confirmacao.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-04-reteste-recuperacao.mp4) | **CT32-04** — acionar Verificar envio da publicação | Confirmação da publicação; PostgreSQL registrou uma ocorrência. A reabertura efetiva consta da captura e das consultas abaixo.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-04-reteste-recuperacao.mp4) · 12.4 s · 763836 bytes |

#### Detalhes dos retestes da #336

O registro anterior permanece parcial para a primeira massa. No reteste do CT32-02, a categoria foi consultada sem Wi-Fi e dados móveis; após o aviso **Sem conexão**, a rede foi restaurada e o botão **Tentar novamente** carregou sete ofertas sem reiniciar o aplicativo. O aviso do Expo CLI foi separado do aviso do aplicativo.

Para CT32-03/04 foi usada a nova massa `TESTE CT32 336 RETESTE 20261208 224501`, da conta C. Antes do teste, uma consulta PostgreSQL em transação somente leitura, restrita ao título exato e ao e-mail da conta, retornou zero. Após a tentativa offline, o formulário exibiu erro de conexão e permaneceu disponível; antes de acionar a recuperação, a mesma consulta retornou zero. Depois de **Verificar envio da publicação**, o aplicativo confirmou a criação e a consulta encontrou um registro, ID `d88890b7-dc78-4b1c-a4be-6f937f1ffbf4`. Após fechar e reabrir o app, o título apareceu na tela inicial e a consulta retornou o mesmo ID e a contagem um. A reutilização do identificador decorre da leitura do código de recuperação; não houve captura do identificador no tráfego da requisição. A conclusão de ausência de duplicidade limita-se a esse título e proprietário; não houve escrita direta no banco.

Dois ensaios anteriores foram interrompidos por validação local de quantidade e categoria; não constituem envio ao servidor. Na primeira tentativa de CT32-02, a consulta não foi acionada. Os vídeos de diagnóstico foram preservados. Uma gravação de reabertura terminou na tela inicial do Expo Go; a abertura efetiva do projeto e sua tela foram verificadas depois, com [captura](./evidencias-testes/conectividade-336-android-2026-12-08/screenshots/reteste-app-reaberto.png).

#### Evidências complementares — CT-32

Execuções anteriores, diagnósticos e tentativa de reabertura que terminou no Expo Go; preservados para rastreabilidade.

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-consulta-recuperacao.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-consulta-recuperacao.mp4) | diagnóstico inicial | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-consulta-recuperacao.mp4) · 30.7 s · 853635 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-envio-indisponivel.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-envio-indisponivel.mp4) | CT32-03 | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-envio-indisponivel.mp4) · 35.0 s · 333975 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-lista-publicacao.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-lista-publicacao.mp4) | CT32-04 | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-lista-publicacao.mp4) · 35.0 s · 1616684 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-reabertura-consulta.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-reabertura-consulta.mp4) | CT32-04 | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-reabertura-consulta.mp4) · 25.5 s · 1830354 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-verificacao-envio.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-verificacao-envio.mp4) | CT32-04 | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-verificacao-envio.mp4) · 16.7 s · 781538 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-02-diagnostico-reteste.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-02-diagnostico-reteste.mp4) | diagnóstico CT32-02: consulta não acionada | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-02-diagnostico-reteste.mp4) · 37.7 s · 273672 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-03-diagnostico-categoria.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-03-diagnostico-categoria.mp4) | diagnóstico CT32-03: categoria vazia | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-03-diagnostico-categoria.mp4) · 45.3 s · 255374 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-03-diagnostico-validacao.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-03-diagnostico-validacao.mp4) | diagnóstico CT32-03: quantidade vazia | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-03-diagnostico-validacao.mp4) · 44.8 s · 450885 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT32-04-reteste-reabertura.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-04-reteste-reabertura.mp4) | CT32-04 diagnóstico de reabertura | Evidência complementar; consultar limitações do relato.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-32/CT32-04-reteste-reabertura.mp4) · 55.1 s · 4581130 bytes |

Os vídeos foram decodificados e alguns quadros foram inspecionados, mas a reprodução integral de cada vídeo principal e complementar não foi revisada; não se descarta congelamento, salto ou truncamento. Alguns originais apresentam avisos de timestamps não monotônicos. [Consulta antes](./evidencias-testes/conectividade-336-android-2026-12-08/screenshots/consulta-servidor-antes.txt), [depois](./evidencias-testes/conectividade-336-android-2026-12-08/screenshots/consulta-servidor-depois.txt) e [após reabertura](./evidencias-testes/conectividade-336-android-2026-12-08/screenshots/consulta-servidor-reabertura.txt).

### CT-33 — Compatibilidade mobile

**Compatibilidade e interface — issue #337 (execução parcial)**

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-01 e RNF-06; [#337](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/337). |
| Data, branch e commit | 08/12/2026; `task-TEST-RNF01-06-compatibilidade-interface`; HEAD `4f9b84da54751dc00aab8d7123362f023b6b8a92`. O código mobile não difere do commit anterior da branch #336; não foi capturado hash do bundle carregado. |
| Ambientes | SM-M305M físico USB, Android 10, 1080×2340, 420 dpi, cerca de 411×891 dp, fonte 1,1; SM-S721B físico ADB sem fio, Android 17, 1080×2340, 450 dpi, cerca de 384×832 dp, fonte 1,0. Ambos em retrato, Expo Go 57.0.9; app 1.0.0, Expo 57.0.30 e React Native 0.86.3. Dimensões em dp estimadas por resolução/densidade, não viewport medido. |
| Dados e telas | Conta fictícia C nos dois aparelhos; dados de teste anteriores preservados; telas públicas e amostra autenticada detalhada abaixo. |
| Esperado | Telas organizadas e utilizáveis nos ambientes suportados e tamanhos distintos. |
| Observado | CT33-01 e CT33-02: início, explorar, filtros, detalhe de teste, mapa, perfil, lista própria, formulário e edição nos dois aparelhos; histórico/doação e lista de mensagens em observação direta sem registrar terceiros. CT33-03: teclado e rolagem nos dois; CT33-04: headers, abas e diálogos na amostra; CT33-05: iOS indisponível. |
| Situação | **Parcial** em cada Android e por plataforma. Os dois aparelhos têm resolução física igual, dp próximos e escalas de fonte distintas; isso não comprova ampla diversidade de layouts. |
| Impedimentos e recuperação | Na execução anterior o health retornou 503 e o login falhou; em 08/12/2026 o Docker existente respondeu health OK com PostgreSQL e Supabase Auth conectados, e a conta C acessou os dois aparelhos. A causa dos timeouts anteriores não foi determinada. Não há iOS acessível neste ambiente Windows. |
| Limitações | Amostra das telas internas; conversa não aberta porque os participantes não foram confirmados como fictícios. Histórico e detalhe de doação foram observados sem gravação de terceiros; nenhuma situação alterada. Sem iOS e sem diversidade ampla de dimensões. Sem rotação: o app está configurado para retrato. |
| Evidências | [Matriz de ambientes e telas](./evidencias-testes/interface-337-mobile-2026-12-08/matriz-ambientes-telas.json), [cenários](./evidencias-testes/interface-337-mobile-2026-12-08/matriz-ct33-ct34.json) e [manifesto](./evidencias-testes/interface-337-mobile-2026-12-08/manifesto-evidencias.json). |

#### Matriz resumida de ambientes × telas

| Ambiente | Boas-vindas e login | Tipo de conta e formulário | Telas autenticadas | iOS |
| --- | --- | --- | --- | --- |
| SM-M305M | Observado parcialmente | Observado parcialmente | Amostra autenticada, parcial | Não aplicável |
| SM-S721B | Observado parcialmente | Observado parcialmente | Amostra autenticada, parcial | Não aplicável |
| iOS | Não executado | Não executado | Não executado | Ambiente não disponível |

#### Evidências em vídeo — CT-33

| Prévia clicável | Ambiente e cenários | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT33-01-03-04-acesso-sm-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-01-03-04-acesso-sm-m305m.mp4) | SM-M305M — CT33-01, CT33-03, CT33-04, CT34-01, CT34-03; amostra pública. | Parcial. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-01-03-04-acesso-sm-m305m.mp4) · 18.1 s · 1808990 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT33-02-03-04-acesso-sm-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-02-03-04-acesso-sm-s721b.mp4) | SM-S721B — CT33-02, CT33-03, CT33-04, CT34-01, CT34-03; amostra pública. | Parcial. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-02-03-04-acesso-sm-s721b.mp4) · 39.7 s · 2757835 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT33-retomada-c-detalhe-mapa-perfil-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-detalhe-mapa-perfil-s721b.mp4) | SM-S721B — Detalhe fictício, filtros, mapa e perfil. | Parcial; CT33-02, CT33-04, CT34-01, CT34-02, CT34-04, CT34-05. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-detalhe-mapa-perfil-s721b.mp4) · 34.5 s · 8096636 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT33-retomada-c-detalhe-mapa-perfil.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-detalhe-mapa-perfil.mp4) | SM-M305M — Detalhe fictício, filtros, mapa e perfil. | Parcial; CT33-01, CT33-04, CT34-01, CT34-02, CT34-04, CT34-05. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-detalhe-mapa-perfil.mp4) · 37.9 s · 6482806 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT33-retomada-c-inicio-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-inicio-m305m.mp4) | SM-M305M — Início e rolagem. | Parcial; CT33-01, CT33-04, CT34-01, CT34-02, CT34-04, CT34-05. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-inicio-m305m.mp4) · 19.9 s · 3180310 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT33-retomada-c-inicio-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-inicio-s721b.mp4) | SM-S721B — Início e rolagem. | Parcial; CT33-02, CT33-04, CT34-01, CT34-02, CT34-04, CT34-05. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-33/CT33-retomada-c-inicio-s721b.mp4) · 15.1 s · 2875614 bytes. |

### CT-34 — Interface e navegação

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-02, RNF-03 e RNF-04; [#337](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/337); referência histórica [#304](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/304). |
| Data, branch e commit | 08/12/2026; `task-TEST-RNF01-06-compatibilidade-interface`; `4f9b84da54751dc00aab8d7123362f023b6b8a92`. |
| Ambiente | Mesmos dois Android do CT-33; contas e publicações anteriores preservadas. |
| Referência | [Projeto de interface](./04-Projeto%20de%20Interface.md), wireframes A/B e README do componente de navegação; tokens locais de cor e espaçamento. |
| Telas e fluxos | Acesso público e amostra autenticada: início, explorar, filtros, detalhes fictícios, mapa, perfil/edição, publicações/formulário, histórico/doação e lista de mensagens. Conversas não foram abertas. |
| Esperado | Navegação compreensível, campos identificados e consistência visual, sem sobreposição impeditiva. |
| Observado por cenário | CT34-01: abas início, explorar, mapa, mensagens e perfil, detalhes e retorno, descarte de formulário temporário; CT34-02: logo central, retorno e barra inferior na amostra autenticada; CT34-03: campos, teclado e ação principal investigados, ver DIV-337-02; CT34-04: rolagem, modal e texto longo; CT34-05: componentes e paleta comparados na amostra, sem análise completa. |
| Situação | **Parcial** em CT34-01 a CT34-05; sem aprovação global de navegação, telas ou contraste. |
| Divergências | DIV-337-01, documental: projeto de interface afirma barra inferior a partir de qualquer tela; README de navegação a restringe ao layout principal; login público apareceu sem abas. Pode ser intencional antes da autenticação; não se conclui defeito. [Comparação de quadros](./evidencias-testes/interface-337-mobile-2026-12-08/screenshots/comparacao-amostras.png). |
| Limitações | Conversa não aberta, nem nomes de terceiros gravados; comparação com protótipo é amostral, sem medição formal de contraste/acessibilidade. O ícone flutuante de ferramentas pertence ao Expo Go. |
| Evidências | [Matriz de cenários](./evidencias-testes/interface-337-mobile-2026-12-08/matriz-ct33-ct34.json), [ambientes e telas](./evidencias-testes/interface-337-mobile-2026-12-08/matriz-ambientes-telas.json), [manifesto](./evidencias-testes/interface-337-mobile-2026-12-08/manifesto-evidencias.json) e [mensagem de login](./evidencias-testes/interface-337-mobile-2026-12-08/screenshots/login-indisponivel-sm-s721b.png). |

**DIV-337-02 — Ação principal e teclado.** Nos dois Samsung, ao abrir novo pedido, focar o título e rolar quatro vezes com o teclado aberto, o botão **Publicar pedido** não ficou visível na sequência gravada; a área de fotos ficou parcialmente encoberta. No SM-S721B, o botão apareceu após ocultar o teclado. Impacto observado: pode ser necessário fechar o teclado para visualizar a ação; não foram esgotados todos os gestos ou configurações. Referência: roteiro CT33-03/CT34-03, que pede acesso à ação principal com teclado. [SM-M305M, quadro aproximado em 12 s](./evidencias-testes/interface-337-mobile-2026-12-08/screenshots/CT34-retomada-teclado-acao-m305m-12s.png); [SM-S721B, quadro aproximado em 12 s](./evidencias-testes/interface-337-mobile-2026-12-08/screenshots/CT34-retomada-teclado-acao-s721b-12s.png). Os vídeos estão na tabela abaixo; a observação não demonstra impossibilidade absoluta.

**Complemento DIV-337-02 — 09/12/2026, SM-M305M.** Com o título fictício `TESTE CT337 DIV02 20261209` e a descrição `Descricao ficticia para verificar preservacao.`, quatro rolagens foram realizadas com o teclado aberto; **Publicar pedido** não apareceu na sequência. Ao ocultar o teclado, o botão apareceu. Após retornar ao início do formulário, os dois valores permaneciam iguais aos preenchidos. A gravação foi encerrada antes de descartar o formulário pelo diálogo normal; não foi acionado Publicar. O SM-S721B também exibiu o botão após ocultar o teclado na execução de 08/12/2026. Não foram esgotados outros gestos ou configurações: não se conclui inacessibilidade absoluta. [Teclado aberto](./evidencias-testes/interface-337-mobile-2026-12-08/screenshots/DIV-337-02-complemento-teclado-2026-12-09.png) · [botão após ocultar](./evidencias-testes/interface-337-mobile-2026-12-08/screenshots/DIV-337-02-complemento-acao-2026-12-09.png).

#### Evidências em vídeo — CT-34

| Prévia clicável | Ambiente e cenários | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-formulario-retorno-sm-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-formulario-retorno-sm-m305m.mp4) | SM-M305M — CT33-03, CT34-01, CT34-03, CT34-04; amostra pública. | Parcial. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-formulario-retorno-sm-m305m.mp4) · 30.4 s · 2299306 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-formulario-retorno-sm-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-formulario-retorno-sm-s721b.mp4) | SM-S721B — CT33-03, CT34-01, CT34-03, CT34-04; amostra pública. | Parcial. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-formulario-retorno-sm-s721b.mp4) · 17.5 s · 2341472 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-c-descarte-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-descarte-m305m.mp4) | SM-M305M — Confirmação de descarte do formulário temporário. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-descarte-m305m.mp4) · 6.9 s · 1368164 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-c-descarte-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-descarte-s721b.mp4) | SM-S721B — Confirmação de descarte do formulário temporário. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-descarte-s721b.mp4) · 9.0 s · 2227851 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-c-edicao-perfil-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-edicao-perfil-m305m.mp4) | SM-M305M — Edição de perfil e teclado; sem salvar. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-edicao-perfil-m305m.mp4) · 13.1 s · 2109328 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-c-edicao-perfil-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-edicao-perfil-s721b.mp4) | SM-S721B — Edição de perfil e teclado; sem salvar. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-edicao-perfil-s721b.mp4) · 11.3 s · 2027503 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-c-publicacoes-formulario-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-publicacoes-formulario-m305m.mp4) | SM-M305M — Lista própria, novo formulário e diálogo de descarte. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-publicacoes-formulario-m305m.mp4) · 52.6 s · 5597355 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-c-publicacoes-formulario-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-publicacoes-formulario-s721b.mp4) | SM-S721B — Lista própria, novo formulário e diálogo de descarte. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-c-publicacoes-formulario-s721b.mp4) · 65.3 s · 6310134 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-teclado-acao-m305m.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-teclado-acao-m305m.mp4) | SM-M305M — Rolagem do formulário com teclado aberto. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-teclado-acao-m305m.mp4) · 16.4 s · 3339933 bytes. |
| [![Prévia](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-retomada-teclado-acao-s721b.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-teclado-acao-s721b.mp4) | SM-S721B — Rolagem do formulário com teclado aberto. | Parcial; CT33-03, CT34-01, CT34-03, CT34-04. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-retomada-teclado-acao-s721b.mp4) · 30.5 s · 5447662 bytes. |
| [![Prévia do complemento](./evidencias-testes/interface-337-mobile-2026-12-08/miniaturas/CT34-div337-02-complemento-m305m-2026-12-09.png)](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-div337-02-complemento-m305m-2026-12-09.mp4) | SM-M305M — DIV-337-02, sequência contínua de teclado, botão e preservação dos campos em 09/12/2026. | Botão apareceu ao ocultar o teclado; valores preservados; descarte posterior sem publicar. [Assistir / baixar MP4](./evidencias-testes/interface-337-mobile-2026-12-08/VIDEOS-FINAIS/CT-34/CT34-div337-02-complemento-m305m-2026-12-09.mp4) · 70.2 s · 5674841 bytes. |

Nos vídeos de acesso, quadros amostrados mostram validação local por volta de 4–8 s no SM-M305M e 8–12 s no SM-S721B; teclado por volta de 8–16 s e 12–16 s, respectivamente. Nos vídeos de formulário, os quadros entre 4–12 s mostram o nome fictício e o teclado; o retorno aparece na amostra em torno de 12–16 s. Os MP4 anteriores e novos foram decodificados e quadros amostrados foram inspecionados; a reprodução integral não foi revisada. O complemento de 09/12/2026 também foi inspecionado por quadros, sem revisão integral; o FFmpeg informou timestamps não monotônicos. O primeiro ensaio estático não informou duração e não comprova cenário. Alguns screenrecords terminaram antes do limite programado; os resultados descrevem somente o trecho efetivamente observado.

## CT-35 — Desempenho exploratório de consultas (RNF-07, issue #338)

| Campo | Registro |
| --- | --- |
| Requisito e rastreabilidade | RNF-07; CT-35 do [plano de testes](./08-Plano%20de%20Testes%20de%20Software.md); [issue #338](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/338). O plano não divide o caso em subcenários; CT35-01 a CT35-04 são identificadores locais desta execução. |
| Objetivo | Observar funcionamento, interrupções e tempos percebidos em pesquisa, filtros, detalhes e mapa, sem estabelecer limite de desempenho que não consta no requisito. |
| Data e versão | 09/12/2026, aproximadamente 19h02–19h15 no fuso America/Sao_Paulo; branch `task-TEST-RNF07-desempenho-consultas`, commit `4f9b84da54751dc00aab8d7123362f023b6b8a92`. |
| Ambiente | Dois telefones físicos em Wi-Fi, Expo Go 57.0.9 e backend Docker local; `/health` informou API, PostgreSQL e Supabase Auth conectados. A comunicação foi conferida antes das gravações. SM-M305M, Android 10, 1080×2340, 420 dpi, fonte 1,1; SM-S908E, Android 16, 1080×2316, 450 dpi, fonte 1,0. O SM-S721B citado na preparação não estava conectado; foi usado o SM-S908E disponível. |
| Conta e massa | Conta fictícia C, autenticada antes de gravar; busca `TESTE CT32 336 RETESTE`; publicação `TESTE CT32 336 RETESTE 20261208 224501`. A listagem sem filtro exibia 20 itens: é uma contagem da tela, não do banco. A busca apresentou um resultado. Foi aplicado o filtro **Pedidos**; no mapa, a região apresentada foi Belo Horizonte. Nenhuma publicação foi alterada. |
| Procedimento e marcos | Três repetições por operação e aparelho, primeiro ciclo separado dos seguintes no CSV. Marcos pretendidos: ação que dispara a pesquisa até resultado; aplicação do filtro até lista atualizada; toque no cartão até informações principais; toque na aba até mapa e pontos visíveis. Para pesquisa, só foi possível estimar entre os quadros amostrados do termo completo e do resultado; para as demais ações, o instante de toque não foi identificável com confiança. |
| Esperado | Os controles respondem, a pesquisa e o filtro atualizam a lista, os detalhes abrem e permitem retornar, e o mapa abre com elementos disponíveis para consulta quando possível. Avaliação temporal exploratória, sem SLA inventado. |
| CT35-01 — Pesquisa | As três pesquisas em cada aparelho apresentaram o resultado fictício e permitiram continuar a navegação. Os intervalos aproximados são apresentados abaixo; não representam o tempo exato desde a última tecla. |
| CT35-02 — Filtros | Em cada aparelho, o filtro **Pedidos** atualizou a listagem, com limpeza e nova aplicação em três ciclos. O instante exato de aplicação não ficou demonstrado; não há duração medida. |
| CT35-03 — Detalhes | Em cada aparelho, os detalhes da publicação fictícia apareceram e houve retorno à listagem em três ciclos. O instante exato do toque não ficou demonstrado; não há duração medida. |
| CT35-04 — Mapa | Em cada aparelho, mapa-base e pontos apareceram em três aberturas, com retorno à lista. O dado fictício não tinha localização e não se selecionou um marcador de terceiros sem identificar sua origem; naquela execução a consulta de marcador ficou pendente; foi realizada no complemento de 10/12. A retenção do mapa entre aberturas não foi controlada e a disponibilidade integral para interação não foi cronometrada. O instante exato do toque não ficou demonstrado; não há duração medida, inclusive para distinguir mapa-base de marcadores. |
| Situação e limites | Operações observadas; CT35-04 teve o marcador fictício aberto no complemento de 10/12; seu tempo não foi medido. As estimativas históricas por vídeo são grosseiras; o complemento posterior registra limites superiores instrumentados, sem tempo puro do aplicativo. Não há aprovação de desempenho nem comparação controlada entre aparelhos. Não se comprovou cache frio e as repetições posteriores podem reutilizar estado. Não foram provocadas falhas nem sua recuperação. |
| Evidências e limitações | [Matriz](./evidencias-testes/desempenho-338-android-2026-12-09/matriz-ct35.json), [medições individuais](./evidencias-testes/desempenho-338-android-2026-12-09/medicoes-ct35.csv) e [manifesto](./evidencias-testes/desempenho-338-android-2026-12-09/manifesto-evidencias.json). Reprodução visual integral dos 16 MP4 permanece pendente: foram revisados quadros amostrados e verificados decodificação e timestamps. |

### Medições históricas por quadros amostrados

Na pesquisa, os números são diferenças entre o primeiro quadro amostrado por segundo que mostra o termo completo e o primeiro que mostra o resultado filtrado. A resolução é de 1 s e a diferença tem incerteza de aproximadamente até 1 s pela amostragem; a ação exata e a latência de rede não foram medidas. Os números são aproximações, não milissegundos nem um cronômetro preciso do gatilho. Os intervalos largos dos outros cenários no CSV localizam as repetições e não são medições. O tamanho da amostra é apenas exploratório. Primeira e seguintes não devem ser chamadas de cache frio/quente sem comprovação.

| Cenário | Aparelho | Primeira; segunda; terceira | Mínimo / mediana / máximo | Amostra de tempos |
| --- | --- | --- | --- | --- |
| Pesquisa | SM-M305M | ≈1 s (4–5); ≈2 s (17–19); ≈1 s (31–32) | ≈1 / 1 / 2 s | 3 estimativas |
| Pesquisa | SM-S908E | ≈2 s (3–5); ≈1 s (15–16); ≈1 s (26–27) | ≈1 / 1 / 2 s | 3 estimativas |
| Filtros | Ambos | 3 operações observadas por aparelho; início não identificável | Não determinado | 0 tempos por aparelho |
| Detalhes | Ambos | 3 operações observadas por aparelho; início não identificável | Não determinado | 0 tempos por aparelho |
| Mapa | Ambos | 3 operações observadas por aparelho; início não identificável | Não determinado | 0 tempos por aparelho |

Os intervalos entre parênteses são segundos do respectivo MP4. O diagnóstico anterior de pesquisa no SM-M305M foi excluído: a limpeza por `keycombination` não funcionou no Android 10, comprometendo a comparação da sequência. Um diagnóstico posterior de marcador de toque não demonstrou navegação e também foi excluído. Eles permanecem disponíveis como evidências complementares; uma execução não foi excluída por ser lenta.

### Evidências em vídeo — CT-35

Clique na miniatura ou em **Assistir / baixar MP4**. As durações abaixo são as do contêiner; os intervalos dos ciclos estão no CSV. Não se comprovou reprodução integral apenas por decodificar ou examinar quadros.

| Prévia clicável | Cenário e dispositivo | Evidência |
| --- | --- | --- |
| [![Prévia Pesquisa SM-M305M](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-01-pesquisa-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-01-pesquisa-m305m.mp4) | Pesquisa — SM-M305M; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-01-pesquisa-m305m.mp4) · 65.284 s · 1,423,829 bytes · 1080x2340 |
| [![Prévia Pesquisa SM-S908E](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-01-pesquisa-s908e.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-01-pesquisa-s908e.mp4) | Pesquisa — SM-S908E; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-01-pesquisa-s908e.mp4) · 65.281 s · 4,003,207 bytes · 1080x2316 |
| [![Prévia Filtro Pedidos SM-M305M](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-02-filtros-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-02-filtros-m305m.mp4) | Filtro Pedidos — SM-M305M; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-02-filtros-m305m.mp4) · 66.931 s · 8,290,393 bytes · 1080x2340 |
| [![Prévia Filtro Pedidos SM-S908E](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-02-filtros-s908e.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-02-filtros-s908e.mp4) | Filtro Pedidos — SM-S908E; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-02-filtros-s908e.mp4) · 61.176 s · 18,100,843 bytes · 1080x2316 |
| [![Prévia Detalhes e retorno SM-M305M](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-03-detalhes-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-03-detalhes-m305m.mp4) | Detalhes e retorno — SM-M305M; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-03-detalhes-m305m.mp4) · 30.982 s · 5,081,506 bytes · 1080x2340 |
| [![Prévia Detalhes e retorno SM-S908E](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-03-detalhes-s908e.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-03-detalhes-s908e.mp4) | Detalhes e retorno — SM-S908E; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-03-detalhes-s908e.mp4) · 33.888 s · 16,132,219 bytes · 1080x2316 |
| [![Prévia Mapa e retorno SM-M305M](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-04-mapa-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-04-mapa-m305m.mp4) | Mapa e retorno — SM-M305M; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-04-mapa-m305m.mp4) · 34.327 s · 2,508,340 bytes · 1080x2340 |
| [![Prévia Mapa e retorno SM-S908E](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-04-mapa-s908e.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-04-mapa-s908e.mp4) | Mapa e retorno — SM-S908E; três ciclos | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-04-mapa-s908e.mp4) · 27.433 s · 10,396,787 bytes · 1080x2316 |
| [![Prévia do marcador fictício](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/CT35-04-marcador-ficticio-s908e-20261210.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-04-marcador-ficticio-s908e-20261210.mp4) | CT35-04, SM-S908E: busca do título único, um ponto e cartão com a publicação correspondente. | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/CT35-04-marcador-ficticio-s908e-20261210.mp4) · 60,428 s · 13 545 051 bytes · 1080×2316. |

**Evidências complementares — sete vídeos.**

| Prévia clicável | Diagnóstico | Evidência |
| --- | --- | --- |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/diagnostico-marcador-toque-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/diagnostico-marcador-toque-m305m.mp4) | diagnostico-marcador-toque-m305m | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/diagnostico-marcador-toque-m305m.mp4) · 11.989 s · 747,904 bytes · 1080x2340 |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/diagnostico-pesquisa-m305m-limpeza.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/diagnostico-pesquisa-m305m-limpeza.mp4) | diagnostico-pesquisa-m305m-limpeza | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/diagnostico-pesquisa-m305m-limpeza.mp4) · 65.289 s · 1,393,249 bytes · 1080x2340 |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/ct35-piloto-pointer-20261209-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-pointer-20261209-m305m.mp4) | ct35-piloto-pointer-20261209-m305m | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-pointer-20261209-m305m.mp4) · 4.422 s · 514,832 bytes · 1080x2340 |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/ct35-piloto-tap-20261209-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-tap-20261209-m305m.mp4) | ct35-piloto-tap-20261209-m305m | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-tap-20261209-m305m.mp4) · 7.150 s · 890,717 bytes · 1080x2340 |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/ct35-piloto-tap-20261209-s908e.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-tap-20261209-s908e.mp4) | ct35-piloto-tap-20261209-s908e | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-tap-20261209-s908e.mp4) · 2.889 s · 791,867 bytes · 1080x2316 |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/ct35-piloto-toque-20261209-m305m.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-toque-20261209-m305m.mp4) | ct35-piloto-toque-20261209-m305m | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-toque-20261209-m305m.mp4) · 5.712 s · 501,744 bytes · 1080x2340 |
| [![Prévia do diagnóstico](./evidencias-testes/desempenho-338-android-2026-12-09/miniaturas/ct35-piloto-toque-20261209-s908e.png)](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-toque-20261209-s908e.mp4) | ct35-piloto-toque-20261209-s908e | [Assistir / baixar MP4](./evidencias-testes/desempenho-338-android-2026-12-09/VIDEOS-FINAIS/CT-35/ct35-piloto-toque-20261209-s908e.mp4) · 3.630 s · 3,643,167 bytes · 1080x2316 |

Os hashes SHA-256, a resolução, os bytes e os segundos das miniaturas constam do manifesto. Na rodada inicial, dez arquivos foram decodificados sem erro e apresentaram PTS/DTS crescentes; isso não demonstra ausência de saltos ou congelamentos perceptíveis. A revisão integral continua pendente para os 16 vídeos. Os indicadores de toque temporariamente ativados durante a captura foram restaurados à configuração anterior.

### Complemento de 09/12/2026 — validação do método e investigação do marcador

Os seriais efetivamente conectados foram `3200758a4dba56cb` (SM-M305M) e `192.168.0.6:46783` (SM-S908E); havia também uma segunda identificação ADB do mesmo SM-S908E. No início, `show_touches` era `null` no M305M e `0` no S908E; ambos foram temporariamente ativados e restaurados aos valores originais. No M305M foi também testado `pointer_location`, originalmente `null` e restaurado para `null`. Os testes de toques por ADB mostraram efeito visual dos controles, mas não comprovaram um indicador de toque que situe o instante real de acionamento. No piloto com `pointer_location` há, por exemplo, um intervalo sem novos quadros entre 1,7 e 3,135 s; não foi estabelecida correlação temporal suficiente para medir o acionamento com segurança. Os efeitos visuais e timestamps não provam que os quadros ausentes correspondam ao instante do toque. Naquele momento os pilotos foram classificados como complementares e as repetições não foram executadas; os limites instrumentados posteriores estão no complemento seguinte.

A implementação da pesquisa em `src/mobile/mobile/src/app/principal/explorar.tsx` aplica debounce de **350 ms** após alterar o texto. Essa informação vem do código, não de uma medição de tráfego. As estimativas anteriores de 1 s permanecem complementares como aproximações entre quadros, não como duração exata desde o acionamento.

Na investigação do mapa, a listagem mostrava a publicação fictícia `TESTE TU08 Lapis de cor` com local em Copacabana; a busca do mapa por `TESTE TU08` mostrou **zero pontos**, e a busca mais ampla `TESTE` também mostrou **zero pontos**. A busca geral anterior, sem esses termos, mostrava 14 pontos; sua identidade não foi presumida. O código de mapa usa oportunidades com latitude e longitude finitas e o backend condiciona a disponibilização das coordenadas à preferência e aos dados de localização. Não foi determinada a causa específica da ausência nessa massa, nem se existe outra massa fictícia geolocalizada. Naquela etapa a consulta de marcador identificável estava bloqueada; o complemento de 10/12 registra uma massa adequada e sua abertura. [Busca TU08](./evidencias-testes/desempenho-338-android-2026-12-09/screenshots/ct35-mapa-busca-tu08-20261209.png) · [Busca TESTE](./evidencias-testes/desempenho-338-android-2026-12-09/screenshots/ct35-mapa-busca-teste-20261209.png).

Os cinco vídeos dos pilotos estão na tabela de evidências complementares acima; não servem como medições finais.

### Complemento de 09 e 10/12/2026 — limites observados por instrumentação

Após uma prova que registrou carregamento e resultado por capturas sucessivas, foram usadas 24 repetições funcionais: três por operação e aparelho. O computador registrou `time.monotonic_ns()` antes do envio do comando ADB, no retorno dele e no início e fim de cada captura. A oitava captura de cada repetição foi conferida visualmente e continha o resultado esperado; ela não é necessariamente a primeira captura com o resultado. O valor é **limite superior observado pelo instrumento**, calculado entre antes de enviar o comando e o fim da oitava captura e arredondado para cima a 0,1 s. Inclui comunicação ADB, execução, eventuais esperas e a própria captura; para pesquisa inclui também a digitação e pode incluir o debounce de 350 ms. Não é o tempo puro do aplicativo nem a duração do comando ADB. Não se sincronizaram os relógios do vídeo e do computador. Os registros preservam horários e capturas, mas não armazenam o comando ADB completo nem a coordenada enviada; as imagens mostram os estados anterior e posterior, sem demonstrar o instante físico do toque.

| Operação | Aparelho | Limites individuais (s) | Mínimo / mediana / máximo dos limites (s) | n |
| --- | --- | --- | --- | --- |
| Pesquisa | SM-M305M | ≤8,3; ≤8,2; ≤8,1 | 8,1 / 8,2 / 8,3 | 3 |
| Pesquisa | SM-S908E | ≤4,4; ≤4,4; ≤4,4 | 4,4 / 4,4 / 4,4 | 3 |
| Filtro | SM-M305M | ≤7,1; ≤7,3; ≤9,3 | 7,1 / 7,3 / 9,3 | 3 |
| Filtro | SM-S908E | ≤5,1; ≤5,0; ≤5,0 | 5,0 / 5,0 / 5,1 | 3 |
| Detalhes | SM-M305M | ≤7,2; ≤7,0; ≤7,1 | 7,0 / 7,1 / 7,2 | 3 |
| Detalhes | SM-S908E | ≤4,9; ≤4,9; ≤4,9 | 4,9 / 4,9 / 4,9 | 3 |
| Mapa visual | SM-M305M | ≤10,4; ≤10,8; ≤10,5 | 10,4 / 10,5 / 10,8 | 3 |
| Mapa visual | SM-S908E | ≤8,2; ≤8,3; ≤8,1 | 8,1 / 8,2 / 8,3 | 3 |

Os números resumem **limites de observação**, não mínimo, mediana e máximo dos tempos reais de resposta. O mapa-base e pontos estavam visíveis; as capturas não estabelecem o tempo até interação nem marcos separados de carregamento. A pesquisa usou `TESTE CT32 336 RETESTE`, com Pedidos selecionado e teclado aberto; os detalhes usaram a publicação CT32 identificada; o filtro mudou de Ofertas para Pedidos; o mapa foi aberto a partir de Explorar com Pedidos selecionado. O cache não foi controlado. A terceira repetição do filtro no SM-M305M ocorreu em 10/12, depois de reinício do Expo e do backend, em ambiente diferente das duas de 09/12; os números não constituem comparação controlada.

As tentativas de filtro de 09/12 com Pedidos já selecionado não foram usadas como medições de troca. As capturas e timestamps brutos estão nos arquivos [intervalos de detalhes, filtros e mapa](./evidencias-testes/desempenho-338-android-2026-12-09/instrumentacao-intervalos-20261209.json), [pesquisa](./evidencias-testes/desempenho-338-android-2026-12-09/instrumentacao-pesquisa-20261209.json), [reteste de filtros de 09/12](./evidencias-testes/desempenho-338-android-2026-12-09/instrumentacao-filtro-reteste-20261209.json) e [complemento de filtro de 10/12](./evidencias-testes/desempenho-338-android-2026-12-09/instrumentacao-filtro-complemento-20261210.json); cada registro aponta para a imagem inicial e as oito capturas. O CSV relaciona os limites e as capturas validadas. As estimativas anteriores dos vídeos permanecem históricas e separadas desses limites.

O aviso **Cannot connect to Expo CLI** apareceu durante o complemento de 10/12; é aviso da ferramenta Expo, distinto de mensagem do aplicativo. O usuário informou que reiniciou o Expo. Sem limite definido no RNF-07, não se declara aprovação de desempenho.

### Complemento do marcador fictício — 10/12/2026

A consulta ao banco, em transação somente leitura restrita às três contas fictícias, encontrou três endereços com coordenadas e nenhuma conta com a preferência de aparecer no mapa ativa. A consulta anterior de publicações dessas contas não encontrou endereço com coordenadas associado às publicações observadas; não era evidência de ausência global de massa. No backend em execução, `GEOCODIFICACAO_URL` e `GEOAPIFY_API_KEY` estavam ausentes; não se expuseram valores ou coordenadas. O mapa solicita até 50 resultados por página, aplica pesquisa, categoria e demais filtros, exibe somente oportunidades elegíveis e com coordenadas públicas e enquadra os pontos retornados. A pesquisa usa debounce de 350 ms. Essas são informações da implementação, não uma causa atribuída à busca anterior.

Pelo aplicativo e pela conta fictícia C, foi criado o pedido **TESTE CT35 338 MAPA 20261210**, categoria Alimentos, um item de teste, urgência baixa e endereço fictício existente em Estoril, Belo Horizonte. A opção **Aparecer no mapa** foi ativada temporariamente para permitir a visualização. O aplicativo confirmou a publicação ativa. No SM-S908E, com busca pelo título completo e sem filtro de categoria ou raio aplicado, apareceu **um ponto**; ao tocar nele, o cartão mostrou o mesmo título, local e situação ativa. [Confirmação da publicação](./evidencias-testes/desempenho-338-android-2026-12-09/screenshots/mapa-massa-envio-final.png) · [busca e ponto](./evidencias-testes/desempenho-338-android-2026-12-09/screenshots/mapa-massa-busca-unica.png) · [cartão do ponto](./evidencias-testes/desempenho-338-android-2026-12-09/screenshots/mapa-massa-marcador-aberto.png).

A preferência original de visibilidade foi restaurada para desligada e uma consulta agregada somente leitura confirmou zero contas com ela ativada. Portanto, a publicação fictícia permanece criada, mas não deve ser esperada no mapa enquanto essa preferência permanecer desligada. O tempo de desligamento da tela do SM-M305M também voltou ao original de 30 000 ms. A abertura do marcador foi observada uma vez, sem medição temporal e sem três repetições de marcador; não há conclusão de desempenho para essa ação.

A gravação principal do marcador está na tabela de nove vídeos acima.

A captura `ct35-investigacao-mapa-tu08-m305m.png` é um diagnóstico da tela de perfil e não comprova o mapa. A gravação nova foi decodificada sem erros e teve quadros amostrados conferidos; a reprodução integral dela e dos 15 MP4 anteriores ainda depende de revisão manual.

### Inventário e revisão da entrega

O [inventário classificado](./evidencias-testes/desempenho-338-android-2026-12-09/inventario-arquivos.txt) relaciona os **477 arquivos**, grupos de SHA-256 idênticos e categorias; a pasta soma **230 499 779 bytes**. Há 16 vídeos (87 965 655 bytes), 16 miniaturas (1 004 177 bytes), 317 capturas instrumentadas e mosaicos (104 743 356 bytes), 38 capturas das provas (6 650 259 bytes), 80 outras capturas e diagnósticos (29 816 528 bytes), seis registros de instrumentação (84 427 bytes) e quatro arquivos de matriz, CSV, manifesto e inventário (235 377 bytes). Não há arquivo `.log` separado; os registros de horários estão nos JSON.

Foram identificados 41 grupos de imagens com conteúdo idêntico: 298 PNG, dos quais 257 são cópias adicionais. Algumas capturas iguais representam instantes diferentes e mantêm sua rastreabilidade. Folhas, mosaicos, amostras e pilotos são derivados ou diagnósticos potencialmente temporários, mas foram preservados. O maior arquivo é o vídeo de filtros do SM-S908E, com **18 100 843 bytes**; nenhum arquivo da pasta atinge 100 MiB. O Git não indica filtro LFS para esse vídeo; limites específicos do servidor e do repositório não foram testados por push.

A busca por padrões comuns de credenciais, tokens e chaves nos arquivos textuais da entrega e neste registro não encontrou correspondências. Essa busca não comprova ausência de segredos em imagens ou vídeos; a revisão visual integral dos 16 MP4 permanece pendente. A captura `ct35-investigacao-mapa-tu08-m305m.png` mostra o perfil da conta fictícia e não é evidência do mapa.
### CT-36 — Organização dos módulos

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-13; [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| Esperado | Aplicativo e backend separados em módulos com responsabilidades identificáveis, facilitando testes e manutenção. |
| Obtido | O mobile separa rotas, módulos de autenticação, perfil e tela principal; o backend Go separa autenticação, configuração, API HTTP, perfil, usuários e validação. `go test ./...` e `tsc --noEmit` concluíram sem erros. O comando de lint do mobile não pôde ser executado porque a configuração e as dependências de ESLint ainda não estão presentes. |
| Situação | **Aprovado** para organização e separação de responsabilidades. A configuração do lint fica pendente para melhorar a verificação automática. |
| Evidência | Revisão do código na `release` e execução dos comandos técnicos; não se aplica vídeo de interface. |

### CT-37 — APIs externas

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-14; [#336](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/336). |
| Data, branch e commit | 08/12/2026; `task-TEST-RNF05-12-14-conectividade-apis`; `4f9b84da54751dc00aab8d7123362f023b6b8a92`. |
| Ambiente e dispositivo | Mesmo aparelho e conta do CT-32, formulário novo de endereço, sem salvar. |
| Serviço avaliado | Consulta de CEP do mobile: ViaCEP `viacep.com.br/ws/`, com fallback BrasilAPI `brasilapi.com.br/api/cep/v1/`, timeout de 6 s por provedor. O app não indica qual respondeu. |
| Dados fictícios | CEP 01001-000 e 30140-071; nenhum endereço salvo. |
| Condição e método | Falha geral de rede do aparelho; Wi-Fi e dados móveis restaurados. Não houve isolamento por provedor. |
| Esperado | Preencher resultado válido; informar falha e permitir preenchimento manual; recuperar após reconexão. |
| Observado por cenário | CT37-01 retornou Praça da Sé, São Paulo. CT37-02 informou impossibilidade de consulta e preenchimento manual, com campos vazios. CT37-03 retornou Rua dos Aimorés, Belo Horizonte após reeditar CEP. |
| Situação | Aprovados com limitações para a funcionalidade de CEP; provedor individual não identificado. |
| Recuperação e persistência | Consulta recuperada sem reiniciar; endereço não salvo. |
| Limitações | Sem prova de qual provedor respondeu; teste não cobre falha isolada nem demonstra fallback. OpenStreetMap, Supabase Auth e Geoapify não foram exercitados como integrações externas nesta rodada. |
| Evidências | [Matriz](./evidencias-testes/conectividade-336-android-2026-12-08/matriz-ct32-ct37.json) e [manifesto](./evidencias-testes/conectividade-336-android-2026-12-08/manifesto-evidencias.json). |

#### Evidências em vídeo — CT-37

| Prévia clicável | Cenário e operação demonstrada | Resultado e arquivo |
| --- | --- | --- |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT37-01-cep-valido.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-37/CT37-01-cep-valido.mp4) | **CT37-01** — consulta de CEP válido | Praça da Sé, São Paulo preenchida.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-37/CT37-01-cep-valido.mp4) · 20.4 s · 764826 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT37-02-cep-indisponivel.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-37/CT37-02-cep-indisponivel.mp4) | **CT37-02** — consulta de CEP sem rede | Falha informada e preenchimento manual oferecido.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-37/CT37-02-cep-indisponivel.mp4) · 40.3 s · 835558 bytes |
| [![Prévia](./evidencias-testes/conectividade-336-android-2026-12-08/miniaturas/CT37-03-cep-recuperacao.png)](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-37/CT37-03-cep-recuperacao.mp4) | **CT37-03** — repetir consulta após reconexão | Rua dos Aimorés, Belo Horizonte preenchida.<br>[Assistir / baixar MP4](./evidencias-testes/conectividade-336-android-2026-12-08/VIDEOS-FINAIS/CT-37/CT37-03-cep-recuperacao.mp4) · 22.2 s · 824999 bytes |

## Casos não cobertos

Os itens abaixo identificam casos sem execução registrada e verificações complementares ou dependentes de ambiente ou integração adicionais.

| Caso | Situação e motivo | Issue |
| --- | --- | --- |
| CT-19 | APROVADO com ressalva: troca e reabertura do histórico verificadas; a primeira mensagem teve texto adicional por erro de entrada. [Detalhes e evidências](./evidencias-testes/task-165/README.md). | [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| CT-20 | APROVADO na execução funcional observada: conversas distintas verificadas na interface e acesso cruzado negado pela API. Não há gravação identificada do aparelho A durante o CT-20. [Detalhes](./evidencias-testes/task-165/README.md). | [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| CT-23 | Não executado: execução pendente. | [#168](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/168) |
| CT-28 | APROVADO funcionalmente: autorização e controles pela API e interface verificados; evidências e limitações registradas. [Detalhes](./evidencias-testes/task-333/README.md). | [#333](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/333) |
| CT-30 / CT-31 | Executados pela interface; pendem verificações complementares: auditoria independente completa dos registros da tentativa excedente e consulta direta ao banco. Rejeição, saldo e estados foram observados pela interface. | [#335](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/335) |
| CT-32 | Reteste executado para uma nova massa: uma ocorrência após recuperação e reabertura; a execução anterior segue parcial e não há conclusão sobre duplicidade global; ver #336. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-33 | Parcial: telas públicas e amostra autenticada em dois Android físicos; iOS e conversa fictícia pendentes; ver #337. Registros históricos anteriores permanecem válidos para suas versões. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-34 | Parcial: abas e amostra autenticada nos dois Android; conversa fictícia, comparação completa e revisão integral dos vídeos pendentes; ver #337. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-35 | Execução exploratória parcial: limites superiores instrumentados de pesquisa, filtro, detalhes e mapa visual; marcador fictício aberto uma vez, sem cronometragem. Tempo até interação e medição do marcador permanecem pendentes. | [#338](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/338) |
| CT-37 | Parcial: consulta de CEP exercitada com falha geral; provedor individual e demais integrações não cobertos; ver #336. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |

## Autenticação integrada (#82)

Testes do fluxo entre aplicativo, Supabase Auth e API Go, executados em novembro de 2026. A coluna "Como foi verificado" indica o meio de cada cenário.

| Cenário | Como foi verificado | Resultado |
| --- | --- | --- |
| Login com conta confirmada | Emulador Android (Medium Phone API 37.0) | Aprovado |
| Sessão mantida ao reabrir o aplicativo | Emulador Android: login, fechamento do app pelos apps recentes e reabertura pelo Expo Go, com conta que tem perfil. Logs do backend registraram `GET /usuarios/me` com 200 após a reabertura | Aprovado |
| Logout | Relato do testador no emulador Android | Aprovado: volta para as boas-vindas |
| Conta não confirmada | Emulador Android | Aprovado: segue para a tela de código |
| Código de confirmação incorreto | API do Supabase | Aprovado: retorna erro de código inválido |
| Área protegida sem login | Navegador (web) | Aprovado: redireciona para o login |
| API sem token ou com token inválido | API Go (`GET`, `PATCH` e `POST` do perfil) | Aprovado: retorna 401 |
| Conta excluída | Relato do testador no emulador Android | Aprovado: acesso bloqueado |
| Logs sem tokens ou senhas | Logs do backend (os logs do aplicativo não foram analisados) | Aprovado para o backend |
| Token expirado | Não executado | Pendente |

Observações:
- A sessão só foi mantida ao reabrir o aplicativo depois de recarregá-lo. A causa do comportamento anterior não foi identificada.
- Os registros de logout e de conta excluída vieram do relato do testador, sem captura de tela anexada.
- O cadastro com CPF já usado por outra conta criava a conta de autenticação antes da checagem do CPF. Esse caso foi corrigido: o documento passou a ser consultado antes da criação da conta (ver “Validação da correção #249”).

## Avaliação

**Atualização da issue #338 — 09 e 10/12/2026.** O CT-35 teve execução exploratória em dois aparelhos Android, com pesquisa, filtros, detalhes e mapa observados. Foram registrados 24 limites superiores instrumentados. O marcador fictício foi aberto uma vez no SM-S908E, sem cronometragem. As limitações metodológicas permanecem conforme o registro. Não há aprovação temporal de desempenho.

**Atualização da issue #335 — 08/12/2026.** CT-30 foi verificado com os limites de interface descritos acima; CT31-01 a CT31-04 foram aprovados. CT31-05 foi aprovado pela consulta da Conta B após reinício: 3 disponíveis, além dos estados das duas doações observados no histórico da proprietária. A ausência de registro adicional da tentativa excedente não foi comprovada por auditoria independente completa.

Na #337, CT-33 e CT-34 foram ampliados para uma amostra autenticada em dois Android físicos após o health do backend voltar a OK; iOS e conversa com participantes confirmadamente fictícios permanecem pendentes. A causa da indisponibilidade anterior não foi determinada.

Na execução da #336, a consulta do CT-32 e o fluxo de CEP do CT-37 recuperaram após falha geral de rede. O envio do CT-32 ficou parcialmente verificado: a publicação apareceu após a ação de recuperação e reabertura; o reuso do identificador é indicado pelo código, sem captura de tráfego, mas o estado anterior ao reenvio e a ausência global de duplicidade não foram comprovados nessa primeira massa. No reteste com outra massa, a consulta independente retornou zero antes da recuperação e um registro depois e após reabrir o aplicativo. No CT-37, o provedor de CEP que respondeu não foi identificado e as demais integrações não foram cobertas nesta rodada.

Foram concluídos como aprovados os casos CT-01 a CT-04 (o CT-03 após a correção), CT-08 a CT-12, CT-14, CT-15, CT-17, CT-18, CT-21, CT-24, CT-25, CT-26, CT-27, CT-29 e CT-36. O CT-22 permanece parcial: quatro cenários observados foram aprovados no complemento iOS, preservando os resultados históricos. O CT-05 permanece parcial na cobertura consolidada, preservando os resultados anteriores. O CT-16 ficou bloqueado na comparação com distâncias conhecidas, e o CT-13 aguarda o preenchimento do registro. O CT-21 foi executado na versão web, com duas mudanças de situação feitas pela API. Os demais casos aguardam execução ou o ambiente necessário.

**Atualização da issue #156 — 06/12/2026.** Os fluxos funcionais dos CT-06 e CT-07 foram concluídos conforme o registro de gerenciamento de conta acima, mantendo o bloqueio recuperado e a limitação de histórico sem dados. Esta atualização complementa a avaliação anterior e não altera os resultados dos demais casos.

## Validação da correção #249 — 22/11/2026

Verificação da correção do cadastro, já integrada ao aplicativo. A validação preliminar é uma consulta da API Go antes do `signUp`, sem hook ou migration nova. Os resultados abaixo complementam os registros antigos de cadastro e descarte; não representam uma nova homologação de todas as telas.

| Cenário | Meio de verificação | Resultado |
| --- | --- | --- |
| CPF e CNPJ já utilizados, com outro e-mail | Simulador iPhone 16e/iOS 26.3, app do checkout original e backend Docker; consulta de leitura ao Supabase após os testes | Rejeição no formulário antes da confirmação; zero identidades Auth para os dois e-mails fictícios usados. |
| CPF e CNPJ disponíveis | Teste integrado com PostgreSQL/PostGIS 17, Supabase Auth v2.197.0 e Mailpit v1.27.4 descartáveis | A consulta retornou 204; o Auth criou uma identidade pendente; o código recebido no SMTP local confirmou o e-mail; a API gravou um perfil e o endereço. |
| Reenvio e retomada | Mesmo teste integrado, para CPF e CNPJ | A tentativa de login pendente não criou identidade nem e-mail adicional; reenvio explícito entregou o segundo código; confirmação e GET do perfil permitiram retomar com uma única identidade. |
| Duas tentativas para o mesmo documento | POSTs simultâneos com duas identidades confirmadas, para CPF e CNPJ, contra serviços reais descartáveis | Uma resposta 201 e outra 409; apenas um perfil. DELETE de identidade pendente via cliente administrativo real removeu a perdedora; a vencedora permaneceu e seu descarte retornou 409. |
| Banco indisponível | Consulta real com pool PostgreSQL encerrado | Rota retornou 503. Nos testes do serviço mobile, 503, falha de rede, timeout e resposta inesperada interromperam o fluxo sem `signUp`. |
| Formato, normalização e privacidade | Testes Go e revisão do SQL | CPF/CNPJ normalizados e dígitos verificadores validados; SQL parametrizado com EXISTS; sem retorno de titular ou documento e sem consulta direta do app às tabelas. |
| Limite de tentativas | Testes unitários com detector de corrida | Dez chamadas aceitas por IP por cinco minutos; chamadas excedentes recebem 429/Retry-After, inclusive sob 50 tentativas simultâneas. X-Forwarded-For não contorna o limite. |

### Reprodução automatizada

Com Docker, Go do projeto e Python 3 disponíveis, na pasta `src/backend`:

```bash
python3 scripts/test-cadastro-integracao.py
go test ./...
go vet ./...
```

O runner não lê `.env`, não usa o Supabase Cloud e não reutiliza containers existentes. Ele aplica as migrations no PostgreSQL descartável, executa a integração com `-race` e remove os containers e a rede que criou, inclusive em caso de falha. Portas locais necessárias: 5549, 9998, 8026 e 9094. Em hosts ARM, a imagem PostGIS é executada com emulação amd64. A porta 9094 serve somente um template estático de e-mail para o Auth local.

Na pasta `src/mobile/mobile`, `npm run test:cadastro` executa 17 testes dos serviços TypeScript com I/O simulado. TypeScript passou após regenerar as rotas pelo Expo. Lint dos dois serviços alterados passou com ESLint 9.39.1 e eslint-config-expo 57.0.2 instalados em pasta temporária; o lint de todo `src` apontou quatro erros preexistentes em `use-color-scheme.web.ts`, `ChatScreen.tsx` e `PerfilScreen.tsx`, fora do diff desta issue. A configuração de lint do repositório não foi modificada.

### Revisão final e limites

A revisão conferiu o encadeamento da consulta antes de criar conta nova, a interrupção em falhas, a preservação da retomada #229, as consultas SQL, os códigos HTTP, os dados retornados e o descarte #214. Não foram identificados bloqueadores novos na implementação revisada.

A consulta não reserva documento nem impede chamadas diretas ao Supabase Auth. A unicidade definitiva permanece no banco. O teste de concorrência inclui a chamada de descarte feita pelo cliente: não demonstra limpeza automática se o app for encerrado antes dela. A chave administrativa deve estar configurada somente no backend do ambiente de destino; essa configuração compartilhada não foi alterada nestes testes. O limitador é por processo/IP da conexão; proxy ou múltiplas réplicas exigem limite por cliente no gateway confiável. Implantar a API antes do app. Os testes completos com Auth/e-mail/perfil foram automatizados por API em ambiente descartável; no simulador, a verificação visual realizada foi a rejeição de duplicidade.
