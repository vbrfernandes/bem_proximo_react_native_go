# Histórico de testes — Issue #211

## Objetivo

Validar a padronização da URL da API e o timeout das
requisições de perfil no aplicativo Bem Próximo.

## Resultados — 14/11/2026

Ferramenta: Vitest 5.1.0
Total: 12 testes aprovados, 0 falhas.

Um teste adicional de porta inv?lida foi inclu?do ap?s a revis?o da PR #242 e ainda precisa ser executado.

### Configuração da API (5 testes)

- Utilização da URL configurada.
- Remoção de barras finais.
- Normalização de barras nas rotas.
- Rejeição de configuração ausente.
- Rejeição de URL inválida.

### Requisições de perfil (7 testes)

- GET com URL normalizada e Bearer.
- PATCH com dados e autenticação.
- Tratamento de falha de rede.
- Timeout de 15 segundos com cancelamento.
- Preservação do erro HTTP 401.
- Preservação do erro HTTP 422 e seus campos.
- Bloqueio de requisição sem URL configurada.

## Validação prática

- Backend Go respondeu HTTP 200 em /health.
- Celular acessou /health pela rede Wi-Fi.
- Rota /usuarios/me sem token retornou UNAUTHENTICATED.
- Aplicativo iniciou no Expo Go.
- Consulta e edição do perfil foram testadas.
- Edição apresentou confirmação de sucesso.

## Observação

Os arquivos de teste foram arquivados como texto.
O Vitest foi utilizado apenas durante a implementação
e não faz parte das dependências finais do projeto.

Para executar novamente os testes, será necessário
restaurar as extensões .ts e instalar um runner compatível.

---

## Revalidação após revisão da PR #242 — 15/11/2026

Ferramenta: Vitest 5.1.0

**Resultado: 13 testes aprovados, 0 falhas.**

- 6 testes de configuração da API.
- 7 testes das requisições de perfil.
- Novo teste aprovado: rejeição da URL `http://localhost:abc`.
- Imports e configuração dos testes históricos corrigidos.
- Vitest utilizado temporariamente e removido após a execução.

Verificações realizadas:
- Test Files: 2 passed (2).
- Tests: 13 passed (13).
