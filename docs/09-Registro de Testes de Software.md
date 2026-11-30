# Registro de Testes de Software

Pré-requisitos: [Projeto de Interface](04-Projeto%20de%20Interface.md) e [Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md). Acompanhamento: [issue #125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).

## Ambiente e evidência

Testes realizados em 08/11/2026 no simulador iPhone 16e (iOS 26.3), com a branch `release` no commit `7c8662027b8864396e2301c3c002130c68bcd027`. Os cadastros usaram dados fictícios e e-mails temporários do Invertexto. As evidências estão indicadas em cada CT.

## Casos aprovados

### CT-01 — Cadastrar pessoa física

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-01; [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154) |
| Esperado | Cadastrar uma pessoa física com CPF válido, confirmar o e-mail e persistir os dados da conta e endereço. |
| Obtido | O formulário aceitou dados fictícios válidos e enviou o código para `testebpct01@uorak.com`. O código recebido no Invertexto ativou a conta; o app abriu a tela inicial com “Olá, Ana!”. No Supabase, o e-mail consta confirmado e os dados fictícios da conta, CPF e endereço constam nas tabelas correspondentes. |
| Situação | **Aprovado** para cadastro, confirmação e persistência. A tela de perfil segue mock e está fora deste resultado. |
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

### CT-04 — Confirmar e-mail e entrar com a conta

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-02; [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| Esperado | Confirmar o e-mail cadastrado e acessar o aplicativo com credenciais corretas. |
| Obtido | O e-mail `testebpct01@uorak.com` foi confirmado durante o CT-01. Em uma nova abertura do projeto no Expo Go, o formulário de login recebeu esse endereço e a senha definida no cadastro; **Entrar** abriu a tela inicial com “Olá, Ana!”. O serviço de login da `release` usa `signInWithPassword` e consulta o perfil após autenticar. |
| Situação | **Aprovado** para confirmação e login com a conta válida. |
| Evidência | [Vídeo do cadastro e confirmação](evidencias-testes/ct01-cadastro-pf-invertexto-ios-2026-11-08.mp4) e [vídeo do login](evidencias-testes/ct04-login-conta-confirmada-ios-2026-11-08.mp4). |

https://github.com/user-attachments/assets/2c2d6212-01d9-4312-ae8f-3635eb21a4fc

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

### CT-26 — Mensagens de erro nos formulários

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-05; [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| Esperado | Campos obrigatórios vazios ou inválidos devem impedir o envio e orientar a correção. |
| Obtido | No iOS, login vazio indicou e-mail e senha ausentes; recuperação vazia ou com e-mail malformado indicou o problema. O cadastro de pessoa física exibiu erros para nome, e-mail, CPF, senha, confirmação, CEP e aceite dos termos; CPF `111.111.111-11` e CEP com cinco dígitos foram rejeitados. O cadastro de organização exibiu erros para razão social, nome fantasia, CNPJ, responsável, e-mail, senha, confirmação, CEP e termos; CNPJ `11.111.111/1111-11` foi rejeitado. |
| Situação | **Aprovado** nos formulários de acesso e cadastro implementados na `release`. Formulários de funcionalidades futuras serão avaliados quando estiverem disponíveis. |
| Evidência | [Vídeo do CT-26](evidencias-testes/ct26-validacoes-formularios-ios-2026-11-08.mp4). |

https://github.com/user-attachments/assets/e212527e-3647-42bc-b334-7de79106b09b

### CT-27 — Tratamento das credenciais

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-08; [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| Esperado | Senhas não devem ser armazenadas em texto simples nem expostas indevidamente. |
| Obtido | O cadastro envia a senha ao Supabase Auth, mas o corpo do perfil e o rascunho local não a incluem. O login usa `signInWithPassword` sem gravar a senha. Consulta de leitura em `auth.users` para as contas fictícias confirmadas encontrou `encrypted_password` com formato de hash bcrypt, e o esquema público não contém colunas de senha. |
| Situação | **Aprovado** para o critério de armazenamento e exposição de senha previsto no plano. A sessão de autenticação é persistida no `AsyncStorage`; o armazenamento de tokens merece revisão de segurança separada. |
| Evidência | Inspeção de `cadastro.ts`, `login.ts`, `supabaseClient.ts` e do rascunho de cadastro; consulta de leitura ao Supabase. Não é teste de interface, portanto não há vídeo do simulador. |

### CT-36 — Organização dos módulos

| Campo | Registro |
| --- | --- |
| Requisito e issue | RNF-13; [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| Esperado | Aplicativo e backend separados em módulos com responsabilidades identificáveis, facilitando testes e manutenção. |
| Obtido | O mobile separa rotas, módulos de autenticação, perfil e tela principal; o backend Go separa autenticação, configuração, API HTTP, perfil, usuários e validação. `go test ./...` e `tsc --noEmit` concluíram sem erros. O comando de lint do mobile não pôde ser executado porque a configuração e as dependências de ESLint ainda não estão presentes. |
| Situação | **Aprovado** para organização e separação de responsabilidades. A configuração do lint fica pendente para melhorar a verificação automática. |
| Evidência | Revisão do código na `release` e execução dos comandos técnicos; não se aplica vídeo de interface. |

## Caso executado com falha

### CT-03 — Validações de cadastro

| Campo | Registro |
| --- | --- |
| Requisito e issues | RF-01; implementação [#154](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/154); correção [#214](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/214) |
| Esperado | Impedir cadastros inválidos e orientar a correção. |
| Obtido | A tentativa usou `testebpct03@uorak.com` com o CPF já cadastrado no CT-01. Após a confirmação do código, o aplicativo informou “CPF ou CNPJ já cadastrado”. A consulta ao Supabase mostrou o e-mail confirmado em `auth.users`, sem registro correspondente em `public.usuario`. Campos vazios e documentos inválidos foram verificados no CT-26. |
| Situação | **Falha identificada; será corrigida na [issue #214](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/214).** O perfil duplicado foi impedido, mas a tentativa deixou uma identidade de autenticação confirmada sem perfil. |
| Evidência | [Vídeo da duplicidade](evidencias-testes/ct03-cpf-duplicado-ios-2026-11-08.mp4) e consulta de leitura ao Supabase. |

https://github.com/user-attachments/assets/abbf7379-3c70-49b0-88a1-ccb78cd405b2

### CT-13 — Consulta de detalhes das publicações

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-08; [#161](https://github.com/orgs/ICEI-PUC-Minas-PMV-ADS/projects/3005/views/1?pane=issue&itemId=287757672&issue=ICEI-PUC-Minas-PMV-ADS%7Cpmv-ads-2026-2-e3-proj-mov-t4-bemproximo%7C161) |
| Esperado | Permitir a consulta dos detalhes de necessidades, ofertas e campanhas, apresentando corretamente as informações dos itens e suas quantidades, os dados do responsável, a localização e a situação atual da publicação. As informações devem corresponder aos dados cadastrados nas publicações de teste. |
| Obtido | A preencher após a execução, registrando as informações efetivamente exibidas, incluindo itens, quantidades, responsável, localização e situação da publicação selecionada.|
| Situação | **Aprovado** |
| Evidência | Vídeo da execução do CT-13 dos detalhes consultados. |

https://github.com/user-attachments/assets/01b0d272-4852-4413-af63-8fd454ae5ada


## Casos executados em branches de PRs abertas

### CT-15 — Pesquisa e filtros de publicações

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-10; [#163](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/163) |
| Esperado | Pesquisar publicações por palavra-chave e aplicar filtros por categoria, prioridade e localização, apresentando resultados compatíveis com os critérios selecionados. |
| Obtido | Em 2026-11-29, na branch `task-INT-02-localizacao-mapa` (commit `5008b3ba`, head da PR #303), no simulador iPhone 16e (iOS 26.3, Expo Go build 57.0.9, SDK 57), com backend Go local em Docker e Geoapify configurado, conta fictícia (CPF do gerador 4devs e e-mail temporário do invertexto) e quatro publicações fictícias criadas pela interface: três com a palavra-chave `CT15ZEBRA` (necessidade de Alimentos/Urgente/Centro, necessidade de Roupas/Baixa/Centro e oferta de Educação/Savassi) e um registro de contraste `CT15OUTRO` (Higiene/Média/Centro). Listagem inicial: 12 oportunidades. Pesquisa `CT15ZEBRA`: 3 resultados, sem o registro de contraste; limpar a pesquisa restaurou a listagem. Categoria Alimentos: 5 resultados, todos de Alimentos, sem Agasalho, Livros nem Fraldas. Prioridade Urgente: 3 resultados, todos Urgente. Localização "Savassi": 1 resultado (a oferta de Savassi). Combinação Roupas + Baixa + Centro: 1 resultado (Agasalho infantil). Palavra sem correspondência (`xqzwv`): mensagem "Nenhuma oportunidade encontrada". "Limpar" zerou categoria, prioridade e localização e a listagem geral voltou a 12 oportunidades. Observações: o filtro de categoria lista também "Vestuário" e "ONG", que não existem no catálogo real de sete categorias (não testadas); o texto "Buscando em todas as categorias" permaneceu com o filtro de categoria ativo; o filtro por raio e proximidade não foi exercitado aqui (CT-16). Durante a preparação dos dados, o app reiniciou sozinho uma vez no formulário de oferta, sem se repetir nos passos do teste. |
| Situação | **Aprovado** na versão da PR #303 (`5008b3ba`) para pesquisa e filtros de categoria, prioridade e localização manual. Reteste na `release` pendente após a integração da PR. |
| Evidência | Vídeo da execução do CT-15: [arquivo local](evidencias-testes/ct15-pesquisa-filtros-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

### CT-16 — Ordenação por proximidade

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-10; [#163](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/163) |
| Esperado | Ordenar publicações por proximidade e limpar os filtros aplicados; os resultados devem seguir a ordenação escolhida e retornar à listagem geral quando os filtros forem removidos. |
| Obtido | Em 2026-11-29, na branch `task-INT-02-localizacao-mapa` (commit `5008b3ba`, head da PR #303), no simulador iPhone 16e (iOS 26.3, Expo Go build 57.0.9), com backend Go local em Docker e conta fictícia. Posição de referência definida no próprio simulador (`xcrun simctl location`, latitude -19.9197, longitude -43.9386, centro de Belo Horizonte), declarada como posição simulada pelo SO, sem coordenadas simuladas pelo aplicativo; permissão do sistema concedida em "Permitir Durante o Uso do App" e consentimento do app dado na tela "Encontre doações perto de você". Em Explorar, sem posição, a ordem era "Mais recentes (sem GPS)" com 12 oportunidades. Após "Tentar localização novamente", o app passou a "Mais próximos": as três publicações com distância apareceram em ordem crescente (0,5 km; "0,…" km; 1,4 km, textos truncados na tela) e as demais, sem distância, ficaram ao final. Com o filtro de categoria Alimentos e "Mais próximos", a lista (5 resultados) manteve a ordem crescente de distância. "Limpar" + "Aplicar" removeu o filtro e a ordem voltou a "Mais recentes", com 12 oportunidades. Limitações: (1) as quatro publicações `CT15…` criadas para o teste não exibiram distância, pois o ponto público só existe quando o endereço foi geocodificado e a conta permite aparecer no mapa; o endereço do Centro ficou com a geocodificação adiada pelo backend e a conta de teste não habilitou a visibilidade no mapa; (2) por isso só três publicações (do ambiente, de outra rodada) tinham distância, e não foi possível comparar os valores com distâncias previamente conhecidas; as distâncias são calculadas sobre pontos públicos aproximados em grade de 0,02°; (3) a ação "Próximos" do Início foi observada em uma tentativa de gravação descartada e não consta do vídeo final; (4) ao trocar de aba, o Explorar voltou a "sem GPS" até tocar em "Tentar localização novamente". |
| Situação | **Bloqueado** para a comparação com distâncias conhecidas; a ordenação crescente, a combinação com filtro e a limpeza foram observadas na versão da PR #303 (`5008b3ba`). Reteste na `release` pendente. |
| Evidência | Vídeo da execução do CT-16: [arquivo local](evidencias-testes/ct16-ordenacao-proximidade-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

### CT-17 — Mapa com localização autorizada

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-11; [#164](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/164) |
| Esperado | Exibir o mapa com a localização autorizada pelo usuário, apresentando os marcadores das publicações ativas e permitindo abrir o detalhe de cada uma. |
| Obtido | Em 2026-11-29, na branch `task-INT-02-localizacao-mapa` (commit `5008b3ba`, head da PR #303), no simulador iPhone 16e (iOS 26.3, Expo Go build 57.0.9), com backend Go local em Docker, Geoapify configurado e conta fictícia. Estado inicial: permissão do sistema redefinida (`xcrun simctl privacy reset`), "Usar minha localização" desligado e "Aparecer no mapa" ligado na conta (esta última preparada fora do vídeo). Posição definida no simulador (`xcrun simctl location`, -19.9197, -43.9386, Belo Horizonte), declarada como posição simulada pelo SO, sem mock do aplicativo. No Mapa, antes da autorização, havia 7 pontos públicos. "Próximos" abriu a tela de consentimento do app ("Encontre doações perto de você"); "Permitir localização" acionou o diálogo do sistema e a opção "Permitir Durante o Uso do App" foi escolhida. O ícone de localização apareceu na barra de status, "Próximos" ficou ativo e o mapa manteve 7 pontos, com o marcador agrupado "4" (as quatro publicações `CT15…` da conta, no ponto público do Centro). Ao tocar no marcador, o cartão exibiu "CT15OUTRO Fraldas · 1,5 km" e o detalhe correspondente (Higiene, 2 un., urgência Média, Centro, Belo Horizonte). Ao trocar de aba e voltar ao Mapa, "Próximos" e os 7 pontos foram mantidos. Limitações: o mapa não desenha a posição do usuário (a posição só alimenta distância e filtros); o grupo "4" não foi expandido para abrir cada publicação, e apenas o primeiro cartão foi aberto; a atualização por nova consulta foi verificada só por reabertura da aba, sem criar ou alterar publicações durante o vídeo. Duas gravações anteriores foram descartadas (toque indevido em "Não Permitir" e diálogo do sistema não exibido após reset sem reiniciar o Expo Go). |
| Situação | **Aprovado** na versão da PR #303 (`5008b3ba`) para permissão, posição autorizada, marcadores e navegação ao detalhe, com as limitações descritas. Reteste na `release` pendente. |
| Evidência | Vídeo da execução do CT-17: [arquivo local](evidencias-testes/ct17-mapa-localizacao-autorizada-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

### CT-18 — Localização negada

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-11; [#164](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/164) |
| Esperado | Respeitar a negativa de localização, orientando o usuário e sem usar a posição atual; a busca manual por localidade deve continuar disponível. |
| Obtido | Em 2026-11-29, na branch `task-INT-02-localizacao-mapa` (commit `5008b3ba`, head da PR #303), no simulador iPhone 16e (iOS 26.3, Expo Go build 57.0.9), com backend Go local em Docker e conta fictícia. Preparação: permissão do sistema do Expo Go redefinida (`xcrun simctl privacy reset`) com a conta ainda marcada como "usando localização" (CT-17). Ao abrir Perfil → Privacidade, o app detectou a permissão revogada, desligou "Usar minha localização" e exibiu "Permissão do aparelho revogada. O uso da localização foi desativado; a busca manual continua disponível." (subcenário de revogação). No vídeo: no Mapa, aviso "Localização indisponível. Você pode buscar por bairro ou cidade."; "Próximos" levou à tela de consentimento do app, que ainda mostrava a mensagem de revogação; "Permitir localização" abriu o diálogo do sistema e "Não Permitir" foi escolhido; a tela passou a informar "Permissão negada. Você pode continuar pela busca manual ou revisar a permissão nas configurações do aparelho."; "Agora não" levou ao Início sem localização. A busca manual por "Savassi" no Mapa retornou "1 ponto nesta busca" (CT15ZEBRA Livros didáticos), sem distância no cartão, e o detalhe abriu normalmente. Após encerrar e reabrir o Expo Go, o Mapa abriu sem posição (sem ícone de localização, "Próximos" inativo e sem diálogo automático), respeitando a negativa. Limitações: a requisição de rede não foi inspecionada, então a ausência de envio de coordenadas se baseia na ausência de distância nos resultados e no estado do app; o rótulo de "Próximos" não muda após a negativa; permissão do sistema (diálogo) e consentimento interno foram observados em telas distintas, como previsto. |
| Situação | **Aprovado** na versão da PR #303 (`5008b3ba`). Reteste na `release` pendente. |
| Evidência | Vídeo da execução do CT-18: [arquivo local](evidencias-testes/ct18-localizacao-negada-ios-2026-11-29.mp4). |

<!-- Substituir este comentário pela URL real do vídeo após upload autorizado. -->

## Casos não cobertos

Os casos abaixo não tiveram execução completa registrada. Quando a funcionalidade necessária ainda está em implementação na `release`, isso é indicado sem apresentar resultado parcial. Casos dependentes de outro ambiente estão identificados separadamente. Telas com dados demonstrativos não foram contadas como resultado funcional.

| Caso | Situação e motivo | Issue |
| --- | --- | --- |
| CT-05 | Em implementação: recuperação ainda não envia o link por e-mail. | [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) |
| CT-06–07 | Em implementação: edição, alteração de senha e exclusão dependem da integração do perfil. | [#156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156) |
| CT-13 | Bloqueado: detalhes de publicações em implementação. | [#161](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/161) |
| CT-15–16 | CT-15 executado na branch da PR #303 (registro acima; reteste na `release` pendente). CT-16 executado na mesma branch, com situação Bloqueado para a comparação com distâncias conhecidas (registro acima). | [#163](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/163) |
| CT-17–18 | CT-17 executado na branch da PR #303 (registro acima; reteste na `release` pendente). CT-18 executado na mesma branch (registro acima; reteste na `release` pendente). | [#164](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/164) |
| CT-19–20 | Bloqueados: conversas e mensagens em implementação. | [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| CT-21 | Bloqueado: confirmação de doação em implementação. | [#166](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/166) |
| CT-22 | Bloqueado: situações de doação em implementação. | [#167](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/167) |
| CT-23 | Bloqueado: histórico de doações em implementação. | [#168](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/168) |
| CT-24 | Bloqueado: denúncia em implementação. | [#169](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/169) |
| CT-25 | Bloqueado: avaliação em implementação. | [#170](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/170) |
| CT-28–31 | Bloqueados: dependem de publicações, localização e doações ainda em implementação. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-32 | Não executado: condição sem conexão com serviços não foi provocada. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-33 | Não executado por completo: requer Android e outros tamanhos de tela; este ambiente só dispõe do simulador iOS usado nos registros. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-34 | Em implementação: avaliação completa da navegação depende dos fluxos ainda não integrados. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-35 | Bloqueado: pesquisa, filtros e mapa reais em implementação. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-37 | Bloqueado: integração externa ainda não disponível para o cenário. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |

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
- O cadastro com CPF já usado por outra conta cria a conta de autenticação antes da checagem do CPF. Esse caso é tratado na PR #240, já mesclada.

## Avaliação

CT-01, CT-02, CT-04, CT-26, CT-27 e CT-36 foram concluídos nos respectivos critérios. O cadastro e o login funcionaram; a inconsistência do CT-03 será corrigida na [issue #214](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/214). Os demais casos aguardam a implementação ou o ambiente necessário para execução completa.

## Validação da correção #249 — 22/11/2026

Branch `fix-cadastro-validacao-documento-antes-auth`, atualizada com a `release`. A validação preliminar é uma consulta da API Go antes do `signUp`, sem hook ou migration nova. Os resultados abaixo complementam os registros antigos de cadastro e descarte; não representam uma nova homologação de todas as telas.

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

### CT-04 — Confirmar e-mail e entrar com a conta

| Campo | Registro |
| --- | --- |
| Contexto | Juliana Silva, doadora, quer acessar o aplicativo para acompanhar suas doações. Conta cadastrada e acesso ao e-mail de confirmação. |
| Data e dispositivo | 27/11/2026; iPhone 16e, iOS 26.3. |
| Passos executados | Abrir o e-mail de confirmação, inserir o código recebido e confirmar. Após acessar a tela inicial, sair da conta e entrar novamente com e-mail e senha corretos. |
| Resultado esperado | E-mail confirmado e acesso ao aplicativo com as credenciais cadastradas. |
| Resultado obtido | Código aceito e tela inicial exibida com “Olá, Juliana!”. Após sair, o login com a senha correta levou novamente à tela inicial. |
| Situação | **Aprovado.** |
| Evidência | [Vídeo CT-04](evidencias-testes/ct04-confirmacao-login-ios-2026-11-27.mp4). O trecho de consulta e preenchimento do código foi removido para preservar o código de acesso. |

### CT-05 — Senha incorreta e início da recuperação

| Campo | Registro |
| --- | --- |
| Contexto | Juliana Silva tenta recuperar o acesso após informar uma senha incorreta. |
| Data e dispositivo | 27/11/2026; iPhone 16e, iOS 26.3. |
| Passos executados | Informar e-mail cadastrado e senha incorreta, tocar Entrar e fechar o alerta. Selecionar Esqueci minha senha, informar o e-mail e tocar Enviar código. |
| Resultado esperado | Informar a falha de autenticação e permitir iniciar a recuperação de acesso. |
| Resultado obtido | A tentativa foi rejeitada com “Não foi possível entrar” e “E-mail ou senha incorretos.”. Esqueci minha senha abriu a recuperação; após o envio, o aplicativo exibiu Confirme o código e a contagem regressiva para reenvio. |
| Situação | **Aprovado.** |
| Evidência | [Vídeo CT-05](evidencias-testes/ct05-login-incorreto-recuperacao-ios-2026-11-27.mp4). |
