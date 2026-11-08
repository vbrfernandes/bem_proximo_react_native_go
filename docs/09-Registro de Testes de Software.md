# Registro de Testes de Software

Pré-requisitos: [Projeto de Interface](04-Projeto%20de%20Interface.md) e [Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md). Acompanhamento: [issue #125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).

## Ambiente e evidência

Execução em 08/11/2026, no iPhone 16e simulado com iOS 26.3, Expo Go 57.0.9 e código da branch `release` no commit `7c8662027b8864396e2301c3c002130c68bcd027`. O aplicativo foi iniciado por uma cópia isolada do código, com dependências instaladas. Só foram usados dados fictícios. A gravação contínua tem 67 segundos; começa na recuperação de senha e termina no formulário de empresa. Nenhum cadastro real, envio de e-mail ou mudança de conta foi concluído.

O backend local não estava em execução, o Docker Desktop não estava disponível e não havia Mailpit ativo. O endereço temporário sugerido não desbloquearia a recuperação nesta versão: a própria tela informa que o envio do link ainda não foi integrado. O fluxo completo de cadastro exigiria também a confirmação do e-mail e a API do perfil; por isso não foi tratado como aprovado.

Em uma rodada complementar no mesmo dia, a API Go foi iniciada diretamente com a configuração local. `GET /health` respondeu HTTP 200 e informou API em execução, configuração carregada, PostgreSQL conectado e Supabase Auth conectado. A gravação abaixo documenta os novos casos negativos no simulador; essa disponibilidade de serviços não comprova, por si só, cadastro concluído.

<video controls width="360" src="evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4"></video>

[Abrir a gravação complementar](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4).

<video controls width="360" src="evidencias-testes/execucao-ios-release-2026-11-08.mp4"></video>

[Abrir a gravação da execução](evidencias-testes/execucao-ios-release-2026-11-08.mp4).

## Casos testados parcialmente

### CT-03 — Validações de cadastro

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Impedir cadastros inválidos e orientar a correção. |
| Obtido | Nos formulários CPF e CNPJ, tocar em **Criar conta** com campos vazios mostrou “Verifique os dados” e mensagens junto aos campos obrigatórios, documento, senha, endereço e aceite dos termos. Na rodada complementar, CPF com dígitos repetidos, CNPJ com dígitos repetidos e telefone curto produziram mensagens específicas e impediram o envio. A troca do tipo Empresa para ONG também foi verificada. |
| Situação | **Parcial**. Duplicidade de dados já cadastrados ainda não foi testada. |
| Evidência | [Vídeo inicial](evidencias-testes/execucao-ios-release-2026-11-08.mp4) e [vídeo complementar](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4). |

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
| CT-01–02 | Bloqueados: cadastro válido CPF/CNPJ e persistência não verificados. | [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| CT-04 | Bloqueado: confirmação de e-mail e login com conta válida exigem fluxo integrado e conta de teste. | [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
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

As mensagens locais foram visíveis e impediram o avanço de formulários vazios. A principal limitação é a distância entre interface navegável e fluxo completo: a recuperação não envia link, e cadastro e persistência não foram demonstrados. Após integrar essas tarefas, repetir CT-01 a CT-05 com contas fictícias controladas e evidência do serviço. **Nenhum caso completo foi classificado como aprovado nesta rodada.**
