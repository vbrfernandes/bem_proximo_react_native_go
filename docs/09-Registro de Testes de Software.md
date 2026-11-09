# Registro de Testes de Software

Pré-requisitos: [Projeto de Interface](04-Projeto%20de%20Interface.md) e [Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md). Acompanhamento: [issue #125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).

## Ambiente e evidência

Execução em 08/11/2026, no iPhone 16e simulado com iOS 26.3, Expo Go 57.0.9 e código da branch `release` no commit `7c8662027b8864396e2301c3c002130c68bcd027`. O aplicativo foi iniciado por uma cópia isolada do código, com dependências instaladas. Só foram usados dados fictícios. A primeira gravação tem 67 segundos; começa na recuperação de senha e termina no formulário de empresa. Essa primeira rodada não concluiu um cadastro.

Na primeira rodada, o backend local não estava em execução, o Docker Desktop não estava disponível e não havia Mailpit ativo. A recuperação de senha permanece sem envio de link nesta versão.

Em uma rodada complementar no mesmo dia, a API Go foi iniciada diretamente com a configuração local. `GET /health` respondeu HTTP 200 e informou API em execução, configuração carregada, PostgreSQL conectado e Supabase Auth conectado. A gravação abaixo documenta os novos casos negativos no simulador; essa disponibilidade de serviços não comprova, por si só, cadastro concluído.

Na terceira rodada, CT-01 e CT-02 foram refeitos desde a tela inicial, com caixas temporárias `testebpct01@uorak.com` e `testebpct02@uorak.com` no Invertexto. Os e-mails de confirmação chegaram, os códigos foram aceitos e as contas constam como confirmadas no Supabase. Consultas de leitura confirmaram os dados das contas e dos endereços em `public.usuario`, `public.usuario_cpf` ou `public.usuario_cnpj`, `public.instituicao` e `public.endereco`. Os vídeos registram a execução no simulador; as consultas ao banco confirmaram a persistência. A tela **Meu perfil** ainda mostra dados mock (`Ana Costa`, `ana@example.org`) e, por isso, não serviu como comprovação dos perfis salvos.

<video controls width="360" src="evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4"></video>

[Abrir a gravação completa do CT-01](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4"></video>

[Abrir a gravação completa do CT-02](evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4"></video>

[Abrir a gravação da duplicidade no CT-03](evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4"></video>

[Abrir a gravação do login válido no CT-04](evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4"></video>

[Abrir a gravação complementar](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/execucao-ios-release-2026-11-08.mp4"></video>

[Abrir a gravação da primeira execução](evidencias-testes/execucao-ios-release-2026-11-08.mp4).

## Casos aprovados

### CT-01 — Cadastrar pessoa física

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Cadastrar uma pessoa física com CPF válido, confirmar o e-mail e persistir os dados da conta e endereço. |
| Obtido | O formulário aceitou dados fictícios válidos e enviou o código para `testebpct01@uorak.com`. O código recebido no Invertexto ativou a conta; o app abriu a tela inicial com “Olá, Ana!”. No Supabase, o e-mail consta confirmado e os dados fictícios da conta, CPF e endereço constam nas tabelas correspondentes. |
| Situação | **Aprovado** para cadastro, confirmação e persistência. A tela de perfil segue mock e está fora deste resultado. |
| Evidência | [Vídeo do CT-01](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4) e consulta de leitura ao Supabase após a execução. |

### CT-02 — Cadastrar ONG com CNPJ

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Cadastrar empresa, ONG ou instituição com CNPJ válido e registrar a conta de acordo com o tipo selecionado. |
| Obtido | A opção ONG aceitou CNPJ e dados fictícios válidos; o código enviado para `testebpct02@uorak.com` ativou o e-mail. O Supabase registrou a conta confirmada, o CNPJ, a razão social, o tipo `ONG`, o responsável e o endereço. |
| Situação | **Aprovado** para cadastro, confirmação e persistência da ONG. A tela inicial manteve “Olá, Ana!” da sessão anterior após a confirmação; esse estado visual não corresponde à nova ONG e requer investigação do fluxo de sessão. |
| Evidência | [Vídeo do CT-02](evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4) e consulta de leitura ao Supabase após a execução. |

### CT-04 — Confirmar e-mail e entrar com a conta

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-02; [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| Esperado | Confirmar o e-mail cadastrado e acessar o aplicativo com credenciais corretas. |
| Obtido | O e-mail `testebpct01@uorak.com` foi confirmado durante o CT-01. Em uma nova abertura do projeto no Expo Go, o formulário de login recebeu esse endereço e a senha definida no cadastro; **Entrar** abriu a tela inicial com “Olá, Ana!”. O serviço de login da `release` usa `signInWithPassword` e consulta o perfil após autenticar. |
| Situação | **Aprovado** para confirmação e login com a conta válida. |
| Evidência | [Vídeo do cadastro e confirmação](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4) e [vídeo do login](evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4). |

## Caso executado com falha

### CT-03 — Validações de cadastro

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Impedir cadastros inválidos e orientar a correção. |
| Obtido | Os formulários CPF e CNPJ rejeitaram campos vazios, documentos inválidos e telefone curto com mensagens específicas. Para testar duplicidade, foi usado `testebpct03@uorak.com` com o CPF já registrado no CT-01. Após receber e confirmar o código, o app mostrou “E-mail confirmado, mas não foi possível concluir o cadastro. CPF ou CNPJ já cadastrado.” Uma consulta ao Supabase encontrou o usuário confirmado em `auth.users`, mas sem registro correspondente em `public.usuario`. |
| Situação | **Executado, reprovado**. O perfil duplicado foi impedido e a mensagem orientou o usuário, mas a tentativa deixou uma identidade de autenticação confirmada sem perfil. |
| Evidência | [Vídeo inicial](evidencias-testes/execucao-ios-release-2026-11-08.mp4), [vídeo de validações](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4), [vídeo da duplicidade](evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4) e consulta de leitura ao Supabase. |

## Casos testados parcialmente

### CT-05 — Login e recuperação

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-02; [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| Esperado | Informar falha de autenticação e permitir iniciar recuperação. |
| Obtido | Login vazio mostrou “Informe um e-mail válido” e “Informe sua senha”. **Esqueci minha senha** abriu a recuperação. E-mail vazio ou malformado mostrou erro específico. Um endereço fictício com formato válido exibiu “O e-mail foi validado, mas o envio do link ainda não está disponível.” Na rodada complementar, um e-mail inexistente e uma senha fictícia resultaram em “E-mail ou senha incorretos.” |
| Situação | **Parcial**. A resposta de credenciais inválidas foi verificada, mas ainda não com uma conta existente e senha incorreta; o envio do link continua em implementação. |
| Evidência | [Vídeo inicial](evidencias-testes/execucao-ios-release-2026-11-08.mp4) e [vídeo complementar](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4). |

### CT-26 — Campos obrigatórios e formatos

| Campo | Registro |
| --- | --- |
| Requisito | RNF-05 |
| Esperado | Erros claros para campos ausentes ou inválidos. |
| Obtido | Login, recuperação e cadastro CPF/CNPJ mostraram mensagens locais para envio vazio; a recuperação distinguiu e-mail malformado de e-mail com formato válido. Na rodada complementar, CPF/CNPJ inválidos, telefone curto, CEP de cinco dígitos no endereço e confirmação de senha divergente foram rejeitados com mensagens específicas. |
| Situação | **Parcial**. Esses resultados cobrem os formulários públicos disponíveis; outros formulários do plano ainda não existem. |
| Evidência | [Vídeo inicial](evidencias-testes/execucao-ios-release-2026-11-08.mp4) e [vídeo complementar](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4). |

### CT-34 — Navegação e clareza

| Campo | Registro |
| --- | --- |
| Requisitos | RNF-02, RNF-03 e RNF-04 |
| Esperado | Navegação compreensível, textos legíveis e campos identificados. |
| Obtido | Foi possível ir do login à recuperação, voltar, escolher pessoa física ou empresa e encontrar o envio dos formulários. Campos e erros estavam identificados no iPhone 16e. |
| Situação | **Parcial**. Observação restrita ao fluxo público e a um tamanho de tela. |
| Evidência | [Vídeo](evidencias-testes/execucao-ios-release-2026-11-08.mp4). |

## Demais cenários do plano

“Bloqueado” significa que a tarefa ou integração necessária ainda está em implementação na `release`. Uma tela navegável ou dado demonstrativo não foi contado como teste funcional aprovado.

| Caso | Situação e motivo | Issue |
| --- | --- | --- |
| CT-06–07 | Bloqueados: edição, senha e exclusão exigem autenticação e integração do perfil. | [#156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156) |
| CT-08 | Bloqueado: publicação de necessidade em implementação. | [#157](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/157) |
| CT-09 | Bloqueado: publicação de oferta em implementação. | [#158](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/158) |
| CT-10 | Bloqueado: campanha em implementação. | [#159](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/159) |
| CT-11–12 | Bloqueados: edição e cancelamento de publicações em implementação. | [#160](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/160) |
| CT-13 | Bloqueado: detalhes de publicações em implementação. | [#161](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/161) |
| CT-14 | Bloqueado: listagens reais em implementação; tela inicial usa dados demonstrativos. | [#162](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/162) |
| CT-15–16 | Bloqueados: pesquisa, filtros e ordenação reais em implementação. | [#163](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/163) |
| CT-17–18 | Bloqueados: mapa e permissão funcional em implementação. | [#164](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/164) |
| CT-19–20 | Bloqueados: conversas e mensagens em implementação. | [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| CT-21 | Bloqueado: confirmação de doação em implementação. | [#166](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/166) |
| CT-22 | Bloqueado: situações de doação em implementação. | [#167](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/167) |
| CT-23 | Bloqueado: histórico de doações em implementação. | [#168](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/168) |
| CT-24 | Bloqueado: denúncia em implementação. | [#169](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/169) |
| CT-25 | Bloqueado: avaliação em implementação. | [#170](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/170) |
| CT-27 | Não executado: exige inspeção técnica do tratamento das credenciais. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-28–31 | Bloqueados: dependem de publicações, localização e doações ainda em implementação. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-32 | Não executado: condição sem conexão com serviços não foi provocada. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-33 | Não executado: requer Android e outros tamanhos de tela. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-35 | Bloqueado: pesquisa, filtros e mapa reais em implementação. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-36 | Não executado: revisão de arquitetura não é teste de interface no simulador. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-37 | Bloqueado: integração externa ainda não disponível para o cenário. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |

## Avaliação

As mensagens locais impediram o avanço de formulários inválidos. CT-01 e CT-02 foram concluídos com confirmação por e-mail e persistência verificada no banco; CT-04 confirmou o login da conta válida. CT-03 encontrou uma falha de consistência: CPF repetido impediu o perfil, mas manteve o usuário confirmado no Auth. A recuperação ainda não envia link, e os demais cenários listados continuam pendentes ou em implementação. O perfil mostrado no aplicativo é mock, mesmo após cadastros válidos; após o CT-02, a saudação também conservou o nome da sessão anterior.
