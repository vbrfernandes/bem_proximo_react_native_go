# Arquitetura da Solução

<span style="color:red">Pré-requisitos: <a href="3-Projeto de Interface.md"> Projeto de Interface</a></span>

Definição de como o software é estruturado em termos dos componentes que fazem parte da solução e do ambiente de hospedagem da aplicação.

![Arquitetura da Solução](img/02-mob-arch.png)

## Diagrama de Classes

O diagrama de classes ilustra graficamente a estrutura do software e como as classes que compõem o sistema se relacionam entre si. Essas classes representam os modelos utilizados para materializar os objetos durante a execução da aplicação.

No **Bem Próximo**, o diagrama representa os principais elementos do domínio da aplicação, incluindo usuários, contas, publicações, itens, doações, comunicação, avaliações e denúncias.

Doador e donatário não são considerados tipos específicos de usuário. Esses termos representam papéis assumidos pelos usuários durante o processo de doação. Dessa forma, uma mesma conta poderá publicar uma necessidade, disponibilizar itens ou participar de uma doação conforme a ação realizada na plataforma.

As referências abaixo auxiliam na compreensão e elaboração do artefato **Diagrama de Classes**:

> - [Diagramas de Classes - Documentação da IBM](https://www.ibm.com/docs/pt-br/rational-soft-arch/9.6.1?topic=diagrams-class)
> - [O que é um diagrama de classe UML? | Lucidchart](https://www.lucidchart.com/pages/pt/o-que-e-diagrama-de-classe-uml)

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

class ONG {
    +String publicoAtendido
}

class Instituicao {
    +TipoInstituicao tipoInstituicao
}

Usuario <|-- UsuarioCPF
Usuario <|-- UsuarioCNPJ
UsuarioCNPJ <|-- ONG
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
    OUTRA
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

Para garantir que o Bem Próximo seja um aplicativo seguro, rápido e fácil de usar, definimos nossos critérios de qualidade com base na norma ISO/IEC 25010.

Na tabela abaixo relacionamos as principais características de qualidade diretamente aos Requisitos Não Funcionais (RNFs) do projeto, estabelecendo metas e formas práticas de testar cada uma delas antes do lançamento.

| Característica ISO/IEC 25010     |   Requisitos Não Funcionais (RNFs) | Métrica e Critério de Avaliação |
| :--- | :--- | :--- |
| **Funcionalidade e Correção** | RNF-05, RNF-11 | 100% dos formulários com validação e mensagens de erro; 0% de falhas ao gravar ações de doação no banco de dados. |
| **Facilidade de Uso** | RNF-01, RNF-02, RNF-03, RNF-04 | Taxa de sucesso ≥ 90% na primeira utilização sem apoio; Contraste visual ≥ 4.5:1; 100% de adaptação em telas mobile. |
| **Rapidez e Desempenho** | RNF-07, RNF-14 | Tempo de resposta de pesquisas e filtros ≤ 2s; Carregamento do mapa e marcadores ≤ 3s. |
| **Segurança e Privacidade** | RNF-08, RNF-09, RNF-10 | 0% de senhas armazenadas em texto limpo; Permissão explícita para acesso ao GPS; 100% de tentativas de edição não autorizada bloqueadas. |
| **Organização e Compatibilidade** | RNF-06, RNF-13 | Execução homologada em Android 8.0+ e iOS 13.0+; Estrutura em React Native com ≤ 10% de duplicidade de código. |
