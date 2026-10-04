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

# Modelo Físico do Banco de Dados — Bem Próximo

## Objetivo

Este documento define o **Modelo Físico do banco de dados do Bem Próximo** e orienta a criação do arquivo:

```text
src/bd/banco.sql
```

O modelo será implementado em **PostgreSQL**, utilizando a infraestrutura do **Supabase**, autenticação pelo **Supabase Auth** e recursos geoespaciais do **PostGIS**.

Além de documentar tabelas e tipos, este documento registra decisões de implementação, restrições, índices, regras de integridade, ordem de criação dos objetos e pontos que deverão ser validados pelo backend desenvolvido em **Go (Golang)**.

> Este documento deve ser utilizado como fonte de referência durante a implementação do `banco.sql`, das estruturas de acesso a dados do backend e das futuras migrations do projeto.

---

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

## `usuario`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK, FK → `auth.users.id` |
| `email` | `VARCHAR(320)` | `NOT NULL`, `UNIQUE` |
| `telefone` | `VARCHAR(20)` | opcional |
| `status` | `status_conta` | `DEFAULT 'ATIVA'` |
| `criado_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |
| `atualizado_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |
| `excluido_em` | `TIMESTAMPTZ` | opcional |

---

## `usuario_cpf`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_id` | `UUID` | PK, FK → `usuario.id` |
| `nome_completo` | `VARCHAR(150)` | `NOT NULL` |
| `cpf` | `VARCHAR(11)` | `NOT NULL`, `UNIQUE` |

---

## `usuario_cnpj`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_id` | `UUID` | PK, FK → `usuario.id` |
| `razao_social` | `VARCHAR(200)` | `NOT NULL` |
| `nome_fantasia` | `VARCHAR(200)` | `NOT NULL` |
| `cnpj` | `VARCHAR(14)` | `NOT NULL`, `UNIQUE` |

---

## `instituicao`

| Coluna | Tipo | Regra |
|---|---|---|
| `usuario_cnpj_id` | `UUID` | PK, FK → `usuario_cnpj.usuario_id` |
| `tipo_instituicao` | `tipo_instituicao` | `NOT NULL` |

---

## `endereco`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `usuario_id` | `UUID` | FK → `usuario.id` |
| `cep` | `VARCHAR(8)` | `NOT NULL` |
| `logradouro` | `VARCHAR(200)` | `NOT NULL` |
| `numero` | `VARCHAR(20)` | `NOT NULL` |
| `complemento` | `VARCHAR(100)` | opcional |
| `bairro` | `VARCHAR(100)` | `NOT NULL` |
| `cidade` | `VARCHAR(100)` | `NOT NULL` |
| `estado` | `CHAR(2)` | `NOT NULL` |
| `latitude` | `NUMERIC(9,6)` | opcional |
| `longitude` | `NUMERIC(9,6)` | opcional |
| `localizacao` | `GEOGRAPHY(POINT,4326)` | opcional |

### Restrições

```sql
CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90);
CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);
```

---

## `publicacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `usuario_id` | `UUID` | FK → `usuario.id` |
| `endereco_id` | `UUID` | FK → `endereco.id`, opcional |
| `titulo` | `VARCHAR(150)` | `NOT NULL` |
| `descricao` | `TEXT` | `NOT NULL` |
| `status` | `status_publicacao` | `DEFAULT 'ATIVA'` |
| `criado_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |
| `atualizado_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |

---

## `necessidade`

| Coluna | Tipo | Regra |
|---|---|---|
| `publicacao_id` | `UUID` | PK, FK → `publicacao.id` |
| `recorrente` | `BOOLEAN` | `DEFAULT FALSE` |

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
```

---

## `categoria`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `nome` | `VARCHAR(100)` | `NOT NULL` |
| `descricao` | `TEXT` | opcional |

---

## `item`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `categoria_id` | `UUID` | FK → `categoria.id` |
| `nome` | `VARCHAR(150)` | `NOT NULL` |
| `descricao` | `TEXT` | opcional |

---

## `item_publicacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `publicacao_id` | `UUID` | FK → `publicacao.id` |
| `item_id` | `UUID` | FK → `item.id` |
| `quantidade` | `INTEGER` | `NOT NULL`, `CHECK > 0` |
| `unidade` | `VARCHAR(50)` | `NOT NULL` |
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
| `publicacao_id` | `UUID` | FK → `publicacao.id` |
| `criada_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |

---

## `conversa_participante`

| Coluna | Tipo | Regra |
|---|---|---|
| `conversa_id` | `UUID` | PK, FK → `conversa.id` |
| `usuario_id` | `UUID` | PK, FK → `usuario.id` |

```sql
PRIMARY KEY (conversa_id, usuario_id)
```

O backend deverá garantir a quantidade de participantes prevista pelas regras de negócio.

---

## `mensagem`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `conversa_id` | `UUID` | FK → `conversa.id` |
| `usuario_remetente_id` | `UUID` | FK → `usuario.id` |
| `conteudo` | `TEXT` | `NOT NULL` |
| `enviada_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |
| `lida` | `BOOLEAN` | `DEFAULT FALSE` |

```sql
CHECK (length(trim(conteudo)) > 0);
```

---

## `doacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `publicacao_id` | `UUID` | FK → `publicacao.id` |
| `doador_id` | `UUID` | FK → `usuario.id` |
| `donatario_id` | `UUID` | FK → `usuario.id` |
| `conversa_id` | `UUID` | FK → `conversa.id`, opcional, `UNIQUE` |
| `status` | `status_doacao` | `DEFAULT 'EM_NEGOCIACAO'` |
| `iniciada_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |
| `confirmada_em` | `TIMESTAMPTZ` | opcional |
| `concluida_em` | `TIMESTAMPTZ` | opcional |

```sql
CHECK (doador_id <> donatario_id);
```

---

## `item_doacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `doacao_id` | `UUID` | FK → `doacao.id` |
| `item_publicacao_id` | `UUID` | FK → `item_publicacao.id` |
| `quantidade` | `INTEGER` | `NOT NULL`, `CHECK > 0` |

```sql
CHECK (quantidade > 0);
```

O backend deverá controlar o saldo disponível em transação para impedir quantidade doada superior à quantidade da publicação.

---

## `avaliacao`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `avaliador_id` | `UUID` | FK → `usuario.id` |
| `avaliado_id` | `UUID` | FK → `usuario.id` |
| `doacao_id` | `UUID` | FK → `doacao.id`, opcional |
| `nota` | `INTEGER` | `NOT NULL` |
| `comentario` | `TEXT` | opcional |
| `criada_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |

```sql
CHECK (avaliador_id <> avaliado_id);
```

> A faixa da nota ainda deverá ser definida pela equipe antes da implementação final.

---

## `denuncia`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `UUID` | PK |
| `usuario_id` | `UUID` | FK → `usuario.id` |
| `publicacao_id` | `UUID` | FK → `publicacao.id` |
| `motivo` | `VARCHAR(150)` | `NOT NULL` |
| `descricao` | `TEXT` | `NOT NULL` |
| `status` | `status_denuncia` | `DEFAULT 'PENDENTE'` |
| `criada_em` | `TIMESTAMPTZ` | `DEFAULT NOW()` |

---

# Índices principais

O `banco.sql` deverá criar índices principalmente para FKs e campos de busca frequente.

```sql
CREATE INDEX idx_endereco_usuario_id
    ON endereco(usuario_id);

CREATE INDEX idx_endereco_localizacao_gist
    ON endereco USING GIST(localizacao);

CREATE INDEX idx_publicacao_usuario_id
    ON publicacao(usuario_id);

CREATE INDEX idx_publicacao_status
    ON publicacao(status);

CREATE INDEX idx_item_categoria_id
    ON item(categoria_id);

CREATE INDEX idx_item_publicacao_publicacao_id
    ON item_publicacao(publicacao_id);

CREATE INDEX idx_conversa_publicacao_id
    ON conversa(publicacao_id);

CREATE INDEX idx_conversa_participante_usuario_id
    ON conversa_participante(usuario_id);

CREATE INDEX idx_mensagem_conversa_enviada_em
    ON mensagem(conversa_id, enviada_em);

CREATE INDEX idx_doacao_publicacao_id
    ON doacao(publicacao_id);

CREATE INDEX idx_doacao_doador_id
    ON doacao(doador_id);

CREATE INDEX idx_doacao_donatario_id
    ON doacao(donatario_id);

CREATE INDEX idx_avaliacao_avaliado_id
    ON avaliacao(avaliado_id);

CREATE INDEX idx_denuncia_publicacao_id
    ON denuncia(publicacao_id);
```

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
CREATE INDEX idx_endereco_localizacao_gist
ON endereco
USING GIST(localizacao);
```

---

# Ordem de criação do `banco.sql`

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

---

# Estrutura do arquivo

```text
src/
└── bd/
    └── banco.sql
```

Estrutura sugerida:

```sql
BEGIN;

-- EXTENSÕES
-- ENUMS
-- FUNÇÕES
-- USUÁRIOS E CONTAS
-- ENDEREÇOS
-- CATEGORIAS E ITENS
-- PUBLICAÇÕES
-- CONVERSAS E MENSAGENS
-- DOAÇÕES
-- AVALIAÇÕES E DENÚNCIAS
-- ÍNDICES
-- TRIGGERS

COMMIT;
```

---

# Pontos pendentes

Antes da versão definitiva do `banco.sql`, a equipe deverá confirmar:

- escala da avaliação;
- se `categoria.nome` será único;
- se `(categoria_id, nome)` será único em `item`;
- se haverá apenas uma avaliação por usuário em cada doação;
- se exclusividade CPF/CNPJ será reforçada também no banco;
- se exclusividade necessidade/oferta/campanha será reforçada também no banco.

---

# Checklist final

- [ ] `src/bd/banco.sql` criado;
- [ ] PostGIS habilitado;
- [ ] ENUMs criados;
- [ ] 19 tabelas criadas;
- [ ] PKs e FKs declaradas;
- [ ] `UNIQUE` e `CHECK` aplicados;
- [ ] campos obrigatórios com `NOT NULL`;
- [ ] índices principais criados;
- [ ] índice `GIST` criado;
- [ ] integração com `auth.users` validada;
- [ ] nenhuma senha armazenada na tabela `usuario`;
- [ ] script executado em banco limpo sem erros;
- [ ] regras pendentes definidas pela equipe.

---

## Resultado esperado

O Modelo Físico deve transformar o DER e o Esquema Relacional em uma estrutura PostgreSQL pronta para ser utilizada pelo backend em Go, preservando integridade, segurança e suporte às funcionalidades de autenticação, publicações, doações, comunicação, avaliações, denúncias e geolocalização.

A implementação final deverá ser entregue em:

```text
src/bd/banco.sql
```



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

Conceituar qualidade de fato é uma tarefa complexa, mas ela pode ser vista como um método gerencial que através de procedimentos disseminados por toda a organização, busca garantir um produto final que satisfaça às expectativas dos stakeholders.

No contexto de desenvolvimento de software, qualidade pode ser entendida como um conjunto de características a serem satisfeitas, de modo que o produto de software atenda às necessidades de seus usuários. Entretanto, tal nível de satisfação nem sempre é alcançado de forma espontânea, devendo ser continuamente construído. Assim, a qualidade do produto depende fortemente do seu respectivo processo de desenvolvimento.

A norma internacional ISO/IEC 25010, que é uma atualização da ISO/IEC 9126, define oito características e 30 subcaracterísticas de qualidade para produtos de software.
Com base nessas características e nas respectivas sub-características, identifique as sub-características que sua equipe utilizará como base para nortear o desenvolvimento do projeto de software considerando-se alguns aspectos simples de qualidade. Justifique as subcaracterísticas escolhidas pelo time e elenque as métricas que permitirão a equipe avaliar os objetos de interesse.

> **Links Úteis**:
>
> - [ISO/IEC 25010:2011 - Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models](https://www.iso.org/standard/35733.html/)
> - [Análise sobre a ISO 9126 – NBR 13596](https://www.tiespecialistas.com.br/analise-sobre-iso-9126-nbr-13596/)
> - [Qualidade de Software - Engenharia de Software 29](https://www.devmedia.com.br/qualidade-de-software-engenharia-de-software-29/18209/)
