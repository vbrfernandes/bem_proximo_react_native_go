# INT-03 — Detalhes reais e validação do fluxo B (#221, etapas 4 e 6)

## Escopo e dependências

A implementação das telas de detalhe de necessidades, ofertas e campanhas foi feita sobre a branch da PR #263 (filtros reais), dependente da PR #256 (serviço de leitura). A interface final da #180 ainda não foi entregue por PR; a tela desta etapa serve como implementação funcional integrada e deverá ser conciliada com a UI-B04 assim que o Arthur enviar a interface.

A integração de instituições segue na PR #257. A integração das conversas/contato pertence à #224; a interação atual mostra aviso explícito e **não abre nem cria conversas simuladas**. A persistência de novas publicações pertence à #222. O mapa e cálculo real de proximidade pertencem à #220, que não tem substituto por distâncias inventadas. A integração de avaliações pertence à #226.

## Contrato de detalhe

`GET /oportunidades/:tipo/:id` (Bearer Supabase Auth), com `tipo` um de `pedido`, `oferta`, `campanha` ou `instituicao` e `id` UUID.

- Resposta 200 para publicações de contas **ATIVAS** com situação **ATIVA** e especialização consistente com `tipo`.
- Resposta 401 para ausência ou falha de autenticação, 422 para tipo/UUID inválido, 404 para recurso inexistente/inativo ou tipo divergente, 500 para falha inesperada do PostgreSQL.
- A resposta conserva os dados de oportunidade da listagem (itens, quantidade, categoria, prioridade, status, localidade pública aproximada, identificação de instituição quando aplicável). Dois campos adicionais são preenchidos **somente no detalhe das publicações**:
  - `autor_publico`: `nome_fantasia` de conta institucional ou rótulo genérico `Pessoa participante` para conta pessoal. O sistema **não publica nome civil, CPF, CNPJ, telefone, e-mail, responsável institucional ou endereço completo**.
  - `campanha`: somente quando `tipo=campanha` e existir registro em `public.campanha`, com `inicio`, `fim` e `forma_entrega` persistidos. Não fabricar dados se ausentes.

Exemplo resumido para uma campanha (estrutura exemplificativa, **não é dado real**):

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440010",
  "tipo": "campanha",
  "titulo": "Campanha demonstrativa",
  "autor_publico": "Pessoa participante",
  "campanha": {
    "inicio": "2026-11-01",
    "fim": "2026-12-01",
    "forma_entrega": "Retirada agendada"
  },
  "itens": []
}
```

A tela `/oportunidades/[tipo]/[id]` consulta a API **a cada retorno ao foco**, evitando exibir de forma permanente publicação que se tornou pausada, cancelada, concluída ou removida. Também possui estados de carregamento, 404, erro de sessão/rede, tentativa novamente, itens vazios e dados específicos de campanha. Os cards da tela Explorar abrem essa rota por `tipo` e `id` reais. Perfil institucional continua responsabilidade da #257.

## Matriz de validação e evidências

| Caso | Requisito/issue | Teste automatizado incluído | Teste manual requerido |
| --- | --- | --- | --- |
| Detalhe existente e itens persistidos | RF-08, #161, CT-13 | `TestIntegracaoConsultaPostgres`, `TestDetalheOportunidadesHTTP` | Navegar do card e comparar os dados no Expo Go |
| Campanha, período e forma de entrega | RF-08, #161, CT-13 | `TestIntegracaoConsultaPostgres` ampliado | Abrir campanha real e conferir data/entrega |
| Publicação cancelada, pausada ou inválida | RF-08, #161, CT-13 | Integração + HTTP (404/422) | Abrir, alterar situação e retornar à tela |
| Privacidade e autorização | RF-08/09, #161/#162 | HTTP (401); consulta ativa; localidade sem rua/número | Contas diferentes e sessão expirada |
| Listagem e paginação | RF-09, #162, CT-14 | `TestIntegracaoConsultaPostgres` | 0, 1, 20 e mais de 20 registros, sem duplicatas |
| Pesquisa, filtros e ordenação | RF-10, #163, CT-15/16 | `TestValidacaoFiltrosOportunidades`, integração com PostgreSQL | Combinações reais, limpar e falha de rede |
| Perfil institucional | RF-08/09, PR #257 e #226 | Testes da PR #257, independentes | Instituição ativa/inativa, sem avaliação, Android e iOS |
| Contato e conversas | #224/#165 | Fora do escopo; tela não abre chat simulado | Validar integração após a #224 |
| Localização / proximidade | #220/#164 | Fora do escopo | Validar somente depois da #220 |
| Avaliações | #226/#170 | Fora do escopo desta PR | Validar envio e contrato após a #226 |

### Como executar e registrar evidências

1. CI Backend Go: executar `go test ./...`, `go vet ./...` e testes de integração usando apenas o PostgreSQL **efêmero** configurado em `.github/workflows/backend-go.yml`. A suíte de integração usa `BEMPROXIMO_TEST_DATABASE_URL` e `BEMPROXIMO_TEST_DB_CONFIRM=sim`; nunca apontar os scripts de testes mutáveis para Supabase remoto.
2. CI Mobile TypeScript: `cd src/mobile/mobile && npm ci && npx tsc --noEmit`; TypeScript não equivale a teste em dispositivo.
3. Expo Go Android/iOS: autenticar, abrir Explorar, navegar por um pedido/oferta/campanha com UUID real, conferir título/itens/prioridade/localidade, testar sem itens, rede indisponível, botão de tentar novamente e retorno ao foco após alterar a situação.
4. Anexar link das execuções, dispositivo/SO, ambiente e registro de cada cenário na PR e nas issues de testes #161–#163. Não marcar cenários como executados sem evidências.

## Critérios de conclusão ainda sujeitos a outras PRs

- A #221 permanece **aberta** até a integração das PRs #256, #257 e #263 e desta PR, mais a conciliação da interface #180 e os testes finais em dispositivo.
- Verificar contratos de criação/alteração de publicação com #222; atualização de estado e endereço com PRs correlatas. Reconciliar navegação institucional com #257.
- O repositório ainda pode conter `explorar.mock.ts` para interfaces de outras issues em desenvolvimento: o fluxo integrado de Explorar e detalhes **não o importa**; não removê-lo precipitadamente enquanto a PR #258 do Arthur ainda existir.
- Os links de CI e evidências devem ser atualizados somente após execução efetiva; não presumir aprovação automática da suíte.
