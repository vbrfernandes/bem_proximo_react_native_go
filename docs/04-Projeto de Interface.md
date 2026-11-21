# Projeto de Interface

Este documento apresenta a visão geral da interação do usuário pelas telas do Bem Próximo e o protótipo interativo (wireframes) das funcionalidades do sistema. As telas foram elaboradas a partir dos requisitos funcionais (RF-01 a RF-17) e dos requisitos não funcionais descritos na <a href="./02-Especificação do Projeto.md">Especificação do Projeto</a>.

O Bem Próximo conecta quem tem itens para doar a quem precisa deles. Por isso a navegação se organiza em torno de seis áreas: acesso e cadastro, descoberta de oportunidades, publicação de pedidos, ofertas e campanhas, gerenciamento do que foi publicado, contato e acompanhamento de doações, e conta e perfil. Os estados de erro e de lista vazia completam o conjunto. A barra inferior (Início, Explorar, Mapa, Mensagens e Perfil) dá acesso às áreas principais a partir de qualquer tela.

O protótipo tem **49 telas** e segue o seguinte padrão visual: fonte Plus Jakarta Sans, cor de destaque âmbar, azul-petróleo para textos e botões secundários e fundo creme.

**Protótipo interativo:** <a href="https://claude.ai/artifact/JcWTBiPkGR2enDTi8Ro83c">➤ Clique aqui</a> para visualizar o wireframe interativo clicável ou assista ao vídeo abaixo com o fluxo completo.


https://github.com/user-attachments/assets/d50d22c5-6819-41f0-a857-c05929d58cab



[➤ Caso não consiga visualizar, clique aqui.](img/interface/bem-proximo-wireframe-interativo.mp4)

## Diagrama de Fluxo

O diagrama mostra o caminho do usuário entre as telas. Cada caixa é uma tela do wireframe e usa a mesma numeração do protótipo. Setas sólidas navegam dentro de uma área; caixas tracejadas são atalhos para outra área. Os estados de erro e de lista vazia (telas 44 a 48) aparecem com borda vermelha, nos fluxos em que ocorrem.

### A · Acesso e cadastro

<img src="img/interface/fluxo-A1-login.png" alt="Fluxo A1 - Entrar" width="100%">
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

**Alteração de e-mail (RF03-T10, #146).** A partir do perfil, a pessoa informa o novo e-mail e confirma a troca com dois códigos: um enviado ao e-mail atual e outro ao novo. As telas ainda vão entrar no protótipo; até lá, o fluxo é este:

```mermaid
flowchart LR
    perfil["Meu perfil (35)"] -->|Alterar e-mail| alterar["Alterar e-mail<br/>novo e-mail + aviso para quem perdeu o acesso"]
    alterar -->|Enviar códigos| confirmar["Confirmar alteração<br/>código do e-mail atual + código do novo"]
    alterar -->|Cancelar| perfil
    confirmar -->|Os dois códigos confirmados| perfil
    confirmar -->|Reenviar códigos| confirmar
    confirmar -->|Cancelar alteração| perfil
    confirmar -.->|Código incorreto ou expirado| confirmar
```

## Wireframes

Os wireframes foram feitos em duas etapas. Primeiro, 12 modelos de baixa fidelidade definiram a estrutura que se repete nas telas. Depois, o protótipo interativo derivou 49 telas desses modelos, com a identidade visual do Bem Próximo. Cada tela usa a mesma numeração do diagrama de fluxo.

### Protótipo de baixa fidelidade

Os modelos estão em tons de cinza, sem imagens, cores ou logo. Cada um define um padrão reutilizado em várias telas: autenticação, escolha de opção, formulário, lista com busca, mapa, detalhe, publicação, estado ou confirmação, conversa, perfil e menu, diálogo e acompanhamento por etapas.

<img src="img/interface/painel-baixa-fidelidade.png" alt="Painel dos 12 modelos de baixa fidelidade" width="100%">

### A · Acesso e cadastro

Telas 01 a 10, mais os erros 44 (login) e 45 (cadastro).

<img src="img/interface/A-acesso-e-cadastro.png" alt="Wireframes do fluxo A - Acesso e cadastro" width="100%">

### B · Descobrir

Telas 11 a 18, mais os estados 46 (sem resultados), 47 (sem conexão) e 48 (localização negada).

<img src="img/interface/B-descobrir.png" alt="Wireframes do fluxo B - Descobrir" width="100%">

### C · Publicar

Telas 19 a 23.

<img src="img/interface/C-publicar.png" alt="Wireframes do fluxo C - Publicar" width="100%">

### D · Gerenciar publicações

Telas 24 a 27 e 40 a 43.

<img src="img/interface/D-gerenciar-publicacoes.png" alt="Wireframes do fluxo D - Gerenciar publicações" width="100%">

### E · Contato e doação

Telas 28 a 34 e 49.

<img src="img/interface/E-contato-e-doacao.png" alt="Wireframes do fluxo E - Contato e doação" width="100%">

### F · Conta e perfil

Telas 35 a 39.

<img src="img/interface/F-conta-e-perfil.png" alt="Wireframes do fluxo F - Conta e perfil" width="100%">
