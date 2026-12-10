# Moldura de navegação compartilhada (#304)

`AppHeader` concentra logo e alinhamento. Deve aparecer uma vez por tela, dentro do `SafeAreaView`, antes do conteúdo rolável. Os slots laterais têm a mesma largura; ausência de botão/ação não desloca a marca.

`BackButton` recebe a função da tela. Não decide rota, cancela operações nem descarta formulários por conta própria. `onBack`, `backDisabled` e `backLabel` preservam a política existente. `rightAction` permite manter perfil/configurações e ações contextuais.

`AppTabBar` é instalado somente em `principal/_layout.tsx`. Reutiliza `BottomTabBar` do Expo Router 57, incluindo eventos, links e estado de navegação. As cinco células usam a mesma largura, com rótulos sempre abaixo dos ícones. A reserva inferior do sistema é aplicada uma vez na margem externa. Telas sob Tabs não devem reservar novamente a borda inferior.

Telas empilhadas (inclusive erro/indisponibilidade) usam header e retorno, sem desenhar abas próprias. Estados vazios/erros dentro de uma aba continuam na moldura daquela aba. Diálogos não recebem um segundo header dentro do cartão.

Na migração, remover apenas botões de rodapé cuja ação seja **Voltar**. Cancelar, manter, salvar, publicar, confirmar, avaliar e outras ações permanecem, mesmo quando compartilham um callback com o retorno.

Medidas ficam em `styles/navigation.ts`. Esta entrega não altera serviços, contratos, fotos, consentimento ou estados de submissão. A migração das telas é uma PR separada e dependente desta.

## Adoção nas telas

A migração instala `AppHeader` antes da rolagem de acesso/cadastro, Início, Explorar, Mapa, mensagens/chat, perfil/conta, endereços, publicações, detalhes, doações e feedback. Os retornos antecipados de carregamento/erro/indisponibilidade também recebem a moldura. Estados internos de uma aba mantêm a aba; erros em telas empilhadas não criam uma barra inferior própria.

`TituloPublicacao` e `TituloTela` cuidam apenas de título/subtítulo. Logo, botão e dimensões da navegação não ficam mais nesses componentes nem nos estilos de cada tela. `principal/_layout.tsx` usa `AppTabBar` uma única vez; Explorar e Histórico não duplicam a área segura inferior.

Os retornos de rodapé, inclusive os condicionais, foram removidos. Cancelar, manter conta/publicação, pular, concluir e as demais ações permanecem. Os callbacks e bloqueios originais alimentam o retorno do topo; a confirmação de descarte continua pertencendo à tela.

### Verificação TypeScript e bundle

TypeScript sem erros e exportação iOS concluída (1.826 módulos). A exportação verifica empacotamento e assets, não a apresentação no simulador.

### Verificação de lint

O lint oficial ainda exige configuração/dependências versionadas, acompanhadas na #285. A verificação com ESLint 9 e eslint-config-expo 57 foi feita em ambiente temporário, sem mudar package.json/lockfile. A release de base apresenta 18 erros e 8 avisos; a migração mantém os mesmos 18 erros preexistentes de hooks e reduz os avisos a 5. Os componentes globais novos não possuem apontamentos.

### Conferência de integrações

Nenhum arquivo de serviço, hook, contexto, utilitário, configuração ou dependência foi alterado. Uma comparação estática dos arquivos migrados encontrou os mesmos 315 usos de hooks de estado/efeito/foco/callback/ref/memo e 39 callbacks de retorno/submissão auditados. Isso não substitui regressão funcional.

### Validação visual pendente

Conferir no iOS: logo central com/sem retorno e ação à direita; cinco abas com larguras iguais; teclado e texto ampliado; primeiro/último campo acessíveis; erro/indisponibilidade com retorno no topo; descarte de formulários; Cancelar/Pular/Concluir preservados. Não houve execução no simulador nesta entrega.
