# Perfil público institucional — INT-03, etapa 5 (PR #257)

## Contrato autenticado
`GET /instituicoes/:id` com Bearer do Supabase Auth. `id` é UUID de `instituicao.usuario_cnpj_id`, igual ao ID do card de instituição em Explorar (#256).

Resposta: `id`, `nome` (nome fantasia), `descricao` (vazia enquanto não existe coluna institucional), `tipo`, `localidade` (somente bairro/cidade/UF), `publicacoes` (até 30 itens de publicações **ATIVAS** do perfil) e `avaliacoes` (até 30 avaliações persistidas sem `doacao_id`). Resultados vazios retornam `[]`.

Campos de publicações: `id`, `tipo`, `titulo`. Campos de avaliação: `id`, `nota`, `comentario`, `criada_em`. Não expor identidade de quem avaliou. Não devolver CPF, CNPJ, e-mail, telefone, nome de responsável, CEP, logradouro ou número.

Códigos: **200** perfil ativo, **401** sem sessão, **422** UUID inválido, **404** inexistente/inativo, **500** erro de banco. Dados e avaliações são lidos diretamente do PostgreSQL, nunca simulados.

**Critério provisório para classificação institucional:** `avaliacao.doacao_id IS NULL` e `avaliado_id` é a instituição. A issue #226 deve manter/confirmar esse contrato ao implementar a gravação de avaliações institucionais, para distingui-las de avaliações de doação.

**Tela 49:** apenas interface. O envio de avaliação fica desativado até a #226 e nunca cria um registro local fictício.

## Dependência de integração
Esta PR (#257) fica **baseada na branch da PR #256** enquanto a #256 não estiver incorporada na `release`; não duplicar serviços HTTP e tipos de oportunidades. Assim que a #256 for mesclada, a #257 poderá ser direcionada à `release` e manter sua mudança isolada.

## Validações
- Testes de rota: 200, 401, 404, 422 e 500 em `perfil_instituicao_routes_test.go`.
- CI Go e TypeScript das PRs; validação manual via Expo Go e consulta em banco de testes devem ser registradas antes do merge.

A validação automática do backend executa `TestIntegracaoPerfilInstitucionalPostgres` no PostgreSQL efêmero da GitHub Actions; consulte o resultado na PR #257 antes do merge.
