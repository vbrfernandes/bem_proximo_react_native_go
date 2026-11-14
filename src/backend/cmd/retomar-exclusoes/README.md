# Retomada administrativa de exclusões pendentes (RF03 / issue #88)

As exclusões podem ficar no status `EXCLUSAO_SOLICITADA` caso haja falha entre a operação administrativa no Supabase Auth e a confirmação no PostgreSQL. Após a exclusão no Auth, o usuário pode não conseguir autenticar novamente para repetir a operação.

Este comando **não é uma rota HTTP** e **não roda na inicialização da API**. O operador deve executá-lo manualmente, em um ambiente autorizado, usando a mesma configuração de banco e Supabase da API. Nunca utilize credenciais administrativas no app mobile.

## 1. Verificar configuração e pendências sem modificar dados

Na pasta `src/backend`, com as variáveis de ambiente `DATABASE_URL`, `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` já configuradas:

```powershell
go run ./cmd/retomar-exclusoes
```

O comando verifica a conexão e informa **somente o tamanho do primeiro lote**, limitado a 50 contas. Não mostra dados pessoais e não executa exclusões. O número exibido **não é necessariamente o total de pendências**.

## 2. Autorizar a recuperação

Apenas após avaliar o destino das variáveis de ambiente e receber autorização para processar essas contas, configurar `ACCOUNT_DELETION_ENABLED=true` e `SUPABASE_SECRET_KEY` exclusivamente no ambiente seguro do backend. O comando exige ambos os argumentos abaixo:

```powershell
go run ./cmd/retomar-exclusoes -executar -confirmar=RETOMAR_EXCLUSOES_PENDENTES
```

A operação reutiliza `perfil.RetomarExclusoesPendentes` e `perfil.ServicoExclusao`; não usa token nem login do usuário. Cada execução avalia **até 50 pendências**, tenta continuar após falhas individuais e imprime um resumo. Se houver falhas, o processo termina com código diferente de zero; corrigir a causa antes de repetir.

## 3. Verificar novamente

```powershell
go run ./cmd/retomar-exclusoes
```

Caso haja mais de 50 contas, repetir a execução **deliberadamente**, após conferir logs e o resumo do lote anterior. Não executar em paralelo, não agendar automaticamente e não apontar `DATABASE_URL` para produção sem autorização. As credenciais e strings de conexão não devem ser copiadas para issues, logs ou PRs.

A execução não substitui testes de integração em PostgreSQL descartável nem validações do Supabase em ambiente de testes.
