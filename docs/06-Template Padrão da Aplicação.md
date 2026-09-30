# Template Padrão da Aplicação

<span style="color:red">Pré-requisitos: <a href="02-Especificação do Projeto.md"> Especificação do Projeto</a></span>, <a href="04-Projeto de Interface.md"> Projeto de Interface</a>, <a href="03-Metodologia.md"> Metodologia</a>

Este documento define as diretrizes de interface do aplicativo **Bem Próximo**, com foco em usabilidade, responsividade, consistência visual e acessibilidade. As decisões descritas aqui orientam a criação das telas, componentes e fluxos da aplicação, garantindo aderência aos requisitos não funcionais definidos na especificação do projeto.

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
