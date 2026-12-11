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

    MAP["🗺️ Serviço de Mapas<br/>(A confirmar) Mapbox"]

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
| **Mapas** | (A confirmar) Mapbox | Exibir visualmente instituições, necessidades, ofertas e outras informações georreferenciadas. |
| **Hospedagem do Backend** | (A confirmar) Render Web Service | Disponibilizar a API desenvolvida em Go por HTTPS durante a fase de testes. |
| **Distribuição Mobile** | Expo Go e EAS Build (planejados) | Executar o aplicativo em desenvolvimento e gerar versões instaláveis para testes; a publicação nas lojas será avaliada depois. |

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
- alteração do e-mail da conta, com código de confirmação enviado ao e-mail atual e ao novo (*Secure email change*);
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

### Alteração de e-mail (RF03-T09, #145)

O e-mail da conta é a identidade de acesso, por isso a troca é feita diretamente no **Supabase Auth**, e não pela API Go. Com a opção *Secure email change* habilitada, o Supabase envia um código para o e-mail atual e outro para o novo, e a troca só acontece depois que os dois são confirmados. Nenhum código é armazenado nas tabelas da aplicação.

```mermaid
sequenceDiagram
    participant U as Usuário
    participant APP as Aplicativo
    participant AUTH as Supabase Auth
    participant DB as PostgreSQL

    U->>APP: Informa o novo e-mail
    APP->>AUTH: updateUser({ email })
    AUTH-->>U: Código no e-mail atual e código no e-mail novo
    U->>APP: Digita os dois códigos
    APP->>AUTH: verifyOtp(type: email_change) para cada código
    AUTH->>DB: Atualiza auth.users.email
    DB->>DB: trg_sincronizar_email_usuario atualiza usuario.email
    AUTH-->>APP: Sessão com o e-mail novo
    APP-->>U: Perfil mostra o novo e-mail
```

O `PATCH /usuarios/me` da API Go recusa o campo `email` (422), e `usuario.email` passa a refletir `auth.users.email` pelo trigger descrito no Modelo Físico. Quem não tem mais acesso ao e-mail atual não consegue concluir a troca e é orientado a procurar o suporte.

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
    +String telefone
    +StatusConta status
    +DateTime criadoEm
    +DateTime atualizadoEm
    +DateTime excluidoEm

    +confirmarEmail()
    +autenticar()
    +editarPerfil()
    +alterarSenha()
    +alterarEmail()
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
    +String nomeResponsavel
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
    +Boolean principal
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
    +String motivoCancelamento
    +Boolean fotosPendentes
    +Long fotosVersao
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

class FotoPublicacao {
    +UUID id
    +String caminhoStorage
    +String tipoMime
    +Long tamanhoBytes
    +Int ordem
    +DateTime criadoEm
}

Publicacao "1" *-- "0..5" FotoPublicacao : possui

class FotoPerfil {
    +String caminho
}

Usuario "1" --> "0..1" FotoPerfil : possui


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
    +Integer versao
    +String formaEntrega
    +Date dataCombinada
    +String observacao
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

Conversa "1" *-- "0..*" Mensagem : contem

Usuario "1" --> "0..*" Mensagem : envia

Usuario "2" -- "0..*" Conversa : participa

Publicacao "1" --> "0..*" Conversa : origina

Conversa "0..1" -- "0..*" Doacao : resulta_em


%% =========================================================
%% AVALIAÇÕES
%% =========================================================

class Avaliacao {
    +UUID id
    +Int nota
    +String comentario
    +String[] feedback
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

As classes **UsuarioCPF** e **UsuarioCNPJ** especializam a classe `Usuario`, permitindo representar respectivamente pessoas físicas e pessoas jurídicas. A classe **Instituicao** é uma especialização de `UsuarioCNPJ`, com o tipo de instituição (inclusive ONG) e o nome do responsável.

A classe abstrata **Publicacao** representa os conteúdos disponibilizados pelos usuários na plataforma. Ela é especializada pelas classes **Necessidade**, **Oferta** e **Campanha**, permitindo tratar diferentes formas de publicação mantendo características comuns.

A classe **Item** representa os tipos de itens que podem ser solicitados ou disponibilizados. A classe **ItemPublicacao** estabelece a relação entre um item e uma publicação, registrando informações específicas daquela publicação, como quantidade, unidade, tamanho, prioridade e condição.

As classes **FotoPublicacao** e **FotoPerfil** guardam os metadados das imagens (o arquivo fica no Storage privado); as fotos de uma publicação têm ordem de 1 a 5, e a primeira é a capa.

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
- cada conversa contém zero ou mais mensagens;
- usuários podem realizar e receber avaliações;
- uma publicação pode ter até cinco fotos e um usuário pode ter uma foto de perfil;
- usuários podem registrar denúncias relacionadas às publicações.

Essa estrutura permite representar os principais elementos necessários ao funcionamento do **Bem Próximo**, mantendo separadas as responsabilidades de cada classe e permitindo a evolução do sistema durante o desenvolvimento.

## Modelo ER


O Modelo Entidade-Relacionamento (MER) do **Bem Próximo** representa a estrutura lógica dos dados utilizados pela aplicação e demonstra como as principais entidades do sistema se relacionam entre si. O modelo foi elaborado a partir das classes e regras de negócio definidas para o projeto, transformando os elementos do domínio em entidades persistentes, seus atributos, chaves primárias, chaves estrangeiras e respectivos relacionamentos.

A modelagem está organizada em grupos funcionais que representam os principais domínios da aplicação: **Usuários e Contas**, **Publicações**, **Itens e Categorias**, **Doações**, **Comunicação** e **Avaliações e Denúncias**. Essa divisão facilita a compreensão da estrutura de dados e evidencia as responsabilidades de cada conjunto de entidades dentro do sistema.

No núcleo do modelo encontra-se a entidade `USUARIO`, responsável por representar as informações comuns das contas cadastradas. A partir dela são especializadas as entidades `USUARIO_CPF` e `USUARIO_CNPJ`, permitindo armazenar informações específicas de pessoas físicas e jurídicas. Contas CNPJ também podem ser representadas como `INSTITUICAO`, de acordo com o tipo de organização cadastrada.

As publicações realizadas pelos usuários são representadas pela entidade `PUBLICACAO`, que funciona como estrutura principal para diferentes tipos de conteúdo disponibilizados na plataforma. Uma publicação pode assumir características específicas por meio das entidades `NECESSIDADE`, `OFERTA` ou `CAMPANHA`, além de possuir um ou mais itens associados por intermédio da entidade `ITEM_PUBLICACAO`.

O processo de doação é representado pela entidade `DOACAO`, responsável por relacionar os usuários que participam da operação nos papéis de doador e donatário, a publicação que originou a interação e os itens efetivamente envolvidos na doação. Dessa forma, uma mesma publicação pode gerar diferentes interações e doações ao longo de seu ciclo de vida.

A comunicação entre os usuários é estruturada pelas entidades `CONVERSA`, `CONVERSA_PARTICIPANTE` e `MENSAGEM`. Uma publicação pode originar diferentes conversas independentes, permitindo que vários usuários entrem em contato com o responsável pela publicação sem compartilhar entre si o conteúdo das negociações.

O modelo também contempla mecanismos de confiança e acompanhamento das interações por meio das entidades `AVALIACAO` e `DENUNCIA`, permitindo registrar avaliações relacionadas aos usuários e às doações, além de denúncias vinculadas às publicações.

A utilização de chaves primárias e estrangeiras permite garantir a integridade dos relacionamentos entre as entidades e prepara a estrutura para sua posterior transformação em um **Esquema Relacional** e, posteriormente, no **Modelo Físico do banco de dados PostgreSQL** utilizado pelo Bem Próximo.

### Diagrama Entidade-Relacionamento

A figura abaixo apresenta o DER atualizado. A fonte editável em Graphviz está em [modelo-er-bem-proximo.dot](img/modelo-er-bem-proximo.dot) (pode ser aberta em edotor.net) e a [versão em Mermaid](#diagrama-de-modelo-er-em-crows-foot) está disponível mais adiante neste documento.

![Modelo Entidade-Relacionamento do Bem Próximo](img/modelo-er-bem-proximo.png)

### Decisões de Modelagem

A construção do Modelo Entidade-Relacionamento do **Bem Próximo** considerou as regras de negócio definidas para a aplicação e a necessidade de transformar os elementos apresentados no Diagrama de Classes em uma estrutura adequada para persistência em banco de dados relacional.

As principais decisões adotadas na modelagem são apresentadas a seguir.

#### Especialização dos usuários

A entidade `USUARIO` concentra os atributos comuns a todas as contas cadastradas na plataforma, como e-mail, telefone, status da conta e informações de controle.

Os dados específicos de pessoas físicas e jurídicas foram separados nas entidades:

- `USUARIO_CPF`;
- `USUARIO_CNPJ`.

Essas entidades utilizam o identificador do usuário como chave primária e, simultaneamente, como chave estrangeira para `USUARIO`, estabelecendo uma relação de especialização.

A entidade `INSTITUICAO` representa uma especialização adicional de `USUARIO_CNPJ`, permitindo identificar contas institucionais, sua classificação por meio de `tipo_instituicao` e o nome completo do responsável em `nome_responsavel` (até 150 caracteres).

Essa estratégia evita a repetição dos atributos comuns e permite manter separadas as informações específicas de cada tipo de conta.

#### Tipos de conta e dados cadastrais

Este documento descreve os dados necessários para o cadastro de pessoas físicas, pessoas jurídicas e instituições no Bem Próximo, indicando quais informações são obrigatórias e onde ficam armazenadas.

##### Pessoa física

| Informação | Obrigatória? | Onde fica armazenada |
|---|---|---|
| Nome completo | Sim | `usuario_cpf.nome_completo` |
| CPF | Sim | `usuario_cpf.cpf` |
| E-mail | Sim | Supabase Auth e `usuario.email` |
| Telefone | Não | `usuario.telefone` |
| Senha | Sim para criar a conta | Supabase Auth |
| Confirmar senha | Sim no formulário | Não é armazenada |
| Endereço | Sim | `endereco`, relacionado ao usuário |

##### Pessoa jurídica

| Informação | Obrigatória? | Onde fica armazenada |
|---|---|---|
| CNPJ | Sim | `usuario_cnpj.cnpj` |
| Razão social | Sim | `usuario_cnpj.razao_social` |
| Nome fantasia | Sim, conforme o modelo atual | `usuario_cnpj.nome_fantasia` |
| E-mail de acesso | Sim | Supabase Auth e `usuario.email` |
| Telefone | Não | `usuario.telefone` |
| Senha | Sim para criar a conta | Supabase Auth |
| Confirmar senha | Sim no formulário | Não é armazenada |
| Endereço | Sim | `endereco`, relacionado ao usuário |
| Tipo da instituição | Para contas institucionais | `instituicao.tipo_instituicao` |
| Nome completo do responsável | Sim, para contas institucionais; até 150 caracteres | `instituicao.nome_responsavel` |


---

#### Doador e donatário como papéis do usuário

O modelo não possui entidades específicas denominadas `DOADOR` ou `DONATARIO`.

No **Bem Próximo**, esses conceitos representam papéis assumidos por um usuário durante uma determinada operação de doação. Uma mesma conta pode disponibilizar itens em uma situação e receber itens em outra.

Por esse motivo, a entidade `DOACAO` possui duas referências para `USUARIO`:

- `doador_id`, identificando o usuário que realiza a doação;
- `donatario_id`, identificando o usuário que recebe a doação.

Essa abordagem mantém o modelo flexível e evita classificar permanentemente uma conta como exclusivamente doadora ou donatária.

---

#### Especialização das publicações

A entidade `PUBLICACAO` reúne os atributos comuns aos conteúdos publicados na plataforma, como título, descrição, status, usuário responsável e datas de criação e atualização.

As características específicas de cada tipo de publicação são representadas pelas entidades:

- `NECESSIDADE`;
- `OFERTA`;
- `CAMPANHA`.

Cada uma dessas entidades utiliza `publicacao_id` como chave primária e, simultaneamente, como chave estrangeira para `PUBLICACAO`.

Dessa forma, informações comuns permanecem centralizadas em `PUBLICACAO`, enquanto características próprias de cada modalidade são mantidas apenas em sua respectiva entidade.

Uma publicação deve assumir apenas um dos tipos definidos pelo domínio, evitando que a mesma publicação seja simultaneamente necessidade, oferta e campanha.

---

#### Associação entre usuários e endereços

A entidade `ENDERECO` foi separada de `USUARIO` para permitir que uma mesma conta possa possuir diferentes endereços ao longo da utilização da plataforma.

Cada endereço pertence a um usuário, enquanto um usuário pode possuir nenhum ou vários endereços cadastrados.

Além dos dados convencionais de endereço, a entidade pode armazenar latitude e longitude, permitindo o suporte às funcionalidades de localização, distância e proximidade previstas para o aplicativo.

---

#### Associação entre publicações e endereços

Uma publicação pode possuir uma localização associada por meio de `endereco_id`.

A associação é opcional, pois a utilização de localização depende da necessidade da publicação e das permissões concedidas pelo usuário.

Quando informada, a publicação referencia um registro existente em `ENDERECO`, permitindo reutilizar uma localização cadastrada pelo usuário e evitando a duplicação dos mesmos dados de endereço em diferentes publicações.

Essa estrutura também possibilita utilizar as coordenadas geográficas do endereço nas consultas de proximidade realizadas com suporte do PostGIS.

---

#### Separação entre categoria e item

A entidade `CATEGORIA` representa uma classificação geral para os itens cadastrados na plataforma.

Uma categoria pode classificar diversos registros de `ITEM`, enquanto cada item pertence a uma categoria.

Essa separação permite organizar o catálogo de itens de forma estruturada e oferece suporte às funcionalidades de pesquisa e filtragem por categoria.

Por exemplo, categorias como alimentos, roupas ou materiais escolares podem reunir diferentes itens utilizados posteriormente nas publicações.

---

#### Separação entre item e item da publicação

A entidade `ITEM` representa o tipo de item existente no domínio da aplicação, enquanto `ITEM_PUBLICACAO` representa a utilização daquele item dentro de uma publicação específica.

Essa separação é necessária porque determinadas informações não pertencem ao item de forma geral, mas à situação em que ele foi publicado.

Entre essas informações estão:

- quantidade;
- unidade;
- tamanho;
- prioridade;
- condição.

Por exemplo, o item `Arroz` pode ser utilizado em várias publicações diferentes, com quantidades, unidades e prioridades distintas.

Com essa estrutura, `ITEM` pode ser reutilizado sem duplicação, enquanto `ITEM_PUBLICACAO` mantém os dados específicos de cada publicação.

---

#### Publicações com múltiplos itens

Uma publicação pode possuir um ou mais registros em `ITEM_PUBLICACAO`.

Essa decisão permite que uma única necessidade, oferta ou campanha envolva vários itens diferentes.

Por exemplo, uma campanha pode solicitar simultaneamente alimentos, produtos de higiene e roupas, mantendo cada item com sua própria quantidade e demais características.

A entidade `ITEM_PUBLICACAO` funciona, portanto, como associação entre `PUBLICACAO` e `ITEM`, acrescentando atributos próprios dessa relação.

---

#### Representação da doação

A entidade `DOACAO` representa a operação realizada entre os usuários da plataforma.

Cada doação registra:

- a publicação que originou a operação;
- o usuário que atua como doador;
- o usuário que atua como donatário;
- seu estado atual;
- as datas relacionadas ao andamento da operação;
- quando aplicável, a conversa que originou a negociação.

Uma publicação pode originar várias doações independentes.

Essa decisão permite, por exemplo, que uma necessidade com grande quantidade de itens seja atendida parcialmente por diferentes usuários.

---

#### Registro dos itens efetivamente doados

A entidade `ITEM_DOACAO` foi criada para representar quais itens de uma publicação participaram efetivamente de uma determinada doação.

Ela estabelece a relação entre:

- `DOACAO`;
- `ITEM_PUBLICACAO`.

Além disso, armazena a quantidade efetivamente envolvida naquela operação.

Essa separação é necessária porque a quantidade registrada originalmente em uma publicação pode ser atendida de maneira parcial por diferentes doações.

Exemplo:

```text
Publicação:
20 cestas básicas necessárias

Doação 1:
5 cestas

Doação 2:
10 cestas

Quantidade ainda necessária:
5 cestas
```

Dessa forma, o sistema preserva a quantidade original da publicação e registra separadamente o que foi efetivamente destinado em cada doação.

---

#### Conversas vinculadas às publicações

A entidade `CONVERSA` está associada a `PUBLICACAO`.

Uma publicação pode originar várias conversas independentes, permitindo que diferentes usuários interessados entrem em contato com o responsável pela publicação.

As conversas permanecem separadas entre si. Dessa maneira, um usuário interessado não possui acesso às negociações realizadas por outro usuário com o responsável pela mesma publicação.

Essa estrutura permite que uma publicação receba vários contatos sem misturar mensagens ou negociações.

---

#### Participantes das conversas

A associação entre usuários e conversas é representada pela entidade `CONVERSA_PARTICIPANTE`.

A utilização de uma entidade associativa evita armazenar diretamente participantes em colunas fixas dentro de `CONVERSA` e mantém explícita a relação entre usuários e conversas.

No fluxo atual do **Bem Próximo**, a conversa representa a comunicação entre o responsável pela publicação e o usuário interessado.

A entidade associativa também permite que a estrutura permaneça extensível caso as regras de comunicação sejam ampliadas futuramente.

---

#### Separação entre conversa e mensagem

A entidade `MENSAGEM` representa cada mensagem individual enviada dentro de uma conversa.

Cada mensagem referencia:

- a conversa à qual pertence;
- o usuário remetente;
- o conteúdo enviado;
- a data e hora do envio;
- sua situação de leitura.

Dessa forma, a entidade `CONVERSA` representa o agrupamento da comunicação, enquanto `MENSAGEM` mantém o histórico individual das interações ocorridas naquele contexto.

---

#### Relação entre conversa e doação

Uma conversa pode resultar em uma doação, mas nem toda conversa necessariamente resultará em uma operação concluída.

Da mesma forma, uma doação pode existir associada a uma conversa quando sua negociação tiver sido iniciada por meio da comunicação da plataforma.

Por esse motivo, `DOACAO` possui a referência opcional `conversa_id`.

A regra definida para o modelo estabelece que:

- uma conversa pode originar várias doações ao longo do tempo, com no máximo uma em andamento;
- uma doação pode estar relacionada a no máximo uma conversa.

No modelo relacional, `DOACAO.conversa_id` é uma chave estrangeira opcional. O índice único parcial `uq_doacao_conversa_em_andamento` restringe a uma doação em andamento por conversa, considerando os estados EM_NEGOCIACAO, AGUARDANDO_ENTREGA e AGUARDANDO_CONFIRMACAO. Doações concluídas ou canceladas permanecem no histórico e permitem uma nova operação na mesma conversa.

Assim, várias conversas podem ser iniciadas a partir de uma mesma publicação, mas cada negociação permanece independente.

---

#### Avaliações com identificação de avaliador e avaliado

A entidade `AVALIACAO` possui duas referências para `USUARIO`:

- `avaliador_id`;
- `avaliado_id`.

Essa decisão permite representar explicitamente quem realizou a avaliação e quem recebeu a avaliação.

Uma avaliação também pode estar associada a uma doação por meio de `doacao_id`, permitindo relacionar o feedback a uma interação efetivamente realizada na plataforma.

Com essa estrutura, um mesmo usuário pode realizar diferentes avaliações e também receber avaliações de outros participantes.

---

#### Denúncias vinculadas às publicações

A entidade `DENUNCIA` registra situações consideradas suspeitas, inadequadas ou incompatíveis com as regras da plataforma.

Cada denúncia identifica:

- o usuário responsável pelo registro;
- a publicação denunciada;
- o motivo;
- a descrição;
- o status da análise;
- a data de criação.

Uma mesma publicação pode receber mais de uma denúncia, permitindo que diferentes usuários reportem independentemente um mesmo conteúdo.

A separação da denúncia da própria publicação também possibilita preservar o histórico dos registros realizados e acompanhar seu processo de análise.

---

#### Utilização de identificadores UUID

As principais entidades do modelo utilizam identificadores do tipo `UUID` como chave primária.

A adoção de um padrão único de identificação simplifica os relacionamentos entre as entidades e evita a dependência de identificadores sequenciais entre diferentes componentes da solução.

As chaves estrangeiras seguem o mesmo tipo do identificador da entidade referenciada, mantendo consistência entre os relacionamentos.

---

#### Controle dos estados das entidades

Algumas entidades possuem atributos de estado utilizados para representar seu ciclo de vida, como:

- status da conta;
- status da publicação;
- status da doação;
- status da denúncia;
- prioridade;
- condição do item;
- tipo de instituição.

Esses valores representam conjuntos controlados definidos pelas regras do domínio.

A implementação definitiva desses conjuntos no PostgreSQL poderá utilizar mecanismos apropriados, como tipos enumerados ou restrições de domínio, a serem definidos durante a elaboração do Modelo Físico.

---

#### Manutenção do histórico das operações

O modelo utiliza atributos de data e hora em entidades cujo histórico é relevante para o funcionamento da aplicação.

Entre os exemplos estão:

- criação e atualização de usuários;
- criação e atualização de publicações;
- início, confirmação e conclusão de doações;
- criação de conversas;
- envio de mensagens;
- criação de avaliações;
- criação de denúncias.

Essas informações permitem acompanhar a evolução das operações e dão suporte às funcionalidades de histórico e aos indicadores de desempenho definidos para o projeto.

---

#### Exclusão lógica de usuários

A entidade `USUARIO` possui o atributo `excluido_em`, permitindo registrar quando uma conta foi excluída logicamente.

Essa decisão possibilita preservar relacionamentos históricos importantes, como doações, mensagens, avaliações e denúncias, sem exigir a remoção imediata dos registros relacionados.

A situação da conta também pode ser representada pelo atributo `status`, permitindo diferenciar contas ativas, contas em processo de exclusão e contas excluídas.

---

#### Integridade referencial

Os relacionamentos entre as entidades são representados por chaves estrangeiras, garantindo que registros dependentes estejam associados a entidades existentes.

Entidades associativas ou especializadas utilizam chaves estrangeiras para preservar a integridade dos relacionamentos definidos pelo domínio.

Regras adicionais de integridade, como unicidade, obrigatoriedade, exclusividade entre especializações e comportamento de exclusão ou atualização, deverão ser detalhadas no **Esquema Relacional** e posteriormente implementadas no **Modelo Físico do PostgreSQL**.


### Entidades

As entidades do Modelo Entidade-Relacionamento do **Bem Próximo** representam os principais elementos persistidos pela aplicação. Elas foram organizadas de acordo com os diferentes domínios do sistema, contemplando usuários, publicações, itens, doações, comunicação, avaliações e denúncias.

| Grupo | Entidade | Descrição |
|---|---|---|
| **Usuários e Contas** | `USUARIO` | Representa a conta principal cadastrada na plataforma e concentra os dados comuns dos usuários, como e-mail, telefone, status da conta e informações de controle. |
| **Usuários e Contas** | `USUARIO_CPF` | Especialização de `USUARIO` destinada às contas de pessoa física, armazenando informações específicas como nome completo e CPF. |
| **Usuários e Contas** | `USUARIO_CNPJ` | Especialização de `USUARIO` destinada às contas de pessoa jurídica, armazenando dados como razão social, nome fantasia e CNPJ. |
| **Usuários e Contas** | `INSTITUICAO` | Especialização de `USUARIO_CNPJ` utilizada para representar organizações e instituições cadastradas na plataforma, incluindo seu tipo de instituição e nome do responsável. |
| **Usuários e Contas** | `ENDERECO` | Representa os endereços vinculados aos usuários, incluindo informações de localização e coordenadas geográficas utilizadas nas funcionalidades de proximidade. |
| **Publicações** | `PUBLICACAO` | Representa a estrutura principal dos conteúdos publicados pelos usuários, armazenando informações comuns como título, descrição, status, responsável e localização. |
| **Publicações** | `NECESSIDADE` | Especialização de `PUBLICACAO` utilizada para representar solicitações de itens necessários, incluindo a indicação de recorrência da necessidade. |
| **Publicações** | `OFERTA` | Especialização de `PUBLICACAO` utilizada para representar itens disponibilizados para doação, podendo possuir uma data de validade. |
| **Publicações** | `CAMPANHA` | Especialização de `PUBLICACAO` utilizada para representar campanhas de arrecadação, incluindo período de realização e forma de entrega. |
| **Itens e Categorias** | `CATEGORIA` | Representa as categorias utilizadas para organizar e classificar os diferentes tipos de itens disponíveis na plataforma. |
| **Itens e Categorias** | `ITEM` | Representa um tipo de item que pode ser solicitado ou disponibilizado em uma publicação, como alimentos, roupas ou materiais escolares. |
| **Itens e Categorias** | `ITEM_PUBLICACAO` | Representa a associação entre um item e uma publicação, armazenando informações específicas como quantidade, unidade, tamanho, prioridade e condição. |
| **Doações** | `DOACAO` | Representa uma operação de doação entre dois usuários, identificando o doador, o donatário, a publicação relacionada, seu status e as datas do processo. |
| **Doações** | `ITEM_DOACAO` | Representa os itens efetivamente envolvidos em uma doação, associando a doação ao item da publicação e registrando a quantidade destinada naquela operação. |
| **Comunicação** | `CONVERSA` | Representa uma conversa iniciada entre usuários a partir de uma publicação e utilizada durante a negociação de uma possível doação. |
| **Comunicação** | `CONVERSA_PARTICIPANTE` | Entidade associativa responsável por registrar quais usuários participam de cada conversa. |
| **Comunicação** | `MENSAGEM` | Representa as mensagens enviadas dentro de uma conversa, armazenando remetente, conteúdo, data de envio e situação de leitura. |
| **Avaliações e Denúncias** | `AVALIACAO` | Representa a avaliação realizada por um usuário sobre outro usuário, podendo estar relacionada a uma doação realizada na plataforma. |
| **Avaliações e Denúncias** | `DENUNCIA` | Representa o registro de uma denúncia realizada por um usuário sobre uma publicação, armazenando motivo, descrição, status e data de criação. |

Ao todo, o modelo apresenta **19 entidades de domínio**, distribuídas entre seis grupos funcionais: **Usuários e Contas**, **Publicações**, **Itens e Categorias**, **Doações**, **Comunicação** e **Avaliações e Denúncias**. Além delas, o modelo físico possui tabelas de apoio operacional (`INICIO_DOACAO`, `PREFERENCIA_LOCALIZACAO`, `GEOCODIFICACAO_COTA`, `PUBLICACAO_EVENTO`, `PUBLICACAO_FOTO`, `PUBLICACAO_FOTO_ENVIO`, `PUBLICACAO_FOTO_OPERACAO`, `PERFIL_FOTO` e as filas de limpeza), que não alteram as regras de negócio do DER.

## Principais Cardinalidades

As cardinalidades representam a quantidade de ocorrências de uma entidade que pode estar associada às ocorrências de outra entidade. No Modelo Entidade-Relacionamento do **Bem Próximo**, elas foram definidas de acordo com as regras de negócio da aplicação.

| Entidade A | Cardinalidade | Entidade B | Regra representada |
|---|---:|---|---|
| `USUARIO` | `1 : 0..1` | `USUARIO_CPF` | Um usuário pode possuir, no máximo, um registro correspondente a pessoa física. |
| `USUARIO` | `1 : 0..1` | `USUARIO_CNPJ` | Um usuário pode possuir, no máximo, um registro correspondente a pessoa jurídica. |
| `USUARIO_CNPJ` | `1 : 0..1` | `INSTITUICAO` | Uma conta CNPJ pode ser classificada como instituição, mantendo seus dados institucionais específicos. |
| `USUARIO` | `1 : 0..*` | `ENDERECO` | Um usuário pode possuir nenhum, um ou vários endereços cadastrados. Cada endereço pertence a um único usuário. |
| `USUARIO` | `1 : 0..*` | `PUBLICACAO` | Um usuário pode criar várias publicações. Cada publicação possui um único usuário responsável. |
| `ENDERECO` | `1 : 0..*` | `PUBLICACAO` | Um endereço pode ser utilizado por várias publicações. Cada publicação pode possuir, no máximo, um endereço associado. |
| `PUBLICACAO` | `1 : 0..1` | `NECESSIDADE` | Uma publicação pode possuir uma especialização do tipo necessidade. |
| `PUBLICACAO` | `1 : 0..1` | `OFERTA` | Uma publicação pode possuir uma especialização do tipo oferta. |
| `PUBLICACAO` | `1 : 0..1` | `CAMPANHA` | Uma publicação pode possuir uma especialização do tipo campanha. |
| `CATEGORIA` | `1 : 0..*` | `ITEM` | Uma categoria pode classificar vários itens. Cada item pertence a uma única categoria. |
| `PUBLICACAO` | `1 : 1..*` | `ITEM_PUBLICACAO` | Uma publicação possui um ou mais itens associados. Cada item de publicação pertence a uma única publicação. |
| `ITEM` | `1 : 0..*` | `ITEM_PUBLICACAO` | Um item pode aparecer em várias publicações diferentes. Cada `ITEM_PUBLICACAO` referencia um único item. |
| `PUBLICACAO` | `1 : 0..*` | `DOACAO` | Uma publicação pode originar nenhuma, uma ou várias doações. Cada doação está associada a uma única publicação. |
| `USUARIO` | `1 : 0..*` | `DOACAO` — doador | Um usuário pode participar de várias doações no papel de doador. Cada doação possui um único doador. |
| `USUARIO` | `1 : 0..*` | `DOACAO` — donatário | Um usuário pode participar de várias doações no papel de donatário. Cada doação possui um único donatário. |
| `DOACAO` | `1 : 1..*` | `ITEM_DOACAO` | Uma doação contém um ou mais itens efetivamente envolvidos na operação. |
| `ITEM_PUBLICACAO` | `1 : 0..*` | `ITEM_DOACAO` | Um item de publicação pode participar de diferentes doações, inclusive de forma parcial. Cada `ITEM_DOACAO` referencia um único item da publicação. |
| `PUBLICACAO` | `1 : 0..*` | `CONVERSA` | Uma publicação pode originar várias conversas independentes. Cada conversa está associada a uma única publicação. |
| `CONVERSA` | `1 : 1..*` | `CONVERSA_PARTICIPANTE` | Uma conversa possui participantes registrados pela entidade associativa `CONVERSA_PARTICIPANTE`. |
| `USUARIO` | `1 : 0..*` | `CONVERSA_PARTICIPANTE` | Um usuário pode participar de várias conversas. Cada registro de participação referencia um único usuário. |
| `CONVERSA` | `1 : 0..*` | `MENSAGEM` | Uma conversa contém zero ou mais mensagens: a API permite criar a conversa antes da primeira mensagem (ver documento 15). Cada mensagem pertence a uma única conversa. |
| `USUARIO` | `1 : 0..*` | `MENSAGEM` | Um usuário pode enviar várias mensagens. Cada mensagem possui um único remetente. |
| `CONVERSA` | `0..1 : 0..*` | `DOACAO` | Uma conversa pode originar várias doações, com no máximo uma em andamento. Cada doação possui, opcionalmente, uma conversa. |
| `USUARIO` | `1 : 0..*` | `AVALIACAO` — avaliador | Um usuário pode realizar várias avaliações. Cada avaliação possui um único avaliador. |
| `USUARIO` | `1 : 0..*` | `AVALIACAO` — avaliado | Um usuário pode receber várias avaliações. Cada avaliação possui um único usuário avaliado. |
| `DOACAO` | `0..1 : 0..*` | `AVALIACAO` | Uma avaliação pode estar associada a uma doação, enquanto uma doação pode possuir avaliações relacionadas. |
| `USUARIO` | `1 : 0..*` | `DENUNCIA` | Um usuário pode registrar várias denúncias. Cada denúncia é registrada por um único usuário. |
| `PUBLICACAO` | `1 : 0..*` | `DENUNCIA` | Uma publicação pode receber nenhuma, uma ou várias denúncias. Cada denúncia está relacionada a uma única publicação. |


## Valores dos Domínios

Alguns atributos do Modelo Entidade-Relacionamento do **Bem Próximo** utilizam conjuntos controlados de valores. Esses domínios restringem os valores permitidos para determinados campos, contribuindo para a consistência dos dados e evitando o armazenamento de estados ou classificações não previstos pelas regras de negócio.

Os principais domínios definidos para o modelo são apresentados a seguir.

| Domínio | Utilizado em | Valores permitidos |
|---|---|---|
| `StatusConta` | `USUARIO.status` | `ATIVA`, `EXCLUSAO_SOLICITADA`, `EXCLUIDA` |
| `TipoInstituicao` | `INSTITUICAO.tipo_instituicao` | `RELIGIOSA`, `GOVERNAMENTAL`, `BANCO_DE_ALIMENTOS`, `EMPRESARIAL`, `ONG`, `OUTRAS` |
| `CondicaoItem` | `ITEM_PUBLICACAO.condicao` | `NOVO`, `SEMINOVO`, `USADO_BOM_ESTADO` |
| `StatusPublicacao` | `PUBLICACAO.status` | `ATIVA`, `PAUSADA`, `CONCLUIDA`, `CANCELADA`, `EXPIRADA` |
| `StatusDoacao` | `DOACAO.status` | `EM_NEGOCIACAO`, `AGUARDANDO_ENTREGA`, `AGUARDANDO_CONFIRMACAO`, `CONCLUIDA`, `CANCELADA` |
| `Prioridade` | `ITEM_PUBLICACAO.prioridade` | `BAIXA`, `MEDIA`, `ALTA`, `URGENTE` |
| `StatusDenuncia` | `DENUNCIA.status` | `PENDENTE`, `EM_ANALISE`, `RESOLVIDA`, `REJEITADA` |

### Descrição dos Domínios

#### `StatusConta`

Representa a situação atual de uma conta cadastrada na plataforma.

| Valor | Significado |
|---|---|
| `ATIVA` | Conta disponível para utilização normal da plataforma. |
| `EXCLUSAO_SOLICITADA` | Conta para a qual foi solicitada a exclusão. |
| `EXCLUIDA` | Conta marcada como excluída no sistema. |

---

#### `TipoInstituicao`

Identifica a classificação da instituição associada a uma conta CNPJ.

| Valor | Significado |
|---|---|
| `RELIGIOSA` | Instituição de natureza religiosa. |
| `GOVERNAMENTAL` | Instituição ou organização vinculada ao poder público. |
| `BANCO_DE_ALIMENTOS` | Instituição destinada à arrecadação e distribuição de alimentos. |
| `EMPRESARIAL` | Organização de natureza empresarial. |
| `ONG` | Organização não governamental. |
| `OUTRAS` | Instituição que não se enquadra nas classificações anteriores. |

---

#### `CondicaoItem`

Representa a condição do item disponibilizado em uma publicação.

| Valor | Significado |
|---|---|
| `NOVO` | Item novo, ainda não utilizado. |
| `SEMINOVO` | Item já utilizado, porém com pouco uso e em boas condições. |
| `USADO_BOM_ESTADO` | Item usado que permanece em condições adequadas para utilização. |

---

#### `StatusPublicacao`

Representa o estado atual de uma publicação durante seu ciclo de vida.

| Valor | Significado |
|---|---|
| `ATIVA` | Publicação disponível para consulta e interação pelos usuários. |
| `PAUSADA` | Publicação temporariamente indisponível para novas interações. |
| `CONCLUIDA` | Publicação cujo objetivo foi atendido ou encerrado com sucesso. |
| `CANCELADA` | Publicação encerrada por decisão do responsável ou por regra do sistema. |
| `EXPIRADA` | Publicação que ultrapassou seu período de validade. |

---

#### `StatusDoacao`

Representa as diferentes etapas pelas quais uma doação pode passar.

| Valor | Significado |
|---|---|
| `EM_NEGOCIACAO` | Os participantes estão combinando as condições para realização da doação. |
| `AGUARDANDO_ENTREGA` | A negociação foi encaminhada e a entrega ou retirada do item ainda deve ocorrer. |
| `AGUARDANDO_CONFIRMACAO` | A entrega foi encaminhada e a operação aguarda confirmação. |
| `CONCLUIDA` | A doação foi finalizada e registrada como concluída. |
| `CANCELADA` | A operação de doação foi cancelada antes de sua conclusão. |

---

#### `Prioridade`

Representa o nível de prioridade atribuído a um item dentro de uma publicação.

| Valor | Significado |
|---|---|
| `BAIXA` | Item com baixa prioridade de atendimento. |
| `MEDIA` | Item com prioridade intermediária. |
| `ALTA` | Item considerado importante e com maior necessidade de atendimento. |
| `URGENTE` | Item cuja necessidade demanda atendimento prioritário. |

---

#### `StatusDenuncia`

Representa o estado de uma denúncia registrada na plataforma.

| Valor | Significado |
|---|---|
| `PENDENTE` | Denúncia registrada e ainda não analisada. |
| `EM_ANALISE` | Denúncia em processo de avaliação. |
| `RESOLVIDA` | Denúncia analisada e tratada. |
| `REJEITADA` | Denúncia analisada e considerada não procedente. |

---

### Domínios Booleanos

Além dos conjuntos enumerados, o modelo possui atributos booleanos, cujo domínio é composto pelos valores `TRUE` e `FALSE`.

| Entidade | Atributo | Domínio | Finalidade |
|---|---|---|---|
| `NECESSIDADE` | `recorrente` | `TRUE` / `FALSE` | Indica se a necessidade ocorre de maneira recorrente. |
| `MENSAGEM` | `lida` | `TRUE` / `FALSE` | Indica se a mensagem já foi marcada como lida. |
| `ENDERECO` | `principal` | `TRUE` / `FALSE` | Indica o endereço principal do usuário (no máximo um por usuário). |
| `PUBLICACAO` | `fotos_pendentes` | `TRUE` / `FALSE` | Indica envio inicial de fotos ainda não finalizado; bloqueia o início de doações. |
| `PREFERENCIA_LOCALIZACAO` | `usar_localizacao` | `TRUE` / `FALSE` | Autoriza usar a localização para buscar itens e campanhas próximos. |
| `PREFERENCIA_LOCALIZACAO` | `aparecer_mapa` | `TRUE` / `FALSE` | Autoriza exibir no mapa o ponto aproximado do usuário. |

### Domínios de texto restritos por `CHECK`

Alguns atributos de texto aceitam apenas valores fixos, garantidos por restrições `CHECK` no banco (não por tipos `ENUM`).

| Entidade | Atributo | Valores permitidos |
|---|---|---|
| `DOACAO` | `forma_entrega` | `Retirada combinada`, `Entrega combinada` ou nulo. Regra de negócio: `forma_entrega` e `data_combinada` são nulas ou preenchidas em conjunto (garantida pela API; ver observação na estrutura de `doacao`) |
| `AVALIACAO` | `nota` | inteiro de 1 a 5 |
| `AVALIACAO` | `feedback` (avaliação de doação) | até 4 entre `Pontual`, `Cordial`, `Item como descrito`, `Combinou bem` |
| `AVALIACAO` | `feedback` (avaliação institucional) | até 3 entre `Atendimento cordial`, `Informações claras`, `Boa organização` |
| `ENDERECO` | `estado` | duas letras maiúsculas (UF) |
| `PUBLICACAO_EVENTO` | `tipo` | `CRIACAO`, `STATUS`, `SITUACAO`, `CRIACAO_LEGADA` |
| `PUBLICACAO_EVENTO` | `situacao_anterior`, `situacao_nova` | `ATIVA`, `PAUSADA`, `CONCLUIDA`, `CANCELADA`, `EXPIRADA`, `EM_ANDAMENTO` |
| `GEOCODIFICACAO_COTA` | `provedor` | `geoapify` |
| `PUBLICACAO_FOTO` | `tipo_mime` | `image/jpeg`, `image/png`, `image/webp` |
| `PUBLICACAO_FOTO` | `ordem` | inteiro de 1 a 5 |
| `PUBLICACAO_FOTO_OPERACAO` | `operacao` | `adicionar`, `substituir`, `remover` |
| `PUBLICACAO_FOTO_OPERACAO` | `estado` | `CONFIRMADA`, `REJEITADA` |

Os demais atributos, como textos, datas, quantidades e identificadores, utilizam seus respectivos tipos de dados e não possuem, no modelo atual, um conjunto fechado de valores equivalente às enumerações apresentadas acima.

Regras adicionais, como limites numéricos, obrigatoriedade, valores padrão e restrições `CHECK`, deverão ser especificadas posteriormente no **Esquema Relacional** e no **Modelo Físico** do banco de dados.

## Diagrama de Modelo ER em Crow's Foot

O diagrama a seguir apresenta o Modelo Entidade-Relacionamento do **Bem Próximo** utilizando a notação **Crow's Foot**. A representação evidencia as entidades persistentes, suas principais chaves e os relacionamentos definidos pelas regras de negócio da aplicação. Os campos com data e hora no DER utilizam `TIMESTAMPTZ` (PostgreSQL, com fuso horário); campos exclusivamente de data, como o período de campanhas, utilizam `DATE`. No diagrama de classes, `DateTime` permanece apenas como tipo conceitual.

```mermaid
erDiagram
    direction LR

    %% =========================================================
    %% USUÁRIOS E CONTAS
    %% =========================================================

    USUARIO {
        UUID id PK
        VARCHAR email UK
        VARCHAR telefone
        StatusConta status
        TIMESTAMPTZ criado_em
        TIMESTAMPTZ atualizado_em
        TIMESTAMPTZ excluido_em "opcional"
    }

    USUARIO_CPF {
        UUID usuario_id PK, FK
        VARCHAR nome_completo
        VARCHAR cpf UK
    }

    USUARIO_CNPJ {
        UUID usuario_id PK, FK
        VARCHAR razao_social
        VARCHAR nome_fantasia
        VARCHAR cnpj UK
    }

    INSTITUICAO {
        UUID usuario_cnpj_id PK, FK
        TipoInstituicao tipo_instituicao
        VARCHAR nome_responsavel
    }

    ENDERECO {
        UUID id PK
        UUID usuario_id FK
        VARCHAR cep
        VARCHAR logradouro
        VARCHAR numero
        VARCHAR complemento "opcional"
        VARCHAR bairro
        VARCHAR cidade
        VARCHAR estado
        DECIMAL latitude "opcional"
        DECIMAL longitude "opcional"
        GEOGRAPHY localizacao "gerada automaticamente"
        BOOLEAN principal
        TIMESTAMPTZ criado_em
        TIMESTAMPTZ geocodificar_apos
        TIMESTAMPTZ geocodificado_em "opcional"
    }


    %% =========================================================
    %% PUBLICAÇÕES
    %% =========================================================

    PUBLICACAO {
        UUID id PK
        UUID usuario_id FK
        UUID endereco_id FK "opcional"
        VARCHAR titulo
        TEXT descricao
        StatusPublicacao status
        TIMESTAMPTZ criado_em
        TIMESTAMPTZ atualizado_em
        VARCHAR motivo_cancelamento "opcional"
        BOOLEAN fotos_pendentes
        BIGINT fotos_versao
    }

    NECESSIDADE {
        UUID publicacao_id PK, FK
        BOOLEAN recorrente
    }

    OFERTA {
        UUID publicacao_id PK, FK
        TIMESTAMPTZ validade "opcional"
    }

    CAMPANHA {
        UUID publicacao_id PK, FK
        DATE inicio
        DATE fim
        VARCHAR forma_entrega
    }


    %% =========================================================
    %% ITENS E CATEGORIAS
    %% =========================================================

    CATEGORIA {
        UUID id PK
        VARCHAR nome
        TEXT descricao "opcional"
    }

    ITEM {
        UUID id PK
        UUID categoria_id FK
        VARCHAR nome
        TEXT descricao "opcional"
    }

    ITEM_PUBLICACAO {
        UUID id PK
        UUID publicacao_id FK
        UUID item_id FK
        INT quantidade
        VARCHAR unidade
        VARCHAR tamanho "opcional"
        Prioridade prioridade "opcional"
        CondicaoItem condicao "opcional"
    }


    %% =========================================================
    %% DOAÇÕES
    %% =========================================================

    DOACAO {
        UUID id PK
        UUID publicacao_id FK
        UUID doador_id FK
        UUID donatario_id FK
        UUID conversa_id FK "opcional; unicidade parcial em andamento"
        StatusDoacao status
        INT versao
        VARCHAR forma_entrega "opcional"
        DATE data_combinada "opcional"
        VARCHAR observacao
        TIMESTAMPTZ iniciada_em
        TIMESTAMPTZ confirmada_em "opcional"
        TIMESTAMPTZ concluida_em "opcional"
    }

    ITEM_DOACAO {
        UUID id PK
        UUID doacao_id FK
        UUID item_publicacao_id FK
        INT quantidade
    }


    %% =========================================================
    %% COMUNICAÇÃO
    %% =========================================================

    CONVERSA {
        UUID id PK
        UUID publicacao_id FK
        TIMESTAMPTZ criada_em
    }

    CONVERSA_PARTICIPANTE {
        UUID conversa_id PK, FK
        UUID usuario_id PK, FK
        TIMESTAMPTZ entrou_em
    }

    MENSAGEM {
        UUID id PK
        UUID conversa_id FK
        UUID usuario_remetente_id FK
        TEXT conteudo
        TIMESTAMPTZ enviada_em
        BOOLEAN lida
    }


    %% =========================================================
    %% AVALIAÇÕES E DENÚNCIAS
    %% =========================================================

    AVALIACAO {
        UUID id PK
        UUID avaliador_id FK
        UUID avaliado_id FK
        UUID doacao_id FK "opcional"
        INT nota
        TEXT comentario "opcional"
        TEXT_ARRAY feedback
        TIMESTAMPTZ criada_em
    }

    DENUNCIA {
        UUID id PK
        UUID usuario_id FK
        UUID publicacao_id FK
        VARCHAR motivo
        TEXT descricao
        StatusDenuncia status
        TIMESTAMPTZ criada_em
    }


    %% =========================================================
    %% RELACIONAMENTOS — USUÁRIOS E CONTAS
    %% =========================================================

    USUARIO ||--o| USUARIO_CPF : "especializa"
    USUARIO ||--o| USUARIO_CNPJ : "especializa"
    USUARIO_CNPJ ||--o| INSTITUICAO : "pode ser"

    USUARIO ||--o{ ENDERECO : "possui"


    %% =========================================================
    %% RELACIONAMENTOS — PUBLICAÇÕES
    %% =========================================================

    USUARIO ||--o{ PUBLICACAO : "publica"

    ENDERECO o|--o{ PUBLICACAO : "localiza"

    PUBLICACAO ||--o| NECESSIDADE : "pode ser"
    PUBLICACAO ||--o| OFERTA : "pode ser"
    PUBLICACAO ||--o| CAMPANHA : "pode ser"


    %% =========================================================
    %% RELACIONAMENTOS — ITENS
    %% =========================================================

    CATEGORIA ||--o{ ITEM : "classifica"

    PUBLICACAO ||--|{ ITEM_PUBLICACAO : "possui"

    ITEM ||--o{ ITEM_PUBLICACAO : "referencia"


    %% =========================================================
    %% RELACIONAMENTOS — DOAÇÕES
    %% =========================================================

    PUBLICACAO ||--o{ DOACAO : "origina"

    USUARIO ||--o{ DOACAO : "atua como doador"

    USUARIO ||--o{ DOACAO : "atua como donatario"

    DOACAO ||--|{ ITEM_DOACAO : "contem"

    ITEM_PUBLICACAO ||--o{ ITEM_DOACAO : "corresponde"


    %% =========================================================
    %% RELACIONAMENTOS — COMUNICAÇÃO
    %% =========================================================

    PUBLICACAO ||--o{ CONVERSA : "origina"

    CONVERSA ||--|{ CONVERSA_PARTICIPANTE : "possui participantes"

    USUARIO ||--o{ CONVERSA_PARTICIPANTE : "participa"

    CONVERSA ||--o{ MENSAGEM : "contem"

    USUARIO ||--o{ MENSAGEM : "envia"

    CONVERSA o|--o{ DOACAO : "pode resultar em"


    %% =========================================================
    %% RELACIONAMENTOS — AVALIAÇÕES
    %% =========================================================

    USUARIO ||--o{ AVALIACAO : "realiza"

    USUARIO ||--o{ AVALIACAO : "e avaliado"

    DOACAO o|--o{ AVALIACAO : "relacionada a"


    %% =========================================================
    %% RELACIONAMENTOS — DENÚNCIAS
    %% =========================================================

    USUARIO ||--o{ DENUNCIA : "registra"

    PUBLICACAO ||--o{ DENUNCIA : "recebe"

    INICIO_DOACAO {
        UUID id PK
        UUID usuario_id FK
        UUID conversa_id FK
        UUID doacao_id FK
        JSONB itens
    }
    PREFERENCIA_LOCALIZACAO {
        UUID usuario_id PK, FK
        BOOLEAN usar_localizacao
        BOOLEAN aparecer_mapa
        TIMESTAMPTZ atualizado_em
    }
    GEOCODIFICACAO_COTA {
        TEXT provedor PK
        DATE dia PK
        INT solicitacoes
        TIMESTAMPTZ ultima_solicitacao
    }
    PUBLICACAO_EVENTO {
        BIGINT id PK
        UUID publicacao_id FK
        TEXT tipo
        StatusPublicacao status_anterior
        StatusPublicacao status_novo
        TEXT situacao_anterior
        TEXT situacao_nova
        TIMESTAMPTZ registrado_em
        TEXT motivo
    }
    PUBLICACAO_FOTO {
        UUID id PK
        UUID publicacao_id FK
        TEXT caminho_storage
        VARCHAR tipo_mime
        BIGINT tamanho_bytes
        SMALLINT ordem
        TIMESTAMPTZ criado_em
    }
    PUBLICACAO_FOTO_ENVIO {
        UUID publicacao_id PK, FK
        UUID solicitacao_id PK
        UUID foto_id
        TEXT hash_sha256
        TIMESTAMPTZ criado_em
    }
    PUBLICACAO_FOTO_OPERACAO {
        UUID publicacao_id PK, FK
        UUID chave PK
        TEXT operacao
        TEXT alvo
        TEXT estado
        JSONB foto
        TEXT hash_sha256
        TIMESTAMPTZ criado_em
    }
    PERFIL_FOTO {
        UUID usuario_id PK, FK
        TEXT caminho UK
    }
    PUBLICACAO_FOTO_LIMPEZA {
        TEXT caminho_storage PK
        TIMESTAMPTZ criado_em
        TIMESTAMPTZ tentar_apos
    }
    PERFIL_FOTO_LIMPEZA {
        TEXT caminho PK
        TIMESTAMPTZ tentar_apos
    }
    USUARIO ||--o{ INICIO_DOACAO : "solicita"
    CONVERSA ||--o{ INICIO_DOACAO : "identifica"
    DOACAO ||--o{ INICIO_DOACAO : "retoma"
    USUARIO ||--o| PREFERENCIA_LOCALIZACAO : "configura"
    PUBLICACAO ||--o{ PUBLICACAO_EVENTO : "registra"
    PUBLICACAO ||--o{ PUBLICACAO_FOTO : "possui até 5"
    PUBLICACAO ||--o{ PUBLICACAO_FOTO_ENVIO : "registra envio"
    PUBLICACAO ||--o{ PUBLICACAO_FOTO_OPERACAO : "registra operação"
    USUARIO ||--o| PERFIL_FOTO : "possui"
```

### Como interpretar as cardinalidades

O diagrama utiliza a notação **Crow's Foot** para representar a participação mínima e máxima entre as entidades.

#### Símbolos utilizados

- `||` → **exatamente um**
- `o|` → **zero ou um**
- `|{` → **um ou muitos**
- `o{` → **zero ou muitos**

Em cada relacionamento, os símbolos posicionados próximos às entidades indicam quantas ocorrências podem participar daquela associação.

#### Exemplos no modelo

`USUARIO ||--o{ PUBLICACAO`

Um `USUARIO` pode possuir **zero ou várias publicações**, enquanto cada `PUBLICACAO` pertence a **exatamente um usuário**.

---

`PUBLICACAO ||--|{ ITEM_PUBLICACAO`

Uma `PUBLICACAO` deve possuir **um ou vários itens associados**, enquanto cada `ITEM_PUBLICACAO` pertence a **exatamente uma publicação**.

---

`PUBLICACAO ||--o{ CONVERSA`

Uma `PUBLICACAO` pode não possuir nenhuma conversa ou pode originar **várias conversas independentes**. Cada `CONVERSA` está associada a **uma única publicação**.

---

`PUBLICACAO ||--o{ DOACAO`

Uma `PUBLICACAO` pode originar **zero ou várias doações**. Essa estrutura permite que os itens de uma publicação sejam atendidos ou distribuídos por meio de diferentes operações.

---

`CONVERSA o|--o{ DOACAO`

A associação entre `CONVERSA` e `DOACAO` é opcional nos dois sentidos:

- uma conversa pode não resultar em uma doação;
- uma conversa pode originar várias doações, com no máximo uma em andamento;
- uma doação pode não possuir conversa associada;
- quando associada, uma doação referencia, no máximo, uma conversa.

### Regras complementares

> **Especialização de publicações**
>
> As entidades `NECESSIDADE`, `OFERTA` e `CAMPANHA` representam especializações de `PUBLICACAO`.
>
> Embora cada relacionamento seja representado individualmente como opcional (`0..1`), uma publicação deve assumir **somente um desses tipos**.

> **Participantes de uma conversa**
>
> A entidade `CONVERSA_PARTICIPANTE` representa a associação entre `USUARIO` e `CONVERSA`.
>
> A quantidade exata de participantes é uma regra de negócio da aplicação. Essa restrição deverá ser validada pelo backend, pois a notação Crow's Foot do Mermaid não representa diretamente uma cardinalidade exata igual a dois.

> **Conversa e doação**
>
> O índice único parcial `uq_doacao_conversa_em_andamento` garante no máximo uma doação em andamento por conversa. Operações concluídas ou canceladas não impedem uma nova doação na mesma conversa.

## Esquema Relacional

O Esquema Relacional do **Bem Próximo** representa a transformação do Modelo Entidade-Relacionamento em relações estruturadas para implementação em um banco de dados relacional.

Cada entidade definida no DER é representada por uma relação, contendo seus atributos, chaves primárias, chaves estrangeiras e restrições de unicidade. As relações preservam as cardinalidades e as regras de negócio definidas durante a modelagem.

Para facilitar a leitura do esquema, são utilizadas as seguintes identificações:

- `PK` — Chave Primária (*Primary Key*);
- `FK` — Chave Estrangeira (*Foreign Key*);
- `UK` — Restrição de Unicidade (*Unique Key*);
- `NULL` — atributo opcional.

---

### Usuários e Contas

#### `USUARIO`

```text
USUARIO (
    id                  PK,
    email               UK,
    telefone,
    status,
    criado_em,
    atualizado_em,
    excluido_em         NULL
)
```

**Chave primária**

- `id`

**Restrições**

- `email` deve possuir valor único;
- `status` utiliza o domínio `StatusConta`;
- `excluido_em` é opcional.

---

#### `USUARIO_CPF`

```text
USUARIO_CPF (
    usuario_id          PK, FK -> USUARIO.id,
    nome_completo,
    cpf                 UK
)
```

**Chave primária**

- `usuario_id`

**Chave estrangeira**

- `usuario_id` → `USUARIO.id`

**Restrições**

- `cpf` deve possuir valor único;
- cada registro de `USUARIO_CPF` corresponde a exatamente um registro de `USUARIO`.

---

#### `USUARIO_CNPJ`

```text
USUARIO_CNPJ (
    usuario_id          PK, FK -> USUARIO.id,
    razao_social,
    nome_fantasia,
    cnpj                UK
)
```

**Chave primária**

- `usuario_id`

**Chave estrangeira**

- `usuario_id` → `USUARIO.id`

**Restrições**

- `cnpj` deve possuir valor único;
- cada registro de `USUARIO_CNPJ` corresponde a exatamente um registro de `USUARIO`.

---

#### `INSTITUICAO`

```text
INSTITUICAO (
    usuario_cnpj_id     PK, FK -> USUARIO_CNPJ.usuario_id,
    tipo_instituicao,
    nome_responsavel
)
```

**Chave primária**

- `usuario_cnpj_id`

**Chave estrangeira**

- `usuario_cnpj_id` → `USUARIO_CNPJ.usuario_id`

**Restrições**

- `tipo_instituicao` utiliza o domínio `TipoInstituicao`;
- `nome_responsavel` é obrigatório e possui limite de 150 caracteres;
- somente uma conta existente em `USUARIO_CNPJ` pode possuir registro em `INSTITUICAO`.

---

#### `ENDERECO`

```text
ENDERECO (
    id                  PK,
    usuario_id          FK -> USUARIO.id,
    cep,
    logradouro,
    numero,
    complemento         NULL,
    bairro,
    cidade,
    estado,
    latitude            NULL,
    longitude           NULL,
    principal,
    criado_em,
    geocodificar_apos,
    geocodificado_em      NULL,
    localizacao          GERADA
)
```

**Chave primária**

- `id`

**Chave estrangeira**

- `usuario_id` → `USUARIO.id`

**Restrições**

- cada endereço pertence a um único usuário;
- um usuário pode possuir vários endereços;
- `cep`, `logradouro`, `numero`, `complemento`, `latitude` e `longitude` são opcionais;
- cada usuário tem no máximo um endereço principal;
- `localizacao` é gerada pelo PostGIS quando latitude e longitude são informadas.

---

### Publicações

#### `PUBLICACAO`

```text
PUBLICACAO (
    id                  PK,
    usuario_id          FK -> USUARIO.id,
    endereco_id         FK -> ENDERECO.id NULL,
    titulo,
    descricao,
    status,
    criado_em,
    atualizado_em
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `usuario_id` → `USUARIO.id`;
- `endereco_id` → `ENDERECO.id`.

**Restrições**

- cada publicação possui um único usuário responsável;
- `endereco_id` é opcional;
- `status` utiliza o domínio `StatusPublicacao`.

---

#### `NECESSIDADE`

```text
NECESSIDADE (
    publicacao_id       PK, FK -> PUBLICACAO.id,
    recorrente
)
```

**Chave primária**

- `publicacao_id`

**Chave estrangeira**

- `publicacao_id` → `PUBLICACAO.id`

**Restrições**

- representa uma especialização de `PUBLICACAO`;
- uma publicação pode possuir, no máximo, um registro em `NECESSIDADE`;
- `recorrente` possui domínio booleano.

---

#### `OFERTA`

```text
OFERTA (
    publicacao_id       PK, FK -> PUBLICACAO.id,
    validade            NULL
)
```

**Chave primária**

- `publicacao_id`

**Chave estrangeira**

- `publicacao_id` → `PUBLICACAO.id`

**Restrições**

- representa uma especialização de `PUBLICACAO`;
- uma publicação pode possuir, no máximo, um registro em `OFERTA`;
- `validade` é opcional.

---

#### `CAMPANHA`

```text
CAMPANHA (
    publicacao_id       PK, FK -> PUBLICACAO.id,
    inicio,
    fim,
    forma_entrega
)
```

**Chave primária**

- `publicacao_id`

**Chave estrangeira**

- `publicacao_id` → `PUBLICACAO.id`

**Restrições**

- representa uma especialização de `PUBLICACAO`;
- uma publicação pode possuir, no máximo, um registro em `CAMPANHA`.

---

### Itens e Categorias

#### `CATEGORIA`

```text
CATEGORIA (
    id                  PK,
    nome,
    descricao           NULL
)
```

**Chave primária**

- `id`

**Restrições**

- uma categoria pode classificar vários itens;
- `descricao` é opcional.

---

#### `ITEM`

```text
ITEM (
    id                  PK,
    categoria_id        FK -> CATEGORIA.id,
    nome,
    descricao           NULL
)
```

**Chave primária**

- `id`

**Chave estrangeira**

- `categoria_id` → `CATEGORIA.id`

**Restrições**

- cada item pertence a uma única categoria;
- uma categoria pode classificar vários itens;
- `descricao` é opcional.

---

#### `ITEM_PUBLICACAO`

```text
ITEM_PUBLICACAO (
    id                  PK,
    publicacao_id       FK -> PUBLICACAO.id,
    item_id             FK -> ITEM.id,
    quantidade,
    unidade,
    tamanho             NULL,
    prioridade          NULL,
    condicao            NULL
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `publicacao_id` → `PUBLICACAO.id`;
- `item_id` → `ITEM.id`.

**Restrições**

- cada registro pertence a uma única publicação;
- cada registro referencia um único item;
- uma publicação pode possuir vários itens;
- um item pode ser utilizado em várias publicações;
- `prioridade` utiliza o domínio `Prioridade`;
- `condicao` utiliza o domínio `CondicaoItem`;
- `tamanho`, `prioridade` e `condicao` podem ser opcionais.

---

### Doações

#### `DOACAO`

```text
DOACAO (
    id                  PK,
    publicacao_id       FK -> PUBLICACAO.id,
    doador_id           FK -> USUARIO.id,
    donatario_id        FK -> USUARIO.id,
    conversa_id         FK -> CONVERSA.id NULL,
    status,
    versao,
    forma_entrega,
    data_combinada,
    observacao,
    iniciada_em,
    confirmada_em       NULL,
    concluida_em        NULL
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `publicacao_id` → `PUBLICACAO.id`;
- `doador_id` → `USUARIO.id`;
- `donatario_id` → `USUARIO.id`;
- `conversa_id` → `CONVERSA.id`.

**Restrições**

- cada doação está associada a uma publicação;
- cada doação possui um usuário no papel de doador;
- cada doação possui um usuário no papel de donatário;
- `conversa_id` é opcional;
- `conversa_id` possui unicidade parcial para doações em andamento;
- `status` utiliza o domínio `StatusDoacao`;
- `confirmada_em` e `concluida_em` são opcionais.

O índice único parcial sobre `conversa_id` impede duas doações simultaneamente em andamento na mesma conversa, preservando as operações anteriores.

---

#### `ITEM_DOACAO`

```text
ITEM_DOACAO (
    id                      PK,
    doacao_id               FK -> DOACAO.id,
    item_publicacao_id      FK -> ITEM_PUBLICACAO.id,
    quantidade
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `doacao_id` → `DOACAO.id`;
- `item_publicacao_id` → `ITEM_PUBLICACAO.id`.

**Restrições**

- cada registro pertence a uma única doação;
- cada registro referencia um item existente na publicação;
- uma doação pode possuir vários itens;
- um mesmo `ITEM_PUBLICACAO` pode participar de diferentes doações.

---

### Comunicação

#### `CONVERSA`

```text
CONVERSA (
    id                  PK,
    publicacao_id       FK -> PUBLICACAO.id,
    criada_em
)
```

**Chave primária**

- `id`

**Chave estrangeira**

- `publicacao_id` → `PUBLICACAO.id`

**Restrições**

- cada conversa está vinculada a uma única publicação;
- uma publicação pode originar várias conversas independentes.

---

#### `CONVERSA_PARTICIPANTE`

```text
CONVERSA_PARTICIPANTE (
    conversa_id         PK, FK -> CONVERSA.id,
    usuario_id          PK, FK -> USUARIO.id,
    entrou_em
)
```

**Chave primária composta**

- (`conversa_id`, `usuario_id`)

**Chaves estrangeiras**

- `conversa_id` → `CONVERSA.id`;
- `usuario_id` → `USUARIO.id`.

**Restrições**

- impede que o mesmo usuário seja inserido mais de uma vez na mesma conversa;
- um usuário pode participar de várias conversas;
- uma conversa pode possuir vários registros de participantes;
- `entrou_em` registra o momento da entrada (`TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
- a quantidade exata de participantes deverá ser controlada pelas regras de negócio da aplicação.

---

#### `MENSAGEM`

```text
MENSAGEM (
    id                      PK,
    conversa_id             FK -> CONVERSA.id,
    usuario_remetente_id    FK -> USUARIO.id,
    conteudo,
    enviada_em,
    lida
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `conversa_id` → `CONVERSA.id`;
- `usuario_remetente_id` → `USUARIO.id`.

**Restrições**

- cada mensagem pertence a uma única conversa;
- cada mensagem possui um único usuário remetente;
- `lida` possui domínio booleano.

---

### Avaliações e Denúncias

#### `AVALIACAO`

```text
AVALIACAO (
    id                  PK,
    avaliador_id        FK -> USUARIO.id,
    avaliado_id         FK -> USUARIO.id,
    doacao_id           FK -> DOACAO.id NULL,
    nota,
    comentario          NULL,
    feedback            TEXT[] DEFAULT '{}',
    criada_em
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `avaliador_id` → `USUARIO.id`;
- `avaliado_id` → `USUARIO.id`;
- `doacao_id` → `DOACAO.id`.

**Restrições**

- cada avaliação possui um usuário avaliador;
- cada avaliação possui um usuário avaliado;
- `doacao_id` é opcional;
- uma doação pode possuir avaliações associadas;
- `comentario` é opcional, até 2000 caracteres;
- `feedback` guarda as opções selecionadas, conforme o alvo (contrato 13 do documento 15);
- uma avaliação por autor/doação, quando `doacao_id` está preenchido;
- uma avaliação institucional por autor/instituição, quando `doacao_id IS NULL`;
- avaliações institucionais e de doações possuem consultas e agregações distintas.

---

#### `DENUNCIA`

```text
DENUNCIA (
    id                  PK,
    usuario_id          FK -> USUARIO.id,
    publicacao_id       FK -> PUBLICACAO.id,
    motivo,
    descricao,
    status,
    criada_em
)
```

**Chave primária**

- `id`

**Chaves estrangeiras**

- `usuario_id` → `USUARIO.id`;
- `publicacao_id` → `PUBLICACAO.id`.

**Restrições**

- cada denúncia é registrada por um único usuário;
- cada denúncia está relacionada a uma única publicação;
- uma publicação pode receber várias denúncias;
- `status` utiliza o domínio `StatusDenuncia`.

---

### Resumo das Relações

| Relação | Chave Primária | Principais Chaves Estrangeiras |
|---|---|---|
| `USUARIO` | `id` | — |
| `USUARIO_CPF` | `usuario_id` | `usuario_id → USUARIO.id` |
| `USUARIO_CNPJ` | `usuario_id` | `usuario_id → USUARIO.id` |
| `INSTITUICAO` | `usuario_cnpj_id` | `usuario_cnpj_id → USUARIO_CNPJ.usuario_id` |
| `ENDERECO` | `id` | `usuario_id → USUARIO.id` |
| `PUBLICACAO` | `id` | `usuario_id → USUARIO.id`, `endereco_id → ENDERECO.id` |
| `NECESSIDADE` | `publicacao_id` | `publicacao_id → PUBLICACAO.id` |
| `OFERTA` | `publicacao_id` | `publicacao_id → PUBLICACAO.id` |
| `CAMPANHA` | `publicacao_id` | `publicacao_id → PUBLICACAO.id` |
| `CATEGORIA` | `id` | — |
| `ITEM` | `id` | `categoria_id → CATEGORIA.id` |
| `ITEM_PUBLICACAO` | `id` | `publicacao_id → PUBLICACAO.id`, `item_id → ITEM.id` |
| `DOACAO` | `id` | `publicacao_id`, `doador_id`, `donatario_id`, `conversa_id` |
| `ITEM_DOACAO` | `id` | `doacao_id`, `item_publicacao_id` |
| `CONVERSA` | `id` | `publicacao_id → PUBLICACAO.id` |
| `CONVERSA_PARTICIPANTE` | (`conversa_id`, `usuario_id`) | `conversa_id`, `usuario_id` |
| `MENSAGEM` | `id` | `conversa_id`, `usuario_remetente_id` |
| `AVALIACAO` | `id` | `avaliador_id`, `avaliado_id`, `doacao_id` |
| `DENUNCIA` | `id` | `usuario_id`, `publicacao_id` |

---

### Restrições de Integridade

O esquema utiliza diferentes mecanismos para preservar a consistência dos dados.

#### Integridade de entidade

Todas as relações possuem uma chave primária responsável por identificar unicamente cada registro.

Nas especializações `USUARIO_CPF`, `USUARIO_CNPJ`, `INSTITUICAO`, `NECESSIDADE`, `OFERTA` e `CAMPANHA`, a chave primária também funciona como chave estrangeira para a entidade da qual ocorre a especialização.

---

#### Integridade referencial

As chaves estrangeiras garantem que os relacionamentos somente possam utilizar registros existentes nas tabelas referenciadas.

Por exemplo:

- uma `PUBLICACAO` somente pode referenciar um `USUARIO` existente;
- um `ITEM_PUBLICACAO` somente pode referenciar uma `PUBLICACAO` e um `ITEM` existentes;
- uma `DOACAO` somente pode referenciar usuários existentes nos papéis de doador e donatário;
- uma `MENSAGEM` somente pode pertencer a uma `CONVERSA` existente.

---

#### Restrições de unicidade

O esquema estabelece unicidade para atributos que não podem se repetir entre diferentes registros.

Entre eles estão:

- `USUARIO.email`;
- `USUARIO_CPF.cpf`;
- `USUARIO_CNPJ.cnpj`;
- `DOACAO.conversa_id`, para doações em andamento;
- a combinação (`conversa_id`, `usuario_id`) em `CONVERSA_PARTICIPANTE`.

---

#### Especialização de usuários

Uma conta pode possuir dados específicos em `USUARIO_CPF` ou `USUARIO_CNPJ`.

A modelagem estabelece que uma conta representa pessoa física ou pessoa jurídica, portanto a aplicação deverá impedir que um mesmo `USUARIO` seja simultaneamente especializado como `USUARIO_CPF` e `USUARIO_CNPJ`.

A entidade `INSTITUICAO` somente pode existir quando houver previamente um registro correspondente em `USUARIO_CNPJ`.

---

#### Especialização das publicações

Uma `PUBLICACAO` deve assumir um único tipo entre:

- `NECESSIDADE`;
- `OFERTA`;
- `CAMPANHA`.

Dessa forma, um mesmo `publicacao_id` não deverá existir simultaneamente em mais de uma dessas relações.

Essa regra poderá ser garantida por mecanismos adicionais no modelo físico e pelas regras de negócio do backend.

---

#### Integridade das doações

Uma `DOACAO` deve sempre possuir:

- uma publicação de origem;
- um doador;
- um donatário;
- pelo menos um item associado por meio de `ITEM_DOACAO`.

O usuário identificado como `doador_id` e aquele identificado como `donatario_id` representam papéis assumidos durante a operação e continuam sendo registros da entidade `USUARIO`.

---

#### Integridade dos itens doados

Todo `ITEM_DOACAO` deve referenciar um registro existente em `ITEM_PUBLICACAO`.

Além da integridade referencial, a aplicação deverá validar que o item utilizado pertence à mesma publicação associada à `DOACAO`.

Também deverá ser validado que a quantidade efetivamente doada não ultrapasse a quantidade disponível ou necessária definida pela regra de negócio da publicação.

---

#### Integridade das conversas

Toda `CONVERSA` deve estar associada a uma `PUBLICACAO`.

Os participantes são registrados em `CONVERSA_PARTICIPANTE`, cuja chave primária composta impede a repetição do mesmo usuário dentro da mesma conversa.

Quando uma conversa resultar em uma doação, `DOACAO.conversa_id` poderá armazenar essa associação.

Como `conversa_id` é opcional e possui unicidade parcial em `DOACAO`, uma conversa pode não resultar em doação ou originar várias operações sucessivas. No máximo uma delas pode estar em EM_NEGOCIACAO, AGUARDANDO_ENTREGA ou AGUARDANDO_CONFIRMACAO.

---

#### Integridade das avaliações

Uma avaliação identifica separadamente:

- quem realizou a avaliação (`avaliador_id`);
- quem recebeu a avaliação (`avaliado_id`).

Quando `doacao_id` for informado, a avaliação estará vinculada a uma operação existente.

Regras adicionais sobre quem pode avaliar quem e em qual momento do processo deverão ser controladas pelas regras de negócio do backend.

---

#### Integridade dos domínios

Os atributos que representam estados ou classificações deverão aceitar somente os valores previamente definidos em seus respectivos domínios:

- `StatusConta`;
- `TipoInstituicao`;
- `CondicaoItem`;
- `StatusPublicacao`;
- `StatusDoacao`;
- `Prioridade`;
- `StatusDenuncia`.

No modelo físico PostgreSQL, essas restrições poderão ser implementadas utilizando tipos apropriados, `ENUM`, `CHECK` ou outra estratégia definida durante a implementação.

---

As tabelas de apoio `INICIO_DOACAO`, `PREFERENCIA_LOCALIZACAO`, `GEOCODIFICACAO_COTA`, `PUBLICACAO_EVENTO`, `PUBLICACAO_FOTO`, `PUBLICACAO_FOTO_ENVIO`, `PUBLICACAO_FOTO_OPERACAO` e `PERFIL_FOTO` (além das filas internas de limpeza de arquivos) e suas restrições estão detalhadas no Modelo Físico abaixo.

### Representação Consolidada

De forma resumida, o Esquema Relacional do **Bem Próximo** pode ser representado da seguinte maneira:

```text
USUARIO(
    id PK,
    email UK,
    telefone,
    status,
    criado_em,
    atualizado_em,
    excluido_em
)

USUARIO_CPF(
    usuario_id PK FK -> USUARIO.id,
    nome_completo,
    cpf UK
)

USUARIO_CNPJ(
    usuario_id PK FK -> USUARIO.id,
    razao_social,
    nome_fantasia,
    cnpj UK
)

INSTITUICAO(
    usuario_cnpj_id PK FK -> USUARIO_CNPJ.usuario_id,
    tipo_instituicao,
    nome_responsavel
)

ENDERECO(
    id PK,
    usuario_id FK -> USUARIO.id,
    cep,
    logradouro,
    numero,
    complemento,
    bairro,
    cidade,
    estado,
    latitude,
    longitude,
    principal,
    criado_em,
    geocodificar_apos,
    geocodificado_em,
    localizacao
)

PUBLICACAO(
    id PK,
    usuario_id FK -> USUARIO.id,
    endereco_id FK -> ENDERECO.id,
    titulo,
    descricao,
    status,
    criado_em,
    atualizado_em,
    motivo_cancelamento,
    fotos_pendentes,
    fotos_versao
)

NECESSIDADE(
    publicacao_id PK FK -> PUBLICACAO.id,
    recorrente
)

OFERTA(
    publicacao_id PK FK -> PUBLICACAO.id,
    validade
)

CAMPANHA(
    publicacao_id PK FK -> PUBLICACAO.id,
    inicio,
    fim,
    forma_entrega
)

CATEGORIA(
    id PK,
    nome,
    descricao
)

ITEM(
    id PK,
    categoria_id FK -> CATEGORIA.id,
    nome,
    descricao
)

ITEM_PUBLICACAO(
    id PK,
    publicacao_id FK -> PUBLICACAO.id,
    item_id FK -> ITEM.id,
    quantidade,
    unidade,
    tamanho,
    prioridade,
    condicao
)

CONVERSA(
    id PK,
    publicacao_id FK -> PUBLICACAO.id,
    criada_em
)

CONVERSA_PARTICIPANTE(
    conversa_id PK FK -> CONVERSA.id,
    usuario_id PK FK -> USUARIO.id,
    entrou_em
)

MENSAGEM(
    id PK,
    conversa_id FK -> CONVERSA.id,
    usuario_remetente_id FK -> USUARIO.id,
    conteudo,
    enviada_em,
    lida
)

DOACAO(
    id PK,
    publicacao_id FK -> PUBLICACAO.id,
    doador_id FK -> USUARIO.id,
    donatario_id FK -> USUARIO.id,
    conversa_id FK -> CONVERSA.id,
    status,
    versao,
    forma_entrega,
    data_combinada,
    observacao,
    iniciada_em,
    confirmada_em,
    concluida_em
)

ITEM_DOACAO(
    id PK,
    doacao_id FK -> DOACAO.id,
    item_publicacao_id FK -> ITEM_PUBLICACAO.id,
    quantidade
)

AVALIACAO(
    id PK,
    avaliador_id FK -> USUARIO.id,
    avaliado_id FK -> USUARIO.id,
    doacao_id FK -> DOACAO.id,
    nota,
    comentario,
    feedback,
    criada_em
)

DENUNCIA(
    id PK,
    usuario_id FK -> USUARIO.id,
    publicacao_id FK -> PUBLICACAO.id,
    motivo,
    descricao,
    status,
    criada_em
)

INICIO_DOACAO(
    id PK,
    usuario_id FK -> USUARIO.id,
    conversa_id FK -> CONVERSA.id,
    doacao_id FK -> DOACAO.id,
    itens
)

PREFERENCIA_LOCALIZACAO(
    usuario_id PK FK -> USUARIO.id,
    usar_localizacao,
    aparecer_mapa,
    atualizado_em
)

GEOCODIFICACAO_COTA(
    provedor PK,
    dia PK,
    solicitacoes,
    ultima_solicitacao
)

PUBLICACAO_EVENTO(
    id PK,
    publicacao_id FK -> PUBLICACAO.id,
    tipo,
    status_anterior,
    status_novo,
    situacao_anterior,
    situacao_nova,
    registrado_em,
    motivo
)

PUBLICACAO_FOTO(
    id PK,
    publicacao_id FK -> PUBLICACAO.id,
    caminho_storage UK,
    tipo_mime,
    tamanho_bytes,
    ordem,
    criado_em
)

PUBLICACAO_FOTO_LIMPEZA(
    caminho_storage PK,
    criado_em,
    tentar_apos
)

PUBLICACAO_FOTO_ENVIO(
    publicacao_id PK FK -> PUBLICACAO.id,
    solicitacao_id PK,
    foto_id,
    hash_sha256,
    criado_em
)

PUBLICACAO_FOTO_OPERACAO(
    publicacao_id PK FK -> PUBLICACAO.id,
    chave PK,
    operacao,
    alvo,
    estado,
    foto,
    hash_sha256,
    criado_em
)

PERFIL_FOTO(
    usuario_id PK FK -> USUARIO.id,
    caminho UK
)

PERFIL_FOTO_LIMPEZA(
    caminho PK,
    tentar_apos
)
```

As relações de `INICIO_DOACAO` em diante são tabelas de apoio operacional, descritas no Modelo Físico; `ITEM_DOACAO` possui ainda a chave única composta (`doacao_id`, `item_publicacao_id`).

Essa estrutura transforma o DER em um conjunto de relações adequado à implementação posterior no **PostgreSQL**, mantendo as especializações, associações, cardinalidades e regras de integridade definidas para o **Bem Próximo**.



# Modelo Físico do Banco de Dados — Bem Próximo

## Objetivo

Este documento define o **Modelo Físico do banco de dados do Bem Próximo** e orienta a criação do arquivo:

```text
src/supabase/migrations/
```

O modelo será implementado em **PostgreSQL**, utilizando a infraestrutura do **Supabase**, autenticação pelo **Supabase Auth** e recursos geoespaciais do **PostGIS**.

Além de documentar tabelas e tipos, este documento registra decisões de implementação, restrições, índices, regras de integridade, ordem de criação dos objetos e pontos que deverão ser validados pelo backend desenvolvido em **Go (Golang)**.

> Este documento deve ser utilizado como fonte de referência durante a manutenção das migrations SQL, das estruturas de acesso a dados do backend e das futuras migrations do projeto.

---

Conferência de 29/11/2026: 27 migrations registradas no banco. Os arquivos já aplicados de doações, avaliações, localização e histórico foram preservados com o conteúdo original. A presença do esquema não comprova a conclusão das integrações do aplicativo.

Revisão de 10/12/2026 (branch `release`): o diretório `src/supabase/migrations/` possui **31 migrations**. As quatro posteriores à conferência de 29/11 acrescentam fotos de publicações (`20261204214500`, `20261204233000`), recuperação do envio inicial de fotos (`20261205210000`) e foto de perfil (`20261206234847`), descritas nas seções `publicacao_foto`, `publicacao_foto_envio`, `publicacao_foto_operacao`, `perfil_foto` e filas de limpeza deste modelo físico.

## Tecnologias e padrões

| Item | Definição |
|---|---|
| Banco de dados | PostgreSQL |
| Infraestrutura | Supabase |
| Autenticação | Supabase Auth |
| Geolocalização | PostGIS |
| Backend | Go (Golang) |
| Identificadores | UUID |
| Datas e horários | `TIMESTAMPTZ` |
| Padrão de nomes | `snake_case` |

### Convenções principais

- utilizar `UUID` como identificador;
- utilizar `TIMESTAMPTZ` para data e hora;
- utilizar `DATE` quando horário não for necessário;
- declarar `PK`, `FK`, `UNIQUE`, `NOT NULL` e `CHECK`;
- criar índices para FKs e filtros frequentes;
- manter regras simples de integridade no banco;
- manter regras complexas de negócio no backend;
- utilizar exclusão lógica para contas;
- utilizar PostGIS para localização e proximidade.

---

## Integração com Supabase Auth

O **Supabase Auth** será responsável por:

- senha;
- confirmação de e-mail;
- autenticação;
- recuperação de acesso;
- sessão;
- tokens.

Por isso, o banco da aplicação **não deverá armazenar `senha_hash`**.

O identificador da tabela `usuario` deverá utilizar o mesmo UUID criado pelo Supabase Auth:

```sql
id UUID PRIMARY KEY REFERENCES auth.users(id)
```

A tabela pública `usuario` será utilizada para os dados de perfil e regras de negócio da aplicação.

### Segurança das funções internas do PostgreSQL

As funções `public.atualizar_usuario_timestamp()`, `public.atualizar_publicacao_timestamp()` e `public.update_updated_at()` são auxiliares de triggers e possuem `search_path` fixado em `''` para não depender de schemas mutáveis. Isso não altera os campos, respostas da API nem os eventos de atualização.

A função `public.sincronizar_email_usuario()` utiliza `SECURITY DEFINER` para refletir mudanças de e-mail de `auth.users` em `public.usuario`. O direito de execução direta é revogado de `PUBLIC`, `anon` e `authenticated`, preservando o trigger `trg_sincronizar_email_usuario`, seu proprietário e a lógica de sincronização. É esse trigger que mantém `usuario.email` atualizado quando o usuário altera o e-mail pelo Supabase Auth (RF03-T09, #145).

No projeto Supabase hospedado, `public.rls_auto_enable()` é utilizada pelo event trigger `ensure_rls` para habilitar RLS em tabelas recém-criadas. O direito de execução direta também é revogado desses papéis. Como essa função pode não existir em instalações PostgreSQL limpas, a migration é condicional. Isso não cria políticas RLS: a definição das políticas de cada fluxo permanece responsabilidade das funcionalidades correspondentes.

Essas restrições são versionadas em `src/supabase/migrations/20261101001500_fix_seguranca_funcoes.sql` e verificadas em PostgreSQL descartável no GitHub Actions, incluindo regressão de timestamps, sincronização de e-mail e habilitação automática de RLS. Não há alteração nos contratos HTTP ou no modelo físico.

---

## Extensão necessária

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Para UUIDs criados pelo banco:

```sql
gen_random_uuid()
```

---

## Domínios controlados

```sql
CREATE TYPE status_conta AS ENUM (
    'ATIVA',
    'EXCLUSAO_SOLICITADA',
    'EXCLUIDA'
);

CREATE TYPE tipo_instituicao AS ENUM (
    'RELIGIOSA',
    'GOVERNAMENTAL',
    'BANCO_DE_ALIMENTOS',
    'EMPRESARIAL',
    'ONG',
    'OUTRAS'
);

CREATE TYPE condicao_item AS ENUM (
    'NOVO',
    'SEMINOVO',
    'USADO_BOM_ESTADO'
);

CREATE TYPE status_publicacao AS ENUM (
    'ATIVA',
    'PAUSADA',
    'CONCLUIDA',
    'CANCELADA',
    'EXPIRADA'
);

CREATE TYPE status_doacao AS ENUM (
    'EM_NEGOCIACAO',
    'AGUARDANDO_ENTREGA',
    'AGUARDANDO_CONFIRMACAO',
    'CONCLUIDA',
    'CANCELADA'
);

CREATE TYPE prioridade AS ENUM (
    'BAIXA',
    'MEDIA',
    'ALTA',
    'URGENTE'
);

CREATE TYPE status_denuncia AS ENUM (
    'PENDENTE',
    'EM_ANALISE',
    'RESOLVIDA',
    'REJEITADA'
);
```

Os domínios de texto fixos (forma de entrega, feedback, tipo de evento, tipos de imagem, operações e estados de fotos) não usam `ENUM`: são restrições `CHECK`, listadas em *Domínios de texto restritos por `CHECK`*, na seção do Modelo ER. As sete enumerações acima conferem com os tipos criados pelas migrations.

---

## Tipos físicos adotados

| Informação | Tipo |
|---|---|
| Identificador | `UUID` |
| Texto curto | `VARCHAR(n)` |
| Texto longo | `TEXT` |
| Quantidade | `INTEGER` |
| Booleano | `BOOLEAN` |
| Data | `DATE` |
| Data/hora | `TIMESTAMPTZ` |
| Latitude | `NUMERIC(9,6)` |
| Longitude | `NUMERIC(9,6)` |
| Localização | `GEOGRAPHY(POINT,4326)` |

Campos de criação deverão utilizar preferencialmente:

```sql
TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

---

# Estrutura das tabelas

As tabelas `campanha` e `denuncia` são criadas pela migration `20261030161542_create_table_campanha_denuncia.sql`. Os ajustes de limite e obrigatoriedade de `publicacao` estão na migration `20261030161517_ajustar_publicacao.sql`.

## `usuario`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK, FK → `auth.users.id` |
| `email` | `VARCHAR(320)` | `NOT NULL`, `UNIQUE` |
| `telefone` | `VARCHAR(20)` | opcional |
| `status` | `status_conta` | `NOT NULL`, `DEFAULT 'ATIVA'` |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `atualizado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `excluido_em` | `TIMESTAMPTZ` | opcional |

---

## `usuario_cpf`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_id` | `UUID` | PK, FK → `usuario.id` |
| `nome_completo` | `VARCHAR(150)` | `NOT NULL` |
| `cpf` | `VARCHAR(11)` | `NOT NULL`, `UNIQUE`, somente 11 dígitos (`usuario_cpf_cpf_check`) |

---

## `usuario_cnpj`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_id` | `UUID` | PK, FK → `usuario.id` |
| `razao_social` | `VARCHAR(200)` | `NOT NULL` |
| `nome_fantasia` | `VARCHAR(200)` | `NOT NULL` |
| `cnpj` | `VARCHAR(14)` | `NOT NULL`, `UNIQUE`, 12 caracteres alfanuméricos maiúsculos e 2 dígitos verificadores |

---

## `instituicao`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_cnpj_id` | `UUID` | PK, FK → `usuario_cnpj.usuario_id` |
| `tipo_instituicao` | `tipo_instituicao` | `NOT NULL` |
| `nome_responsavel` | `VARCHAR(150)` | `NOT NULL` |

---

## `endereco`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `usuario_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `cep` | `VARCHAR(8)` | opcional; oito dígitos quando informado |
| `logradouro` | `VARCHAR(200)` | opcional |
| `numero` | `VARCHAR(20)` | opcional |
| `complemento` | `VARCHAR(100)` | opcional |
| `bairro` | `VARCHAR(100)` | `NOT NULL` |
| `cidade` | `VARCHAR(100)` | `NOT NULL` |
| `estado` | `CHAR(2)` | `NOT NULL` |
| `latitude` | `NUMERIC(9,6)` | opcional |
| `longitude` | `NUMERIC(9,6)` | opcional |
| `localizacao` | `GEOGRAPHY(POINT,4326)` | gerada a partir das coordenadas |
| `principal` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE`; no máximo um por usuário |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `geocodificar_apos` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `geocodificado_em` | `TIMESTAMPTZ` | opcional |

Alterar os dados do endereço invalida as coordenadas e agenda nova geocodificação. Coordenadas de pessoas físicas são privadas.

### Restrições

```sql
CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90);
CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);
CHECK ((latitude IS NULL AND longitude IS NULL)
    OR (latitude IS NOT NULL AND longitude IS NOT NULL));        -- chk_endereco_coordenadas
CHECK (estado ~ '^[A-Z]{2}$');                                     -- chk_endereco_estado
CHECK (TRIM(bairro) <> '' AND TRIM(cidade) <> ''
    AND (logradouro IS NULL OR TRIM(logradouro) <> '')
    AND (numero IS NULL OR TRIM(numero) <> ''));                   -- chk_endereco_campos
CHECK ((cep IS NULL AND logradouro IS NULL AND numero IS NULL AND complemento IS NULL)
    OR (cep IS NOT NULL AND logradouro IS NOT NULL AND numero IS NOT NULL)); -- chk_endereco_completo
```

O CEP, quando informado, deve ter oito dígitos (`chk_endereco_cep`). Ou o endereço é completo (CEP, logradouro e número) ou só traz bairro, cidade e estado.

---

## `publicacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `usuario_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `endereco_id` | `UUID` | FK → `endereco.id`, opcional |
| `titulo` | `VARCHAR(150)` | `NOT NULL` |
| `descricao` | `TEXT` | `NOT NULL` |
| `status` | `status_publicacao` | `NOT NULL`, `DEFAULT 'ATIVA'` |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `atualizado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `motivo_cancelamento` | `VARCHAR(150)` | opcional; não vazio e somente com status `CANCELADA` |
| `fotos_pendentes` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE`; indica envio inicial de fotos ainda não finalizado e bloqueia o início de doações (trigger `trg_doacao_fotos_pendentes`) |
| `fotos_versao` | `BIGINT` | `NOT NULL`, `DEFAULT 0`, maior ou igual a zero; versão do conjunto de fotos usada no controle de concorrência (`X-Fotos-Versao`) |

---

## `necessidade`

| Coluna | Tipo | Regra |
|---|---|---|
| `publicacao_id` | `UUID` | PK, FK → `publicacao.id` |
| `recorrente` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` |

---

## `oferta`

| Coluna | Tipo | Regra |
|---|---|---|
| `publicacao_id` | `UUID` | PK, FK → `publicacao.id` |
| `validade` | `TIMESTAMPTZ` | opcional |

---

## `campanha`

| Coluna | Tipo | Regra |
|---|---|---|
| `publicacao_id` | `UUID` | PK, FK → `publicacao.id` |
| `inicio` | `DATE` | `NOT NULL` |
| `fim` | `DATE` | `NOT NULL` |
| `forma_entrega` | `VARCHAR(150)` | `NOT NULL` |

```sql
CHECK (fim >= inicio);
CHECK (LENGTH(TRIM(forma_entrega)) > 0);
```

---

## `categoria`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `nome` | `VARCHAR(100)` | `NOT NULL`, não vazio e único sem diferenciar maiúsculas (`uq_categoria_nome`) |
| `descricao` | `TEXT` | opcional |

---

## `item`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `categoria_id` | `UUID` | `NOT NULL`, FK → `categoria.id` |
| `nome` | `VARCHAR(150)` | `NOT NULL`, não vazio e único dentro da categoria sem diferenciar maiúsculas (`uq_item_categoria_nome`) |
| `descricao` | `TEXT` | opcional |

---

## `item_publicacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `publicacao_id` | `UUID` | `NOT NULL`, FK → `publicacao.id` |
| `item_id` | `UUID` | `NOT NULL`, FK → `item.id` |
| `quantidade` | `INTEGER` | `NOT NULL`, `CHECK > 0` |
| `unidade` | `VARCHAR(50)` | `NOT NULL`, não vazia |
| `tamanho` | `VARCHAR(50)` | opcional |
| `prioridade` | `prioridade` | opcional |
| `condicao` | `condicao_item` | opcional |

```sql
CHECK (quantidade > 0);
```

---

## `conversa`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `publicacao_id` | `UUID` | `NOT NULL`, FK → `publicacao.id` |
| `criada_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

---

## `conversa_participante`

| Coluna | Tipo | Regra |
|---|---|---|
| `conversa_id` | `UUID` | PK, FK → `conversa.id` |
| `usuario_id` | `UUID` | PK, FK → `usuario.id` |
| `entrou_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

```sql
PRIMARY KEY (conversa_id, usuario_id)
```

O backend deverá garantir a quantidade de participantes prevista pelas regras de negócio.

---

## `mensagem`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `conversa_id` | `UUID` | `NOT NULL`, FK → `conversa.id` |
| `usuario_remetente_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `conteudo` | `TEXT` | `NOT NULL` |
| `enviada_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `lida` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` |

```sql
CHECK (length(trim(conteudo)) > 0);
```

---

## `doacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `publicacao_id` | `UUID` | `NOT NULL`, FK → `publicacao.id` |
| `doador_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `donatario_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `conversa_id` | `UUID` | FK → `conversa.id`, opcional; unicidade parcial para operações em andamento |
| `status` | `status_doacao` | `NOT NULL`, `DEFAULT 'EM_NEGOCIACAO'` |
| `versao` | `INTEGER` | `NOT NULL DEFAULT 1`, maior que zero; controle de concorrência |
| `forma_entrega` | `VARCHAR(50)` | opcional; Retirada combinada ou Entrega combinada |
| `data_combinada` | `DATE` | opcional; pela regra de negócio, preenchida em conjunto com forma_entrega (a API garante o par; ver observação abaixo) |
| `observacao` | `VARCHAR(1000)` | `NOT NULL DEFAULT ''` |
| `iniciada_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `confirmada_em` | `TIMESTAMPTZ` | opcional |
| `concluida_em` | `TIMESTAMPTZ` | opcional |

Uma conversa admite novas doações após o encerramento da anterior. A API valida participantes, saldo e transições de situação.

```sql
CHECK (doador_id <> donatario_id);
CHECK (versao > 0);
CHECK ((confirmada_em IS NULL OR confirmada_em >= iniciada_em)
   AND (concluida_em IS NULL OR concluida_em >= iniciada_em));   -- chk_doacao_datas
CHECK (
    (forma_entrega IS NULL AND data_combinada IS NULL) OR
    (forma_entrega IN ('Retirada combinada', 'Entrega combinada')
     AND data_combinada IS NOT NULL)
);   -- chk_doacao_combinacao
```

**Regra de negócio × garantia do banco.** A regra de negócio é que `forma_entrega` e `data_combinada` sejam nulas ou preenchidas juntas. A constraint `chk_doacao_combinacao` garante apenas parte dela: `forma_entrega` preenchida exige `data_combinada` preenchida, e ambas nulas é aceito. Porém, com `forma_entrega` nula e `data_combinada` preenchida, o segundo ramo do `CHECK` resulta em `NULL` (e não em falso), e o PostgreSQL aceita a linha. Esse caso é impedido pela API Go, não pelo banco; ajustar a constraint ficou fora do escopo desta revisão.

---

As tabelas `doacao` e `item_doacao` possuem RLS habilitada e acesso direto revogado para `anon` e `authenticated`. A API Go executa as operações autenticadas com validação de participantes, transições, versão e quantidades em transação.

## `item_doacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `doacao_id` | `UUID` | `NOT NULL`, FK → `doacao.id` |
| `item_publicacao_id` | `UUID` | `NOT NULL`, FK → `item_publicacao.id` |
| `quantidade` | `INTEGER` | `NOT NULL`, `CHECK > 0` |

```sql
CHECK (quantidade > 0);
UNIQUE (doacao_id, item_publicacao_id);   -- uq_item_doacao_item
```

O backend deverá controlar o saldo disponível em transação para impedir quantidade doada superior à quantidade da publicação.

---

## `avaliacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `avaliador_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `avaliado_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `doacao_id` | `UUID` | FK → `doacao.id`, opcional |
| `nota` | `INTEGER` | `NOT NULL` |
| `comentario` | `TEXT` | opcional, até 2000 caracteres |
| `feedback` | `TEXT[]` | `NOT NULL DEFAULT '{}'`, opções conforme o alvo |
| `criada_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

```sql
CHECK (avaliador_id <> avaliado_id);
```

A nota é de 1 a 5 (`chk_avaliacao_nota`). As restrições `chk_avaliacao_comentario_tamanho` e `chk_avaliacao_feedback` limitam o comentário e restringem as opções de feedback conforme o alvo. Índices únicos parciais garantem uma avaliação por autor/doação ou autor/instituição.

---

## `denuncia`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `usuario_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `publicacao_id` | `UUID` | `NOT NULL`, FK → `publicacao.id` |
| `motivo` | `VARCHAR(150)` | `NOT NULL` |
| `descricao` | `TEXT` | `NOT NULL` |
| `status` | `status_denuncia` | `NOT NULL`, `DEFAULT 'PENDENTE'` |
| `criada_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

O `motivo` é obrigatório e não pode estar vazio após remover espaços nas extremidades. A `descricao` aceita string vazia e até 2000 caracteres (`chk_denuncia_descricao_tamanho`). As tabelas `avaliacao` e `denuncia` possuem RLS habilitada e privilégios revogados para `PUBLIC`, `anon` e `authenticated`; a API Go valida autoria, autorização, elegibilidade e reenvio em transação, conforme a seção 13 do documento 15.

---

## `inicio_doacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK; identificador da solicitação |
| `usuario_id` | `UUID` | `NOT NULL`, FK → `usuario.id` |
| `conversa_id` | `UUID` | `NOT NULL`, FK → `conversa.id` |
| `doacao_id` | `UUID` | `NOT NULL`, FK → `doacao.id` |
| `itens` | `JSONB` | `NOT NULL`, array |

Relaciona solicitações à negociação criada ou retomada, evitando duplicação por repetição de envio.

## `preferencia_localizacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_id` | `UUID` | PK, FK → `usuario.id`, `ON DELETE CASCADE` |
| `usar_localizacao` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` |
| `aparecer_mapa` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` |
| `atualizado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

As duas preferências são independentes.

## `geocodificacao_cota`

| Coluna | Tipo | Regra |
|---|---|---|
| `provedor` | `TEXT` | PK composta, somente `geoapify` |
| `dia` | `DATE` | PK composta |
| `solicitacoes` | `INTEGER` | `NOT NULL`, maior ou igual a zero |
| `ultima_solicitacao` | `TIMESTAMPTZ` | `NOT NULL` |

Contador operacional diário, sem endereços ou coordenadas.

## `publicacao_evento`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `BIGINT` | PK, identidade gerada automaticamente |
| `publicacao_id` | `UUID` | `NOT NULL`, FK → `publicacao.id`, `ON DELETE CASCADE` |
| `tipo` | `TEXT` | `NOT NULL`, `CRIACAO`, `STATUS`, `SITUACAO` ou `CRIACAO_LEGADA` |
| `status_anterior`, `status_novo` | `status_publicacao` | opcionais conforme o tipo |
| `situacao_anterior`, `situacao_nova` | `TEXT` | status da publicação ou `EM_ANDAMENTO`, conforme o evento |
| `registrado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT clock_timestamp()` |
| `motivo` | `TEXT` | opcional, somente para cancelamento |

O trigger registra criação e mudança de status; a API registra as mudanças de situação derivadas de doações. Registros legados preservam a data de criação sem inventar transições anteriores. Há no máximo um evento de criação por publicação.

## `publicacao_foto`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK, `DEFAULT gen_random_uuid()` |
| `publicacao_id` | `UUID` | `NOT NULL`, FK → `publicacao.id`, `ON DELETE CASCADE` |
| `caminho_storage` | `TEXT` | `NOT NULL`, único, não vazio; caminho relativo no bucket privado de publicações |
| `tipo_mime` | `VARCHAR(50)` | `NOT NULL`; `image/jpeg`, `image/png` ou `image/webp` |
| `tamanho_bytes` | `BIGINT` | `NOT NULL`; maior que zero e até 5 MiB (5.242.880 bytes) |
| `ordem` | `SMALLINT` | `NOT NULL`; de 1 a 5, única por publicação |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

Armazena apenas os metadados; o arquivo fica no bucket privado `publicacoes-fotos` do Supabase Storage, provisionado no ambiente (ver `src/backend/README-fotos-publicacoes.md`). A primeira foto (menor `ordem`) é a capa da publicação.

## `publicacao_foto_limpeza`

| Coluna | Tipo | Regra |
|---|---|---|
| `caminho_storage` | `TEXT` | PK, não vazio |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `tentar_apos` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

Fila privada de arquivos a excluir do Storage. O trigger `trg_publicacao_foto_limpeza` (AFTER DELETE OR UPDATE OF `caminho_storage` em `publicacao_foto`) enfileira o caminho anterior, de modo que uma falha na remoção do arquivo possa ser repetida.

## `publicacao_foto_envio`

| Coluna | Tipo | Regra |
|---|---|---|
| `publicacao_id` | `UUID` | PK composta, FK → `publicacao.id`, `ON DELETE CASCADE` |
| `solicitacao_id` | `UUID` | PK composta; identifica a tentativa de envio |
| `foto_id` | `UUID` | `NOT NULL`; foto criada pela solicitação |
| `hash_sha256` | `TEXT` | `NOT NULL`, 64 caracteres hexadecimais em minúsculas |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

Torna idempotente a inclusão de fotos: repetir a mesma solicitação não duplica a imagem.

## `publicacao_foto_operacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `publicacao_id` | `UUID` | PK composta, FK → `publicacao.id`, `ON DELETE CASCADE` |
| `chave` | `UUID` | PK composta; chave da operação |
| `operacao` | `TEXT` | `NOT NULL`; `adicionar`, `substituir` ou `remover` |
| `alvo` | `TEXT` | `NOT NULL`; vazio na inclusão, UUID da foto nas demais |
| `estado` | `TEXT` | `NOT NULL`; `CONFIRMADA` ou `REJEITADA` |
| `foto` | `JSONB` | opcional; metadados devolvidos ao reconciliar |
| `hash_sha256` | `TEXT` | `NOT NULL`, `DEFAULT ''`; vazio ou 64 caracteres hexadecimais |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

Permite ao aplicativo reconciliar uma operação de foto cujo resultado não chegou (queda de conexão) por meio de `POST /usuarios/me/publicacoes/:id/fotos/reconciliar/:chave`. O trigger `trg_doacao_fotos_pendentes` (BEFORE INSERT em `doacao`) recusa novas doações enquanto `publicacao.fotos_pendentes` for verdadeiro.

## `perfil_foto`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_id` | `UUID` | PK, FK → `usuario.id`, `ON DELETE CASCADE` |
| `caminho` | `TEXT` | `NOT NULL`, único; formato `{usuario_id}/{uuid}.jpg` ou `.png`, com o prefixo igual ao próprio usuário |

Uma foto de perfil por usuário (RF-03). O arquivo fica no bucket privado `fotos-perfil` (JPEG ou PNG, até 5 MiB), criado pela migration quando o schema `storage` existe, com política restritiva que impede acesso direto de `anon` e `authenticated`.

## `perfil_foto_limpeza`

| Coluna | Tipo | Regra |
|---|---|---|
| `caminho` | `TEXT` | PK |
| `tentar_apos` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()`; índice para varredura |

Fila de arquivos de perfil a remover do Storage. O trigger `perfil_foto_descartada` enfileira o caminho antigo ao trocar ou excluir a foto, e `perfil_foto_exclusao` apaga a foto quando `usuario.status` passa a `EXCLUIDA`.

### Acesso às estruturas da Etapa 4

As novas tabelas (incluindo as de fotos e as filas de limpeza) usam RLS e não permitem acesso direto por `anon` ou `authenticated`; as funções de trigger com revogação explícita também têm execução direta revogada dos papéis indicados nas respectivas migrations. A função `public.impedir_doacao_fotos_pendentes()` é uma exceção à afirmação geral: a migration `20261205210000_fotos_recuperacao.sql` não inclui `REVOKE EXECUTE` explícito para `PUBLIC`, `anon` e `authenticated`; suas permissões efetivas dependem dos privilégios padrão e não foram aferidas aqui. Doações, itens de doação, avaliações e denúncias também têm acesso direto revogado; as operações passam pela API autenticada.

---

# Índices principais

Esta relação apresenta **os índices efetivamente criados pelas migrations**, usando os nomes reais do banco (sem renomear índices existentes). Os índices de PK e das restrições `UNIQUE` de colunas simples (`usuario.email`, `usuario_cpf.cpf`, `usuario_cnpj.cnpj`) são criados automaticamente pelo PostgreSQL e não estão repetidos aqui; os índices únicos compostos, parciais ou por expressão estão incluídos. Conferido em 10/12/2026 contra o banco com as 31 migrations aplicadas.

**Como reproduzir a validação.** O procedimento é o mesmo do workflow `.github/workflows/supabase-security.yml`: um PostgreSQL com PostGIS, as fixtures de simulação do Supabase, as 31 migrations em ordem e os scripts DML (cada um termina em `ROLLBACK`).

```bash
set -euo pipefail   # interrompe no primeiro comando que falhar

docker run -d --name bp-valida -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=bemproximo_ci postgis/postgis:17-3.6
trap 'docker rm -f bp-valida >/dev/null' EXIT   # remove o contêiner mesmo se algo falhar

# Aguarda o PostgreSQL aceitar conexões TCP (a inicialização da imagem usa um servidor temporário só por socket)
for i in $(seq 1 60); do
  docker exec bp-valida pg_isready -h 127.0.0.1 -U postgres -d bemproximo_ci -q && break
  [ "$i" -eq 60 ] && { echo "PostgreSQL não ficou disponível"; exit 1; }
  sleep 1
done

P="docker exec -i bp-valida psql -X -U postgres -d bemproximo_ci -v ON_ERROR_STOP=1"
$P < src/supabase/tests/fixtures/ci_auth.sql
for f in src/supabase/migrations/*.sql; do
  case "$f" in *20261101001500_fix_seguranca_funcoes.sql) $P < src/supabase/tests/fixtures/ci_event_trigger.sql;; esac
  $P < "$f"
done
for f in src/supabase/dml/*.sql; do $P < "$f"; done   # cada script imprime "OK: ..."
docker exec -i bp-valida psql -X -U postgres -d bemproximo_ci -c '\d+ public.doacao'   # conferência de colunas, constraints e índices
```

O `set -e` faz o shell parar quando qualquer fixture, migration ou script DML retorna erro (o `ON_ERROR_STOP=1` faz o `psql` sair com código diferente de zero, e o `set -e` impede que os comandos seguintes sejam executados).

O workflow é a referência executável. Em 10/12/2026 as 31 migrations e os 4 scripts DML (`01` a `04`) executaram sem erro.

| Índice | Tabela e coluna(s) | Método |
|---|---|---|
| `idx_endereco_usuario` | `endereco(usuario_id)` | BTREE |
| `idx_endereco_localizacao` | `endereco(localizacao)` | GIST |
| `idx_publicacao_usuario` | `publicacao(usuario_id)` | BTREE |
| `idx_publicacao_endereco` | `publicacao(endereco_id)` | BTREE |
| `idx_publicacao_status` | `publicacao(status)` | BTREE |
| `idx_item_categoria_id` | `item(categoria_id)` | BTREE |
| `idx_item_publicacao_publicacao_id` | `item_publicacao(publicacao_id)` | BTREE |
| `idx_item_publicacao_item_id` | `item_publicacao(item_id)` | BTREE |
| `idx_doacao_publicacao_id` | `doacao(publicacao_id)` | BTREE |
| `idx_doacao_doador_id` | `doacao(doador_id)` | BTREE |
| `idx_doacao_donatario_id` | `doacao(donatario_id)` | BTREE |
| `idx_item_doacao_doacao_id` | `item_doacao(doacao_id)` | BTREE |
| `idx_item_doacao_item_publicacao_id` | `item_doacao(item_publicacao_id)` | BTREE |
| `idx_avaliacao_avaliado_id` | `avaliacao(avaliado_id)` | BTREE |
| `idx_avaliacao_avaliador_id` | `avaliacao(avaliador_id)` | BTREE |
| `idx_avaliacao_doacao_id` | `avaliacao(doacao_id)` | BTREE |
| `idx_denuncia_usuario_id` | `denuncia(usuario_id)` | BTREE |
| `idx_denuncia_publicacao_id` | `denuncia(publicacao_id)` | BTREE |
| `uq_endereco_principal_por_usuario` | `endereco(usuario_id) WHERE principal` | BTREE único parcial |
| `idx_endereco_geocodificar` | `endereco(geocodificar_apos) WHERE geocodificado_em IS NULL` | BTREE parcial |
| `uq_categoria_nome` | `categoria(LOWER(nome))` | BTREE único |
| `uq_item_categoria_nome` | `item(categoria_id, LOWER(nome))` | BTREE único |
| `uq_doacao_conversa_em_andamento` | `doacao(conversa_id) WHERE status IN ('EM_NEGOCIACAO','AGUARDANDO_ENTREGA','AGUARDANDO_CONFIRMACAO')` | BTREE único parcial |
| `uq_avaliacao_institucional_autor` | `avaliacao(avaliador_id, avaliado_id) WHERE doacao_id IS NULL` | BTREE único parcial |
| `uq_avaliacao_doacao_autor` | `avaliacao(avaliador_id, doacao_id) WHERE doacao_id IS NOT NULL` | BTREE único parcial |
| `idx_avaliacao_institucional_recente` | `avaliacao(avaliado_id, criada_em DESC, id DESC) WHERE doacao_id IS NULL` | BTREE parcial |
| `idx_denuncia_reenvio` | `denuncia(usuario_id, publicacao_id, motivo)` | BTREE |
| `idx_publicacao_evento_ordem` | `publicacao_evento(publicacao_id, id)` | BTREE |
| `idx_publicacao_evento_criacao` | `publicacao_evento(publicacao_id) WHERE tipo IN ('CRIACAO','CRIACAO_LEGADA')` | BTREE único parcial |
| `uq_item_doacao_item` | `item_doacao(doacao_id, item_publicacao_id)` | BTREE único |
| `uq_publicacao_foto_ordem` | `publicacao_foto(publicacao_id, ordem)` | BTREE único |
| `uq_publicacao_foto_caminho` | `publicacao_foto(caminho_storage)` | BTREE único |
| `perfil_foto_caminho_key` | `perfil_foto(caminho)` | BTREE único |
| `idx_publicacao_foto_limpeza_pendentes` | `publicacao_foto_limpeza(tentar_apos, criado_em)` | BTREE |
| `perfil_foto_limpeza_tentar_apos_idx` | `perfil_foto_limpeza(tentar_apos)` | BTREE |

Os índices `idx_conversa_publicacao_id`, `idx_conversa_participante_usuario_id` e `idx_mensagem_conversa_enviada_em` constavam na proposta anterior, mas **não estão criados nas migrations atuais**. Devem ser considerados somente em uma etapa de otimização, após avaliação das consultas reais.

---

# Regras principais no backend

O backend em Go deverá validar:

- autorização do usuário;
- exclusividade entre `usuario_cpf` e `usuario_cnpj`;
- exclusividade entre `necessidade`, `oferta` e `campanha`;
- participação do usuário em uma conversa;
- permissão para envio de mensagens;
- coerência entre publicação, doador e donatário;
- saldo disponível antes de criar `item_doacao`;
- transições válidas de status;
- regras para criação de avaliações;
- regras para denúncias;
- uso válido dos endereços associados às publicações.

---

# Transações importantes

Operações compostas deverão utilizar transações.

### Publicação

```text
BEGIN
  ├─ PUBLICACAO
  ├─ NECESSIDADE / OFERTA / CAMPANHA
  └─ ITEM_PUBLICACAO
COMMIT
```

### Doação

```text
BEGIN
  ├─ validar saldo
  ├─ DOACAO
  └─ ITEM_DOACAO
COMMIT
```

### Conversa

```text
BEGIN
  ├─ CONVERSA
  └─ CONVERSA_PARTICIPANTE
COMMIT
```

---

# Política de exclusão

Como o sistema precisa preservar histórico, o fluxo normal deve evitar exclusões físicas de usuários, publicações e doações.

Regras recomendadas:

| Relação | Ação |
|---|---|
| especializações → entidade principal | `ON DELETE CASCADE` |
| publicação → endereço | `ON DELETE SET NULL` |
| registros históricos → usuário/publicação | `ON DELETE RESTRICT` |
| item_publicacao → publicação | `ON DELETE CASCADE` |
| item_doacao → doação | `ON DELETE CASCADE` |
| conversa_participante → conversa | `ON DELETE CASCADE` |
| mensagem → conversa | `ON DELETE CASCADE` |

---

# PostGIS

A coluna:

```sql
localizacao GEOGRAPHY(POINT, 4326)
```

será utilizada nas consultas por proximidade.

Exemplo de criação do ponto:

```sql
ST_SetSRID(
    ST_MakePoint(longitude, latitude),
    4326
)::geography
```

O índice geoespacial será:

```sql
CREATE INDEX idx_endereco_localizacao
ON endereco
USING GIST(localizacao);
```

---

# Ordem de criação nas migrations SQL

```text
01. Extensões
02. ENUMs
03. Funções auxiliares
04. usuario
05. usuario_cpf
06. usuario_cnpj
07. instituicao
08. endereco
09. categoria
10. item
11. publicacao
12. necessidade
13. oferta
14. campanha
15. item_publicacao
16. conversa
17. conversa_participante
18. mensagem
19. doacao
20. item_doacao
21. avaliacao
22. denuncia
23. Índices
24. Triggers
```

As migrations posteriores acrescentam endereço principal, catálogo fixo, motivo de cancelamento, dados de negociação e `inicio_doacao`, feedback e índices de avaliações, preferências/geocodificação, `publicacao_evento`, fotos de publicações com filas de limpeza, idempotência e recuperação do envio inicial (`publicacao_foto`, `publicacao_foto_envio`, `publicacao_foto_operacao`) e foto de perfil (`perfil_foto`).

---



## Tecnologias Utilizadas

O **Bem Próximo** será um aplicativo móvel para Android e iOS. A arquitetura prevista combina o aplicativo em React Native, uma API REST em Go e os serviços de autenticação e banco de dados do Supabase. O backend possui o endpoint de verificação de funcionamento (`/health`) e os contratos de autenticação, perfis, publicações, oportunidades, conversas, doações, denúncias e avaliações descritos no documento 15.

| Categoria                     | Tecnologia                                        | Utilização no projeto                                                                                                  |
| ----------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Aplicativo móvel              | React Native, Expo e TypeScript                   | Construção das telas e da lógica executada em Android e iOS.                                                           |
| Navegação                     | Expo Router                                       | Organização das rotas e navegação entre as telas do aplicativo.                                                        |
| API                           | Go (Golang) e Gin                                 | Implementação dos endpoints REST, validações e regras de negócio no servidor.                                          |
| Comunicação                   | HTTP/JSON sobre HTTPS                             | Troca de requisições e respostas entre o aplicativo e a API.                                                           |
| Autenticação                  | Supabase Auth                                     | Cadastro, login, gerenciamento de sessão e emissão de tokens; a API deverá validar os tokens nas operações protegidas. |
| Persistência                  | PostgreSQL no Supabase                            | Armazenamento de usuários, publicações, doações, conversas e demais dados da aplicação.                                |
| Localização                   | PostGIS e geolocalização do dispositivo           | Consultas por distância e proximidade; a localização do aparelho depende da permissão do usuário.                      |
| Mapas                         | Mapbox (A confirmar)                              | Exibição de publicações e instituições em um mapa.                                                                     |
| Desenvolvimento e colaboração | Visual Studio Code, Git, GitHub e GitHub Projects | Edição do código, controle de versão, revisão e acompanhamento das tarefas.                                            |
| Interface                     | Figma                                             | Planejamento e prototipação das telas, conforme a metodologia do projeto.                                              |
| Ambiente local                | Docker e Docker Compose                           | Construção e execução local do backend em contêiner.                                                                   |
| Hospedagem da API             | Render Web Service, plano Free (A confirmar)      | Hospedagem futura do backend em Go, com endereço HTTPS acessível pelo aplicativo.                                      |
| Serviços de dados hospedados  | Supabase Cloud (plano Free)                       | Infraestrutura planejada para Supabase Auth, PostgreSQL e PostGIS.                                                     |
| Armazenamento de arquivos     | Supabase Storage (a avaliar)                      | Possível armazenamento das imagens das publicações; a integração ainda não foi definida.                               |
| Testes e distribuição mobile  | Expo Go e EAS Build                               | Expo Go para desenvolvimento; EAS Build para gerar versões instaláveis de teste, como APK no Android.                  |
| Integração e entrega          | GitHub e, se necessário, GitHub Actions           | Versionamento; o Render poderá implantar a API a partir da branch escolhida. Actions poderá executar verificações.     |

Os planos gratuitos atendem à fase de desenvolvimento e demonstração, mas possuem limites de uso e disponibilidade. A publicação nas lojas de aplicativos será avaliada separadamente.

## Hospedagem

**A hospedagem e o lançamento ainda estão em planejamento.** O aplicativo está em desenvolvimento e não há, nesta etapa, uma API de produção ou uma versão publicada nas lojas. O GitHub hospeda o código-fonte e a documentação, mas não executa os serviços do aplicativo.

Para a API em Go, a opção planejada para a fase de testes é um [Render Web Service](https://render.com/docs/web-services) no plano gratuito. O serviço poderá ser conectado ao repositório GitHub, com `src/backend` como diretório raiz, compilação do programa Go e implantação automática a partir da branch selecionada. O Render fornecerá um endereço HTTPS para o aplicativo acessar a API. O servidor escuta a porta informada pela variável de ambiente `PORT`, utilizando `8080` quando ela não estiver definida. O endpoint `/health` poderá ser usado na verificação do serviço. O `Dockerfile` e o Docker Compose existentes continuam úteis para o ambiente local, sem serem obrigatórios para esse modelo de deploy. Credenciais de acesso ao Supabase deverão ser configuradas como variáveis de ambiente protegidas no Render, fora do repositório.

O **Supabase Cloud**, inicialmente no plano gratuito, deverá fornecer [Supabase Auth](https://supabase.com/docs/guides/auth) e **PostgreSQL**, com a extensão [PostGIS](https://supabase.com/docs/guides/database/extensions/postgis) para consultas geográficas. Caso as publicações armazenem imagens, o uso do **Supabase Storage** será avaliado na implementação. Assim, o Render hospedará a API, enquanto autenticação, banco e eventual armazenamento de arquivos ficarão no Supabase.

O aplicativo móvel não será hospedado como um site: durante o desenvolvimento, poderá ser executado com **Expo Go**, respeitando as bibliotecas nativas disponíveis nesse ambiente. Para testes em aparelhos, o [EAS Build](https://docs.expo.dev/build/internal-distribution/) poderá gerar versões instaláveis, inclusive APK para distribuição interna no Android. Uma futura publicação na Google Play e na App Store exigirá etapas e contas próprias das respectivas plataformas.

O plano gratuito do [Render](https://render.com/docs/free) pode suspender a API após um período sem requisições, tornando a primeira resposta mais lenta. O [Supabase Free](https://supabase.com/pricing) também possui limites de banco, arquivos e tráfego e pode pausar projetos inativos. Por isso, essa combinação é adequada para desenvolvimento e demonstração; a escolha para uso contínuo deverá ser reavaliada conforme a carga e os requisitos de disponibilidade.

A escolha definitiva da hospedagem, os custos e a data de lançamento serão confirmados quando a API e os testes de integração estiverem concluídos.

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

O campo opcional `PUBLICACAO.motivo_cancelamento` registra o motivo informado pelo responsável ao cancelar, sem excluir a publicação ou alterar doações vinculadas.


### Complemento físico — histórico privado de publicações (#223)

A migration `20261129163236_historico_publicacao.sql` cria `public.publicacao_evento`: ID bigint identity, FK `publicacao_id` com exclusão em cascata, tipo de evento, status persistido anterior/novo, situação apresentada anterior/nova, `registrado_em` timestamptz e motivo opcional. Índice `(publicacao_id,id)` atende leitura ordenada numericamente; índice único parcial garante uma criação por publicação. Constraints distinguem criação, criação legada, transição persistida e situação derivada.

O trigger AFTER INSERT/UPDATE OF status em `publicacao` registra criação e mudanças do enum, com SECURITY INVOKER, search_path vazio e referências qualificadas. O domínio de doações registra mudanças efetivas da situação derivada, após todas as escritas e antes do commit, sob o lock de publicação já obtido pelo início/alteração da #299. As responsabilidades são disjuntas: conclusão persistida é registrada somente pelo trigger; situação derivada somente quando o status continua ATIVA. Não há enum artificial de andamento, eventos intermediários de disponibilidade na conclusão, nem locks adicionais. Falha do log reverte a operação e suas reservas.

RLS habilitada e privilégios revogados de PUBLIC/anon/authenticated, incluindo sequência e função. Somente a API Go autorizada consulta o histórico; o papel de conexão do backend precisa dos privilégios necessários (o ambiente atual usa o proprietário). Não conceder escrita de domínio direta aos clientes. Escritores de domínio apenas acrescentam eventos; manutenção pelo proprietário administrativo ainda é possível. Exclusão física da publicação remove eventos em cascata.

Backfill registra apenas `criado_em`, sem inventar status inicial. Legados e divergência temporária entre expiração efetiva e persistida são sinalizados como histórico parcial. O detalhe privado mantém lock da publicação antes de consultar eventos; a interface final da #302 consome esse contrato. Esta entrega foi conciliada com a release após as integrações da #299, #300 e #309.
