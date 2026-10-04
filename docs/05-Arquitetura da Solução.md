# Arquitetura da Solução

A arquitetura do **Bem Próximo** foi definida para atender a uma aplicação móvel voltada à conexão entre pessoas e organizações que desejam **doar ou receber itens físicos**. A solução será disponibilizada para dispositivos **Android e iOS** e utilizará uma arquitetura baseada em aplicativo mobile integrado a uma **API de backend desenvolvida em Go (Golang)** e a serviços de infraestrutura e persistência disponibilizados pelo **Supabase**.

O aplicativo será desenvolvido com **React Native**, utilizando **Expo** como ambiente de desenvolvimento e execução e **TypeScript** como linguagem principal do aplicativo.

O backend será desenvolvido em **Go (Golang)** e será responsável por disponibilizar a API utilizada pelo aplicativo, concentrando regras de negócio, validações, processamento de dados, controle das operações e comunicação com os recursos de persistência.

O **Supabase Auth** será utilizado para autenticação dos usuários e gerenciamento das sessões. A persistência dos dados será realizada em **PostgreSQL**, disponibilizado por meio da infraestrutura do Supabase, com suporte da extensão **PostGIS** para recursos geoespaciais relacionados a localização, distância e proximidade.

A arquitetura foi organizada para manter separadas as responsabilidades de **interface**, **lógica do aplicativo**, **backend**, **autenticação** e **persistência de dados**, facilitando a manutenção, os testes, a segurança e a evolução do sistema.

## Visão Geral da Arquitetura

```mermaid
flowchart LR
    U["👤 Usuário<br/>Android / iOS"]

    subgraph MOBILE["📱 Aplicativo Bem Próximo"]
        direction TB

        UI["Interface e Navegação<br/>React Native + Expo"]
        APP["Lógica do Aplicativo<br/>TypeScript"]
        GEO["Geolocalização do Dispositivo<br/>mediante autorização"]

        UI --> APP
        GEO --> APP
    end

    subgraph API["⚙️ Backend / API"]
        direction TB

        GO["API e Regras de Negócio<br/>Go / Golang"]
        VALID["Validações e Processamento<br/>de Dados"]

        GO --> VALID
    end

    subgraph SUPABASE["☁️ Infraestrutura de Dados — Supabase"]
        direction TB

        AUTH["Autenticação<br/>Supabase Auth"]
        DB[("PostgreSQL")]
        POSTGIS["PostGIS<br/>Dados e Consultas Geoespaciais"]

        POSTGIS --- DB
    end

    MAP["🗺️ Serviço de Mapas<br/>Provedor a definir"]

    U --> UI

    APP -->|"Autenticação"| AUTH
    AUTH -->|"Token / Sessão"| APP

    APP -->|"HTTPS / API REST"| GO

    GO -->|"Consulta / Persistência"| DB
    DB -->|"Dados"| GO

    APP -.->|"Visualização geográfica"| MAP
    GEO -.->|"Posição autorizada pelo usuário"| APP

    GO -->|"Resposta da API"| APP
```
---

## Componentes da Solução

| Camada / Componente | Tecnologia | Responsabilidade |
|---|---|---|
| **Aplicação Mobile** | React Native + Expo | Disponibilizar as telas, navegação e interação do usuário com o sistema em dispositivos Android e iOS. |
| **Lógica do Aplicativo** | TypeScript | Implementar comportamentos da interface, validações iniciais, tratamento de dados e integração com os serviços externos e com a API. |
| **Backend / API** | Go (Golang) | Implementar regras de negócio, validações de servidor, processamento de dados, controle das operações e comunicação com a camada de persistência. |
| **API de Comunicação** | REST / HTTPS | Realizar a comunicação entre o aplicativo mobile e o backend de maneira estruturada e segura. |
| **Autenticação** | Supabase Auth | Realizar cadastro, confirmação, autenticação das contas e gerenciamento das sessões dos usuários. |
| **Banco de Dados** | PostgreSQL / Supabase | Persistir os dados relacionados a usuários, endereços, publicações, itens, doações, conversas, avaliações, denúncias e demais entidades da aplicação. |
| **Dados Geoespaciais** | PostGIS | Dar suporte ao armazenamento e às consultas envolvendo localização, distância e proximidade entre usuários, instituições e publicações. |
| **Geolocalização** | Recursos do dispositivo | Obter a localização atual do usuário somente após sua autorização. |
| **Mapas** | A definir | Exibir visualmente instituições, necessidades, ofertas e outras informações georreferenciadas. |
| **Hospedagem do Backend** | A definir | Disponibilizar a API desenvolvida em Go em ambiente acessível ao aplicativo. |
| **Distribuição Mobile** | Expo / estratégia a definir | Disponibilizar versões do aplicativo para testes e posterior publicação nas plataformas Android e iOS. |

---

## Fluxo de Comunicação

O funcionamento geral da solução ocorre da seguinte forma:

1. O usuário acessa o **Bem Próximo** pelo aplicativo instalado em seu dispositivo móvel.

2. A interface desenvolvida em **React Native** recebe as ações realizadas pelo usuário.

3. A lógica do aplicativo, desenvolvida em **TypeScript**, realiza os tratamentos necessários no lado cliente e determina as operações que deverão ser executadas.

4. Quando necessário, o aplicativo utiliza o **Supabase Auth** para cadastro, confirmação de conta, autenticação e gerenciamento da sessão do usuário.

5. Após a autenticação, o aplicativo pode utilizar o token associado à sessão para realizar requisições autenticadas à API.

6. As operações relacionadas às funcionalidades do sistema são encaminhadas por meio de requisições **HTTPS** para a API desenvolvida em **Go (Golang)**.

7. O backend valida a solicitação, verifica as permissões necessárias e executa as regras de negócio correspondentes.

8. Quando necessário, o backend consulta, cria, atualiza ou remove informações armazenadas no **PostgreSQL**.

9. Funcionalidades relacionadas a localização, distância e proximidade utilizam recursos do **PostGIS**.

10. A localização atual do dispositivo somente é obtida após autorização explícita do usuário.

11. Após o processamento da operação, o backend retorna uma resposta para o aplicativo.

12. O aplicativo trata a resposta recebida e atualiza a interface apresentada ao usuário.

---

## Organização em Camadas

A arquitetura pode ser compreendida em cinco grupos principais de responsabilidade.

### 1. Camada de Apresentação

Responsável pelas telas, componentes visuais, formulários, navegação e mensagens apresentadas ao usuário.

Essa camada contempla, entre outras funcionalidades:

- cadastro e autenticação;
- gerenciamento de conta;
- criação e edição de publicações;
- consulta de necessidades, ofertas e campanhas;
- pesquisa e filtros;
- visualização de detalhes;
- acompanhamento de doações;
- comunicação entre usuários;
- avaliações;
- denúncias;
- visualização de informações geográficas.

A camada de apresentação será implementada utilizando **React Native + Expo**.

---

### 2. Camada do Aplicativo

Responsável por coordenar as ações realizadas no dispositivo móvel antes da comunicação com os serviços externos.

Será desenvolvida principalmente em **TypeScript**.

Entre suas responsabilidades estão:

- controle da navegação;
- gerenciamento do estado das telas;
- validações básicas de formulários;
- preparação dos dados para envio;
- tratamento das respostas da API;
- tratamento de erros;
- gerenciamento da sessão do usuário;
- comunicação com o backend;
- integração com recursos do dispositivo;
- integração com serviços de mapas;
- solicitação de permissões de localização.

As validações realizadas nesta camada têm como objetivo melhorar a experiência do usuário, mas não substituem as validações realizadas pelo backend.

---

### 3. Camada de Backend

Responsável por disponibilizar os serviços utilizados pelo aplicativo e centralizar as principais regras de negócio do sistema.

O backend será desenvolvido utilizando **Go (Golang)**.

O aplicativo realizará a comunicação com o backend por meio de uma **API REST utilizando HTTPS**.

Entre suas responsabilidades estão:

- receber as requisições do aplicativo;
- validar os dados recebidos;
- validar autenticação e autorização;
- aplicar regras de negócio;
- controlar permissões de acesso;
- consultar informações;
- criar registros;
- atualizar registros;
- remover ou cancelar registros quando permitido;
- processar operações relacionadas às doações;
- processar consultas e filtros;
- controlar estados das operações;
- executar consultas geoespaciais quando necessário;
- comunicar-se com o banco de dados;
- estruturar as respostas enviadas ao aplicativo;
- tratar erros de processamento.

Essa separação permite impedir que regras importantes do sistema dependam exclusivamente do código executado no dispositivo do usuário.

---

### 4. Camada de Autenticação

Responsável pelo processo de identificação e autenticação dos usuários.

Será utilizado o **Supabase Auth**.

Entre suas responsabilidades estão:

- criação da identidade de autenticação;
- confirmação da conta;
- autenticação do usuário;
- encerramento da sessão;
- recuperação de acesso;
- emissão de tokens de autenticação;
- gerenciamento da sessão.

Após a autenticação, o aplicativo poderá utilizar as informações da sessão para realizar requisições autenticadas ao backend.

O backend deverá verificar a autenticidade e as permissões associadas às requisições protegidas antes da execução das operações.

---

### 5. Camada de Dados

Responsável pela persistência e organização das informações utilizadas pelo sistema.

O **PostgreSQL** será utilizado como banco de dados relacional e poderá ser disponibilizado por meio da infraestrutura do **Supabase**.

O **PostGIS** será utilizado nas funcionalidades que envolvem informações geográficas.

Entre os principais grupos de dados da aplicação estão:

- usuários;
- perfis;
- tipos de conta;
- organizações;
- responsáveis por organizações;
- endereços;
- necessidades;
- ofertas;
- campanhas;
- publicações;
- itens;
- categorias;
- doações;
- histórico de doações;
- conversas;
- mensagens;
- avaliações;
- denúncias;
- estados das operações;
- históricos;
- informações geográficas.

---

## Backend em Go

O backend do **Bem Próximo** será desenvolvido em **Go (Golang)**.

Go será utilizado para implementar a API responsável pela comunicação entre o aplicativo e a camada de dados.

A escolha permite que as regras de negócio permaneçam centralizadas no servidor e independentes da aplicação mobile.

A estrutura geral de comunicação será:

```text
Aplicativo Mobile
React Native + TypeScript
        │
        │ HTTPS
        ▼
Backend / API
Go (Golang)
        │
        ├──────────────► Supabase Auth
        │
        ▼
PostgreSQL
        │
        ▼
PostGIS
```

Entre as funções executadas pelo backend estarão:

- validação das requisições;
- autenticação e autorização das operações;
- implementação das regras de negócio;
- gerenciamento das operações de usuários e organizações;
- gerenciamento das publicações;
- gerenciamento das necessidades e ofertas;
- gerenciamento das doações;
- gerenciamento das conversas e mensagens;
- gerenciamento de avaliações;
- gerenciamento de denúncias;
- execução de filtros;
- consultas geoespaciais;
- comunicação com o banco de dados;
- tratamento centralizado de erros;
- retorno de respostas padronizadas para o aplicativo.

---

## Comunicação entre Mobile e Backend

A comunicação entre o aplicativo e o backend deverá ocorrer utilizando **HTTPS**.

O backend deverá disponibilizar endpoints da API para as funcionalidades do sistema.

Exemplo conceitual:

```text
GET    /usuarios
GET    /usuarios/{id}

POST   /publicacoes
GET    /publicacoes
GET    /publicacoes/{id}
PUT    /publicacoes/{id}
DELETE /publicacoes/{id}

POST   /doacoes
GET    /doacoes/{id}
PUT    /doacoes/{id}

GET    /mensagens
POST   /mensagens

POST   /avaliacoes
POST   /denuncias
```

Os endpoints definitivos deverão ser definidos durante a implementação da API.

---

## Fluxo de Autenticação

O fluxo de autenticação poderá ocorrer da seguinte maneira:

```mermaid
sequenceDiagram
    participant U as Usuário
    participant APP as Aplicativo
    participant AUTH as Supabase Auth
    participant API as Backend Go
    participant DB as PostgreSQL

    U->>APP: Informa credenciais
    APP->>AUTH: Solicita autenticação
    AUTH-->>APP: Retorna sessão / token

    APP->>API: Requisição + token
    API->>API: Valida autenticação

    API->>DB: Consulta / operação
    DB-->>API: Dados

    API-->>APP: Resposta
    APP-->>U: Atualiza interface
```

Dessa forma, a autenticação permanece sob responsabilidade do **Supabase Auth**, enquanto as operações e regras de negócio são executadas pelo backend desenvolvido em **Go**.

---

## Fluxo de Dados

O fluxo principal de dados da aplicação pode ser representado da seguinte maneira:

```text
┌───────────────────────────────┐
│           USUÁRIO             │
│       Android / iOS           │
└──────────────┬────────────────┘
               │
               ▼
┌───────────────────────────────┐
│        APLICATIVO MOBILE      │
│                               │
│ React Native                  │
│ Expo                          │
│ TypeScript                    │
└──────────────┬────────────────┘
               │
               │ HTTPS / REST
               ▼
┌───────────────────────────────┐
│          BACKEND API          │
│                               │
│          Go / Golang          │
│                               │
│ • Regras de negócio           │
│ • Validações                  │
│ • Autorização                 │
│ • Processamento               │
└──────────────┬────────────────┘
               │
               ▼
┌───────────────────────────────┐
│           SUPABASE            │
│                               │
│ Supabase Auth                 │
│ PostgreSQL                    │
│ PostGIS                       │
└───────────────────────────────┘
```

---

## Segurança da Arquitetura

A arquitetura deverá considerar mecanismos de segurança tanto no aplicativo quanto no backend.

Entre os principais cuidados estão:

- utilização de **HTTPS** na comunicação entre aplicativo e API;
- autenticação utilizando **Supabase Auth**;
- envio de tokens somente por conexões seguras;
- validação dos tokens no backend;
- controle de autorização de acordo com o usuário e o tipo de conta;
- validação dos dados recebidos pelo backend;
- proteção das credenciais e variáveis de ambiente;
- prevenção contra acesso indevido a registros;
- princípio do menor privilégio;
- tratamento adequado de dados pessoais;
- controle de acesso às funcionalidades protegidas;
- registro e tratamento adequado de erros.

As regras de segurança críticas não deverão depender exclusivamente das validações realizadas no aplicativo.

---


## Diagrama de Classes

O diagrama de classes ilustra graficamente a estrutura do software e como as classes que compõem o sistema se relacionam entre si. Essas classes representam os modelos utilizados para materializar os objetos durante a execução da aplicação.

No **Bem Próximo**, o diagrama representa os principais elementos do domínio da aplicação, incluindo usuários, contas, publicações, itens, doações, comunicação, avaliações e denúncias.

Doador e donatário não são considerados tipos específicos de usuário. Esses termos representam papéis assumidos pelos usuários durante o processo de doação. Dessa forma, uma mesma conta poderá publicar uma necessidade, disponibilizar itens ou participar de uma doação conforme a ação realizada na plataforma.


### Diagrama

```mermaid
classDiagram
direction LR

%% =========================================================
%% USUÁRIOS E CONTAS
%% Doador e donatário são papéis na doação.
%% =========================================================

class Usuario {
    +UUID id
    +String email
    +String senhaHash
    +String telefone
    +Boolean emailConfirmado
    +StatusConta status
    +DateTime criadoEm
    +DateTime atualizadoEm
    +DateTime excluidoEm

    +confirmarEmail()
    +autenticar()
    +editarPerfil()
    +alterarSenha()
    +solicitarExclusao()
}

class UsuarioCPF {
    +String nomeCompleto
    +String cpf
}

class UsuarioCNPJ {
    +String razaoSocial
    +String nomeFantasia
    +String cnpj
}



class Instituicao {
    +TipoInstituicao tipoInstituicao
}

Usuario <|-- UsuarioCPF
Usuario <|-- UsuarioCNPJ
UsuarioCNPJ <|-- Instituicao


class Endereco {
    +UUID id
    +String cep
    +String logradouro
    +String numero
    +String complemento
    +String bairro
    +String cidade
    +String estado
    +Decimal latitude
    +Decimal longitude
}

Usuario "1" --> "0..*" Endereco : possui


%% =========================================================
%% PUBLICAÇÕES
%% =========================================================

class Publicacao {
    <<abstract>>
    +UUID id
    +String titulo
    +String descricao
    +StatusPublicacao status
    +DateTime criadoEm
    +DateTime atualizadoEm

    +editar()
    +cancelar()
}

class Necessidade {
    +Boolean recorrente
}

class Oferta {
    +DateTime validade
}

class Campanha {
    +Date inicio
    +Date fim
    +String formaEntrega
}

Publicacao <|-- Necessidade
Publicacao <|-- Oferta
Publicacao <|-- Campanha

Usuario "1" --> "0..*" Publicacao : publica

Publicacao "0..*" --> "0..1" Endereco : localizada_em


%% =========================================================
%% ITENS
%% =========================================================

class Categoria {
    +UUID id
    +String nome
    +String descricao
}

class Item {
    +UUID id
    +String nome
    +String descricao
}

Categoria "1" --> "0..*" Item : classifica


class ItemPublicacao {
    +UUID id
    +Int quantidade
    +String unidade
    +String tamanho
    +Prioridade prioridade
    +CondicaoItem condicao
}

Publicacao "1" *-- "1..*" ItemPublicacao : possui

Item "1" --> "0..*" ItemPublicacao : referencia


%% =========================================================
%% DOAÇÃO
%% =========================================================

class Doacao {
    +UUID id
    +StatusDoacao status
    +DateTime iniciadaEm
    +DateTime confirmadaEm
    +DateTime concluidaEm

    +confirmar()
    +cancelar()
}

Usuario "1" --> "0..*" Doacao : doador

Usuario "1" --> "0..*" Doacao : donatario

Publicacao "1" --> "0..*" Doacao : origina


class ItemDoacao {
    +UUID id
    +Int quantidade
}

Doacao "1" *-- "1..*" ItemDoacao : contem

ItemPublicacao "1" --> "0..*" ItemDoacao : corresponde


%% =========================================================
%% COMUNICAÇÃO
%% =========================================================

class Conversa {
    +UUID id
    +DateTime criadaEm
}

class Mensagem {
    +UUID id
    +String conteudo
    +DateTime enviadaEm
    +Boolean lida
}

Conversa "1" *-- "1..*" Mensagem : contem

Usuario "1" --> "0..*" Mensagem : envia

Usuario "2" -- "0..*" Conversa : participa

Publicacao "1" --> "0..*" Conversa : origina

Conversa "0..1" -- "0..1" Doacao : resulta_em


%% =========================================================
%% AVALIAÇÕES
%% =========================================================

class Avaliacao {
    +UUID id
    +Int nota
    +String comentario
    +DateTime criadaEm
}

Usuario "1" --> "0..*" Avaliacao : realiza

Usuario "1" <-- "0..*" Avaliacao : avaliado

Doacao "0..1" --> "0..*" Avaliacao : relacionada_a


%% =========================================================
%% DENÚNCIAS
%% =========================================================

class Denuncia {
    +UUID id
    +String motivo
    +String descricao
    +StatusDenuncia status
    +DateTime criadaEm
}

Usuario "1" --> "0..*" Denuncia : registra

Publicacao "1" --> "0..*" Denuncia : recebe


%% =========================================================
%% ENUMERAÇÕES
%% =========================================================

class StatusConta {
    <<enumeration>>
    ATIVA
    EXCLUSAO_SOLICITADA
    EXCLUIDA
}

class TipoInstituicao {
    <<enumeration>>
    RELIGIOSA
    GOVERNAMENTAL
    BANCO_DE_ALIMENTOS
    EMPRESARIAL
    ONG
    OUTRAS
}

class CondicaoItem {
    <<enumeration>>
    NOVO
    SEMINOVO
    USADO_BOM_ESTADO
}

class StatusPublicacao {
    <<enumeration>>
    ATIVA
    PAUSADA
    CONCLUIDA
    CANCELADA
    EXPIRADA
}

class StatusDoacao {
    <<enumeration>>
    EM_NEGOCIACAO
    AGUARDANDO_ENTREGA
    AGUARDANDO_CONFIRMACAO
    CONCLUIDA
    CANCELADA
}

class Prioridade {
    <<enumeration>>
    BAIXA
    MEDIA
    ALTA
    URGENTE
}

class StatusDenuncia {
    <<enumeration>>
    PENDENTE
    EM_ANALISE
    RESOLVIDA
    REJEITADA
}
```

### Descrição das principais classes

A classe **Usuario** representa qualquer pessoa ou organização cadastrada no Bem Próximo e concentra informações comuns relacionadas à conta, autenticação e gerenciamento do perfil.

As classes **UsuarioCPF** e **UsuarioCNPJ** especializam a classe `Usuario`, permitindo representar respectivamente pessoas físicas e pessoas jurídicas. As classes **ONG** e **Instituicao** são especializações de `UsuarioCNPJ`.

A classe abstrata **Publicacao** representa os conteúdos disponibilizados pelos usuários na plataforma. Ela é especializada pelas classes **Necessidade**, **Oferta** e **Campanha**, permitindo tratar diferentes formas de publicação mantendo características comuns.

A classe **Item** representa os tipos de itens que podem ser solicitados ou disponibilizados. A classe **ItemPublicacao** estabelece a relação entre um item e uma publicação, registrando informações específicas daquela publicação, como quantidade, unidade, tamanho, prioridade e condição.

A classe **Doacao** representa a interação efetiva entre um usuário que atua como doador e outro que atua como donatário. Uma doação pode conter um ou mais registros de **ItemDoacao**, indicando quais itens de uma publicação participaram da operação e suas respectivas quantidades.

As classes **Conversa** e **Mensagem** representam a comunicação entre os participantes interessados em uma publicação. Uma conversa pode estar relacionada a uma publicação e posteriormente resultar em uma doação.

A classe **Avaliacao** permite registrar a avaliação de usuários após uma interação ou doação, enquanto a classe **Denuncia** permite reportar publicações consideradas suspeitas, inadequadas ou irregulares.

As enumerações presentes no modelo representam conjuntos controlados de valores utilizados para definir estados, prioridades, condições e tipos utilizados pelas classes do sistema.

### Relacionamentos principais

Os principais relacionamentos representados no diagrama são:

- um usuário pode possuir nenhum ou vários endereços;
- um usuário pode criar várias publicações;
- cada publicação pode representar uma necessidade, oferta ou campanha;
- uma publicação possui um ou mais itens associados;
- um item pode ser utilizado em diversas publicações;
- uma publicação pode originar diversas negociações ou doações;
- uma doação possui um usuário no papel de doador e outro no papel de donatário;
- uma doação contém um ou mais itens;
- uma publicação pode originar conversas entre usuários;
- cada conversa contém mensagens;
- usuários podem realizar e receber avaliações;
- usuários podem registrar denúncias relacionadas às publicações.

Essa estrutura permite representar os principais elementos necessários ao funcionamento do **Bem Próximo**, mantendo separadas as responsabilidades de cada classe e permitindo a evolução do sistema durante o desenvolvimento.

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
