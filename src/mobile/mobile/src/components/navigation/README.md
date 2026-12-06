# Moldura de navegação compartilhada (#304)

`AppHeader` concentra logo e alinhamento. Deve aparecer uma vez por tela, dentro do `SafeAreaView`, antes do conteúdo rolável. Os slots laterais têm a mesma largura; ausência de botão/ação não desloca a marca.

`BackButton` recebe a função da tela. Não decide rota, cancela operações nem descarta formulários por conta própria. `onBack`, `backDisabled` e `backLabel` preservam a política existente. `rightAction` permite manter perfil/configurações e ações contextuais.

`AppTabBar` é instalado somente em `principal/_layout.tsx`. Reutiliza `BottomTabBar` do Expo Router 57, incluindo eventos, links e estado de navegação. As cinco células usam a mesma largura, com rótulos sempre abaixo dos ícones. A reserva inferior do sistema é aplicada uma vez na margem externa. Telas sob Tabs não devem reservar novamente a borda inferior.

Telas empilhadas (inclusive erro/indisponibilidade) usam header e retorno, sem desenhar abas próprias. Estados vazios/erros dentro de uma aba continuam na moldura daquela aba. Diálogos não recebem um segundo header dentro do cartão.

Na migração, remover apenas botões de rodapé cuja ação seja **Voltar**. Cancelar, manter, salvar, publicar, confirmar, avaliar e outras ações permanecem, mesmo quando compartilham um callback com o retorno.

Medidas ficam em `styles/navigation.ts`. Esta entrega não altera serviços, contratos, fotos, consentimento ou estados de submissão. A migração das telas é uma PR separada e dependente desta.
