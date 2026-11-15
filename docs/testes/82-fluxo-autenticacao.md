# Testes do fluxo de autenticação (#82)

Registro dos testes executados para a issue #82. A coluna "Como foi verificado" indica o meio de verificação de cada cenário.

| Cenário | Como foi verificado | Resultado |
|---|---|---|
| Login com conta confirmada | Emulador Android | Aprovado |
| Sessão mantida ao reabrir o app | Emulador Android, após recarregar o app | Aprovado |
| Logout | Relato do testador no emulador Android | Aprovado: volta para as boas-vindas |
| Conta não confirmada | Emulador Android | Aprovado: vai para a tela de código |
| Código de confirmação errado | API do Supabase | Aprovado: retorna erro de código inválido |
| Área protegida sem login | Navegador (web) | Aprovado: redireciona para o login |
| API sem token ou com token inválido | API Go (`GET`, `PATCH` e `POST` de perfil) | Aprovado: 401 |
| Conta excluída | Relato do testador no emulador Android | Aprovado: acesso bloqueado |
| Logs sem tokens ou senhas | Logs do backend (não foram analisados os logs do app) | Aprovado para o backend |
| Token expirado | Não executado | Pendente |

## Observações

- A sessão só foi mantida ao reabrir o app depois de recarregar o aplicativo. A causa do comportamento anterior não foi identificada.
- Cadastro com CPF já usado por outra conta: a conta de autenticação é criada antes da checagem do CPF. Esse caso é tratado na PR #240, já mesclada.
