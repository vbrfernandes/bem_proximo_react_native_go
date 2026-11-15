# Testes do fluxo de autenticação (#82)

Registro dos testes executados para a issue #82.

## Resultados

| Cenário | Como foi testado | Resultado |
|---|---|---|
| Login com conta confirmada | App no emulador Android | Aprovado |
| Sessão mantida ao reabrir o app | App no emulador Android, após recarregar | Aprovado |
| Logout | App no emulador Android | Aprovado: volta para as boas-vindas |
| Conta não confirmada | App no emulador Android | Aprovado: vai para a tela de código |
| Código de confirmação errado | API do Supabase | Aprovado: retorna erro de código inválido |
| Área protegida sem login | Navegador (web) | Aprovado: redireciona para o login |
| API sem token ou com token inválido | API Go (`GET`, `PATCH` e `POST` de perfil) | Aprovado: 401 |
| Conta excluída | Login com perfil excluído | Aprovado: acesso bloqueado |
| Logs sem tokens ou senhas | Análise dos logs do backend | Aprovado |
| Token expirado | Não executado | Pendente |

## Observações

- A sessão só foi mantida ao reabrir o app depois de recarregar o aplicativo. A causa não foi identificada.
- Cadastro com CPF já usado por outra conta: a conta de autenticação é criada antes da checagem do CPF. Esse caso é tratado na PR #240.
