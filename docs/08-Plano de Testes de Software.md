# Plano de Testes de Software

## Introdução

O Plano de Testes de Software do **Bem Próximo** tem como objetivo verificar se as funcionalidades do aplicativo estão funcionando conforme os requisitos definidos na Especificação do Projeto.

Os testes serão realizados durante o desenvolvimento da aplicação, permitindo identificar possíveis erros e realizar as correções necessárias antes da entrega final.

Serão avaliadas as funcionalidades do sistema, incluindo cadastro e autenticação de usuários, gerenciamento de contas, publicação de necessidades e ofertas, criação de campanhas, pesquisa de doações, comunicação entre usuários, acompanhamento das doações, avaliações e denúncias.

Também serão verificados aspectos como validação de dados, segurança, tratamento de erros, navegação e compatibilidade com dispositivos móveis.

Os cenários foram elaborados com base nos requisitos funcionais (RF-01 a RF-17), nos requisitos não funcionais (RNF-01 a RNF-14) e nos fluxos apresentados no Projeto de Interface.

## Metodologia dos Testes

Os testes serão realizados principalmente de forma manual, utilizando o aplicativo em ambiente de desenvolvimento.

A equipe irá testar situações comuns de utilização, incluindo operações realizadas corretamente e tentativas com informações inválidas, para verificar como o sistema responde em cada situação.

As verificações serão divididas em três tipos principais:

- **Testes funcionais:** verificar se as funcionalidades realizam as operações esperadas.
- **Testes de validação:** verificar o comportamento do aplicativo diante de informações incorretas, campos obrigatórios vazios e operações não permitidas.
- **Testes de integração:** verificar a comunicação entre o aplicativo, os serviços de autenticação, a API e o banco de dados.

Os testes contemplarão tanto os requisitos essenciais quanto as funcionalidades complementares definidas para o projeto, incluindo todos os cenários selecionados neste plano.

A execução ocorrerá conforme as funcionalidades estiverem disponíveis. Cada teste partirá das contas, dados e permissões necessários ao cenário. Nos fluxos integrados, serão verificadas a persistência ao consultar novamente e as restrições de acesso entre contas. Avaliações apenas de interface serão identificadas no registro.

## Participantes dos Testes

Os testes serão conduzidos pelos próprios integrantes da equipe de desenvolvimento, que irão representar os diferentes perfis de usuários previstos no Bem Próximo.

Durante a execução, serão utilizadas contas de teste para representar:

- **Pessoa física:** usuário cadastrado com CPF, que poderá publicar necessidades ou disponibilizar itens para doação.
- **Empresa:** usuário cadastrado com CNPJ, que poderá publicar ofertas e participar de doações.
- **ONG ou instituição:** organização cadastrada com CNPJ, que poderá divulgar necessidades, ofertas e campanhas.
- **Pessoa que necessita de doações:** usuário que poderá publicar solicitações, entrar em contato com doadores e acompanhar o recebimento de itens.

No Bem Próximo, doador e donatário não são tipos fixos de conta. Um mesmo usuário poderá assumir qualquer um desses papéis, dependendo da atividade realizada.

## Cenários de Testes Selecionados

Os cenários foram organizados para verificar as funcionalidades previstas nos requisitos do sistema, incluindo operações de sucesso, validações e situações de erro.

### Testes Funcionais

| ID | Requisito | Cenário de teste | Resultado esperado |
|---|---|---|---|
| CT-01 | RF-01 | Realizar cadastro de pessoa física utilizando CPF e dados válidos. | A conta deve ser cadastrada com as informações fornecidas. |
| CT-02 | RF-01 | Realizar cadastro de empresa, ONG ou instituição utilizando CNPJ e dados válidos. | A conta deve ser registrada de acordo com o tipo selecionado. |
| CT-03 | RF-01 | Tentar cadastrar campos vazios, CPF/CNPJ inválido, documentos ou e-mail já utilizados, inclusive entre tipos de conta; repetir toques no envio. | O sistema deve impedir cadastros inválidos ou duplicados, orientar a correção e evitar envios simultâneos e múltiplos códigos por toques repetidos. |
| CT-04 | RF-02 | Confirmar o e-mail cadastrado e realizar login com credenciais corretas. | O usuário deve conseguir confirmar sua conta e acessar o aplicativo. |
| CT-05 | RF-02 | Realizar login com senha incorreta e recuperar a senha por código, incluindo código inválido ou expirado. | O sistema deve informar erros, rejeitar códigos inválidos ou expirados e permitir definir nova senha e acessar a conta com ela. |
| CT-06 | RF-03 | Visualizar e editar o perfil, alterar a senha e confirmar a troca de e-mail. | As alterações válidas devem persistir; a troca de e-mail deve exigir confirmação no endereço atual e no novo, com acesso pelas credenciais atualizadas. |
| CT-07 | RF-03 | Solicitar exclusão da conta, desistindo e depois confirmando a operação. | Desistir deve preservar a conta; confirmar deve encerrar a sessão e impedir novo acesso à conta excluída. |
| CT-08 | RF-04 | Registrar uma necessidade informando descrição, categoria, quantidade, prioridade e recorrência. | A necessidade deve ser cadastrada com as informações fornecidas. |
| CT-09 | RF-05 | Cadastrar uma oferta de itens disponíveis para doação. | A oferta deve ser registrada e disponibilizada para consulta. |
| CT-10 | RF-06 | Criar uma campanha de arrecadação informando título, descrição, período, itens e forma de entrega. | A campanha deve ser cadastrada com as informações corretas. |
| CT-11 | RF-07 | Editar uma necessidade, oferta ou campanha criada pelo próprio usuário. | As informações atualizadas devem ser salvas e exibidas corretamente. |
| CT-12 | RF-07 | Cancelar uma publicação existente. | O aplicativo deve solicitar confirmação e atualizar a situação da publicação após o cancelamento. |
| CT-13 | RF-08 | Consultar os detalhes de uma necessidade, oferta ou campanha. | O aplicativo deve apresentar informações sobre itens, quantidade, responsável, localização e situação atual. |
| CT-14 | RF-09 | Visualizar necessidades, ofertas, campanhas e instituições e abrir o perfil público institucional. | As listagens e o perfil devem apresentar dados públicos, publicações e avaliações correspondentes, inclusive estados sem registros. |
| CT-15 | RF-10 | Pesquisar publicações por palavra-chave e aplicar filtros por categoria, prioridade e localização. | O sistema deve apresentar resultados compatíveis com os critérios selecionados. |
| CT-16 | RF-10 | Ordenar publicações por proximidade e limpar os filtros aplicados. | Os resultados devem seguir a ordenação escolhida e retornar à listagem geral quando os filtros forem removidos. |
| CT-17 | RF-11 | Consultar publicações no mapa e autorizar a utilização da localização atual. | O mapa deve apresentar os marcadores disponíveis e utilizar a localização autorizada. |
| CT-18 | RF-11 | Negar a permissão de localização do dispositivo. | O aplicativo deve respeitar a decisão do usuário e apresentar uma orientação adequada. |
| CT-19 | RF-12 | Iniciar uma conversa e enviar mensagens sobre uma publicação. | As mensagens devem ser registradas e apresentadas na conversa correspondente. |
| CT-20 | RF-12 | Iniciar conversas com diferentes usuários sobre uma mesma publicação. | As conversas devem permanecer independentes, sem permitir acesso às mensagens de outros participantes. |
| CT-21 | RF-13 | Registrar a entrega e confirmar o recebimento com os participantes correspondentes. | A entrega deve aguardar confirmação; o recebimento confirmado deve concluir a doação, sem permitir antecipação ou confirmação por terceiros. |
| CT-22 | RF-14 | Acompanhar as diferentes situações de uma solicitação, oferta, campanha ou doação. | O aplicativo deve apresentar corretamente a situação atual de cada registro. |
| CT-23 | RF-15 | Consultar o histórico de doações realizadas e recebidas. | O sistema deve apresentar os registros relacionados ao usuário e suas respectivas situações. |
| CT-24 | RF-16 | Registrar uma denúncia sobre uma publicação suspeita ou inadequada. | A denúncia deve ser registrada e o aplicativo deve apresentar uma confirmação. |
| CT-25 | RF-17 | Avaliar instituição e doação, com e sem comentário, incluindo tentativas inelegíveis ou duplicadas. | A avaliação deve ser associada ao autor e ao destino corretos; tentativas inelegíveis ou duplicadas devem respeitar as regras de avaliação. |

### Testes de Validação, Segurança e Integração

Além dos testes funcionais, serão realizados cenários para verificar o comportamento do aplicativo em situações de erro, segurança e integração entre os componentes.

| ID | Requisito | Cenário de teste | Resultado esperado |
|---|---|---|---|
| CT-26 | RNF-05 | Tentar enviar formulários com informações obrigatórias não preenchidas ou inválidas. | O sistema deve apresentar mensagens de erro claras e orientar a correção. |
| CT-27 | RNF-08 | Verificar o tratamento das credenciais durante os processos de cadastro e autenticação. | As senhas não devem ser armazenadas em texto simples ou expostas indevidamente. |
| CT-28 | RNF-09 | Tentar editar ou cancelar uma publicação pertencente a outro usuário. | O sistema deve impedir a operação não autorizada. |
| CT-29 | RNF-10 | Negar a permissão de localização e desativar seu compartilhamento nas preferências, reabrindo o aplicativo. | O sistema deve respeitar a permissão e a preferência salva, sem compartilhar localização quando desativada. |
| CT-30 | RNF-11 | Tentar cadastrar quantidades inválidas ou realizar operações que produzam dados inconsistentes. | O sistema deve impedir o registro de informações incompatíveis com suas regras. |
| CT-31 | RNF-11 | Registrar doações parciais de uma mesma publicação por diferentes usuários. | As quantidades doadas e restantes devem ser registradas corretamente, sem exceder a quantidade disponível ou solicitada. |
| CT-32 | RNF-05 e RNF-12 | Tentar consultar ou enviar informações sem conexão com os serviços necessários. | O aplicativo deve apresentar uma mensagem adequada e não confirmar operações que não foram concluídas. |
| CT-33 | RNF-01 e RNF-06 | Executar o aplicativo em diferentes tamanhos de tela e nos ambientes Android e iOS suportados. | As telas devem permanecer organizadas e as funcionalidades devem continuar utilizáveis. |
| CT-34 | RNF-02, RNF-03 e RNF-04 | Verificar navegação, padronização visual, legibilidade, identificação de campos e botões. | A interface deve manter padrões consistentes e permitir a utilização de maneira compreensível. |
| CT-35 | RNF-07 | Realizar pesquisas, aplicar filtros e consultar publicações e mapas. | Os tempos e as interrupções da navegação devem ser registrados. Sem limite definido no RNF-07, a avaliação será exploratória. |
| CT-36 | RNF-13 | Revisar a organização dos módulos e a separação das responsabilidades do aplicativo e do backend. | O código deve manter uma estrutura organizada, facilitando testes, correções e manutenção. |
| CT-37 | RNF-14 | Verificar o tratamento de respostas e falhas de APIs externas, caso essa integração esteja disponível. | O sistema deve tratar os dados recebidos e possíveis falhas sem comprometer a navegação. |

Os cenários apresentados abrangem os requisitos funcionais e os principais aspectos não funcionais definidos para o Bem Próximo.

As verificações serão realizadas ao longo do desenvolvimento, considerando as funcionalidades implementadas e o ambiente disponível para cada teste.

## Critérios de Avaliação

Para cada cenário executado, a equipe deverá registrar o comportamento observado e compará-lo com o resultado esperado.

Os resultados serão classificados como:

- **Aprovado:** quando o sistema apresentar o comportamento esperado.
- **Reprovado:** quando for identificado um erro ou comportamento diferente do esperado.
- **Bloqueado:** quando não for possível executar o teste por dependência de outra funcionalidade ou problema no ambiente.
- **Não executado:** quando o cenário ainda não tiver sido testado.

Quando um problema for identificado, ele deverá ser registrado para correção e posterior realização de um novo teste.

## Ferramentas de Testes

As seguintes ferramentas serão utilizadas como apoio às atividades de teste:

| Ferramenta | Finalidade |
|---|---|
| Expo | Executar a aplicação durante o desenvolvimento e realizar testes de navegação e funcionalidades. |
| Visual Studio Code | Acompanhar o código, identificar erros e apoiar a realização das correções. |
| GitHub | Registrar alterações, acompanhar correções e manter o histórico do código. |
| GitHub Projects | Organizar atividades de teste, problemas identificados e tarefas de correção. |
| Supabase | Apoiar a verificação dos processos de autenticação e persistência de dados. |
| Figma | Consultar os protótipos e comparar as interfaces implementadas com o projeto visual. |
| Dispositivos móveis | Verificar a execução, a navegação e a apresentação das telas em diferentes condições de uso. |

Nos fluxos integrados, também serão verificadas as respostas dos serviços utilizados pelo aplicativo.

## Registro e Acompanhamento dos Resultados

Os testes serão documentados no Registro de Testes de Software, com cenário, responsável, data, versão do aplicativo, dispositivo, dados necessários à repetição, resultado e evidências, sem expor informações pessoais ou credenciais.

Quando necessário, poderão ser utilizadas capturas de tela e registros dos erros para facilitar a identificação do problema.

As correções serão acompanhadas pelo GitHub Projects e, após sua implementação, os cenários afetados deverão ser executados novamente.

Esse acompanhamento permitirá verificar a evolução do sistema e identificar quais funcionalidades foram validadas antes da entrega final.

## Considerações Finais

O Plano de Testes de Software do Bem Próximo busca garantir que as funcionalidades do aplicativo sejam verificadas de acordo com os requisitos estabelecidos.

A realização dos testes ao longo do desenvolvimento permitirá identificar problemas de funcionamento, corrigir falhas e melhorar a integração entre as diferentes partes da aplicação.

Com isso, a equipe pretende entregar um aplicativo mais estável, seguro e adequado às necessidades dos usuários que desejam doar ou receber itens.