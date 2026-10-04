# Arquitetura da Solução

<span style="color:red">Pré-requisitos: <a href="3-Projeto de Interface.md"> Projeto de Interface</a></span>

Definição de como o software é estruturado em termos dos componentes que fazem parte da solução e do ambiente de hospedagem da aplicação.

![Arquitetura da Solução](img/02-mob-arch.png)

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
