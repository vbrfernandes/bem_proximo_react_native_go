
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

Os registros apresentados a seguir documentam o acompanhamento das Etapas 1 a 4 do projeto, a distribuição das atividades, o andamento das entregas e as contribuições individuais dos integrantes da equipe, considerando os registros históricos e as evidências de cada etapa.

#### Acompanhamento das atividades - etapa 1 e 2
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

![Pull requests da equipe](img/DOC-ACOMP01/Captura de tela 2026-11-07 161119.png)

*Figura – Registro das contribuições da equipe por meio dos pull requests.*

Os pull requests permitem verificar as alterações propostas e identificar quais entregas foram integradas ao projeto. Dessa forma, complementam os registros de responsabilidades apresentados anteriormente, distinguindo as atividades atribuídas das contribuições efetivamente realizadas.


#### Acompanhamento das atividades — Etapa 3

Durante a Etapa 3, a equipe manteve o GitHub Projects como ferramenta de acompanhamento das atividades do Bem Próximo, seguindo o fluxo estabelecido nas etapas anteriores: Backlog, To Do, Doing, Review e Done.

Nesta etapa, o quadro reúne atividades de implementação da aplicação, integração com serviços de autenticação e persistência, estruturação do backend, documentação e planejamento dos testes.

A figura a seguir apresenta a visão geral do quadro no momento da captura.

![Quadro de acompanhamento do projeto na Etapa 3](img/DOC-ACOMP01/quadro-github-projects-etapa-3.png)

*Figura – Visão geral do quadro de acompanhamento do Bem Próximo durante a Etapa 3.*

#### Distribuição das responsabilidades e andamento das atividades

A distribuição das responsabilidades permanece registrada nas issues, com a identificação dos responsáveis e do estágio de desenvolvimento de cada atividade. Os registros apresentados permitem acompanhar as tarefas atribuídas e sua organização no fluxo de trabalho.

No momento das capturas, a coluna **Doing** incluía atividades relacionadas aos layouts das principais telas, ao cadastro integrado ao Supabase, ao login, à confirmação e ao reenvio de código, ao gerenciamento de sessão e à integração da edição de perfil. Também constavam atividades de testes de cadastro e atualização da documentação de acompanhamento da equipe.

Na coluna **Review**, estavam registradas as tarefas de criação do serviço de consulta e edição de perfil, implementação da exclusão de conta e elaboração dos scripts SQL DML do banco de dados.

As colunas **Backlog** e **To Do** reuniam demandas pendentes, incluindo alterações de senha e e-mail, confirmação da exclusão de conta, documentação das funcionalidades e registros de execução dos testes funcionais e de usabilidade.

![Detalhamento das atividades pendentes e em desenvolvimento](img/DOC-ACOMP01/quadro-github-projects-etapa-3.1.png)

*Figura – Atividades pendentes, em desenvolvimento e em revisão durante a Etapa 3.*

#### Registro das entregas e contribuições

A coluna **Done** apresentava entregas relacionadas à estrutura inicial do backend em Go, à configuração do acesso ao banco de dados, à persistência das contas e à segurança das funções do Supabase. Também estavam registradas como concluídas atividades de validação de cadastro, modelagem dos tipos de conta e implementação de telas de perfil, confirmação de e-mail, alteração de senha e permissão de localização.

Na documentação, constavam como concluídos o modelo físico do banco de dados, os planos de testes de funcionalidades e de usabilidade, a revisão da estrutura inicial da aplicação e a complementação dos padrões de codificação.

Parte dos cartões apresentava vínculos com pull requests, permitindo relacionar as tarefas às alterações propostas no repositório e consultar suas respectivas entregas.

![Detalhamento das atividades em revisão e concluídas](img/DOC-ACOMP01/quadro-github-projects-etapa-3.2.png)

*Figura – Registro das atividades em revisão e das entregas concluídas no quadro durante a Etapa 3.*

Os registros complementam o acompanhamento das etapas anteriores e documentam a situação do projeto no momento das capturas. A coluna Done reúne entregas acumuladas no quadro e, portanto, não representa exclusivamente atividades concluídas na Etapa 3.


#### Acompanhamento das atividades — Etapa 4

**Data de referência: 29/11/2026.**

Durante a Etapa 4, a equipe manteve o GitHub Projects como ferramenta de acompanhamento das atividades do Bem Próximo, seguindo o fluxo de trabalho estabelecido nas etapas anteriores: Backlog, To Do, Doing, Review e Done.

Nesta etapa, o desenvolvimento concentrou-se na implementação das funcionalidades da aplicação mobile, na integração com o backend e o Supabase, na correção de erros identificados durante os testes e na atualização dos artefatos de documentação do projeto.

Em relação à Etapa 3, houve avanços nos fluxos de publicações, recuperação de senha, consulta de oportunidades, comunicação entre usuários, acompanhamento de doações, localização, avaliações e execução dos testes de software.

As figuras a seguir apresentam os registros do quadro de acompanhamento das atividades durante a Etapa 4.

![Quadro de acompanhamento do projeto na Etapa 4](img/etapa-4.png)

*Figura – Visão geral do quadro de acompanhamento do Bem Próximo durante a Etapa 4.*

![Detalhamento das atividades da Etapa 4](img/etapa-4.1.png)

*Figura – Registro complementar da distribuição e do andamento das atividades durante a Etapa 4.*

Os registros permitem acompanhar a distribuição das tarefas entre as colunas do quadro, identificando atividades pendentes, planejadas, em desenvolvimento, em revisão e concluídas.

Assim como nas etapas anteriores, a coluna Done reúne entregas acumuladas ao longo do desenvolvimento do projeto, não representando exclusivamente atividades concluídas durante a Etapa 4.

A data das capturas e a distribuição dos cartões deverão ser confirmadas nas imagens originais.

#### Distribuição das responsabilidades e andamento das atividades — Etapa 4

A distribuição das responsabilidades permanece registrada nas issues do GitHub, permitindo identificar os integrantes responsáveis pelas atividades e acompanhar as respectivas entregas por meio dos pull requests.

A tabela a seguir apresenta um recorte das principais atividades identificadas na consulta realizada em 29/11/2026, considerando a branch `release` e o commit de referência `49bbd37`.

| Atividade | Responsável | Situação da issue | Evidência |
|---|---|---|---|
| Recuperação de senha por código | Anna Flávia | Fechada | [#267](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/267) / [PR #279](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/279) |
| Visualização do mapa de oportunidades | Diego Alencar | Fechada — interface com dados simulados | [#179](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/179) / [PR #278](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/278) |
| Detalhes de necessidades, ofertas e campanhas | Arthur Vieira | Fechada | [#180](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/180) / [PR #296](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/296) |
| Início de doação e acompanhamento da negociação | Vitor de Barros | Fechada — fluxo simulado | [#189](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/189) / [PR #294](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/294) |
| Confirmação e histórico de doações | Anna Flávia | Fechada — fluxo simulado | [#190](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/190) / [PR #291](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/291) |
| Acompanhamento de publicações ativas e encerradas | Diego Alencar | Fechada | [#187](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/187) / [PR #302](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/302) |
| Testes de autenticação — CT-04 e CT-05 | Anna Flávia | Fechada | [#155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) / [PR #295](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/295) |
| Testes de edição e cancelamento — CT-11 e CT-12 | Helena Bretas | Fechada | [#160](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/160) / [PR #308](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/308) |
| Testes de detalhes de publicações — CT-13 | Arthur Vieira | Fechada | [#161](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/161) / [PR #305](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/305) |
| Testes de listagens — CT-14 | Helena Bretas | Fechada | [#162](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/162) / [PR #310](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/310) |
| Integração de localização e mapa reais | Anna Flávia | Aberta | [#220](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/220) / [PR #303](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/303) |
| Integração real de doações | Anna Flávia | Aberta | [#225](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/225) / [PR #299](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/299) |
| Integração real de denúncias e avaliações | Anna Flávia | Aberta | [#226](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/226) / [PR #300](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/300) |
| Atualização do quadro e contribuições da equipe | Vitor de Barros | Aberta — Doing | [#238](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/238) |

A situação apresentada corresponde ao estado das issues na data de referência. O estado de uma issue ou pull request não substitui a classificação registrada no quadro do GitHub Projects.

#### Status atual das contribuições dos membros da equipe

As contribuições individuais foram identificadas por meio das issues, dos pull requests e dos commits registrados no repositório, distinguindo as responsabilidades atribuídas das entregas efetivamente realizadas.

| Integrante | Principais contribuições identificadas | Evidências de integração na release |
|---|---|---|
| Anna Flávia | Integrações entre mobile, backend e Supabase, recuperação de senha, comunicação entre usuários, filtros de oportunidades e testes de autenticação. | [PR #279](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/279), [PR #298](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/298), [PR #301](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/301), [commit 4f04a0d](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/4f04a0d) |
| Arthur Vieira | Desenvolvimento dos detalhes de necessidades, ofertas e campanhas, além da execução e documentação dos testes correspondentes. | [PR #296](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/296), [PR #305](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/305), [commit 6a50826](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/6a50826) |
| Diego Alencar | Desenvolvimento da visualização do mapa e acompanhamento das situações e do histórico das publicações. | [PR #278](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/278), [PR #302](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/302), [commit c43b04e](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/c43b04e) |
| Helena Bretas | Execução dos testes funcionais, documentação dos resultados e produção de evidências de edição, cancelamento e listagem de publicações. | [PR #308](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/308), [PR #310](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/310), [commit 4ce5670](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/4ce5670) |
| Rodrigo Duarte | Registros históricos de planejamento e organização das atividades de testes. As contribuições específicas da Etapa 4 ainda precisam ser complementadas com evidências. | [Issue #155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155), [Issue #156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156) — registros anteriores à Etapa 4. |
| Vitor de Barros | Desenvolvimento do fluxo inicial de doação e acompanhamento simulado da negociação, além da responsabilidade pela atualização da documentação de acompanhamento do projeto. | [PR #294](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/294), [commit fdc1dad](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/commit/fdc1dad), [Issue #238](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/238) — em andamento. |

Os commits apresentados correspondem a registros de integração das respectivas entregas na branch `release`. A identificação das contribuições considera também a autoria dos pull requests e as responsabilidades registradas nas issues.

#### Comentários adicionais sobre as participações individuais

**Anna Flávia**

Participou da implementação e integração das funcionalidades da aplicação, da manutenção das regras de negócio, das correções identificadas durante o desenvolvimento e da documentação dos testes. Também possui atividades relacionadas às integrações reais de localização, doações, denúncias e avaliações ainda em andamento na data de referência.

**Arthur Vieira**

Contribuiu para o desenvolvimento das interfaces de detalhamento das publicações, incluindo necessidades, ofertas e campanhas, além do registro dos testes funcionais relacionados a essas funcionalidades.

**Diego Alencar**

Contribuiu para o desenvolvimento da visualização geográfica das oportunidades e para a implementação dos recursos de acompanhamento das publicações, contemplando suas situações e informações de histórico.

**Helena Bretas**

Contribuiu para a validação das funcionalidades da aplicação por meio da execução dos testes de software, documentação dos resultados e produção de evidências de funcionamento no ambiente Android.

**Rodrigo Duarte**

Possui registros históricos relacionados à organização e ao planejamento das atividades de testes do projeto. As evidências específicas de suas entregas durante a Etapa 4 devem ser complementadas antes da conclusão da avaliação individual.

**Vitor de Barros**

Contribuiu para a implementação das interfaces de início de doação e acompanhamento da negociação, contemplando as etapas do fluxo simulado. Também assumiu a responsabilidade pela atualização dos registros de acompanhamento das atividades e contribuições da equipe na Etapa 4.

Os comentários apresentados constituem uma síntese das contribuições identificadas nos registros do repositório, não representando depoimentos ou autoavaliações individuais.

#### Alinhamento com a Programação de Funcionalidades

Os registros apresentados nesta seção constituem a referência de acompanhamento das atividades e contribuições individuais da Etapa 4.

A documentação de [Programação de Funcionalidades](07-Programa%C3%A7%C3%A3o%20de%20Funcionalidades.md) deverá utilizar este registro como referência para o quadro visual de gestão do trabalho e para o status das contribuições dos integrantes, mantendo a mesma data de referência e evitando divergências entre os documentos.

Esta atualização está relacionada às issues [#238](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/238) e [#232](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/232).

As evidências complementares de execução das funcionalidades podem ser consultadas no documento [Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md).



#### Acompanhamento das atividades — Etapa 5

**Data de referência: 10/12/2026.**

Durante a Etapa 5, a equipe manteve o GitHub Projects como ferramenta de acompanhamento das atividades do Bem Próximo, seguindo o fluxo de trabalho estabelecido nas etapas anteriores: Backlog, To Do, Doing, Review e Done.

Nesta etapa, as atividades concentraram-se na consolidação da aplicação, na integração de funcionalidades, na correção de problemas identificados durante os testes, na validação de requisitos funcionais e não funcionais e na preparação da documentação para a entrega final do projeto. Em relação à Etapa 4, os registros indicam avanços na padronização das interfaces e da navegação, no gerenciamento de contas, na integração de imagens, no acompanhamento das doações e na validação de recursos em diferentes ambientes.

As figuras a seguir apresentam os registros de acompanhamento das atividades durante a Etapa 5.

![Quadro de acompanhamento do projeto na Etapa 5](img/DOC-ACOMP01/etapa_5_project1.png)

*Figura – Registro do quadro de acompanhamento do Bem Próximo durante a Etapa 5.*

![Detalhamento das atividades da Etapa 5](img/DOC-ACOMP01/etapa_5_project2.png)

*Figura – Registro complementar das atividades e responsabilidades durante a Etapa 5.*

![Registro do andamento das entregas da Etapa 5](img/DOC-ACOMP01/etapa_5_project3.png)

*Figura – Registro complementar do andamento das entregas do Bem Próximo durante a Etapa 5.*

No momento das capturas, **Backlog** incluía a atualização da Programação de Funcionalidades e da matriz de rastreabilidade da Etapa 4, além de um item de feedback; **To Do** aparecia vazio. Em **Doing** estavam os layouts das principais telas, os registros de testes de software e de usabilidade da Etapa 4 e o registro do teste de desempenho de consultas (CT-35). Em **Review** constavam os registros de testes de conversas e mensagens, integridade de quantidades e doações parciais, conectividade e APIs externas, e compatibilidade e interface. Entre os itens visíveis em **Done** estavam a padronização do cabeçalho e da barra de ações, a correção de lint, os registros de testes de autorização e privacidade, a indicação de doações em andamento e a integração de fotos.

Assim como nas etapas anteriores, a coluna Done reúne entregas acumuladas ao longo do desenvolvimento do projeto, não representando exclusivamente atividades concluídas durante a Etapa 5. As imagens exibem avatares, mas não identificam de forma legível os nomes dos responsáveis; as situações acima se referem ao momento das capturas.

#### Distribuição das responsabilidades e andamento das atividades — Etapa 5

A distribuição das responsabilidades é registrada nas issues do GitHub, enquanto os pull requests permitem acompanhar as alterações propostas e sua integração. As atividades de validação incluíram autorização de publicações, privacidade de localização, integridade das quantidades, conectividade, APIs externas, compatibilidade da interface e desempenho das consultas. Os registros disponíveis incluem avaliações em ambientes Android e iOS, com os limites descritos nas evidências de execução.

#### Registro das entregas e contribuições — Etapa 5

A tabela apresenta um recorte das autorias e situações informadas na consulta prévia de 10/12/2026. Não foi possível reconfirmar os registros no GitHub nesta atualização; autoria de pull request não equivale necessariamente à atribuição da issue, à revisão ou à integração da entrega.

| Integrante | Contribuições identificadas na consulta prévia | Evidências |
|---|---|---|
| Anna Flávia | Navegação, telas e lint; modelo físico e imagens; recuperação de senha e recursos no iOS. | [PR #332](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/332), [#371](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/371), [#375](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/375), [#376](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/376), [#377](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/377) |
| Arthur Vieira | Indicação de doações em andamento. | [PR #329](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/329) |
| Diego Alencar | Testes de confirmação de doação, acompanhamento de situações e privacidade de localização; correção do aviso de localização. | [PR #320](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/320), [#323](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/323), [#357](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/357), [#359](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/359) |
| Helena Bretas | Testes de denúncias e avaliações e de usabilidade no acompanhamento de doações, avaliação, denúncia e gerenciamento de publicações. | [PR #322](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/322), [#362](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/362), [#363](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/363), [#364](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/364) |
| Rodrigo Duarte | Não foram identificadas evidências específicas da Etapa 5 nos materiais locais consultados; essa limitação não permite concluir que não houve participação. | Registros históricos nas [issues #155](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155) e [#156](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/156), anteriores à Etapa 5. |
| Vitor de Barros | Fotos de publicações, perfil e instituição; testes de mensagens, autorização, quantidades, conectividade, APIs e interface; avaliação exploratória de desempenho; padronização dos registros de testes. | [PR #330](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/330), [#347](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/347), [#354](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/354), [#355](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/355), [#360](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/360), [#361](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/361), [#365](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/365), [#370](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/370), [#378](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/378) |

Segundo a consulta prévia, as PRs listadas estavam integradas à `release`, exceto a PR #378, aberta em 10/12/2026. A integração de uma PR de testes não comprova a aprovação integral dos cenários.

Os registros de CT-33 e CT-34 apresentam cobertura parcial, com pendências descritas na documentação. CT-35 representa uma avaliação exploratória, sem aprovação temporal de desempenho. A execução assistida de CT-05 e TU-02 no iOS tem resultado parcial, com etapa sensível realizada fora da gravação.

As evidências em vídeos, capturas, matrizes e informações dos ambientes podem ser consultadas no [Registro de Testes de Software](09-Registro%20de%20Testes%20de%20Software.md) e no [Registro de Testes de Usabilidade](11-Registro%20de%20Testes%20de%20Usabilidade.md). Esses registros preservam a distinção entre resultados aprovados, parciais, exploratórios e pendentes de validação.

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

Para o desenvolvimento da aplicação mobile, a equipe utiliza o Expo em conjunto com TypeScript. O Expo fornece o ambiente e as ferramentas necessárias para desenvolvimento e execução da aplicação, enquanto o TypeScript é utilizado como linguagem de programação do projeto. A API e as regras de negócio são desenvolvidas em Go. O Supabase fornece a infraestrutura de PostgreSQL, com PostGIS para recursos geoespaciais, e o Supabase Auth para autenticação e gerenciamento das sessões.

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
| Backend / API               | Go                      | Implementação da API e das regras de negócio | Local; hospedagem a definir |
| Autenticação e dados        | Supabase                | Supabase Auth e PostgreSQL | Supabase Cloud |

### Ferramentas Utilizadas

- `Visual Studio Code`: ambiente utilizado para implementação, edição e organização do código-fonte.
- `Git`: sistema de controle de versão utilizado para registrar e gerenciar as alterações realizadas no projeto.
- `GitHub`: plataforma utilizada para hospedagem do repositório, código-fonte e documentação.
- `GitHub Projects`: ferramenta utilizada para organização e acompanhamento das atividades do projeto em formato de quadro Kanban.
- `Expo`: plataforma utilizada para desenvolvimento e execução da aplicação mobile.
- `TypeScript`: linguagem utilizada no desenvolvimento da aplicação.
- `Go`: linguagem utilizada para desenvolver a API e as regras de negócio do backend.
- `Supabase`: plataforma utilizada para autenticação e infraestrutura de dados.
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

#### Organização do código por camada

Na Etapa 3, a implementação está concentrada em `src/`, separando responsabilidades:

- `src/mobile/mobile/src/app/`: rotas e pontos de entrada das telas do Expo Router;
- `src/mobile/mobile/src/modules/`: funcionalidades organizadas por domínio, com telas e lógica específica;
- `src/mobile/mobile/src/components/`, `types/`, `styles/` e `mocks/`: elementos compartilhados, contratos, estilos e dados de simulação;
- `src/backend/main.go`: inicialização da aplicação Go;
- `src/backend/internal/config/`, `auth/`, `httpapi/`, `usuarios/` e `database/`: configuração, autenticação, transporte HTTP, domínio/persistência de usuários e conexão ao banco;
- `src/supabase/migrations/`: evolução versionada do esquema PostgreSQL.

As responsabilidades de interface, regras de negócio, autenticação e persistência seguem a divisão definida em [Arquitetura da Solução](05-Arquitetura%20da%20Solu%C3%A7%C3%A3o.md). Novas funcionalidades devem aproveitar essas camadas, evitando concentrar validação de servidor e acesso ao banco nas telas.

#### Convenções em Go (backend)

- Usar nomes de pacotes e diretórios curtos, em minúsculas; identificadores exportados usam PascalCase e identificadores internos, camelCase, como já exemplificado nos pacotes `internal/`.
- Usar `gofmt` para formatação e manter imports organizados. Os testes acompanham o código em arquivos `*_test.go`.
- Receber e propagar `context.Context` nas operações de acesso a serviços ou banco quando aplicável; tratar erros explicitamente e preservar sua causa com `fmt.Errorf("contexto: %w", err)` quando necessário.
- Separar validação e regras de negócio dos handlers HTTP. Padronizar respostas de erro com código, mensagem e, quando pertinente, campos, seguindo `internal/httpapi/errors.go` e os contratos documentados em `docs/15-Contratos da API.md`.
- Usar consultas SQL parametrizadas (`$1`, `$2` etc.) com pgx; agrupar operações que precisam ser atômicas em transações com tratamento de `Commit`/`Rollback`. Evitar concatenar dados enviados pelo usuário em consultas.
- Acrescentar testes para validações, cenários negativos e regras alteradas; não declarar que um endpoint foi homologado no Supabase real apenas porque os testes automatizados passaram.

#### Convenções em TypeScript e React Native (mobile)

- Manter a verificação estrita do TypeScript (`strict: true`, presente em `tsconfig.json`).
- Usar PascalCase para componentes React, telas e tipos/interfaces, camelCase para funções e variáveis, e nomes descritivos para arquivos e rotas, respeitando o padrão da pasta em que o novo arquivo será colocado.
- Deixar as rotas do Expo Router em `src/app/` e o conteúdo reutilizável das telas nos módulos/componentes. Preferir contratos tipados e componentes existentes, evitando duplicação de estilos, validações e modelos.
- Aproveitar a identidade visual e os componentes do projeto; evitar introduzir novos padrões de interface sem necessidade.
- Tratar estados de carregamento e erro nas chamadas externas; não depender somente da validação do cliente para proteger regras de negócio. Mocks devem ser identificados como simulação e não apresentados como persistência real.

#### Configuração, dados e segurança

- Segredos e credenciais ficam em variáveis de ambiente, nunca em commits, exemplos preenchidos com valores reais, logs ou no bundle do aplicativo. O exemplo de configuração do backend é `src/backend/.env.example`.
- O Supabase Auth gerencia credenciais e sessões; rotas protegidas do backend validam o token antes de acessar dados particulares. Não registrar senhas, códigos de confirmação ou tokens.
- Migrations ficam em `src/supabase/migrations/`. Alterações posteriores em estruturas já aplicadas devem utilizar novas migrations, sem reescrever o histórico que já foi executado.
- Comentários devem explicar regras e decisões não evidentes, especialmente permissões, transações e tratamento de falhas; não substituir nomes claros por comentários redundantes.

#### Versionamento e verificações

Mantém-se o fluxo descrito em **Controle de Versão**: uma branch por tarefa, originada de `release`, com PR de revisão antes da integração e posterior promoção à `main`. Mensagens de commit utilizam prefixos já definidos nesta metodologia (`feat`, `fix`, `docs`, `test` e `enhancement`).

As verificações já identificadas na branch `release` são:

- **Backend:** workflow `.github/workflows/backend-go.yml` executa `go test ./... -count=1`, `go vet ./...`, integração com PostgreSQL/PostGIS temporário e verificação de formatação com `gofmt` para `internal/usuarios`. Isso não equivale a uma homologação no Supabase remoto.
- **Mobile:** `src/mobile/mobile/package.json` contém o comando `npm run lint` (`expo lint`) e o TypeScript está configurado em modo estrito. A existência desses comandos não comprova que foram executados ou aprovados na CI; verificações complementares podem incluir `npx tsc --noEmit` a partir de `src/mobile/mobile/`.
- **Documentação e revisão:** PRs devem explicar alterações, issue relacionada, evidências disponíveis e pendências; quando uma verificação depender de ambiente ou credenciais, registrar o impedimento em vez de informar aprovação.

Este conjunto complementa os padrões de organização já descritos, refletindo a estrutura verificada em 02/11/2026. Novas ferramentas ou verificações somente deverão ser apresentadas como adotadas após sua inclusão e execução no projeto.
