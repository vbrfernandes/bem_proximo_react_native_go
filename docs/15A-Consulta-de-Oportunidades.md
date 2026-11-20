# INT-03 — Contrato de consulta de oportunidades (#221)

Implementação inicial das etapas 1 e 2, a partir da branch `release`. A API Go usa PostgreSQL diretamente e autenticação Bearer validada pelo Supabase Auth.

## Endpoints

### `GET /oportunidades`

Requer `Authorization: Bearer <access_token>`. Parâmetros opcionais:

| Parâmetro | Valores | Padrão |
| --- | --- | --- |
| `tipo` | `pedido`, `oferta`, `campanha`, `instituicao` | Todos |
| `busca` | Texto, até 120 caracteres | Sem busca |
| `ordem` | `recentes` ou `titulo` | `recentes` |
| `pagina` | Inteiro entre 1 e 10000 | 1 |
| `limite` | Inteiro entre 1 e 50 | 20 |

Consulta parametrizada com `ILIKE` em título, descrição, localidade e em todas as categorias vinculadas aos itens da publicação. Para instituições, a busca também considera o tipo institucional. Ordenação determinística, com ID como segundo critério. Paginação por deslocamento; `proxima_pagina: null` indica o fim.

Resposta 200:

```json
{
  "dados": [],
  "pagina": 1,
  "limite": 20,
  "proxima_pagina": null
}
```

`dados` pode ser vazio; isso **não** é erro.

### `GET /oportunidades/:tipo/:id`

Requer Bearer. `tipo` pertence ao mesmo domínio; `id` é UUID de publicação ou usuário institucional. Retorna 200 com um objeto de oportunidade, 404 se o registro não existe/não pode ser exibido, 422 para parâmetros inválidos.

Modelo de oportunidade, sem pressupor registros de exemplo:

```ts
interface Oportunidade {
  id: string;
  tipo: 'pedido' | 'oferta' | 'campanha' | 'instituicao';
  titulo: string;
  descricao: string;
  categoria: string;
  local: string;            // bairro/cidade/UF, nunca rua ou número
  status: string;           // publicações listadas estão ATIVAS
  quantidade: number;
  prioridade?: string | null;
  instituicao_id?: string | null;
  criado_em: string;
  itens: Array<{
    id: string; nome: string; quantidade: number; unidade: string;
    categoria: string; prioridade?: string | null;
  }>;
}
```

Erros seguem `{ "error": { "code": "...", "message": "..." } }`, com 401 para autenticação ausente/inválida, 422 para filtros inválidos, 404 para recurso não encontrado e 500 para falha inesperada de consulta.

## Regras de visibilidade e privacidade

- Publicações são exibidas somente quando a situação é `ATIVA` e a conta autora está `ATIVA`; os tipos são identificados pelas especializações `necessidade`, `oferta` e `campanha`.
- Instituições são listadas apenas se a conta institucional está `ATIVA`. A consulta pública utiliza exclusivamente o nome fantasia e tipo de instituição e a localidade aproximada.
- **Nunca** retornar CPF, CNPJ, nome do responsável, email, telefone, CEP completo, logradouro, número ou complemento; nenhuma distância é inferida.
- A consulta de instituições atualmente não possui descrição ou avaliações persistidas vinculáveis no schema utilizado. O campo descrição fica vazio; avaliações serão integradas pela #226.
- `ordem=proximidade` não é aceita nesta fase. Geolocalização/dados reais pertencem à #220.
- Se a oportunidade foi concluída, cancelada, pausada ou removida, não aparece no catálogo público.

## Alinhamento com outras entregas

- #219 e #220 podem reutilizar `src/mobile/mobile/src/modules/oportunidades/types.ts` e `service.ts`.
- #222 deve persistir `publicacao` e a especialização correspondente antes de o registro aparecer nas consultas; precisa alinhar os nomes dos campos e os valores de situação.
- #178 receberá a integração dos filtros adicionais; #180 ficará responsável pela navegação para telas completas de detalhe.
- #246 fornece a interface institucional; sua consulta pública real ficará na etapa 5 da #221. Na entrega integrada da tela 49, o envio fica desativado até a #226. Consulte o contrato do perfil público no documento 15B.

## Testes e validações

Teste automatizado incluído: `src/backend/internal/httpapi/oportunidades_routes_test.go`, cobrindo validação de parâmetros de listagem.

Cenários necessários em ambiente com banco de teste e dados persistidos (não afirmar executados sem evidência):
1. Lista vazia quando não existem registros ativos.
2. Uma necessidade, oferta e campanha ativos aparecem com seus itens; publicação pausada não aparece.
3. Usuário excluído não tem suas publicações expostas.
4. Instituição inativa não aparece; localização não inclui logradouro e número.
5. Busca textual, filtro por tipo e ordenação funcionam.
6. Paginação 20 + 1 retorna segunda página; não há duplicações em navegação normal.
7. GET detalhe por UUID retorna 200 para ativo, 404 para inexistente/inativo.
8. Falha de conexão, sessão ausente, timeout e lista vazia são distinguíveis no app.

Rodar `go test ./...` em `src/backend` e `npx tsc --noEmit` em `src/mobile/mobile` e validar no Expo Go. Esses comandos ainda requerem execução e evidências.


## Etapa 3 — filtros reais (#221, interface da #178)

O endpoint autenticado `GET /oportunidades` aceita filtros opcionais adicionais:
- `categoria`: nome de categoria, até 100 caracteres (comparação sem diferença de maiúsculas/minúsculas); inclui qualquer item da publicação, além da categoria principal e do tipo de instituição.
- `prioridade`: `URGENTE`, `ALTA`, `MEDIA`, `BAIXA`; considera a prioridade mais alta dos itens da publicação. Instituições não possuem prioridade e ficam de fora desse filtro.
- `localizacao`: trecho da localidade pública bairro/cidade/UF, até 120 caracteres; nunca considera endereço completo.
- `ordem`: `recentes`, `titulo`, `prioridade`; a última ordena por prioridade mais alta, depois data e ID.

Todos os filtros são aplicados no PostgreSQL **antes** de `LIMIT/OFFSET`; pesquisa e filtros combinados usam parâmetros SQL e a paginação é calculada sobre os resultados filtrados.

`distancia_maxima` é rejeitado com HTTP 422; o aplicativo remove o filtro por raio e a ordenação por proximidade até a #220 disponibilizar geolocalização real. O modal da PR #258 foi reaproveitado e adaptado aos contratos reais: não importa `explorar.mock.ts`.

As opções de categoria são inicialmente estáticas para preservar a interface da #178; alinhar um catálogo dinâmico com categorias persistidas quando o respectivo serviço existir. Testes de dispositivo Expo Go Android/iOS continuam pendentes.
