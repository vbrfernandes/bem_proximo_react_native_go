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

Para garantir que o Bem Próximo seja um aplicativo seguro, rápido e fácil de usar, definimos nossos critérios de qualidade com base na norma ISO/IEC 25010.

Na tabela abaixo relacionamos as principais características de qualidade diretamente aos Requisitos Não Funcionais (RNFs) do projeto, estabelecendo metas e formas práticas de testar cada uma delas antes do lançamento.

| Característica ISO/IEC 25010     |   Requisitos Não Funcionais (RNFs) | Métrica e Critério de Avaliação |
| :--- | :--- | :--- |
| **Funcionalidade e Correção** | RNF-05, RNF-11 | 100% dos formulários com validação e mensagens de erro; 0% de falhas ao gravar ações de doação no banco de dados. |
| **Facilidade de Uso** | RNF-01, RNF-02, RNF-03, RNF-04 | Taxa de sucesso ≥ 90% na primeira utilização sem apoio; Contraste visual ≥ 4.5:1; 100% de adaptação em telas mobile. |
| **Rapidez e Desempenho** | RNF-07, RNF-14 | Tempo de resposta de pesquisas e filtros ≤ 2s; Carregamento do mapa e marcadores ≤ 3s. |
| **Segurança e Privacidade** | RNF-08, RNF-09, RNF-10 | 0% de senhas armazenadas em texto limpo; Permissão explícita para acesso ao GPS; 100% de tentativas de edição não autorizada bloqueadas. |
| **Organização e Compatibilidade** | RNF-06, RNF-13 | Execução homologada em Android 8.0+ e iOS 13.0+; Estrutura em React Native com ≤ 10% de duplicidade de código. |
