# Projeto de Interface

Este documento apresenta a visão geral da interação do usuário pelas telas do Bem Próximo e o protótipo interativo (wireframes) das funcionalidades do sistema. As telas foram elaboradas a partir dos requisitos funcionais (RF-01 a RF-17) e dos requisitos não funcionais descritos na <a href="./02-Especificação do Projeto.md">Especificação do Projeto</a>.

O Bem Próximo conecta quem tem itens para doar a quem precisa deles. Por isso a navegação se organiza em torno de seis áreas: acesso e cadastro, descoberta de oportunidades, publicação de pedidos, ofertas e campanhas, gerenciamento do que foi publicado, contato e acompanhamento de doações, e conta e perfil. Os estados de erro e de lista vazia completam o conjunto. A barra inferior (Início, Explorar, Mapa, Mensagens e Perfil) aparece nas telas principais e no Histórico e Editar perfil (aba Perfil ativa). As demais telas internas de navegação usam o cabeçalho padrão do aplicativo, com a logo ao centro e o botão de retorno (seta) à esquerda, sem botão "Voltar" no rodapé. A tela inicial de Boas-vindas é uma exceção: não possui esse cabeçalho nem botão de retorno.

O conjunto atualizado reúne **55 telas e estados**, com identificadores de 01 a 57. Foram acrescentadas as telas 55 (Meus endereços), 56 (Novo endereço) e 57 (Iniciar doação), presentes na versão atual do aplicativo (branch `release`, padronização de cabeçalho e abas da #304). Os números 05 e 07 não são utilizados no fluxo atual: a escolha do tipo de conta está na tela 04 e o cadastro de organizações com CNPJ está unificado na tela 08. O protótipo segue o seguinte padrão visual: fonte Plus Jakarta Sans, cor de destaque âmbar, azul-petróleo para textos e botões secundários e fundo creme.

**Protótipo interativo:** <a href="https://claude.ai/artifact/2fbQgE3Ckn8Df4Az4sWfBh?sk=q_43w6BRZ5A0yy4Bt-aOZQ#page-dcb81aee8d83">➤ Clique aqui</a> para visualizar o fluxo interativo atualizado.

**Vídeo da versão anterior:** o registro abaixo foi mantido como histórico e não contempla todas as alterações dos fluxos A e F. Para consultar a versão atual, use o protótipo interativo e as imagens deste documento.


https://github.com/user-attachments/assets/d50d22c5-6819-41f0-a857-c05929d58cab



[➤ Caso não consiga visualizar, clique aqui.](img/interface/bem-proximo-wireframe-interativo.mp4)

## Diagrama de Fluxo

O diagrama mostra o caminho do usuário entre as telas. Cada quadro é uma miniatura da tela do protótipo, com a mesma numeração, e as setas seguem os links do protótipo (os quadros mostram o início de cada tela). Quadros com borda amarela são telas novas, com borda vermelha são estados de erro e as caixas tracejadas são atalhos ou origens em outra área. Os estados de erro e de lista vazia (telas 44 a 48) aparecem com borda vermelha, nos fluxos em que ocorrem. No fluxo F, os erros de e-mail inválido ou em uso e de código incorreto ou expirado são estados das próprias telas 52 e 53.

### A · Acesso e cadastro

<img src="img/interface/fluxo-A1-login.png" alt="Fluxo A1 - Entrar e recuperar senha" width="100%">
<img src="img/interface/fluxo-A2-cadastro.png" alt="Fluxo A2 - Cadastro de conta" width="100%">

### B · Descobrir

<img src="img/interface/fluxo-B1-explorar.png" alt="Fluxo B1 - Explorar" width="100%">
<img src="img/interface/fluxo-B2-detalhes.png" alt="Fluxo B2 - Detalhes" width="100%">

### C · Publicar

<img src="img/interface/fluxo-C-publicar.png" alt="Fluxo C - Publicar" width="100%">

### D · Gerenciar publicações

<img src="img/interface/fluxo-D-gerenciar.png" alt="Fluxo D - Gerenciar" width="100%">

O cancelamento também pode ser iniciado direto nos detalhes (25, 40 e 41).

### E · Contato e doação

<img src="img/interface/fluxo-E1-contato.png" alt="Fluxo E1 - Contato" width="100%">
<img src="img/interface/fluxo-E2-doacao.png" alt="Fluxo E2 - Doação" width="100%">
<img src="img/interface/fluxo-E3-reportar-avaliar.png" alt="Fluxo E3 - Reportar/Avaliar" width="100%">

### F · Conta e perfil

<img src="img/interface/fluxo-F-conta.png" alt="Fluxo F - Conta" width="100%">

**Alteração de e-mail (RF03-T10, #146).** As telas 52 (Alterar e-mail), 53 (Confirmar alteração) e 54 (Perfil com e-mail alterado) estão representadas no protótipo e nas imagens. A partir do perfil (35), a pessoa informa o novo e-mail e confirma a troca com dois códigos de 6 dígitos: um enviado ao e-mail atual e outro ao novo, válidos por 1 hora. O fluxo prevê reenvio, cancelamento, e-mail inválido ou em uso e código incorreto ou expirado. Quem perdeu o acesso ao e-mail atual é orientado a procurar o suporte para validar a identidade e recuperar a conta.

## Wireframes

Os wireframes foram feitos em duas etapas. Primeiro, 12 modelos de baixa fidelidade definiram a estrutura que se repete nas telas. Depois, o conjunto foi atualizado para 55 telas e estados derivados desses modelos, com a identidade visual do Bem Próximo. Cada tela usa a mesma numeração do diagrama de fluxo.

### Protótipo de baixa fidelidade

Os modelos estão em tons de cinza, sem imagens, cores ou logo. Cada um define um padrão reutilizado em várias telas: autenticação, escolha de opção, formulário, lista com busca, mapa, detalhe, publicação, estado ou confirmação, conversa, perfil e menu, diálogo e acompanhamento por etapas.

<img src="img/interface/painel-baixa-fidelidade.png" alt="Painel dos 12 modelos de baixa fidelidade" width="100%">

### A · Acesso e cadastro

Telas 01, 02, 03, 04, 06, 08, 09 e 10, mais os erros 44 (login) e 45 (cadastro) e as telas 50 (Código de recuperação) e 51 (Nova senha). A recuperação segue de 03 para 50 e 51 e retorna ao login (02). Os cadastros de pessoa física (06) e organização (08) seguem para confirmação de e-mail (09) e localização opcional (10), antes do início (11).

<img src="img/interface/A-acesso-e-cadastro.png" alt="Wireframes do fluxo A - Acesso e cadastro" width="100%">

### B · Descobrir

Telas 11 a 18, mais os estados 46 (sem resultados), 47 (sem conexão) e 48 (localização negada). O Explorar (12) tem abas de tipo e contador de resultados, o Mapa (14) mostra marcadores por categoria, busca por bairro e o botão de centralizar, e os Filtros (13) incluem tipo, categoria, prioridade, localização, raio e ordenação.

<img src="img/interface/B-descobrir.png" alt="Wireframes do fluxo B - Descobrir" width="100%">

### C · Publicar

Telas 19 a 23.

<img src="img/interface/C-publicar.png" alt="Wireframes do fluxo C - Publicar" width="100%">

### D · Gerenciar publicações

Telas 24 a 27 e 40 a 43.

<img src="img/interface/D-gerenciar-publicacoes.png" alt="Wireframes do fluxo D - Gerenciar publicações" width="100%">

### E · Contato e doação

Telas 28 a 34, 49 e 57 (Iniciar doação, com seleção de itens e quantidades a partir de uma campanha).

<img src="img/interface/E-contato-e-doacao.png" alt="Wireframes do fluxo E - Contato e doação" width="100%">

### F · Conta e perfil

Telas 35 a 39 e 52 a 56: perfil, edição (com foto), alteração de senha, privacidade e localização, exclusão de conta, alteração de e-mail com dupla confirmação e aviso de sucesso, e gerenciamento de endereços (Meus endereços e Novo endereço, com busca por CEP).

<img src="img/interface/F-conta-e-perfil.png" alt="Wireframes do fluxo F - Conta e perfil" width="100%">
