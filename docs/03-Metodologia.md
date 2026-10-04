
# Metodologia

Esta seção descreve a organização da equipe para a execução das tarefas do projeto e as ferramentas utilizadas para a manutenção dos códigos e demais artefatos.


## Gerenciamento de Projeto

A equipe adota uma abordagem baseada em metodologias ágeis, combinando práticas dos frameworks Scrum e Kanban para organizar as atividades do projeto. Essa escolha permite dividir o desenvolvimento em etapas incrementais, acompanhar o progresso das tarefas e manter a colaboração contínua entre os integrantes ao longo do projeto, pois como citam Amaral, Fleury e Isoni (2019, p. 68), seus benefícios são a:

“visão clara dos resultados a entregar; ritmo e disciplina necessários à execução; definição de papéis e responsabilidades dos integrantes do projeto (Scrum Owner, Scrum Master e Team); empoderamento dos membros da equipe de projetos para atingir o desafio; conhecimento distribuído e compartilhado de forma colaborativa; ambiência favorável para crítica às ideias e não às pessoas.”

O gerenciamento das atividades é realizado por meio de ferramentas online que permitem registrar tarefas, definir responsáveis e visualizar o progresso do projeto. Dessa forma, o fluxo de trabalho permanece organizado e alinhado com os objetivos definidos.

## Controle de Versão
A ferramenta de controle de versão adotada no projeto foi o
[Git](https://git-scm.com/), sendo que o [GitHub](https://github.com)
foi utilizado para hospedagem do repositório e gerenciamento do código-fonte.

O projeto segue a seguinte convenção para organização e utilização das branches:

- `main`: contém a **versão estável e final do sistema**, reunindo apenas funcionalidades já revisadas, testadas e aprovadas pela equipe.

- `release`: contém a **versão beta do sistema**, utilizada para integração, validação e realização de testes antes que as alterações sejam incorporadas à branch `main`.

As novas funcionalidades e correções devem ser integradas inicialmente à branch `release`. Após os testes e a validação da equipe, as alterações aprovadas poderão ser incorporadas à branch `main`, garantindo maior estabilidade para a versão principal do projeto.

Quanto à gerência de **issues** e **pull requests**, o projeto adota a seguinte convenção de identificação:

- `task-RFXX`: utilizado para identificar tarefas relacionadas a um requisito funcional específico.
- `tbp-RFXX`: utilizado para identificar itens de trabalho vinculados ao respectivo requisito funcional.

As **issues** são utilizadas para organizar e acompanhar as atividades relacionadas ao desenvolvimento do projeto. Cada issue representa uma tarefa específica e é vinculada ao **GitHub Projects**, utilizado pela equipe como quadro Kanban para gerenciamento do fluxo de trabalho.

Essa organização permite acompanhar de forma visual e estruturada o andamento das tarefas, os requisitos funcionais relacionados e o progresso geral do projeto.

### Divisão de Papéis

A equipe utiliza o Scrum como base para definição do processo de desenvolvimento.
- Scrum Master: Helena Bretas.
- Product Owner: Anna Flávia.
- Equipe de Desenvolvimento: Helena Bretas, Anna Flávia, Arthur Vieira, Rodrigo Duarte, Diego Alencar, Vitor de Barros.
- Equipe de Design: Helena Bretas, Vitor de Barros.

### Gerência de Commits

Os commits são realizados de forma frequente, utilizando mensagens objetivas, descritivas e padronizadas, com o objetivo de facilitar o acompanhamento e a rastreabilidade das alterações realizadas no projeto.

A equipe adota uma convenção de prefixos relacionada às categorias utilizadas nas issues:

- `feat`: desenvolvimento de uma nova funcionalidade, relacionado à etiqueta `feature`.
- `fix`: identificação e correção de erros no sistema, relacionado à etiqueta `bug`.
- `enhancement`: melhoria ou aperfeiçoamento de uma funcionalidade existente, relacionado à etiqueta `enhancement`.
- `docs`: criação, atualização ou melhoria da documentação, relacionado à etiqueta `documentation`.
- `test`: criação, execução ou manutenção de testes do sistema, relacionado à etiqueta `tests`.

A etiqueta `duplicate` não possui um prefixo específico para commits, pois é utilizada apenas para indicar que uma issue ou pull request já possui um registro equivalente existente.

As mensagens de commit devem apresentar, após o prefixo, uma descrição curta e objetiva da alteração realizada.

Exemplos:

- `feat: adiciona tela de cadastro de usuário`
- `fix: corrige validação do formulário de login`
- `enhancement: melhora layout da tela inicial`
- `docs: atualiza documentação dos requisitos`
- `test: adiciona testes para autenticação`

Essa padronização contribui para a organização do histórico do repositório e facilita a identificação do tipo de alteração realizada em cada commit.

### Gerência de Branches e Merges

O desenvolvimento do projeto é organizado a partir da branch `release`, que funciona como ambiente de integração e testes da versão beta do sistema. A branch `main` é reservada para versões estáveis, revisadas, testadas e aprovadas pela equipe.

Para cada nova atividade, funcionalidade, correção ou melhoria, é criada uma branch específica a partir da `release`, preferencialmente vinculada a uma issue do projeto.

A nomenclatura das branches segue a identificação adotada para as atividades relacionadas aos requisitos funcionais:

- `task-RFXX-descricao`: utilizado para branches relacionadas a tarefas de um requisito funcional específico.
- `tbp-RFXX-descricao`: utilizado para branches relacionadas a itens de trabalho vinculados ao respectivo requisito funcional.

Quando necessário, uma breve descrição da atividade pode ser acrescentada ao nome da branch.

Exemplos:

- `task-RF01-cadastro-usuario`
- `task-RF03-tela-login`
- `tbp-RF05-validacao-formulario`

Após a conclusão da atividade, é aberto um **pull request** para integração da branch de trabalho à branch `release`. O código é então revisado, integrado e submetido aos testes da equipe.

Após a validação da versão beta presente na `release`, é realizado um novo **pull request** para integração das alterações aprovadas à branch `main`.

O fluxo adotado pode ser representado da seguinte forma:

`branch de trabalho` → `release` → `main`

Esse processo permite maior controle sobre as alterações realizadas, melhora a rastreabilidade das atividades relacionadas aos requisitos funcionais e reduz o risco de alterações não testadas serem incorporadas à versão estável do sistema.



### Processo

Para o acompanhamento do desenvolvimento do projeto, a equipe utilizou a metodologia Scrum, organizada em sprints semanais. Cada tarefa identificada foi registrada e gerenciada por meio do GitHub Projects, que funcionou como quadro Kanban online, permitindo visibilidade total do progresso e controle sobre as atividades.
- `Backlog`: reúne as tarefas identificadas para desenvolvimento e representa o Product Backlog. Novas atividades identificadas ao longo do projeto também são adicionadas a esta lista.

- `To Do`: reúne as tarefas selecionadas para serem executadas na sprint atual, representando o Sprint Backlog.

- `Doing`: reúne as tarefas que estão atualmente em desenvolvimento.

- `Review`: reúne as tarefas que já foram concluidas que aguardam revisão.

- `Done`: reúne as tarefas concluídas, revisadas e aprovadas pela equipe após os testes e controles de qualidade necessários.


### Acompanhamento das Atividades e Contribuições da Equipe

O acompanhamento do Bem Próximo é realizado por meio do GitHub Projects, que permite organizar as atividades, distribuir responsabilidades e acompanhar o progresso das entregas. As issues são utilizadas para registrar as tarefas, enquanto os pull requests permitem acompanhar as alterações realizadas pelos integrantes e sua integração ao repositório.

Os registros apresentados a seguir documentam o andamento do projeto durante a Etapa 2, a distribuição das atividades e as contribuições da equipe.

#### Acompanhamento das atividades

O GitHub Projects é utilizado como quadro de acompanhamento, permitindo visualizar as atividades de acordo com seu estágio de desenvolvimento. As tarefas são organizadas entre as colunas Backlog, To Do, Doing, Review e Done, conforme o fluxo de trabalho estabelecido pela equipe.

A figura a seguir apresenta o quadro do projeto, registrando a distribuição das atividades no momento da captura. Esse registro permite identificar as tarefas pendentes, aquelas que estão em desenvolvimento, as que aguardam revisão e as que já foram concluídas.

![Quadro de acompanhamento do projeto](img/DOC-ACOMP01/quadro-github-projects-etapa-2.png)

*Figura – Quadro de acompanhamento do Bem Próximo no GitHub Projects.*

#### Distribuição das responsabilidades

As atividades são distribuídas entre os integrantes e registradas nas issues do GitHub. Cada tarefa possui informações sobre seu objetivo, as atividades previstas, os responsáveis e seu estágio de desenvolvimento.

Para documentar essa distribuição, foram realizados registros individuais das atividades atribuídas a cada integrante no GitHub Projects.

As figuras a seguir apresentam as responsabilidades registradas para cada participante durante a Etapa 2.

**Anna Flávia**

![Responsabilidades de Anna Flávia](img/DOC-ACOMP01/responsabilidades-equipe-etapa-2-anna.png)

*Figura – Atividades atribuídas a Anna Flávia.*

**Arthur Vieira**

![Responsabilidades de Arthur Vieira](img/DOC-ACOMP01/responsabilidades-equipe-etapa-2-arthur.png)

*Figura – Atividades atribuídas a Arthur Vieira.*

**Diego Alencar**

![Responsabilidades de Diego Alencar](img/DOC-ACOMP01/responsabilidades-equipe-etapa-2-diego.png)

*Figura – Atividades atribuídas a Diego Alencar.*

**Helena Bretas**

![Responsabilidades de Helena Bretas](img/DOC-ACOMP01/responsabilidades-equipe-etapa-2-helena.png)

*Figura – Atividades atribuídas a Helena Bretas.*

**Rodrigo Duarte**

![Responsabilidades de Rodrigo Duarte](img/DOC-ACOMP01/responsabilidades-equipe-etapa-2-rodrigo.png)

*Figura – Atividades atribuídas a Rodrigo Duarte.*

**Vitor de Barros**

![Responsabilidades de Vitor de Barros](img/DOC-ACOMP01/responsabilidades-equipe-etapa-2-vitor.png)

*Figura – Atividades atribuídas a Vitor de Barros.*

Os registros apresentados permitem identificar as atividades atribuídas a cada integrante, documentando a distribuição das responsabilidades da equipe durante a Etapa 2.

#### Registro das contribuições no GitHub

As contribuições da equipe são registradas no repositório por meio de commits e pull requests. Esse processo permite acompanhar as alterações realizadas na documentação e no código-fonte, além de identificar seus respectivos autores.

A figura a seguir apresenta o histórico de pull requests do projeto, incluindo entregas realizadas pelos integrantes durante o desenvolvimento.

![Pull requests da equipe](img/DOC-ACOMP01/pull-requests-equipe-etapa-2.png)

*Figura – Registro das contribuições da equipe por meio dos pull requests.*

Os pull requests permitem verificar as alterações propostas e identificar quais entregas foram integradas ao projeto. Dessa forma, complementam os registros de responsabilidades apresentados anteriormente, distinguindo as atividades atribuídas das contribuições efetivamente realizadas.

#### Evidências de comunicação e colaboração

Além do acompanhamento das atividades no GitHub, a equipe realiza reuniões para discutir decisões, esclarecer dúvidas e desenvolver atividades em conjunto.

Como evidência dessa colaboração, foi registrada uma reunião de implementação da atividade BASE-T02. A captura apresentada a seguir documenta a participação da equipe durante essa atividade.

![Reunião de implementação da BASE-T02](img/DOC-ACOMP01/evidencia-reuniao-implementacao-base-t02.png)

*Figura – Registro da reunião de implementação da BASE-T02.*

A gravação da reunião constitui uma evidência complementar do trabalho colaborativo e poderá ser consultada por meio da referência disponibilizada pela equipe.

Os registros de acompanhamento, responsabilidades e contribuições serão revisados antes da entrega da Etapa 2, de modo que a documentação represente o andamento do projeto nesse período.


### Etiquetas

As tarefas são etiquetadas de acordo com a natureza da atividade, permitindo identificar rapidamente o tipo de trabalho relacionado a cada issue ou pull request. O projeto adota as seguintes etiquetas:

- `feature`: desenvolvimento de uma nova funcionalidade.
- `bug`: identificação e correção de erros no sistema.
- `enhancement`: melhoria ou aperfeiçoamento de uma funcionalidade existente.
- `documentation`: criação, atualização ou melhoria da documentação do projeto.
- `duplicate`: indica que a issue ou o pull request já possui um registro equivalente existente.
- `tests`: criação, execução ou manutenção de testes do sistema.


<figure> 
  <img src="img/etiquetas_doc.png"
    <figcaption>Figura 3 - Esquema de categorias e etiquetas do projeto</figcaption>
</figure> 
  
### Ferramentas

As ferramentas e tecnologias utilizadas no desenvolvimento do projeto foram definidas de acordo com as necessidades de desenvolvimento, colaboração, prototipação, gerenciamento e implementação da aplicação mobile. O GitHub é utilizado como plataforma central para hospedagem do repositório, armazenamento do código-fonte e manutenção da documentação do projeto. O GitHub Projects é utilizado para o gerenciamento e acompanhamento das atividades da equipe por meio de um quadro Kanban. O desenvolvimento e a edição do código são realizados no Visual Studio Code, utilizando o Git para controle de versão e o GitHub como repositório remoto.

Para o desenvolvimento da aplicação mobile, a equipe utiliza o Expo em conjunto com TypeScript. O Expo fornece o ambiente e as ferramentas necessárias para desenvolvimento e execução da aplicação, enquanto o TypeScript é utilizado como linguagem de programação do projeto. Os serviços de backend são fornecidos pelo Supabase. A persistência dos dados utiliza PostgreSQL, com a extensão PostGIS para suporte aos recursos geoespaciais necessários à aplicação. O processo de autenticação e gerenciamento de acesso dos usuários utiliza o Supabase Auth.

A plataforma destinada à hospedagem da aplicação será definida posteriormente, de acordo com os requisitos técnicos e as necessidades do projeto.

Para o design e a prototipação das interfaces, a equipe utiliza o Figma. A comunicação e o alinhamento entre os integrantes são realizados por meio do WhatsApp e Discord, conforme a necessidade de comunicação, reuniões e compartilhamento de informações. Os artefatos do projeto são desenvolvidos e mantidos em diferentes ambientes e plataformas. A relação das principais ferramentas e tecnologias utilizadas é apresentada a seguir.


## Ambientes e Ferramentas do Projeto

| AMBIENTE                    | PLATAFORMA         | FINALIDADE      | LINK DE ACESSO |
|-----------------------------|--------------------|-----------------|----------------|
| Repositório do projeto      | GitHub             | Hospedagem e versionamento do projeto                | [Acessar repositório](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main) |
| Código-fonte                | GitHub             | Armazenamento e compartilhamento do código-fonte                | [Acessar código-fonte](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main/src) |
| Documentos do projeto       | GitHub             | Manutenção da documentação do projeto                | [Acessar documentação](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main) |
| Projeto de Interface        | Figma              | Criação, prototipação e planejamento das interfaces da aplicação                | A definir |
| Gerenciamento do Projeto    | GitHub Projects    | Organização, acompanhamento e gerenciamento das atividades do projeto                | A definir |
| Ambiente de Desenvolvimento | Visual Studio Code | Desenvolvimento, edição e organização do código-fonte da aplicação                | Local |
| Hospedagem                  | A definir          | Disponibilização dos serviços                | A definir |
| Banco de dados              | PostgreSQL              | Persistência, organização e gerenciamento dos dados da aplicação | A definir |
| Desenvolvimento mobile      | Expo                    | Desenvolvimento, execução e testes da aplicação mobile | Local |
| Linguagem de programação    | TypeScript              | Desenvolvimento do código-fonte da aplicação | Local |
| Backend                     | Supabase                | Disponibilização dos serviços de backend utilizados pela aplicação | A definir |

### Ferramentas Utilizadas

- `Visual Studio Code`: ambiente utilizado para implementação, edição e organização do código-fonte.
- `Git`: sistema de controle de versão utilizado para registrar e gerenciar as alterações realizadas no projeto.
- `GitHub`: plataforma utilizada para hospedagem do repositório, código-fonte e documentação.
- `GitHub Projects`: ferramenta utilizada para organização e acompanhamento das atividades do projeto em formato de quadro Kanban.
- `Expo`: plataforma utilizada para desenvolvimento e execução da aplicação mobile.
- `TypeScript`: linguagem utilizada no desenvolvimento da aplicação.
- `Supabase`: plataforma utilizada para fornecimento dos serviços de backend.
- `PostgreSQL`: sistema de banco de dados relacional utilizado para persistência dos dados da aplicação.
- `PostGIS`: extensão do PostgreSQL utilizada para suporte aos recursos e dados geoespaciais.
- `Supabase Auth`: serviço utilizado para autenticação e gerenciamento de acesso dos usuários.
- `Figma`: ferramenta utilizada para criação dos protótipos e planejamento das interfaces.
- `WhatsApp`: utilizado para comunicação rápida e alinhamentos cotidianos da equipe.
- `Microsoft Teams`: utilizado para reuniões e alinhamentos da equipe.
- `Discord`: utilizado como canal complementar de comunicação durante o desenvolvimento.


### Estratégia de Organização de Codificação 

Todos os artefatos relacionados à **implementação e ao desenvolvimento da aplicação** deverão ser inseridos e organizados na pasta [`codigo-fonte`](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main/src) do repositório do projeto no GitHub.

O código-fonte será desenvolvido utilizando o **Visual Studio Code**, com o **Git** para controle de versão e o **GitHub** para armazenamento, versionamento e compartilhamento do projeto entre os integrantes da equipe.

A equipe deverá manter uma estrutura organizada de diretórios e arquivos, seguindo um padrão comum de desenvolvimento, de forma a facilitar a manutenção do código, a identificação dos componentes do sistema e a colaboração entre os integrantes durante a implementação do projeto.
