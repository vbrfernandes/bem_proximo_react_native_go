# Especificações do Projeto

<span style="color:red">Pré-requisitos: <a href="01-Documentação de Contexto.md"> Documentação de Contexto</a></span>

Esta especificação reúne os perfis atendidos pelo Bem Próximo, as histórias de usuário, os processos de doação, os requisitos e as restrições conhecidas. A modelagem apresenta os principais fluxos do aplicativo móvel, enquanto as tabelas registram as funcionalidades e condições de qualidade esperadas. O documento serve como referência para o planejamento, o desenvolvimento e a validação do escopo do projeto.

## Personas

O projeto define quatro perfis de usuários: pessoas físicas, empresas, organizações sociais e pessoas que necessitam de doações. Esses grupos orientam as funcionalidades de cadastro, publicação, busca, contato e acompanhamento no aplicativo. Como não foram fornecidos dados individuais, os perfis são apresentados apenas com as informações documentadas, sem características fictícias.

| Perfil | Descrição | Necessidades |
|--------|-----------|-------------|
| Pessoa física doadora (CPF) | Cidadão que deseja realizar doações. | Ajudar pessoas necessitadas, destinar itens excedentes e, quando aplicável, buscar dedução no Imposto de Renda. |
| Empresa doadora (CNPJ) | Instituição com fins lucrativos interessada em ações de doação. | Ajudar quem precisa, realizar ações voluntárias, fortalecer a imagem pública e, quando aplicável, buscar dedução no Imposto de Renda. |
| ONG ou instituição religiosa (CNPJ) | Instituição sem fins lucrativos, organização governamental ou grupo religioso. | Apoiar pessoas necessitadas e fortalecer o bem-estar da comunidade. |
| Pessoa física donatária (CPF) | Cidadão em situação de necessidade ou vulnerabilidade. | Receber itens que contribuam para a melhoria de sua qualidade de vida. |

<img src="img/persona1.jpeg" alt="Persona 1" width="100%">
<img src="img/persona2.jpeg" alt="Persona 2" width="100%">
<img src="img/persona3.jpeg" alt="Persona 3" width="100%">
<img src="img/persona4.jpeg" alt="Persona 4" width="100%">
<img src="img/persona5.jpeg" alt="Persona 5" width="100%">

## Histórias de Usuário

| EU COMO... `PERSONA` | QUERO/PRECISO ... `FUNCIONALIDADE` | PARA ... `MOTIVO/VALOR` |
|----------------------|-------------------------------------|-------------------------|
| **HU-01 — Donatário — instituição religiosa (CNPJ)** | Criar uma campanha de arrecadação de agasalhos, informando quais itens são necessários, quantidades, tamanhos aceitos, prazo da campanha e local ou forma de entrega. | Divulgar uma necessidade específica à comunidade, acompanhar o que já foi arrecadado e evitar receber itens em excesso ou que não atendam à campanha. |
| **HU-02 — Donatário — ONG (CNPJ)** | Cadastrar uma lista atualizada de itens necessários, indicando prioridade, quantidade e se a necessidade é pontual ou recorrente. | Permitir que potenciais doadores saibam exatamente do que a instituição precisa naquele momento e direcionem suas doações de forma mais eficiente. |
| **HU-03 — Donatário — ONG ou instituição religiosa (CNPJ)** | Disponibilizar para outras instituições itens recebidos em quantidade superior à minha necessidade. | Evitar que doações fiquem paradas ou sejam desperdiçadas e permitir que outra instituição que esteja precisando desses itens possa utilizá-los. |
| **HU-04 — Doador (CPF)** | Informar quais itens tenho disponíveis para doação e encontrar instituições próximas que estejam precisando especificamente desses itens. | Destinar objetos em bom estado para quem realmente necessita, sem precisar procurar individualmente instituições e entrar em contato com cada uma delas. |
| **HU-05 — Doador (CNPJ)** | Cadastrar lotes de produtos excedentes ou próximos da retirada de estoque e identificar instituições interessadas em recebê-los. | Evitar desperdício, liberar espaço de armazenamento e direcionar produtos utilizáveis para organizações que possam aproveitá-los. |
| **HU-06 — Doador ou donatário** | Poder entrar em contato com a outra parte interessada na doação. | Combinar informações necessárias para sua realização, como disponibilidade, retirada e entrega dos itens. |
| **HU-07 — Doador ou donatário** | Acompanhar minhas doações e solicitações e consultar as que já foram concluídas. | Saber a situação das negociações atuais e manter um registro das doações que realizei ou recebi. |
| **HU-08 — Usuário do Bem Próximo** | Reportar uma solicitação ou oferta que considere suspeita, inadequada ou irregular. | Contribuir para que conteúdos incompatíveis com a finalidade da plataforma sejam identificados e analisados. |
| **HU-09 — Usuário do Bem Próximo** | Criar minha conta de acordo com meu perfil, acessar o aplicativo de forma segura e gerenciar meus dados pessoais, incluindo alterar meu e-mail e minha senha. | Utilizar as funcionalidades da plataforma mantendo minhas informações atualizadas e protegidas. |
| **HU-10 — Doador ou donatário** | Publicar e gerenciar necessidades, itens disponíveis e campanhas de arrecadação. | Permitir que recursos disponíveis sejam direcionados às pessoas e instituições que realmente precisam deles. |
| **HU-11 — Usuário interessado em doar ou receber doações** | Visualizar necessidades, ofertas, campanhas e instituições e pesquisá-las utilizando filtros, localização e mapa. | Encontrar de maneira rápida aquilo que é mais relevante e próximo de mim. |
| **HU-12 — Usuário do Bem Próximo** | Confirmar minha conta por e-mail e acessar o aplicativo utilizando e-mail e senha. | Garantir que somente usuários autenticados possam acessar suas contas e utilizar as funcionalidades vinculadas ao seu perfil. |
| **HU-13 — Doador ou donatário responsável por uma publicação** | Editar ou cancelar solicitações, ofertas e campanhas que eu tenha criado. | Manter as informações publicadas atualizadas e retirar conteúdos que não sejam mais válidos ou necessários. |
| **HU-14 — Usuário do Bem Próximo** | Consultar os detalhes de uma solicitação, oferta ou campanha, incluindo informações sobre o item, quantidade, responsável, localização e situação atual. | Avaliar se aquela oportunidade de doação atende ao que procuro antes de entrar em contato ou iniciar uma negociação. |
| **HU-15 — Usuário interessado em doar ou receber doações** | Pesquisar, filtrar e ordenar solicitações e ofertas por palavra-chave, categoria, localização, prioridade e proximidade. | Encontrar com mais rapidez as oportunidades de doação mais relevantes para minha necessidade ou disponibilidade. |


## Modelagem do Processo de Negócio 

### Análise da Situação Atual

Atualmente, quem deseja realizar uma doação costuma recorrer a diferentes canais para encontrar pessoas ou organizações que precisam de ajuda, como redes sociais, páginas na internet, grupos de mensagens e contatos individuais. Ao encontrar uma necessidade, o doador precisa entrar em contato com a pessoa ou organização responsável para verificar se a demanda ainda existe e combinar a doação. Da mesma forma, quem precisa receber doações utiliza esses meios para divulgar suas necessidades e tentar alcançar possíveis doadores.

Como essas informações ficam espalhadas entre diferentes canais, nem sempre é fácil saber quais demandas ainda estão ativas, quais itens são necessários ou encontrar iniciativas próximas. O contato entre doadores e donatários também pode acontecer por diferentes meios, tornando o processo menos direto. Diante dessas dificuldades, o Bem Próximo propõe reunir as necessidades e oportunidades de doação em um único ambiente, facilitando a localização de demandas e o contato entre quem deseja doar e quem precisa receber.

### Descrição Geral da Proposta

O Bem Próximo será um aplicativo móvel para Android e iOS que conecta doadores e donatários, reunindo em um mesmo ambiente informações sobre necessidades e oportunidades de doação. Pelo aplicativo, será possível publicar necessidades e ofertas, consultar as demandas disponíveis e localizar opções por meio de pesquisa, filtros ou mapa. O doador poderá verificar as informações da necessidade e entrar em contato com o responsável para combinar a retirada ou entrega dos itens, enquanto quem publicou poderá acompanhar, editar ou cancelar sua solicitação. O uso da localização será opcional e dependerá da autorização do usuário.

A proposta busca facilitar um processo que atualmente depende da consulta a diferentes canais para encontrar e divulgar necessidades. Com as informações reunidas no aplicativo, a busca por demandas compatíveis e próximas se torna mais direta, reduzindo a necessidade de procurar em diferentes redes sociais, páginas ou grupos de mensagens. A pesquisa, os filtros e o mapa auxiliam na localização das necessidades, enquanto a comunicação pelo aplicativo concentra o contato entre os participantes. Após a realização da doação, ela poderá ser confirmada e registrada no histórico, reunindo em um mesmo fluxo etapas que hoje podem acontecer por diferentes meios.

O sistema também permitirá acompanhar o status das solicitações e doações, registrar o histórico das interações, confirmar a realização das doações, realizar avaliações e reportar irregularidades.

---

## Processo 1 – Cadastro e divulgação de necessidades

No primeiro processo, o usuário acessa o aplicativo e realiza o cadastro ou login. Após a autenticação, o donatário pode cadastrar uma necessidade, informando os dados necessários para sua publicação. Também poderá cadastrar itens disponíveis ou criar campanhas de arrecadação.

A localização é opcional e depende da autorização do usuário. Após a publicação, o responsável poderá visualizar os detalhes, acompanhar o status, editar ou cancelar a solicitação, oferta ou campanha.

```mermaid
%%{init: {"flowchart": {"curve": "linear"}} }%%
flowchart LR
    inicio((Início)) --> acesso[Entrar ou cadastrar-se]

    acesso --> autenticacao{Conta autenticada?}

    autenticacao -->|Não| cadastro[Realizar cadastro]
    cadastro --> confirmacao[Confirmar conta]
    confirmacao --> acesso

    autenticacao -->|Sim| conta[Gerenciar conta]

    conta --> tipo{O que deseja publicar?}

    tipo -->|Necessidade| necessidade[Registrar necessidade]
    tipo -->|Item disponível| item[Registrar item para doação]
    tipo -->|Campanha| campanha[Criar campanha de arrecadação]

    necessidade --> localizacao{Usar localização?}
    item --> localizacao
    campanha --> localizacao

    localizacao -->|Sim| autorizar[Autorizar localização]
    localizacao -->|Não| publicar[Publicar]

    autorizar --> publicar

    publicar --> detalhes[Visualizar detalhes]
    detalhes --> gerenciamento{Deseja alterar publicação?}

    gerenciamento -->|Editar| editar[Editar publicação]
    editar --> publicar

    gerenciamento -->|Cancelar| cancelar[Cancelar publicação]
    gerenciamento -->|Não| acompanhar[Acompanhar status]

    cancelar --> fim((Fim))
    acompanhar --> fim
```

---

## Processo 2 – Localização e realização da doação

No segundo processo, o doador consulta necessidades, itens disponíveis ou campanhas por meio de pesquisa, filtros ou mapa. Após selecionar uma oportunidade, pode visualizar seus detalhes e entrar em contato com o responsável.

Os participantes combinam a forma de retirada ou entrega dos itens. Após a realização da doação, o responsável confirma a operação e o sistema atualiza seu status e registra o histórico. Os participantes também podem avaliar a experiência ou reportar irregularidades.

```mermaid
%%{init: {"flowchart": {"curve": "linear"}} }%%
flowchart LR
    inicio2((Início)) --> consultar[Consultar oportunidades]

    consultar --> pesquisar[Pesquisar, filtrar ou usar o mapa]

    pesquisar --> detalhes2[Visualizar detalhes da solicitação, item ou campanha]

    detalhes2 --> oportunidade{Deseja realizar a doação?}

    oportunidade -->|Não| consultar

    oportunidade -->|Sim| contato[Entrar em contato com o responsável]

    contato --> combinar[Combinar retirada ou entrega]

    combinar --> realizar[Realizar doação]

    realizar --> confirmar[Confirmar realização da doação]

    confirmar --> status[Atualizar status]

    status --> historico[Registrar no histórico]

    historico --> avaliacao{Deseja avaliar?}

    avaliacao -->|Sim| avaliar[Registrar avaliação e feedback]
    avaliacao -->|Não| irregularidade{Deseja reportar irregularidade?}

    avaliar --> irregularidade

    irregularidade -->|Sim| reportar[Registrar denúncia ou irregularidade]
    irregularidade -->|Não| fim2((Fim))

    reportar --> fim2
```

## Indicadores de Desempenho

Os indicadores de desempenho do **Bem Próximo** foram definidos com o objetivo de acompanhar os principais resultados relacionados ao processo de doação e à utilização da aplicação. Os indicadores consideram informações geradas pelas funcionalidades de publicação de necessidades e ofertas, comunicação entre usuários, confirmação das doações e avaliação das experiências.

A definição dos indicadores busca permitir o acompanhamento quantitativo do funcionamento da solução, possibilitando identificar o nível de efetividade das conexões realizadas, o tempo necessário para iniciar uma interação, a conclusão das doações e a percepção dos usuários sobre o processo.

| **Indicador** | **Objetivos** | **Descrição** | **Cálculo** | **Fonte dados** | **Perspectiva** |
|---|---|---|---|---|---|
| **Taxa de necessidades atendidas** | Avaliar a efetividade do aplicativo na conexão entre necessidades e doações. | Percentual de necessidades cadastradas que resultaram em uma doação concluída. | (Necessidades atendidas ÷ Necessidades encerradas) × 100 | Necessidade / Doação | Clientes |
| **Taxa de conversão de contato em doação** | Avaliar a capacidade da plataforma de transformar contatos em ações concretas de doação. | Percentual dos contatos iniciados entre usuários que resultaram em uma doação confirmada. | (Doações confirmadas ÷ Contatos iniciados) × 100 | Contato / Doação | Processos internos |
| **Tempo médio até o primeiro contato** | Reduzir o tempo necessário para aproximar doadores e donatários. | Tempo médio entre a publicação de uma necessidade ou oferta e o primeiro contato realizado por outro usuário. | Σ tempo até primeiro contato ÷ quantidade de publicações com contato | Publicação / Contato | Processos internos |
| **Taxa de doações confirmadas** | Acompanhar a efetivação das oportunidades de doação cadastradas. | Percentual das oportunidades de doação que tiveram sua realização confirmada pelos participantes. | (Doações confirmadas ÷ Oportunidades de doação) × 100 | Doação / Status | Processos internos |
| **Índice de satisfação dos usuários** | Avaliar a percepção dos usuários sobre as interações realizadas na plataforma. | Média das avaliações registradas após a realização de uma doação. | Soma das avaliações ÷ quantidade de avaliações | Avaliação / Usuário | Clientes |
| **Taxa de publicações atualizadas** | Manter as informações disponíveis na plataforma atualizadas e confiáveis. | Percentual de solicitações, ofertas e campanhas que permanecem com informações atualizadas durante o período analisado. | (Publicações atualizadas ÷ Publicações ativas) × 100 | Publicação / Usuário | Aprendizado e Crescimento |

Os indicadores apresentados permitem acompanhar diferentes aspectos do desempenho do **Bem Próximo**, desde a publicação das necessidades e ofertas até a efetivação das doações e a avaliação da experiência dos participantes. Dessa forma, os dados registrados pela aplicação poderão ser utilizados para identificar oportunidades de melhoria e acompanhar a evolução do processo de conexão entre doadores e donatários.

## Requisitos

As tabelas que se seguem apresentam os requisitos funcionais e não funcionais que detalham o escopo do projeto. 

### Requisitos Funcionais

| ID | Nome | Descrição | Prioridade | MoSCoW |
|----|------|-----------|------------|--------|
| RF-01 | Cadastro de usuários | O sistema deve permitir o cadastro de usuários, diferenciando contas de pessoa física (CPF) e pessoa jurídica (CNPJ), incluindo ONGs e instituições, conforme o perfil cadastrado. | Alta | Must Have |
| RF-02 | Confirmação e autenticação | O sistema deve permitir confirmação de conta por e-mail e login com e-mail e senha. | Alta | Must Have |
| RF-03 | Gerenciamento de conta | O sistema deve permitir que o usuário visualize, edite seus dados cadastrais, altere senha, altere o e-mail da conta (com confirmação por código no e-mail atual e no novo) e solicite exclusão da conta. | Média | Should Have |
| RF-04 | Registro de necessidades | O sistema deve permitir que o donatário cadastre itens necessários, informando descrição, categoria, quantidade, prioridade e recorrência. | Alta | Must Have |
| RF-05 | Registro de itens disponíveis | O sistema deve permitir que o doador registre itens, produtos disponíveis para doação, informando descrição, categoria e quantidade. | Alta | Must Have |
| RF-06 | Campanhas de arrecadação | O sistema deve permitir que o donatário crie campanhas de arrecadação, informando título, descrição, período, itens necessários e forma de entrega. | Média | Should Have |
| RF-07 | Edição e cancelamento | O sistema deve permitir que o responsável edite ou cancele solicitações, campanhas ou ofertas criadas por ele. | Média | Should Have |
| RF-08 | Detalhes da solicitação ou oferta | O sistema deve exibir detalhes de solicitações, campanhas e ofertas, incluindo item, responsável, localização, quantidade e situação atual. | Alta | Must Have |
| RF-09 | Visualização de doações | O sistema deve permitir visualizar solicitações, campanhas, ofertas e instituições disponíveis para doação. | Alta | Must Have |
| RF-10 | Pesquisa, filtros e ordenação | O sistema deve permitir pesquisar, filtrar e ordenar solicitações/ofertas por palavra-chave, categoria, localização, prioridade e proximidade. | Média | Should Have |
| RF-11 | Mapa e geolocalização | O sistema deve exibir solicitações, ofertas ou instituições em mapas com marcadores geográficos e permitir uso da localização atual do usuário. | Média | Should Have |
| RF-12 | Comunicação entre usuários | O sistema deve permitir comunicação direta entre doadores e donatários por chat ou mensagem. | Média | Should Have |
| RF-13 | Confirmação da doação | O sistema deve permitir confirmar a realização da doação e atualizar seu status para concluída. | Alta | Must Have |
| RF-14 | Acompanhamento de status | O sistema deve permitir acompanhar a situação de solicitações, campanhas, ofertas e doações. | Alta | Must Have |
| RF-15 | Histórico de doações | O sistema deve registrar e disponibilizar o histórico de doações realizadas e recebidas pelo usuário. | Média | Should Have |
| RF-16 | Reporte de irregularidades | O sistema deve permitir reportar solicitações, campanhas ou ofertas suspeitas, inadequadas ou irregulares. | Média | Should Have |
| RF-17 | Avaliações e feedbacks | O sistema deve permitir avaliações e feedbacks sobre doações ou instituições. | Baixa | Could Have |

### Requisitos não Funcionais

| ID | Nome | Descrição | Prioridade | MoSCoW |
|----|------|-----------|------------|--------|
| RNF-01 | Responsividade | O sistema deve possuir interface responsiva, adaptando-se adequadamente a diferentes tamanhos de tela. | Alta | Must Have |
| RNF-02 | Usabilidade | A interface deve permitir que os usuários realizem as principais operações de forma simples e compreensível, sem treinamento prévio. | Alta | Must Have |
| RNF-03 | Consistência da interface | A interface deve manter consistência visual e de navegação entre as diferentes telas da aplicação. | Alta | Must Have |
| RNF-04 | Acessibilidade | A interface deve seguir princípios básicos de acessibilidade, incluindo contraste adequado, campos identificados e botões compreensíveis. | Média | Should Have |
| RNF-05 | Tratamento de erros | O sistema deve apresentar mensagens de erro claras quando uma operação não puder ser concluída. | Média | Should Have |
| RNF-06 | Compatibilidade | A aplicação deve ser compatível, caso seja aplicativo móvel, com Android e iOS nas versões suportadas pelo projeto. | Alta | Must Have |
| RNF-07 | Desempenho | Consultas, pesquisas, filtros e mapas devem possuir tempo de resposta adequado, sem comprometer a navegação. | Média | Should Have |
| RNF-08 | Segurança das credenciais | O sistema deve proteger credenciais e dados pessoais, não armazenando senhas em texto simples. | Alta | Must Have |
| RNF-09 | Controle de acesso | O sistema deve garantir que usuários somente alterem dados, solicitações e publicações para os quais possuam autorização. | Alta | Must Have |
| RNF-10 | Privacidade e localização | O sistema deve tratar dados pessoais e de localização respeitando a privacidade e solicitando permissão antes de acessar a localização do usuário. | Alta | Must Have |
| RNF-11 | Integridade dos dados | O sistema deve evitar registros inconsistentes ou alterações indevidas em usuários, solicitações, doações e status. | Alta | Must Have |
| RNF-12 | Disponibilidade | O sistema deve permanecer disponível, exceto em manutenções programadas ou indisponibilidade de serviços externos. | Média | Should Have |
| RNF-13 | Manutenibilidade | O código deve possuir organização modular e manutenível, facilitando correções, testes e evolução. | Média | Should Have |
| RNF-14 | Consumo de APIs externas | O sistema pode consumir dados de APIs ou bases de ONGs de forma assíncrona e consistente, quando disponível. | Baixa | Could Have |

### Priorização dos Requisitos

Para a priorização dos requisitos foi utilizada a técnica MoSCoW, classificando-os em Must Have (essenciais para o funcionamento da solução), Should Have (importantes, mas não indispensáveis para a primeira entrega), Could Have (desejáveis, caso haja disponibilidade) e Won't Have (não contemplados nesta versão). A classificação foi definida considerando a importância de cada requisito para a entrega do Bem Próximo.

## Restrições

O projeto está restrito pelos itens apresentados na tabela a seguir. Esses limites orientam as decisões de tecnologia, interface e escopo funcional do Bem Próximo. A solução é voltada a aplicativos móveis e à intermediação de doações de itens físicos, sem incluir pagamentos.

| ID | Restrição |
|----|-----------|
| RE-01 | A solução deverá ser desenvolvida como aplicativo móvel em React Native. |
| RE-02 | O aplicativo deverá considerar Android e iOS nas versões suportadas pelo projeto. |
| RE-03 | O acesso à localização dependerá de autorização explícita do usuário e da disponibilidade do recurso no dispositivo. |
| RE-04 | O escopo principal está direcionado à doação de itens físicos, e não à intermediação de pagamentos. |
| RE-05 | O projeto deverá ser entregue no período definido para o semestre. |


## Diagrama de Casos de Uso

O diagrama de casos de uso apresenta os principais atores e funcionalidades do **Bem Próximo**, relacionando os tipos de conta disponíveis no sistema aos requisitos funcionais definidos para a aplicação.

No Bem Próximo, **doador** e **donatário** não são tipos fixos de conta. Esses termos representam papéis assumidos pelo usuário conforme a ação realizada na plataforma. Dessa forma, qualquer conta cadastrada pode tanto disponibilizar itens para doação quanto registrar necessidades e receber doações.

A estrutura dos usuários considerada no projeto é:

- **Usuário** — representação geral de qualquer pessoa ou organização cadastrada;
- **Usuário CPF** — conta vinculada a uma pessoa física;
- **Usuário CNPJ** — conta vinculada a uma pessoa jurídica;
- **ONG** — especialização de uma conta CNPJ;
- **Instituição** — especialização de uma conta CNPJ.

### Diagrama

A imagem abaixo apresenta o diagrama de casos de uso do Bem Próximo, contemplando os tipos de conta, a fronteira do sistema e os requisitos funcionais associados às principais funcionalidades.

![Diagrama de Casos de Uso do Bem Próximo](img/diagrama%20%20caso%20de%20uso.png)

### Código-fonte do diagrama

O diagrama também é mantido em **Mermaid**, permitindo sua edição e atualização ao longo do desenvolvimento do projeto.

```mermaid
flowchart LR
    %% =====================================================
    %% DIAGRAMA DE CASOS DE USO — BEM PRÓXIMO
    %% Regra: qualquer conta pode atuar como doadora ou donatária.
    %% Doador e donatário são papéis, não tipos fixos de conta.
    %% =====================================================

    %% -------------------------
    %% ATORES / TIPOS DE CONTA
    %% -------------------------
    U["👤 Usuário"]
    CPF["👤 Usuário CPF"]
    CNPJ["🏢 Usuário CNPJ"]
    ONG["🏢 ONG"]
    INST["🏛️ Instituição"]

    CPF -. "é um" .-> U
    CNPJ -. "é um" .-> U
    ONG -. "é um" .-> CNPJ
    INST -. "é um" .-> CNPJ

    REGRA["Qualquer conta pode atuar como<br/><b>doadora</b> ou <b>donatária</b><br/>conforme a ação realizada"]
    REGRA -.-> U

    %% -------------------------
    %% SISTEMA
    %% -------------------------
    subgraph BP["Bem Próximo"]
        direction TB

        subgraph CONTA["Conta e Acesso"]
            direction TB
            RF01(["RF-01<br/>Cadastrar conta"])
            RF02(["RF-02<br/>Confirmar conta e autenticar"])
            RF03(["RF-03<br/>Gerenciar conta"])
        end

        subgraph PUB["Publicações"]
            direction TB
            RF04(["RF-04<br/>Registrar necessidade"])
            RF05(["RF-05<br/>Registrar item disponível"])
            RF06(["RF-06<br/>Criar campanha de arrecadação"])
            RF07(["RF-07<br/>Editar ou cancelar publicação"])
        end

        subgraph CONS["Consulta e Localização"]
            direction TB
            RF09(["RF-09<br/>Visualizar oportunidades"])
            RF10(["RF-10<br/>Pesquisar, filtrar e ordenar"])
            RF11(["RF-11<br/>Consultar mapa e proximidade"])
            RF08(["RF-08<br/>Consultar detalhes"])

            RF10 -. "«extend»" .-> RF09
            RF11 -. "«extend»" .-> RF09
            RF08 -. "«extend»" .-> RF09
        end

        subgraph DOACAO["Interação e Doação"]
            direction TB
            RF12(["RF-12<br/>Comunicar-se com outro usuário"])
            RF13(["RF-13<br/>Confirmar doação"])
            RF14(["RF-14<br/>Acompanhar status"])
            RF15(["RF-15<br/>Consultar histórico"])
        end

        subgraph SEG["Segurança e Confiança"]
            direction TB
            RF16(["RF-16<br/>Reportar irregularidade"])
            RF17(["RF-17<br/>Avaliar doação ou instituição"])
        end
    end

    %% -------------------------
    %% ASSOCIAÇÕES DO USUÁRIO
    %% -------------------------
    U --> RF01
    U --> RF02
    U --> RF03

    U --> RF04
    U --> RF05
    U --> RF06
    U --> RF07

    U --> RF08
    U --> RF09
    U --> RF10
    U --> RF11

    U --> RF12
    U --> RF13
    U --> RF14
    U --> RF15

    U --> RF16
    U --> RF17

    %% -------------------------
    %% ESTILO
    %% -------------------------
    classDef actor fill:#0b3558,stroke:#2f81f7,color:#ffffff,stroke-width:1.5px;
    classDef usecase fill:#0b3558,stroke:#2f81f7,color:#ffffff,stroke-width:1.5px;
    classDef note fill:#fff8c5,stroke:#d4a72c,color:#24292f,stroke-width:1.5px;

    class U,CPF,CNPJ,ONG,INST actor;
    class RF01,RF02,RF03,RF04,RF05,RF06,RF07,RF08,RF09,RF10,RF11,RF12,RF13,RF14,RF15,RF16,RF17 usecase;
    class REGRA note;

    style BP fill:#161b22,stroke:#8b949e,color:#ffffff,stroke-width:1.5px
    style CONTA fill:#21262d,stroke:#30363d,color:#ffffff
    style PUB fill:#21262d,stroke:#30363d,color:#ffffff
    style CONS fill:#21262d,stroke:#30363d,color:#ffffff
    style DOACAO fill:#21262d,stroke:#30363d,color:#ffffff
    style SEG fill:#21262d,stroke:#30363d,color:#ffffff

    linkStyle default stroke:#2f81f7,stroke-width:1.2px;
```

### Cobertura dos Casos de Uso

| Requisito | Caso de uso | Ator |
|-----------|-------------|------|
| **RF-01** | Cadastrar conta | Usuário |
| **RF-02** | Confirmar conta e autenticar | Usuário |
| **RF-03** | Gerenciar conta | Usuário |
| **RF-04** | Registrar necessidade | Usuário |
| **RF-05** | Registrar item disponível para doação | Usuário |
| **RF-06** | Criar campanha de arrecadação | Usuário |
| **RF-07** | Editar ou cancelar publicação | Usuário |
| **RF-08** | Consultar detalhes da publicação | Usuário |
| **RF-09** | Visualizar oportunidades de doação | Usuário |
| **RF-10** | Pesquisar, filtrar e ordenar | Usuário |
| **RF-11** | Consultar mapa e proximidade | Usuário |
| **RF-12** | Comunicar-se com outro usuário | Usuário |
| **RF-13** | Confirmar realização da doação | Usuário |
| **RF-14** | Acompanhar status | Usuário |
| **RF-15** | Consultar histórico de doações | Usuário |
| **RF-16** | Reportar irregularidade | Usuário |
| **RF-17** | Avaliar doação ou instituição | Usuário |

> **Regra de negócio:** qualquer conta cadastrada pode assumir o papel de **doadora** ou **donatária**, independentemente de ser uma conta CPF, CNPJ, ONG ou instituição. O papel é determinado pela ação realizada no processo de doação.




# Matriz de Rastreabilidade

A matriz de rastreabilidade do **Bem Próximo** foi elaborada para permitir a visualização das relações entre os principais artefatos do projeto, incluindo problema, objetivos, histórias de usuário, requisitos funcionais, requisitos não funcionais, restrições e issues do GitHub.

A matriz foi estruturada no formato **quadrado**, permitindo identificar de forma visual as relações diretas e indiretas existentes entre os diferentes elementos do projeto.

Devido à quantidade de informações e à dimensão da matriz, ela foi disponibilizada em uma página própria da documentação para facilitar sua visualização e navegação.

➡️ **[Acessar a Matriz de Rastreabilidade completa](./14-Matriz%20de%20Rastreabilidade.md)**

### Legenda da matriz

- `●` — representa o próprio artefato na diagonal principal;
- `X` — representa uma relação direta entre os artefatos;
- `O` — representa uma relação de apoio ou relação indireta.


# Gerenciamento de Projeto

O gerenciamento do projeto **Bem Próximo** envolve o planejamento, a organização e o acompanhamento das atividades necessárias para o desenvolvimento da aplicação móvel. O projeto considera aspectos relacionados ao escopo, cronograma, qualidade, recursos, comunicação, riscos e integração entre as diferentes etapas de desenvolvimento.

Para organizar o trabalho da equipe, são utilizados o **GitHub** para versionamento do código e da documentação, o **GitHub Projects** para acompanhamento das atividades e o **Figma** para elaboração e validação das interfaces. O desenvolvimento é dividido em períodos menores de trabalho, permitindo acompanhar o progresso das funcionalidades e realizar ajustes ao longo do semestre.

## Gerenciamento de Tempo

O desenvolvimento do Bem Próximo é organizado em **sprints semanais**, com as atividades registradas no GitHub Projects e acompanhadas por meio de um quadro Kanban. Essa organização permite dividir o desenvolvimento em entregas menores, distribuir responsabilidades entre os integrantes e acompanhar continuamente o andamento do aplicativo.

O cronograma de construção do aplicativo foi planejado para o período de **setembro a dezembro de 2026**, acompanhando a evolução das etapas acadêmicas sem utilizar as datas das entregas como divisão direta das atividades de desenvolvimento.

O período principal de construção está concentrado entre **08/09/2026 e 04/12/2026**. O intervalo entre **07/12/2026 e 15/12/2026**, data prevista para o encerramento do semestre, fica reservado para eventuais ajustes, correções, revisão da documentação e suporte à apresentação final.

### Planejamento das atividades

| Atividade | Descrição | Período previsto | Dependência |
|---|---|---|---|
| **A** | Planejamento técnico e organização do backlog | 08/09 a 11/09 | — |
| **B** | Refinamento dos requisitos e definição de critérios de aceite | 14/09 a 18/09 | A |
| **C** | Prototipação e validação das principais interfaces | 21/09 a 02/10 | B |
| **D** | Definição da arquitetura, ambiente de desenvolvimento e contratos da API com mocks | 21/09 a 02/10 | B |
| **E** | Construção da estrutura inicial do aplicativo, navegação e integração básica de dados | 28/09 a 02/10 | B |
| **F** | Desenvolvimento das funcionalidades principais | 05/10 a 30/10 | C, D e E |
| **G** | Desenvolvimento das funcionalidades complementares e integração dos módulos | 03/11 a 20/11 | F |
| **H** | Testes funcionais, testes de usabilidade e correção de defeitos | 09/11 a 27/11 | F |
| **I** | Estabilização da aplicação, revisão geral e preparação da versão final | 30/11 a 04/12 | G e H |
| **J** | Período de contingência para ajustes finais | 07/12 a 15/12 | I |

As atividades de desenvolvimento não são executadas de forma totalmente sequencial. Algumas delas ocorrem em paralelo, principalmente a prototipação, a preparação da arquitetura, a implementação e os testes. Essa organização permite que problemas sejam identificados durante o desenvolvimento, evitando concentrar todas as validações somente no final do projeto.

### Diagrama de rede

O diagrama de rede representa as principais relações de precedência entre as atividades previstas para a construção do aplicativo. Ele permite visualizar quais atividades dependem da conclusão de etapas anteriores e quais podem ser executadas em paralelo durante o desenvolvimento.

![Diagrama de rede do cronograma de desenvolvimento do Bem Próximo](img/mermaid-diagram%20%281%29.png)

```mermaid
flowchart LR

    A["A · Planejamento técnico<br/>e backlog"]

    B["B · Refinamento<br/>dos requisitos"]

    C["C · Prototipação<br/>e validação da interface"]

    D["D · Arquitetura, ambiente<br/>e contratos com mocks"]

    E["E · Estrutura inicial<br/>do aplicativo"]

    F["F · Desenvolvimento das<br/>funcionalidades principais"]

    G["G · Funcionalidades complementares<br/>e integração"]

    H["H · Testes de funcionalidades,<br/>usabilidade e correções"]

    I["I · Estabilização<br/>e versão final"]

    J["J · Contingência<br/>e ajustes finais"]

    A --> B

    B --> C
    B --> D
    B --> E

    C --> F
    D --> F
    E --> F

    F --> G
    F --> H

    G --> I
    H --> I

    I --> J

    classDef planejamento fill:#E8F1F5,stroke:#39758C,color:#183B4A,stroke-width:2px;
    classDef desenvolvimento fill:#E8F5EC,stroke:#2E7D32,color:#1B4D20,stroke-width:2px;
    classDef teste fill:#FFF4D6,stroke:#B7791F,color:#68420C,stroke-width:2px;
    classDef finalizacao fill:#F3E8FF,stroke:#7E57C2,color:#4527A0,stroke-width:2px;

    class A,B,C,D planejamento;
    class E,F,G desenvolvimento;
    class H teste;
    class I,J finalizacao;
```

A rede mostra que, após o planejamento técnico e o refinamento dos requisitos, algumas atividades podem ocorrer paralelamente. A prototipação das interfaces, a definição da arquitetura e a construção da estrutura inicial do aplicativo são desenvolvidas a partir dos requisitos definidos e fornecem a base necessária para a implementação das funcionalidades principais.

Após o desenvolvimento das funcionalidades principais, a equipe passa a trabalhar na integração dos módulos e no desenvolvimento das funcionalidades complementares. Nesse período também são iniciados os testes funcionais e de usabilidade, permitindo identificar e corrigir problemas antes da conclusão da aplicação.

A estabilização da versão final depende da conclusão das atividades de integração e dos testes. Após essa etapa, o período entre **07/12/2026 e 15/12/2026** permanece reservado como margem de contingência para correções, revisão da documentação e ajustes necessários antes do encerramento do semestre.

### Acompanhamento das atividades

O acompanhamento das atividades é realizado por meio do **GitHub Projects**, utilizando um fluxo baseado em Kanban. As issues registradas no repositório representam funcionalidades, atividades de documentação, melhorias e outras tarefas relacionadas ao desenvolvimento do projeto.

O quadro utiliza as seguintes etapas:

- **Backlog:** reúne o Product Backlog e novas atividades identificadas durante o projeto;
- **To Do:** contém as atividades selecionadas para execução;
- **Doing:** reúne as atividades que estão em desenvolvimento;
- **Review:** contém atividades concluídas que aguardam revisão;
- **Done:** reúne as atividades revisadas, testadas e consideradas concluídas.

A utilização de issues e do quadro de acompanhamento permite manter o histórico das atividades, identificar responsabilidades, acompanhar o progresso do desenvolvimento e relacionar as tarefas aos requisitos e demais artefatos produzidos durante o projeto.


## Gerenciamento de Equipe

Os integrantes e papéis informados para o projeto são apresentados na tabela a seguir. Anna Rodrigues e Helena Bretas atuam como Scrum Masters, apoiando a organização das atividades. A mesma composição foi informada para as equipes de desenvolvimento e design, permitindo colaboração entre as atividades técnicas e de interface.

| Papel | Responsáveis |
|-------|--------------|
| Scrum Masters | Anna Rodrigues; Helena Bretas |
| Equipe de Desenvolvimento | Anna Rodrigues; Arthur Vieira; Diego Alencar; Helena Bretas; Rodrigo Galvão; Vitor Fernandes |
| Equipe de Design | Anna Rodrigues; Arthur Vieira; Diego Alencar; Helena Bretas; Rodrigo Galvão; Vitor Fernandes |

## Gestão de Orçamento

O orçamento do projeto Bem Próximo foi elaborado considerando os principais recursos necessários para o desenvolvimento da aplicação em um cenário comercial. A estimativa contempla recursos humanos, equipamentos, infraestrutura, ferramentas e serviços necessários para a construção e disponibilização da solução.

| Recursos necessários | Valor estimado (R$) |
|---|---:|
| Recursos humanos | 48.000,00 |
| Hardware | 6.000,00 |
| Infraestrutura / Rede | 1.200,00 |
| Software e ferramentas | 1.000,00 |
| Serviços / Publicação | 1.800,00 |
| Reserva de contingência | 5.800,00 |
| **TOTAL** | **63.800,00** |

O maior custo estimado corresponde aos recursos humanos, considerando a atuação dos seis integrantes da equipe durante o período de desenvolvimento. Os custos de hardware abrangem equipamentos para desenvolvimento e testes da aplicação em dispositivos móveis, enquanto infraestrutura e serviços incluem recursos necessários para execução, testes e futura disponibilização da solução.

O projeto utiliza tecnologias como React Native, JavaScript/TypeScript, Go, Git, GitHub e Docker, que possuem opções gratuitas e reduzem os gastos com licenciamento. Os contratos da API e os mocks permitem desenvolver as telas antes da integração com o backend Go. A autenticação e o banco de dados utilizam o ambiente compartilhado do Supabase Cloud.

Observação: Os valores apresentados representam uma estimativa comercial do desenvolvimento do Bem Próximo. Como se trata de um projeto acadêmico desenvolvido pela própria equipe, utilizando ferramentas gratuitas e recursos já disponíveis, os custos efetivamente envolvidos são mínimos. O orçamento busca representar quanto a solução poderia custar em um cenário profissional.
