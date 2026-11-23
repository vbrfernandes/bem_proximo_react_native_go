# Template Padrão da Aplicação

<span style="color:red">Pré-requisitos: <a href="2-Especificação do Projeto.md"> Especificação do Projeto</a></span>, <a href="3-Projeto de Interface.md"> Projeto de Interface</a>, <a href="4-Metodologia.md"> Metodologia</a>

Layout padrão da aplicação que será utilizado em todas as páginas com a definição de identidade visual, aspectos de responsividade e iconografia.

## Objetivo do padrão visual

O Bem Próximo é uma aplicação móvel voltada à conexão entre pessoas físicas, empresas, ONGs, instituições religiosas e pessoas que necessitam de doações. Por atender públicos com diferentes níveis de familiaridade com tecnologia, a interface deve priorizar clareza, baixo esforço de uso, leitura fácil e caminhos objetivos para publicar, encontrar, acompanhar e concluir doações.

As telas devem manter uma estrutura previsível, com ações principais sempre visíveis, linguagem simples e elementos visuais consistentes entre os fluxos de cadastro, autenticação, publicação, busca, detalhes, contato e acompanhamento.

## Diretrizes de responsividade

A aplicação será desenvolvida para dispositivos móveis, considerando diferentes tamanhos de tela em Android e iOS. O layout deve se adaptar sem prejudicar leitura, toque ou navegação.

- Utilizar organização vertical como padrão, favorecendo rolagem natural em telas pequenas.
- Manter margens laterais suficientes para evitar que textos e botões fiquem colados às bordas.
- Priorizar componentes flexíveis, capazes de se ajustar a diferentes larguras de tela.
- Evitar informações importantes apenas em colunas lado a lado, pois esse formato pode prejudicar a leitura em telas menores.
- Garantir que botões, campos e itens de lista tenham área de toque confortável.
- Preservar a hierarquia visual mesmo quando o conteúdo ocupar mais de uma linha.
- Evitar largura fixa em cards, listas, formulários e modais, permitindo adaptação ao espaço disponível.
- Garantir que barras de navegação, filtros e botões fixos não cubram conteúdos importantes.
- Considerar telas com teclado virtual aberto, principalmente em login, cadastro, busca e publicação.
- Testar telas principais em larguras reduzidas antes da validação final.

Essas diretrizes atendem principalmente ao **RNF-01 - Responsividade** e ao **RNF-06 - Compatibilidade**.

## Diretrizes de usabilidade

A interface deve permitir que o usuário realize as principais operações sem treinamento prévio. Cada tela deve apresentar uma finalidade clara e reduzir dúvidas sobre o próximo passo.

- Usar títulos objetivos, indicando exatamente o que o usuário pode fazer na tela.
- Apresentar uma ação principal por tela sempre que possível.
- Nomear botões com verbos claros, como `Cadastrar`, `Publicar`, `Entrar`, `Filtrar`, `Enviar mensagem`, `Confirmar doação` e `Cancelar publicação`.
- Evitar textos técnicos, siglas internas ou mensagens genéricas.
- Exibir mensagens de erro próximas ao campo ou ação relacionada.
- Informar quando uma operação foi concluída com sucesso.
- Informar estados de carregamento, tela vazia e falha de conexão com mensagens compreensíveis.
- Usar filtros e busca com rótulos compreensíveis, como categoria, distância, prioridade e situação.
- Permitir limpar filtros aplicados e voltar para a lista completa de oportunidades.
- Não exigir que o usuário memorize informações entre telas.
- Manter caminhos de retorno visíveis em fluxos com várias etapas, como cadastro, publicação e detalhes da doação.
- Destacar informações essenciais em cards de oportunidade, como item, quantidade, local aproximado, prioridade e status.

Essas diretrizes atendem principalmente ao **RNF-02 - Usabilidade** e ao **RNF-05 - Tratamento de erros**.

## Diretrizes de consistência visual

Todas as telas devem parecer parte de uma mesma aplicação. A repetição de padrões visuais reduz o esforço de aprendizado e facilita a navegação.

- Manter cabeçalho, navegação, cards, formulários e botões com estilos padronizados.
- Usar a mesma nomenclatura para ações equivalentes em telas diferentes.
- Aplicar cores de status de forma consistente: sucesso, alerta, erro, informação e item concluído.
- Preservar o mesmo posicionamento para ações recorrentes, como voltar, salvar, editar e cancelar.
- Utilizar cards para representar necessidades, ofertas, campanhas e instituições.
- Separar visualmente conteúdos diferentes por espaçamento, divisores leves ou agrupamentos.
- Evitar variações desnecessárias de fonte, tamanho, cor e formato entre telas semelhantes.
- Padronizar termos do domínio, evitando alternar nomes como oportunidade, necessidade, oferta ou doação para o mesmo conceito dentro do mesmo fluxo.
- Reutilizar os mesmos padrões de lista, detalhe, formulário e confirmação em fluxos equivalentes.

Essas diretrizes atendem principalmente ao **RNF-03 - Consistência da interface**.

## Diretrizes de acessibilidade

A interface deve seguir princípios básicos de acessibilidade para que o aplicativo possa ser utilizado por pessoas com diferentes necessidades visuais, motoras e cognitivas.

- Utilizar contraste suficiente entre texto e fundo.
- Não transmitir informação apenas por cor; sempre associar texto, ícone ou rótulo.
- Identificar todos os campos de formulário com rótulos visíveis.
- Usar textos de apoio quando o campo puder gerar dúvida, como CPF/CNPJ, telefone, quantidade ou localização.
- Garantir que botões tenham nomes compreensíveis.
- Escrever mensagens e rótulos em linguagem simples, direta e sem dependência de conhecimento técnico.
- Evitar blocos longos de texto em telas operacionais.
- Permitir leitura rápida por títulos, subtítulos, listas e agrupamentos.
- Manter ícones acompanhados de texto quando a ação não for universalmente reconhecida.
- Evitar elementos pequenos demais para toque em dispositivos móveis.
- Garantir ordem lógica de leitura em cabeçalhos, listas, formulários, mensagens e botões.
- Preservar o entendimento das telas quando o usuário aumentar o tamanho da fonte no dispositivo.

Essas diretrizes atendem principalmente ao **RNF-04 - Acessibilidade**.

## Regras de contraste e cores

As cores devem reforçar a identidade do Bem Próximo sem comprometer leitura ou acessibilidade. A paleta final poderá ser ajustada no protótipo, mas deve seguir as regras abaixo.

| Uso | Diretriz |
|-----|----------|
| Cor principal | Usada em botões primários, links importantes e elementos de destaque. |
| Cor secundária | Usada em elementos de apoio, filtros, indicadores e destaques leves. |
| Fundo | Preferir fundos claros e neutros nas telas de leitura e cadastro. |
| Texto principal | Utilizar cor escura sobre fundo claro para boa legibilidade. |
| Sucesso | Usar para doações concluídas, confirmações e operações realizadas. |
| Alerta | Usar para pendências, prazos próximos ou informações que exigem atenção. |
| Erro | Usar para campos inválidos, falhas de envio ou ações não permitidas. |
| Informação | Usar para orientações neutras, permissões, contexto de localização e dicas de preenchimento. |

Regras obrigatórias:

- Textos principais devem ter contraste adequado em relação ao fundo.
- Botões primários devem se destacar dos botões secundários.
- Mensagens de erro não devem depender apenas da cor vermelha; devem incluir texto explicativo.
- Estados de status devem apresentar rótulo textual, como `Aberta`, `Em negociação`, `Concluída` ou `Cancelada`.
- Textos sobre fundos coloridos, imagens, mapas ou cards destacados devem permanecer legíveis.
- Links, filtros ativos e botões secundários devem ser distinguíveis também por forma, rótulo ou ícone.

## Campos de formulário

Os formulários serão usados em cadastro, login, publicação de necessidades, registro de itens, campanhas e edição de perfil. Por isso, devem ser claros e consistentes.

- Todo campo deve possuir rótulo visível.
- Campos obrigatórios devem ser identificados.
- Máscaras devem ser utilizadas quando ajudarem o preenchimento, como CPF, CNPJ, telefone, data e CEP.
- Mensagens de validação devem explicar o problema e orientar a correção.
- Agrupar campos relacionados, como dados pessoais, contato, endereço e detalhes da publicação.
- Evitar formulários longos em uma única tela quando houver muitos dados; nesses casos, dividir por etapas.
- Manter botões de envio ao final do formulário e, quando necessário, repetir a ação principal de forma fixa em telas longas.
- Preservar dados já preenchidos quando houver erro de validação ou retorno para uma etapa anterior.
- Explicar por que dados sensíveis ou permissões são solicitados, especialmente localização e contato.

## Botões e ações

As ações devem ser fáceis de entender e diferenciadas por importância.

| Tipo de ação | Uso recomendado | Exemplos |
|--------------|-----------------|----------|
| Primária | Ação principal da tela | `Publicar necessidade`, `Entrar`, `Confirmar doação` |
| Secundária | Ação complementar | `Salvar rascunho`, `Ver detalhes`, `Editar` |
| Destrutiva | Ação de risco ou remoção | `Cancelar publicação`, `Excluir conta` |
| Navegação | Mudança de tela ou retorno | `Voltar`, `Ver mapa`, `Abrir filtros` |

Regras obrigatórias:

- Ações destrutivas devem exigir confirmação.
- Botões desabilitados devem indicar visualmente que não podem ser acionados.
- O texto do botão deve descrever a ação, evitando rótulos vagos como `OK` quando houver risco de ambiguidade.
- Telas com muitas ações devem destacar apenas a ação principal.
- A confirmação de ações relevantes deve indicar o resultado esperado, como cancelar uma publicação ou concluir uma doação.
- Ações que dependem de permissão, conexão ou dados obrigatórios devem orientar o usuário sobre o que falta.

## Iconografia

Os ícones devem ajudar o reconhecimento rápido das funções, mas não substituir textos essenciais.

- Usar ícones simples e consistentes entre as telas.
- Associar ícones a texto quando representarem ações importantes.
- Usar os mesmos ícones para ações recorrentes, como busca, filtros, localização, mensagens, perfil, editar e excluir.
- Evitar ícones decorativos sem função clara.
- Garantir que ícones de status tenham rótulo textual correspondente.

## Componentes padrão

| Componente | Uso no Bem Próximo | Diretrizes |
|------------|--------------------|------------|
| Cabeçalho | Título da tela e ação de retorno | Deve indicar onde o usuário está. |
| Barra de navegação | Acesso às áreas principais | Deve manter itens fixos e previsíveis. |
| Card de oportunidade | Solicitações, ofertas, campanhas e instituições | Deve exibir resumo, status e acesso aos detalhes. |
| Campo de busca | Localizar oportunidades | Deve aceitar palavra-chave e combinar com filtros. |
| Filtros | Categoria, prioridade, localização e status | Devem ser fáceis de limpar e alterar. |
| Mapa | Consulta por proximidade | Deve respeitar permissão de localização. |
| Formulário | Cadastro e publicações | Deve ter rótulos, validações e campos agrupados. |
| Feedback visual | Sucesso, erro, alerta e carregamento | Deve informar o estado da operação. |
| Estado vazio | Listas sem resultados, buscas sem retorno e histórico sem registros | Deve explicar a situação e oferecer próximo passo. |
| Permissão de localização | Uso de mapa, distância e oportunidades próximas | Deve solicitar permissão apenas quando necessária e explicar sua finalidade. |

## Relação com os requisitos não funcionais

| RNF | Requisito | Diretriz relacionada |
|-----|-----------|---------------------|
| RNF-01 | Responsividade | Interface responsiva, adaptando-se adequadamente a diferentes tamanhos de tela. |
| RNF-02 | Usabilidade | Operações principais simples e compreensíveis, sem exigir treinamento prévio. |
| RNF-03 | Consistência da interface | Consistência visual e de navegação entre as diferentes telas da aplicação. |
| RNF-04 | Acessibilidade | Contraste adequado, campos identificados e botões compreensíveis. |
| RNF-05 | Tratamento de erros | Mensagens de erro claras quando uma operação não puder ser concluída. |
| RNF-06 | Compatibilidade | Compatibilidade com Android e iOS nas versões suportadas pelo projeto. |
| RNF-10 | Privacidade e localização | Tratamento de dados pessoais e de localização com respeito à privacidade e permissão antes de acessar a localização do usuário. |

## Critérios de revisão das telas

Antes de considerar uma tela pronta, a equipe deve verificar:

- A tela funciona bem em tamanhos diferentes de dispositivo móvel.
- A tela continua utilizável com teclado virtual aberto, rolagem e textos maiores.
- O usuário consegue identificar a ação principal sem explicação externa.
- Campos possuem rótulo e mensagens de erro compreensíveis.
- Estados de carregamento, erro, vazio e sucesso foram previstos.
- Botões usam verbos claros e diferenciam ações principais, secundárias e destrutivas.
- Textos e componentes seguem o mesmo padrão usado nas demais telas.
- Informações importantes não dependem apenas de cor.
- Status e feedbacks são visíveis e compreensíveis.
- Permissões e dados sensíveis são solicitados com contexto suficiente para o usuário entender a finalidade.
- A tela atende aos RNFs de responsividade, usabilidade, consistência e acessibilidade.

## Referência visual dos protótipos

O padrão visual do Bem Próximo tem como referência os protótipos desenvolvidos pela integrante Anna, organizados em seis grupos funcionais, além dos wireframes de baixa fidelidade.

Os protótipos de alta fidelidade estabelecem a identidade visual principal da aplicação e orientam a construção das interfaces em React Native.

| Grupo | Telas contempladas | Elementos de referência |
|---|---|---|
| A — Acesso e cadastro | Boas-vindas, login, recuperação de senha com código e nova senha, tipos de conta, cadastro, confirmação de e-mail e permissões | Formulários, identidade visual, validações, botões e mensagens |
| B — Descobrir | Início, exploração, filtros, mapa, detalhes de publicações, instituições e estados alternativos | Navegação, busca, cards, categorias, filtros, localização e listagens |
| C — Publicar | Nova publicação, pedido, oferta, campanha e confirmação | Campos, seleção de opções, imagens, publicação e feedback |
| D — Gerenciar publicações | Listagem, detalhes, edição e cancelamento de publicações | Status, edição, indicadores, ações destrutivas e confirmações |
| E — Contato e doação | Mensagens, chat, acompanhamento, confirmação, avaliação, histórico e denúncias | Comunicação, progresso, avaliações e estados de doação |
| F — Conta e perfil | Perfil, edição, alteração de senha, alteração de e-mail, privacidade e exclusão de conta | Dados pessoais, configurações, indicadores e segurança |

No fluxo F, as telas 52 a 54 de alteração de e-mail (#146), apresentadas no [Projeto de Interface](./04-Projeto%20de%20Interface.md), reaproveitam dois padrões existentes: a tela de informar o novo e-mail segue a de **Alterar senha** (botão de voltar, título, campo com ícone, botão principal e Cancelar), e a confirmação segue a **Confirmação de e-mail** do fluxo A (campo de código grande, reenvio com contagem regressiva e mensagens em cartão), com um campo de código para o e-mail atual e outro para o novo. Código confirmado fica marcado com ícone de check, e não só pela cor.

Os wireframes de baixa fidelidade apresentam os padrões estruturais utilizados na concepção das telas. Para decisões de identidade visual, cores, aparência dos componentes e organização final, os protótipos de alta fidelidade serão a referência prioritária.

As definições complementares deste documento estabelecem medidas e regras para transformar esses protótipos em uma interface consistente.

## Paleta de cores oficial proposta

A identidade visual do Bem Próximo utiliza principalmente azul-marinho, laranja, branco e tonalidades neutras de bege.

O azul-marinho representa confiança, segurança e estabilidade. O laranja identifica as ações principais e reforça a ideia de participação e solidariedade. Os fundos claros proporcionam leveza e facilitam a leitura.

### Cores principais

| Elemento | Cor hexadecimal | Aplicação |
|---|---|---|
| Laranja principal | `#FEAA01` | Botões primários, ações de destaque, seleção e indicadores |
| Azul-marinho principal | `#05182C` | Títulos, textos principais e identidade visual |
| Azul-marinho de navegação | `#012B3A` | Barra inferior de navegação e superfícies escuras |
| Fundo principal | `#FAF9F3` | Fundo das telas e formulários |
| Fundo neutro alternativo | `#F3F1EA` | Áreas de apoio e separação entre superfícies |
| Branco | `#FFFFFF` | Cards, campos e superfícies de conteúdo |
| Bege neutro | `#E8E3D3` | Áreas de imagens, placeholders e elementos de apoio |
| Azul secundário | `#2F5C70` | Bordas de botões secundários e ícones |
| Cinza textual | `#536779` | Subtítulos, descrições e informações auxiliares |
| Vermelho destrutivo | `#A8221A` | Exclusão, cancelamentos e denúncias |

Os códigos acima foram identificados ou aproximados a partir das imagens dos protótipos. Sua adoção como valores oficiais deverá ser validada pela equipe e registrada na implementação.

### Cores semânticas

Além da identidade principal, deverão ser definidas cores semânticas para representar estados da aplicação.

| Estado | Cor de referência | Aplicação |
|---|---|---|
| Sucesso | `#23643C` | Confirmações, perfil verificado, doação concluída |
| Alerta | `#995700` | Pendências, urgência, prazos e informações importantes |
| Erro | `#A8221A` | Validações inválidas, falhas e ações destrutivas |
| Informação | `#2F5C70` | Orientações, dicas e avisos informativos |

As cores de sucesso e alerta representam propostas complementares, não uma extração definitiva dos protótipos.

As cores semânticas devem ser acompanhadas de texto ou ícone que identifique o estado.

### Aplicação das cores

- Os botões primários devem utilizar fundo laranja e texto azul-marinho escuro.
- Botões secundários devem utilizar fundo branco ou claro, texto azul e borda azul.
- Botões destrutivos devem utilizar vermelho e texto branco, ou fundo claro com borda e texto vermelhos.
- A navegação inferior deve utilizar fundo azul-marinho e destacar a aba ativa em laranja.
- Cards devem utilizar superfícies brancas ou claras, com bordas discretas.
- Informações secundárias devem utilizar cinza textual, preservando o contraste.
- Status devem utilizar cores específicas, acompanhadas de rótulos.

O texto branco não deve ser aplicado diretamente sobre o laranja principal, pois o contraste é insuficiente para textos comuns. Para essa combinação, deve ser utilizado texto escuro.

## Tipografia padrão

A tipografia deve ser simples, moderna e legível, mantendo proximidade com a aparência dos protótipos.

Propõe-se a utilização da família **Inter**, em diferentes pesos, como fonte oficial da aplicação.

Essa escolha deverá ser confirmada com os arquivos originais dos protótipos, pois não é possível identificar com precisão a família tipográfica apenas pelas imagens.

A tipografia deverá utilizar uma escala consistente:

| Elemento | Tamanho de referência | Peso |
|---|---|---|
| Título principal da tela | 24 | Bold — 700 |
| Título de seção | 20 | Bold — 700 |
| Título de card | 16 | SemiBold — 600 |
| Texto principal | 14–16 | Regular — 400 |
| Rótulo de campo | 14 | SemiBold — 600 |
| Texto de botão | 14–16 | SemiBold — 600 |
| Texto secundário | 14 | Regular — 400 |
| Texto auxiliar | 12–14 | Regular — 400 |
| Indicadores e status | 12–14 | SemiBold — 600 |

Os valores serão utilizados como referências de `fontSize` no React Native, respeitando a escala de fontes configurada pelo usuário no dispositivo.

### Regras tipográficas

- Utilizar uma única família tipográfica predominante.
- Empregar pesos diferentes para criar hierarquia visual.
- Evitar fontes decorativas em textos funcionais.
- Manter alinhamento à esquerda em formulários, listas e descrições.
- Centralizar títulos apenas quando o padrão da tela justificar.
- Permitir que títulos e descrições ocupem mais de uma linha.
- Utilizar alturas de linha proporcionais ao tamanho do texto.
- Evitar textos auxiliares excessivamente pequenos.
- Preservar a leitura com ampliação da fonte nas configurações de acessibilidade.

## Sistema de espaçamentos

A aplicação utilizará uma escala de espaçamento baseada em múltiplos de 4, permitindo organizar os componentes com medidas previsíveis.

| Token | Valor | Utilização |
|---|---|---|
| Muito pequeno | 4 dp | Separação entre ícones e textos próximos |
| Pequeno | 8 dp | Espaçamento interno de elementos compactos |
| Médio pequeno | 12 dp | Separação entre campos e itens relacionados |
| Médio | 16 dp | Margens das telas e preenchimento de cards |
| Grande | 24 dp | Separação entre seções |
| Muito grande | 32 dp | Separação de blocos principais |
| Extra grande | 40–48 dp | Espaçamento entre áreas independentes, quando necessário |

### Aplicação dos espaçamentos

- As telas devem possuir margem horizontal padrão de 16 dp.
- Cards devem utilizar preenchimento interno de aproximadamente 12 a 16 dp.
- Campos consecutivos devem manter espaçamento regular.
- Títulos devem ficar visualmente associados ao conteúdo correspondente.
- Botões agrupados devem preservar distância suficiente para evitar acionamentos acidentais.
- Elementos fixados na parte inferior devem respeitar a área segura do dispositivo.
- O espaçamento poderá ser ajustado em dispositivos menores sem alterar a hierarquia do conteúdo.

## Bordas, arredondamentos e superfícies

Os protótipos utilizam cartões, campos e botões predominantemente arredondados.

Para manter essa característica, ficam propostas as seguintes referências:

| Elemento | Arredondamento |
|---|---|
| Campos de formulário | 10–12 dp |
| Botões principais e secundários | 10–12 dp |
| Cards | 12 dp |
| Modais | 16 dp |
| Tags e filtros compactos | Formato cápsula |
| Avatar circular | 50% do tamanho do componente |
| Botão circular de ícone | Formato circular |

### Bordas e elevação

- Campos e cards devem possuir bordas discretas de aproximadamente 1 dp.
- A cor bege neutra poderá ser utilizada para divisores e bordas.
- Elementos selecionados podem receber bordas em laranja.
- Sombras devem ser suaves e utilizadas somente quando contribuírem para distinguir camadas.
- Modais devem aparecer sobre uma sobreposição escurecida, mantendo o conteúdo de fundo reconhecível.
- Não utilizar sombras fortes ou efeitos decorativos que alterem o estilo estabelecido nos protótipos.

## Especificação dos componentes visuais

Os componentes abaixo constituem o conjunto básico de elementos reutilizáveis do Bem Próximo.

### 1. Botões

**Botão primário**

- Fundo laranja.
- Texto azul-marinho escuro.
- Largura ajustada ao contêiner, geralmente ocupando a área disponível nos formulários.
- Altura visual recomendada de 48 a 52 dp.
- Bordas arredondadas.
- Utilizado para publicar, entrar, continuar, confirmar, salvar e concluir.

**Botão secundário**

- Fundo branco ou claro.
- Borda azul.
- Texto azul.
- Dimensões compatíveis com o botão primário.
- Utilizado para cancelar uma edição, voltar ou executar ações complementares.

**Botão destrutivo**

- Cor vermelha.
- Texto branco quando preenchido.
- Pode possuir versão com borda vermelha e fundo branco.
- Utilizado em cancelamentos definitivos, denúncias e exclusão de conta.
- Deve exigir confirmação quando a ação for irreversível ou tiver consequências relevantes.

**Botão de ícone**

- Utilizado para voltar, editar, pesquisar, fechar, remover ou acessar funcionalidades rápidas.
- Deve oferecer área mínima de toque confortável, mesmo quando o ícone visual for menor.

### 2. Campos de entrada

Os campos de formulário devem seguir o padrão visual apresentado nas telas de cadastro, publicação e edição de perfil.

Características:

- Fundo branco ou neutro claro.
- Borda discreta.
- Cantos arredondados.
- Rótulo visível.
- Ícone auxiliar quando necessário.
- Altura recomendada de pelo menos 48 dp para campos de uma linha.
- Texto de orientação quando necessário.
- Mensagem de validação abaixo do campo correspondente.

Estados previstos:

| Estado | Comportamento |
|---|---|
| Padrão | Campo disponível para preenchimento |
| Focado | Borda ou destaque que identifique o campo ativo |
| Preenchido | Exibição do valor informado |
| Inválido | Borda vermelha e mensagem de correção |
| Desabilitado | Aparência diferenciada e interação bloqueada |
| Somente leitura | Valor visível, sem possibilidade de edição |

Campos de senha devem possuir opção de mostrar ou ocultar o conteúdo.

Campos de seleção devem indicar o valor atualmente escolhido.

### 3. Cards

Os cards serão utilizados para representar pedidos, ofertas, campanhas, instituições, participantes e mensagens.

Um card de publicação poderá conter:

- Imagem ou representação visual da categoria.
- Título.
- Categoria.
- Status.
- Localização aproximada.
- Distância, quando disponível.
- Quantidade, prioridade ou prazo, quando aplicável.
- Indicação visual de acesso aos detalhes.

Os cards deverão manter espaçamento, tipografia, arredondamento e organização semelhantes, adaptando os dados exibidos ao tipo de publicação.

### 4. Categorias e filtros

As categorias serão apresentadas por ícones acompanhados de nomes.

Categorias identificadas nos protótipos:

- Alimentos.
- Roupas.
- Higiene.
- Educação.
- Brinquedos.
- Outros.

Filtros poderão ser representados por opções compactas com bordas arredondadas.

A opção selecionada deve possuir destaque visual, preferencialmente utilizando a cor laranja ou um fundo diferenciado.

### 5. Indicadores de status

Os status precisam manter nomenclatura consistente conforme o tipo de publicação.

| Tipo | Status previstos |
|---|---|
| Pedido | Aberto, Em andamento, Atendido, Cancelado |
| Oferta | Disponível, Em andamento, Concluída, Cancelada |
| Campanha | Aberta, Encerrada, Cancelada |
| Doação | Em andamento, Concluída, Não realizada |

As nomenclaturas observadas nos protótipos deverão ser consolidadas com as regras de negócio antes da implementação definitiva.

A situação da publicação deverá ser representada por texto acompanhado de um indicador visual.

### 6. Modais e confirmações

Os diálogos devem utilizar cartões centralizados, com fundo claro e cantos arredondados.

Devem conter:

- Título objetivo.
- Mensagem explicativa.
- Ícone de contexto, quando necessário.
- Ação principal.
- Opção de cancelar ou retornar, quando aplicável.

A confirmação de cancelamento de publicação apresentada no grupo D será utilizada como referência para ações destrutivas.

### 7. Seletores e controles

A aplicação utilizará seletores adequados à finalidade de cada campo:

- Seleção única para tipo de publicação, urgência e situação.
- Seleção múltipla quando forem permitidas várias opções.
- Chaves de ativação para configurações de privacidade e localização.
- Campos de seleção para cidade, bairro e categoria.
- Controles segmentados para alternar situações ou visualizações.
- Seleção por estrelas para avaliações.

Todos os controles deverão representar visualmente seus estados selecionado, não selecionado, desabilitado e, quando aplicável, inválido.

### 8. Carregamento e feedback

As telas deverão prever componentes de feedback para:

- Carregamento inicial.
- Envio de formulário.
- Atualização de informações.
- Operação concluída.
- Falha de comunicação.
- Falha de validação.
- Ausência de conteúdo.

A tela de publicação enviada será utilizada como referência para confirmações de sucesso.

As telas de busca sem resultados e ausência de conexão servirão como referência para estados alternativos.

## Padrão de navegação

A aplicação utilizará uma barra inferior com cinco áreas principais:

| Aba | Função |
|---|---|
| Início | Apresentar campanhas, pedidos e ofertas em destaque |
| Explorar | Pesquisar e filtrar publicações e instituições |
| Mapa | Localizar oportunidades próximas |
| Mensagens | Consultar conversas e acompanhar contatos |
| Perfil | Acessar informações pessoais, publicações e configurações |

A barra inferior utilizará fundo azul-marinho, ícones e rótulos claros, com destaque laranja para a aba selecionada.

A publicação de pedidos, ofertas e campanhas será acessada pelas ações contextuais de nova publicação, conforme os protótipos de alta fidelidade.

Telas de detalhe, cadastro, edição e confirmação poderão ocultar a barra inferior quando necessário, preservando uma ação de retorno compreensível.

A navegação deverá respeitar a área segura dos dispositivos Android e iOS.

## Padrão de iconografia

A iconografia seguirá o estilo apresentado nos protótipos: ícones simples, predominantemente lineares, com traços uniformes e poucos detalhes.

Para a implementação, propõe-se utilizar uma biblioteca compatível com React Native, como `lucide-react-native`, desde que os ícones selecionados mantenham correspondência com os protótipos.

| Função | Representação visual |
|---|---|
| Início | Casa |
| Explorar | Lupa |
| Mapa | Mapa |
| Mensagens | Balão de conversa |
| Perfil | Pessoa |
| Voltar | Seta para a esquerda |
| Localização | Marcador de localização |
| Editar | Lápis |
| Excluir | Lixeira |
| Favoritar ou apoiar | Coração |
| Sucesso | Marca de confirmação |
| Alerta | Triângulo de atenção |
| Calendário | Calendário |
| Telefone | Aparelho telefônico |
| E-mail | Envelope |
| Filtros | Ajustes ou controles |
| Categoria | Ícone relacionado ao item |

### Dimensões propostas

- Ícones de navegação: aproximadamente 22 a 24 dp.
- Ícones em campos: aproximadamente 18 a 20 dp.
- Ícones informativos: aproximadamente 20 a 24 dp.
- Ícones de destaque em estados de confirmação: aproximadamente 40 a 56 dp.

Os tamanhos devem ser ajustados conforme a função e a hierarquia da interface.

## Responsividade aplicada ao React Native

A implementação deverá utilizar medidas flexíveis e considerar larguras de tela em unidades independentes de densidade (dp).

Como referência para testes de layout, ficam estabelecidas as seguintes faixas:

| Largura disponível | Comportamento esperado |
|---|---|
| 320–359 dp | Layout compacto, com textos flexíveis, rolagem e agrupamentos adaptáveis |
| 360–479 dp | Layout móvel padrão, seguindo a composição principal dos protótipos |
| 480 dp ou mais | Melhor aproveitamento do espaço, preservando margens e limites de largura para leitura |

Essas faixas são referências para validação visual, e não substituem o uso de layouts flexíveis.

### Comportamento dos componentes

- Os formulários devem utilizar a largura disponível, respeitando as margens laterais.
- Botões principais devem acompanhar a largura do formulário.
- Cards de listagem devem ocupar a largura disponível.
- Campos posicionados lado a lado devem ser reorganizados quando não houver espaço suficiente.
- O conteúdo deverá continuar acessível quando o teclado virtual estiver aberto.
- A navegação inferior deverá considerar os limites seguros da tela.
- Modais devem possuir dimensões proporcionais à tela.
- Imagens devem preservar proporção ou utilizar recorte controlado, sem deformação.
- Elementos de toque devem possuir áreas interativas de pelo menos 44 × 44 dp no iOS e 48 × 48 dp no Android, sempre que aplicável.

A orientação vertical será o padrão inicial da aplicação. O suporte a outras orientações deverá ser validado conforme os requisitos do projeto.

## Padrões específicos dos fluxos

### Fluxo A — Acesso e cadastro

As telas devem seguir uma estrutura visual limpa, com logotipo centralizado, formulário organizado verticalmente, botões principais destacados e mensagens de apoio próximas aos campos.

As versões com erros de login e cadastro deverão orientar os estados de validação.

### Fluxo B — Descobrir, explorar e mapa

As telas devem priorizar a busca, os filtros e a visualização rápida das oportunidades.

As publicações serão representadas por cards e marcadores no mapa.

Os estados sem resultados, sem conexão e com localização desativada deverão seguir os exemplos dos protótipos.

### Fluxo C — Publicação

As telas de publicação deverão reutilizar campos, seletores, botões e áreas de imagem.

Os três tipos de publicação — pedido, oferta e campanha — devem compartilhar os mesmos componentes básicos, diferenciando apenas as informações necessárias.

A tela de confirmação deve apresentar feedback claro após a publicação.

### Fluxo D — Gerenciamento de publicações

As telas devem utilizar cards, indicadores de situação e ações padronizadas de edição e cancelamento.

Formulários de edição devem reutilizar os componentes da publicação.

O cancelamento deverá utilizar diálogo de confirmação.

### Fluxo E — Contato e doação

A interface de mensagens deve diferenciar visualmente mensagens enviadas e recebidas.

O acompanhamento deverá utilizar indicadores por etapa.

As avaliações devem apresentar estrelas, opções de avaliação e campo opcional de comentário.

As denúncias devem utilizar formulário objetivo, com motivo identificado e confirmação do envio.

### Fluxo F — Conta e perfil

As telas devem utilizar cards para agrupar dados pessoais, indicadores e ações rápidas.

A edição de perfil deve reutilizar os campos do cadastro, respeitando quais informações são editáveis.

A exclusão de conta deve utilizar elementos visuais de alerta e exigir confirmação explícita.

## Organização dos elementos reutilizáveis

Na implementação com React Native e TypeScript, os estilos deverão ser centralizados e compartilhados entre as telas, evitando a repetição de valores de cores, fontes, margens e dimensões.

Recomenda-se organizar o padrão visual em três grupos:

| Grupo | Responsabilidade |
|---|---|
| Tokens visuais | Cores, tipografia, espaçamentos, bordas e dimensões |
| Componentes básicos | Botões, campos, cards, indicadores, ícones, seletores e modais |
| Componentes de composição | Cabeçalhos, barra de navegação, cards de publicação, filtros e formulários |

A estrutura definitiva deverá respeitar a arquitetura existente no repositório, priorizando o reaproveitamento dos componentes já implementados.

As definições descritas neste documento deverão servir como referência única para novas telas e ajustes visuais, evitando diferenças de estilo entre implementações realizadas por integrantes distintos da equipe.

## Validação objetiva do template

Para validar a aplicação do padrão visual, deverão ser observados os seguintes pontos:

| Item | Critério verificável |
|---|---|
| Paleta | Cores principais e semânticas padronizadas e reutilizadas |
| Tipografia | Família, tamanhos e pesos definidos de forma consistente |
| Espaçamento | Uso de uma escala compartilhada entre componentes |
| Botões | Estados primário, secundário, destrutivo e desabilitado definidos |
| Campos | Estados padrão, foco, erro e somente leitura previstos |
| Cards | Estrutura visual consistente entre pedidos, ofertas e campanhas |
| Iconografia | Ícones equivalentes para ações equivalentes |
| Navegação | Cinco abas principais consistentes nas telas aplicáveis |
| Responsividade | Layout validado em diferentes larguras de dispositivos |
| Acessibilidade | Contraste, leitura ampliada, rótulos e áreas de toque verificados |
| Feedback | Estados de sucesso, erro, carregamento e conteúdo vazio previstos |
| Reutilização | Componentes e estilos compartilhados quando houver funções equivalentes |

Como referência de contraste, os textos comuns deverão atender à relação mínima de 4,5:1, e textos grandes à relação mínima de 3:1, conforme o nível AA das WCAG. Componentes gráficos que transmitam informação deverão observar os requisitos de contraste não textual aplicáveis.

A validação final dependerá da implementação das telas e de testes em dispositivos ou emuladores Android e iOS.
