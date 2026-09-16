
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

As ferramentas empregadas no projeto são:

Para o desenvolvimento do projeto, a equipe optou por utilizar o GitHub como plataforma central para hospedagem do repositório, armazenamento do código-fonte e documentação do sistema. O GitHub Projects é utilizado para o gerenciamento e acompanhamento das tarefas da equipe, organizado em formato de quadro Kanban, permitindo maior controle sobre as atividades, responsabilidades e andamento do projeto.

O desenvolvimento e a edição do código são realizados no Visual Studio Code, utilizando o Git como sistema de controle de versão e o GitHub como repositório remoto. Essa abordagem contribui para a organização do projeto, rastreabilidade das alterações realizadas no código e colaboração entre os integrantes da equipe.

Para o design e o projeto das interfaces, utiliza-se o Figma, possibilitando a criação de protótipos e a visualização das telas antes de sua implementação. Para comunicação e alinhamento entre os integrantes, são utilizados WhatsApp, Microsoft Teams e Discord, de acordo com a necessidade de comunicação rápida, reuniões, discussões e troca de informações relacionadas ao desenvolvimento.

A plataforma destinada à hospedagem da aplicação será definida posteriormente, de acordo com os requisitos técnicos e as necessidades do projeto.

Os artefatos do projeto são desenvolvidos e mantidos em diferentes plataformas. A relação dos ambientes utilizados, suas respectivas ferramentas e formas de acesso é apresentada na tabela a seguir.

## Ambientes e Ferramentas do Projeto

| AMBIENTE                    | PLATAFORMA         | LINK DE ACESSO |
|-----------------------------|--------------------|----------------|
| Repositório do projeto      | GitHub             | [Acessar repositório](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main) |
| Código-fonte                | GitHub             | [Acessar código-fonte](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main/src) |
| Documentos do projeto       | GitHub             | [Acessar documentação](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main) |
| Projeto de Interface        | Figma              | A definir |
| Gerenciamento do Projeto    | GitHub Projects    | [Acessar quadro](https://github.com/orgs/ICEI-PUC-Minas-PMV-ADS/projects/3005) |
| Ambiente de Desenvolvimento | Visual Studio Code | Local |
| Hospedagem                  | A definir          | A definir |

### Ferramentas Utilizadas

- `Visual Studio Code`: ambiente de desenvolvimento utilizado para implementação, edição e organização do código-fonte do sistema.

- `Git`: sistema de controle de versão utilizado para registrar e gerenciar as alterações realizadas no código durante o desenvolvimento do projeto.

- `GitHub`: plataforma utilizada para hospedagem do repositório de código-fonte, armazenamento da documentação do projeto e integração com o sistema de controle de versão Git.

- `GitHub Projects`: ferramenta utilizada para organização e acompanhamento das tarefas do projeto, estruturada em formato de quadro Kanban e apoiando a aplicação de práticas ágeis inspiradas no Scrum.

- `Figma`: ferramenta utilizada para criação dos protótipos, definição do design e planejamento das interfaces do sistema.

- `WhatsApp`: utilizado para comunicação rápida, troca de informações e alinhamentos cotidianos entre os integrantes da equipe.

- `Microsoft Teams`: utilizado para realização de reuniões, alinhamentos da equipe e discussões mais detalhadas relacionadas ao desenvolvimento do projeto.

- `Discord`: utilizado como canal complementar de comunicação da equipe, facilitando conversas rápidas, troca de arquivos, compartilhamento de informações e comunicação por texto ou voz durante o desenvolvimento do projeto.


### Estratégia de Organização de Codificação 

Todos os artefatos relacionados à **implementação e ao desenvolvimento da aplicação** deverão ser inseridos e organizados na pasta [`codigo-fonte`](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/tree/main/src) do repositório do projeto no GitHub.

O código-fonte será desenvolvido utilizando o **Visual Studio Code**, com o **Git** para controle de versão e o **GitHub** para armazenamento, versionamento e compartilhamento do projeto entre os integrantes da equipe.

A equipe deverá manter uma estrutura organizada de diretórios e arquivos, seguindo um padrão comum de desenvolvimento, de forma a facilitar a manutenção do código, a identificação dos componentes do sistema e a colaboração entre os integrantes durante a implementação do projeto.
