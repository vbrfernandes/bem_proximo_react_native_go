# Registro de Testes de Software

Pré-requisitos: [Projeto de Interface](04-Projeto%20de%20Interface.md) e [Plano de Testes de Software](08-Plano%20de%20Testes%20de%20Software.md). Acompanhamento: [issue #125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125).

## Ambiente e evidência

Os primeiros testes foram realizados em 08/11/2026 no simulador iPhone 16e (iOS 26.3); os registros posteriores indicam a data e a plataforma usadas. Os cadastros usaram dados fictícios e e-mails temporários do Invertexto. As evidências estão indicadas em cada CT.

## Casos aprovados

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

## Registro a completar

O CT-13 mantém o modelo de registro; os campos Obtido e Evidência ainda devem ser preenchidos com a execução ([#161](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/161)).

### CT-13 — Consulta de detalhes das publicações

| Campo | Registro |
| --- | --- |
| Requisito e issue | RF-08; [#161](https://github.com/orgs/ICEI-PUC-Minas-PMV-ADS/projects/3005/views/1?pane=issue&itemId=287757672&issue=ICEI-PUC-Minas-PMV-ADS%7Cpmv-ads-2026-2-e3-proj-mov-t4-bemproximo%7C161) |
| Esperado | Permitir a consulta dos detalhes de necessidades, ofertas e campanhas, apresentando corretamente as informações dos itens e suas quantidades, os dados do responsável, a localização e a situação atual da publicação. As informações devem corresponder aos dados cadastrados nas publicações de teste. |
| Obtido | A preencher após a execução, registrando as informações efetivamente exibidas, incluindo itens, quantidades, responsável, localização e situação da publicação selecionada.|
| Situação | **Aprovado** |
| Evidência | Vídeo da execução do CT-13 dos detalhes consultados. |

https://github.com/user-attachments/assets/01b0d272-4852-4413-af63-8fd454ae5ada

## Casos executados em versões em revisão

Os casos abaixo foram executados em versões ainda em revisão; o reteste após a integração está pendente.

### CT-15 — Pesquisa e filtros de publicações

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

## Gerenciamento de conta — CT-06 e CT-07 (#156)

Execução de 06/12/2026 da [issue #156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156), com retomada das evidências existentes. O registro anterior indicava esses casos como não executados e relacionava o impedimento à [#288](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/288). A correção da [PR #318](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/318) está integrada; o histórico desse defeito permanece nas referências. A combinação de flags desativadas não foi novamente exercitada.

**Consolidação original preservada.** Foram registradas **38 verificações aprovadas**, **13 arquivos de vídeo validados** e **241 hashes verificados sem divergências**. Houve **um bloqueio de carregamento posteriormente recuperado** e **uma verificação histórica não executada por ausência de dados**. Esses números descrevem a execução original; a geração de miniaturas e a conferência atual dos arquivos não adicionam testes ou aprovações.

### CT-06 — Visualizar e editar perfil, alterar senha e confirmar troca de e-mail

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

## CT-29 — Privacidade de localização (RNF-10)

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

O [inventário classificado](./evidencias-testes/desempenho-338-android-2026-12-09/inventario-arquivos.txt) relaciona os **477 arquivos**, grupos de SHA-256 idênticos e categorias; a pasta soma **230 498 764 bytes**. Há 16 vídeos (87 965 655 bytes), 16 miniaturas (1 004 177 bytes), 317 capturas instrumentadas e mosaicos (104 743 356 bytes), 38 capturas das provas (6 650 259 bytes), 80 outras capturas e diagnósticos (29 816 528 bytes), seis registros de instrumentação (84 427 bytes) e quatro arquivos de matriz, CSV, manifesto e inventário (234 362 bytes). Não há arquivo `.log` separado; os registros de horários estão nos JSON.

Foram identificados 41 grupos de imagens com conteúdo idêntico: 298 PNG, dos quais 257 são cópias adicionais. Algumas capturas iguais representam instantes diferentes e mantêm sua rastreabilidade. Folhas, mosaicos, amostras e pilotos são derivados ou diagnósticos potencialmente temporários, mas foram preservados. O maior arquivo é o vídeo de filtros do SM-S908E, com **18 100 843 bytes**; nenhum arquivo da pasta atinge 100 MiB. O Git não indica filtro LFS para esse vídeo; limites específicos do servidor e do repositório não foram testados por push.

A busca por padrões comuns de credenciais, tokens e chaves nos arquivos textuais da entrega e neste registro não encontrou correspondências. Essa busca não comprova ausência de segredos em imagens ou vídeos; a revisão visual integral dos 16 MP4 permanece pendente. A captura `ct35-investigacao-mapa-tu08-m305m.png` mostra o perfil da conta fictícia e não é evidência do mapa.

## Casos não cobertos

Os casos abaixo ainda não têm execução registrada ou dependem de ambiente ou integração adicionais.

| Caso | Situação e motivo | Issue |
| --- | --- | --- |
| CT-19–20 | Não executados: execução pendente. | [#165](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/165) |
| CT-23 | Não executado: execução pendente. | [#168](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/168) |
| CT-28, CT-30–31 | Não executados: dependem de publicações e doações; execução pendente. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-32 | Não executado: a condição sem conexão com os serviços não foi provocada. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-33 | Não executado por completo: os registros usaram o simulador iOS e o emulador Android, mas faltam outros tamanhos de tela na mesma rodada. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-34 | Não executado: a avaliação completa da navegação está pendente. | [#125](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/125) |
| CT-35 | Execução exploratória parcial: limites superiores instrumentados de pesquisa, filtro, detalhes e mapa visual; tempo até interação e medição do marcador ainda pendentes. | [#338](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/338) |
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
- O cadastro com CPF já usado por outra conta criava a conta de autenticação antes da checagem do CPF. Esse caso foi corrigido: o documento passou a ser consultado antes da criação da conta (ver “Validação da correção #249”).

## Avaliação

Foram concluídos como aprovados os casos CT-01 a CT-05 (o CT-03 após a correção), CT-08 a CT-12, CT-14, CT-15, CT-17, CT-18, CT-21, CT-22, CT-24, CT-25, CT-26, CT-27, CT-29 e CT-36. O CT-16 ficou bloqueado na comparação com distâncias conhecidas, e o CT-13 aguarda o preenchimento do registro. O CT-21 foi executado na versão web, com duas mudanças de situação feitas pela API. Os demais casos aguardam execução ou o ambiente necessário, exceto o CT-35, cuja execução exploratória parcial está registrada acima.

**Atualização da issue #338 — 09/12/2026.** O CT-35 teve execução exploratória em dois aparelhos Android, com pesquisa, filtros, detalhes e mapa observados; a avaliação de tempos e a consulta de marcador permanecem limitadas conforme o registro. Não há aprovação de desempenho.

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
