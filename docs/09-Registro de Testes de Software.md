# Registro de Testes de Software

Pré-requisitos: [Projeto de Interface](04-Projeto%20de%20Interface.md) e [Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md). Acompanhamento: [issue #125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).

## Ambiente e evidência

Execução em 08/11/2026, no iPhone 16e simulado com iOS 26.3, Expo Go 57.0.9 e código da branch `release` no commit `7c8662027b8864396e2301c3c002130c68bcd027`. O aplicativo e a API Go foram iniciados com a configuração local; `GET /health` confirmou API, PostgreSQL e Supabase Auth conectados. Foram usados apenas dados fictícios e caixas temporárias do Invertexto. Cada caso registrado abaixo tem vídeo próprio. Consultas de leitura ao Supabase verificaram a confirmação dos e-mails e a persistência dos cadastros.

<video controls width="360" src="evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4"></video>

[Abrir a gravação completa do CT-01](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4"></video>

[Abrir a gravação completa do CT-02](evidencias-testes/ct02-cadastro-ong-invertexto-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4"></video>

[Abrir a gravação da duplicidade no CT-03](evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4"></video>

[Abrir a gravação do login válido no CT-04](evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4).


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
| Obtido | A tentativa usou `testebpct03@uorak.com` com o CPF já cadastrado no CT-01. Após a confirmação do código, o aplicativo informou “CPF ou CNPJ já cadastrado”. A consulta ao Supabase mostrou o e-mail confirmado em `auth.users`, sem registro correspondente em `public.usuario`. |
| Situação | **Falha identificada; será corrigida.** O perfil duplicado foi impedido, mas a tentativa deixou uma identidade de autenticação confirmada sem perfil. |
| Evidência | [Vídeo da duplicidade](evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4) e consulta de leitura ao Supabase. |

## Casos não cobertos

Os casos abaixo não tiveram execução completa registrada. Quando a funcionalidade necessária ainda está em implementação na `release`, isso é indicado sem apresentar resultado parcial. Os casos que dependem de outro ambiente ou de revisão técnica estão identificados separadamente. Telas com dados demonstrativos não foram contadas como resultado funcional.

| Caso | Situação e motivo | Issue |
| --- | --- | --- |
| CT-05 | Em implementação: recuperação ainda não envia o link por e-mail. | [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| CT-06–07 | Em implementação: edição, alteração de senha e exclusão dependem da integração do perfil. | [#156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156) |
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
| CT-26 | Em implementação: os demais formulários previstos no plano ainda não estão disponíveis. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-27 | Não executado: exige inspeção técnica do tratamento das credenciais. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-28–31 | Bloqueados: dependem de publicações, localização e doações ainda em implementação. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-32 | Não executado: condição sem conexão com serviços não foi provocada. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-33 | Não executado: requer Android e outros tamanhos de tela. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-34 | Em implementação: avaliação completa da navegação depende dos fluxos ainda não integrados. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-35 | Bloqueado: pesquisa, filtros e mapa reais em implementação. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-36 | Não executado: revisão de arquitetura não é teste de interface no simulador. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-37 | Bloqueado: integração externa ainda não disponível para o cenário. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |

## Avaliação

CT-01, CT-02 e CT-04 foram concluídos. A falha do CT-03 será corrigida. Os demais casos aguardam a implementação necessária para execução completa.
