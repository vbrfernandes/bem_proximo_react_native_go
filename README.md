# Bem Próximo — Plataforma de Doações

`Análise e Desenvolvimento de Sistemas`

`Projeto: Desenvolvimento de Aplicações Móveis — Turma 4 - Grupo 4`

`2026/2 — Eixo 3`

O Bem Próximo é uma aplicação mobile desenvolvida para aproximar doadores de organizações sociais que necessitam de alimentos, roupas, produtos de higiene, materiais escolares e outros itens essenciais.

Por meio da plataforma, as instituições poderão divulgar suas informações e necessidades, enquanto os usuários poderão localizar organizações, consultar os itens solicitados e encontrar orientações sobre como e onde realizar suas doações.

A proposta busca ampliar a visibilidade das organizações sociais, incentivar a participação comunitária e contribuir para o reaproveitamento de itens que ainda podem ser utilizados.

## Integrantes

- Anna Flávia Nunes Rodrigues
- Arthur Moreira Vieira
- Diego Alencar Chaves
- Helena Bretas
- Rodrigo Duarte Galvão de Ireno
- Vitor de Barros Rigueira Fernandes

## Orientador

- Diego Roberto Gonçalves de Pontes

## Objetivo

Desenvolver uma aplicação mobile, acessível e intuitiva que facilite a conexão entre pessoas interessadas em doar e organizações que precisam receber doações.

O aplicativo pode utilizar dados simulados durante o desenvolvimento das telas. A API própria em Go está em construção e será responsável pelas regras de negócio e pelo acesso aos dados; o Supabase fornece autenticação e PostgreSQL.

## Tecnologias

- React Native — desenvolvimento da aplicação mobile para Android e iOS
- Expo — ambiente de desenvolvimento, execução e testes da aplicação mobile
- TypeScript — linguagem utilizada no desenvolvimento da aplicação mobile
- Go (Golang) — desenvolvimento da API e implementação das regras de negócio do backend
- REST/HTTPS — comunicação entre a aplicação mobile e o backend
- Supabase Auth — autenticação e gerenciamento das sessões dos usuários
- PostgreSQL — persistência e gerenciamento dos dados da aplicação
- PostGIS — suporte ao armazenamento e às consultas de dados geoespaciais
- Git e GitHub — versionamento, colaboração e gerenciamento do código-fonte
- Docker — padronização do ambiente e execução dos serviços do projeto


## Instalação e geração do APK Android

**Para testar:** acesse o [APK homologado no Expo](https://expo.dev/accounts/bem-proximo/projects/bem-proximo/builds/2f67b400-3ec9-4825-832a-99f1d965ce3f), baixe o instalador e abra-o no Android. Se o link estiver indisponível, solicite à equipe a cópia arquivada. Não é necessário instalar ferramentas de desenvolvimento ou configurar variáveis de ambiente.

**Para gerar outro APK:** com Git, Node.js/npm e uma conta Expo autorizada na organização `bem-proximo`, execute:

```bash
git clone https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo.git
cd pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/src/mobile/mobile
npm ci
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Se já estiver com a branch `main` atualizada, dependências instaladas e autenticado no Expo, basta executar o último comando na pasta `src/mobile/mobile`. As variáveis Preview e a assinatura Android já estão configuradas no EAS; não é necessário criar um `.env` ou subir o backend local. O build acontece na nuvem.

**[Guia de instalação, geração e manutenção do APK](src/mobile/mobile/README.md#apk-android-distribuição-interna)**


# Documentação

<ol>
<li><a href="docs/01-Documentação de Contexto.md"> Documentação de Contexto</a></li>
<li><a href="docs/02-Especificação do Projeto.md"> Especificação do Projeto</a></li>
<li><a href="docs/03-Metodologia.md"> Metodologia</a></li>
<li><a href="docs/04-Projeto de Interface.md"> Projeto de Interface</a></li>
<li><a href="docs/05-Arquitetura da Solução.md"> Arquitetura da Solução</a></li>
<li><a href="docs/06-Template Padrão da Aplicação.md"> Template Padrão da Aplicação</a></li>
<li><a href="docs/07-Programação de Funcionalidades.md"> Programação de Funcionalidades</a></li>
<li><a href="docs/08-Plano de Testes de Software.md"> Plano de Testes de Software</a></li>
<li><a href="docs/09-Registro de Testes de Software.md"> Registro de Testes de Software</a></li>
<li><a href="docs/10-Plano de Testes de Usabilidade.md"> Plano de Testes de Usabilidade</a></li>
<li><a href="docs/11-Registro de Testes de Usabilidade.md"> Registro de Testes de Usabilidade</a></li>
<li><a href="docs/12-Apresentação do Projeto.md"> Apresentação do Projeto</a></li>
<li><a href="docs/13-Referências.md"> Referências</a></li>
</ol>

# Código

<li><a href="src/README.md"> Código Fonte</a></li>

# Apresentação

<li><a href="presentation/README.md"> Apresentação da solução</a></li>
