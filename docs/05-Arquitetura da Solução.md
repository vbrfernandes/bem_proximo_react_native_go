# Arquitetura da Solução

<span style="color:red">Pré-requisitos: <a href="3-Projeto de Interface.md"> Projeto de Interface</a></span>

Definição de como o software é estruturado em termos dos componentes que fazem parte da solução e do ambiente de hospedagem da aplicação.

![Arquitetura da Solução](img/02-mob-arch.png)

## Diagrama de Classes

O diagrama de classes ilustra graficamente como será a estrutura do software, e como cada uma das classes da sua estrutura estarão interligadas. Essas classes servem de modelo para materializar os objetos que executarão na memória.

As referências abaixo irão auxiliá-lo na geração do artefato “Diagrama de Classes”.

> - [Diagramas de Classes - Documentação da IBM](https://www.ibm.com/docs/pt-br/rational-soft-arch/9.6.1?topic=diagrams-class)
> - [O que é um diagrama de classe UML? | Lucidchart](https://www.lucidchart.com/pages/pt/o-que-e-diagrama-de-classe-uml)

## Modelo ER

O Modelo ER representa através de um diagrama como as entidades (coisas, objetos) se relacionam entre si na aplicação interativa.]

As referências abaixo irão auxiliá-lo na geração do artefato “Modelo ER”.

> - [Como fazer um diagrama entidade relacionamento | Lucidchart](https://www.lucidchart.com/pages/pt/como-fazer-um-diagrama-entidade-relacionamento)

## Esquema Relacional

O Esquema Relacional corresponde à representação dos dados em tabelas juntamente com as restrições de integridade e chave primária.
 
As referências abaixo irão auxiliá-lo na geração do artefato “Esquema Relacional”.

> - [Criando um modelo relacional - Documentação da IBM](https://www.ibm.com/docs/pt-br/cognos-analytics/10.2.2?topic=designer-creating-relational-model)

## Modelo Físico

Entregar um arquivo banco.sql contendo os scripts de criação das tabelas do banco de dados. Este arquivo deverá ser incluído dentro da pasta src\bd.

## Tecnologias Utilizadas

Descreva aqui qual(is) tecnologias você vai usar para resolver o seu problema, ou seja, implementar a sua solução. Liste todas as tecnologias envolvidas, linguagens a serem utilizadas, serviços web, frameworks, bibliotecas, IDEs de desenvolvimento, e ferramentas.

Apresente também uma figura explicando como as tecnologias estão relacionadas ou como uma interação do usuário com o sistema vai ser conduzida, por onde ela passa até retornar uma resposta ao usuário.

## Hospedagem

Explique como a hospedagem e o lançamento da plataforma foi feita.

> **Links Úteis**:
>
> - [Website com GitHub Pages](https://pages.github.com/)
> - [Programação colaborativa com Repl.it](https://repl.it/)
> - [Getting Started with Heroku](https://devcenter.heroku.com/start)
> - [Publicando Seu Site No Heroku](http://pythonclub.com.br/publicando-seu-hello-world-no-heroku.html)

## Qualidade de Software

A qualidade de software pode ser definida como um conjunto de características que garantem que um produto atenda às expectativas dos usuários e stakeholders. Para assegurar um alto nível de qualidade no desenvolvimento do Bem Próximo, um aplicativo móvel de intermediação de doações, utilizamos como base a norma internacional *ISO/IEC 25010*, que define características e subcaracterísticas essenciais para um software confiável, eficiente e intuitivo. As subcaracterísticas selecionadas e suas respectivas justificativas são apresentadas a seguir:

*1. Funcionalidade*

- *Completes Funcional:* O Bem Próximo deve atender plenamente às necessidades de doadores e donatários, garantindo que todas as funcionalidades de cadastro, oferta, solicitação e confirmação de doações sejam implementadas corretamente.

- *Correção Funcional:* As informações sobre o status dos itens, contatos e pontos no mapa devem ser exibidas de forma exata, evitando erros que possam comprometer a entrega e a confiabilidade da doação.

- *Segurança:* Como o aplicativo lida com dados pessoais e geolocalização dos usuários, é essencial garantir proteção contra acessos não autorizados e vazamento de informações.

*2. Confiabilidade*

- *Maturidade:* O Bem Próximo deve ser testado continuamente para minimizar falhas e evitar interrupções no serviço durante o uso da plataforma.

- *Disponibilidade:* O aplicativo precisa garantir um tempo de atividade elevado para que doadores e instituições possam publicar e consultar itens sempre que necessário.

- *Tolerância a Falhas:* Em caso de oscilações de rede no dispositivo móvel, o sistema deve ser capaz de se recuperar rapidamente, prevenindo a perda de dados durante o preenchimento de formulários.

*3. Usabilidade*

- *Apreensibilidade:* A interface do Bem Próximo deve ser intuitiva, facilitando a navegação direta para usuários com diferentes níveis de experiência digital logo no primeiro uso.

- *Operacionalidade:* O aplicativo deve proporcionar uma experiência fluida no celular, com botões acessíveis, busca rápida e navegação simples entre as telas.

- *Acessibilidade:* Deve-se garantir que o app seja utilizável por pessoas com diferentes necessidades, incluindo suporte para acessibilidade digital.

*4. Eficiência de Desempenho*

- *Tempo de Resposta:* O Bem Próximo deve apresentar respostas rápidas na busca de itens e no carregamento do mapa por proximidade, evitando lentidões que desmotivem a doação.

- *Utilização de Recursos:* A aplicação deve ser otimizada no React Native e na consulta ao banco de dados (PostGIS) para consumir o mínimo de bateria e dados móveis do dispositivo.

*5. Manutenibilidade*

- *Modularidade:* A estrutura do código deve ser organizada em componentes e camadas independentes, permitindo a atualização de telas ou regras sem comprometer o restante do sistema.

- *Reusabilidade:* O código frontend e os serviços de integração devem ser escritos de maneira reutilizável, facilitando a expansão futura do aplicativo.

- *Analisabilidade:* O sistema deve permitir diagnósticos simples para identificar rapidamente a origem de eventuais erros em requisições ou validações.

*6. Portabilidade*

- *Adaptabilidade:* O Bem Próximo deve ser compatível com diferentes dispositivos móveis e sistemas operacionais (Android e iOS), mantendo um comportamento consistente.

- *Instalabilidade:* A distribuição e atualização do aplicativo por meio do ecossistema Expo/stores devem ser simples e diretas para os usuários.

*Métricas para Avaliação da Qualidade*

Para garantir que as subcaracterísticas selecionadas sejam atendidas, algumas métricas serão utilizadas:

- Índice de satisfação do usuário: Coletado por meio de avaliações e pesquisas de experiência após a conclusão de uma doação.
- Taxa de erros funcionais e falhas: Avalia a frequência de falhas em cadastros, atualizações de status ou carregamento de páginas.
- Tempo médio de resposta: Mede o tempo necessário para carregar o mapa, aplicar filtros por raio e processar ações dos usuários.
- Taxa de sucesso no primeiro uso: Percentual de usuários que conseguem publicar ou solicitar um item na primeira tentativa sem auxílio.
- Índice de acessibilidade visual: Percentual de conformidade das telas com o contraste mínimo de cores (4.5:1) e diretrizes WCAG 2.1 AA.
- Número de incidentes de segurança: Registra tentativas de acesso não autorizado a dados de terceiros ou falhas de autenticação.
- Tempo médio de recuperação: Mede o tempo necessário para restaurar a conexão e o estado das requisições após uma queda de sinal.
- Consumo de Recursos: Monitoramento da memória e do consumo de dados durante o uso do mapa e upload de imagens.
- Taxa de compatibilidade operacional: Percentual de execução estável do aplicativo nas versões suportadas do Android e iOS.

Ao adotar essas práticas e acompanhar continuamente essas métricas, o Bem Próximo garantirá um alto padrão de qualidade, proporcionando aos usuários uma experiência confiável, segura e eficiente no apoio a causas sociais.
