
# Fotos de publicações — Bem Próximo

## 1. Objetivo

Implementação do recorte de fotos da Issue #297,
contemplando necessidades, ofertas e campanhas.

A funcionalidade permite selecionar, pré-visualizar,
enviar, consultar, substituir e remover fotografias
associadas às publicações.

## 2. Arquitetura

O aplicativo mobile utiliza React Native e Expo.

O backend Go/Gin é responsável pela autenticação,
autorização, validação, processamento e gerenciamento
das fotografias.

O PostgreSQL mantém os metadados e os vínculos com
as publicações.

O Supabase Storage mantém os arquivos em um bucket
privado denominado `publicacoes-fotos`.

Fluxo:

Mobile → API Go → PostgreSQL / Supabase Storage

O aplicativo não utiliza a chave secreta do Supabase
nem acessa diretamente o bucket privado.

## 3. Regras das fotografias

| Regra | Limite |
|---|---|
| Quantidade por publicação | 5 fotos |
| Tamanho por arquivo | 5 MiB |
| Largura máxima | 4096 pixels |
| Altura máxima | 4096 pixels |
| Total máximo de pixels | 12.582.912 |
| Formatos de entrada | JPEG, PNG e WebP |
| Formatos após processamento | JPEG e PNG |
| Obrigatoriedade | Opcional |

O backend verifica o conteúdo real do arquivo,
independentemente de sua extensão.

As imagens são reconstruídas a partir dos pixels
para remover os metadados originais.

Arquivos WebP são convertidos para PNG.

Arquivos reconstruídos que ultrapassarem o limite
de armazenamento são rejeitados.

A orientação EXIF, a fidelidade visual e o comportamento
com fotografias reais de celulares ainda precisam
de validação durante a homologação.

## 4. Banco de dados

Migrations:

- `20261204214500_create_table_publicacao_foto.sql`
- `20261204233000_create_table_publicacao_foto_envio.sql`

Tabelas:

- `public.publicacao_foto`: metadados e associação
  das imagens às publicações.
- `public.publicacao_foto_limpeza`: reservas de upload
  e pendências de exclusão de arquivos.
- `public.publicacao_foto_envio`: controle de
  idempotência das inclusões.

As tabelas possuem restrições de integridade,
RLS e restrições de acesso direto.

Os caminhos dos arquivos são gerados pelo backend
e não são expostos no contrato JSON da API.

## 5. Configuração do Supabase Storage

Configuração necessária:

| Propriedade | Valor |
|---|---|
| Bucket | publicacoes-fotos |
| Público | false |
| Limite de arquivo | 5242880 bytes |
| MIME permitido | image/jpeg |
| MIME permitido | image/png |
| MIME permitido | image/webp |
| RLS em storage.objects | Ativo |
| RLS em storage.buckets | Ativo |

O bucket deve ser provisionado no ambiente Supabase
antes da utilização da funcionalidade.

No ambiente compartilhado, o bucket foi criado
manualmente pelo painel do Supabase.

O acesso administrativo ao Storage utiliza
`SUPABASE_SECRET_KEY`, exclusivamente no backend.

Não devem ser criadas políticas que permitam acesso
direto indiscriminado aos arquivos pelo aplicativo.

## 6. Variáveis de ambiente

Backend:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `DATABASE_URL`
- `PORT`
- `APP_ENV`

Mobile:

- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

A chave secreta não pode ser incluída em variáveis
EXPO_PUBLIC, arquivos versionados ou logs.

## 7. Contratos da API

Todas as rotas de fotos exigem autenticação.

| Método | Rota | Sucesso |
|---|---|---|
| GET | /usuarios/me/publicacoes/:id/fotos | 200 |
| POST | /usuarios/me/publicacoes/:id/fotos | 201 |
| PUT | /usuarios/me/publicacoes/:id/fotos/:fotoId | 200 |
| DELETE | /usuarios/me/publicacoes/:id/fotos/:fotoId | 204 |
| GET | /publicacoes/:id/fotos/:fotoId/conteudo | 200 |

POST e PUT utilizam multipart/form-data, contendo
exatamente um arquivo no campo `foto`.

O POST exige o cabeçalho `Idempotency-Key` com
um UUID válido.

A mesma chave e o mesmo conteúdo permitem recuperar
a inclusão já realizada sem duplicar fotografias.

O reaproveitamento da chave com conteúdo diferente
gera conflito.

A chave de uma foto removida não permite recriá-la.

Os metadados retornados possuem os campos:

- id
- publicacao_id
- tipo_mime
- tamanho_bytes
- ordem
- criado_em

As consultas de publicações contempladas pela
implementação também retornam a propriedade `fotos`.

Uma publicação sem fotografias possui uma lista vazia.

## 8. Autorização

A inclusão, substituição e remoção de imagens exigem:

- usuário autenticado;
- conta ativa;
- propriedade da publicação;
- publicação ativa;
- ausência de doações vinculadas que impeçam edição.

O proprietário pode consultar suas fotografias
conforme as regras de acesso privado.

Outros usuários ativos podem consultar fotografias
de publicações visíveis, respeitando as regras
de situação e vigência aplicáveis.

O acesso ao conteúdo é validado pelo backend.

Não são utilizadas URLs públicas permanentes
para acesso às imagens.

## 9. Tratamento de erros

| HTTP | Situação |
|---|---|
| 400 | Multipart inválido |
| 401 | Sessão ausente ou inválida |
| 404 | Publicação ou foto não encontrada |
| 409 | Conflito de limite, situação ou idempotência |
| 413 | Arquivo acima do limite |
| 415 | Tipo de requisição não suportado |
| 422 | Imagem ou dados inválidos |
| 503 | Serviço de armazenamento indisponível |

O mobile preserva o formulário e as chaves de envio
durante novas tentativas na mesma instância da tela.

A criação da publicação e o envio de fotos são
operações distintas.

Em caso de falha parcial, o usuário é informado
de que a publicação existe, mas o envio das fotos
ainda não foi concluído.

As operações de edição já confirmadas não são
revertidas automaticamente quando uma operação
posterior falha.

## 10. Privacidade

O backend reconstrói os arquivos de imagem para
não preservar os metadados originais, incluindo
comentários e potenciais informações EXIF.

A remoção de metadados não elimina informações
pessoais presentes visualmente na fotografia.

O download exige autenticação e autorização.

As respostas das rotas utilizam Cache-Control
com no-store.

O componente mobile de visualização utiliza
cachePolicy none.

A normalização aplica a orientação EXIF aos pixels
antes de descartar os metadados originais.

As oito transformações de orientação foram verificadas
por testes automatizados.

A API possui limites independentes por instância:
duas operações simultâneas de inclusão ou substituição
e quatro operações simultâneas de download.

Quando o limite é atingido, retorna HTTP 503 e
Retry-After, permitindo uma nova tentativa.

O limite inicial deverá ser avaliado durante
a homologação e conforme a capacidade do servidor.

## 11. Limpeza de arquivos

A fila persistente permite recuperar uploads
interrompidos e exclusões que não foram concluídas.

Uma reserva de upload não concluída fica elegível
para limpeza após 24 horas.

Falhas no processamento adiam a próxima tentativa
em cinco minutos.

A limpeza verifica se o arquivo permanece vinculado
a uma publicação antes de excluí-lo.

Existe um comando administrativo para consulta
e processamento das pendências.

A partir de src/backend, com as variáveis do ambiente
correto configuradas:

    go run ./cmd/limpar-fotos

Por padrão, o comando apenas consulta o primeiro
lote de pendências prontas, limitado a 20 registros.

A execução efetiva exige autorização operacional
e confirmação explícita:

    go run ./cmd/limpar-fotos -executar -confirmar LIMPAR_FOTOS_PENDENTES

O processamento periódico dessa fila ainda precisa
ser definido pela equipe responsável pelo ambiente.

Não misturar banco de testes com Storage de produção.

## 12. Dependências

Foram adicionadas:

Mobile:

- expo-image-picker ~57.0.22
- expo-file-system ~57.0.7

Backend:

- golang.org/x/image v0.48.0

As versões existentes do Expo, React Native e React
foram preservadas.

O suporte a WebP ocasionou atualizações transitivas
no backend:

- golang.org/x/sync: v0.19.0 para v0.25.0
- golang.org/x/sys: v0.41.0 para v0.50.0
- golang.org/x/text: v0.34.0 para v0.44.0

A aceitação dessas atualizações deve ser alinhada
com a equipe durante a revisão da PR.

## 13. Evidências de testes locais

Data das últimas validações: 05/12/2026.

| Validação | Resultado |
|---|---|
| Suíte automatizada mobile | 89/89 aprovados |
| Testes específicos do envio mobile | 6/6 aprovados |
| Testes unitários de privacidade | 6/6 aprovados |
| Integração PostgreSQL | Aprovada |
| Concorrência de uploads | 10 execuções aprovadas |
| Regressão geral Go | Aprovada |
| TypeScript | Aprovado |
| Go vet | Aprovado |
| Go mod verify | Aprovado |
| Compilação do backend | Aprovada |
| API isolada /health | HTTP 200 |
| Rota sem autenticação | HTTP 401 |
| Dry-run das migrations | Aprovado |
| Git diff --check | Aprovado |

Os testes de integração utilizaram PostgreSQL real
em container descartável e armazenamento simulado.

Os testes automatizados mobile utilizaram serviços
simulados exclusivamente no ambiente de testes.

Não constituem evidência de integração real com
Supabase Storage ou de execução em dispositivos.

Os testes específicos de fotos foram adicionados
ao workflow mobile-typescript.yml.

A execução do GitHub Actions permanece pendente.

## 14. Homologação e implantação

Antes de disponibilizar a funcionalidade:

1. Revisar a implementação e as dependências.
2. Confirmar o ambiente Supabase de homologação.
3. Conferir o bucket privado e suas restrições.
4. Conferir as migrations com db push --dry-run.
5. Aplicar as migrations mediante autorização.
6. Iniciar o backend atualizado após as migrations.
7. Configurar o mobile para a API correspondente.
8. Testar criação, edição, consulta e remoção.
9. Validar autorização utilizando contas distintas.
10. Conferir persistência após nova sessão.
11. Verificar orientação das fotografias.
12. Registrar evidências de Android e iOS.
13. Definir a execução operacional da fila de limpeza.

Até 05/12/2026, as duas novas migrations foram
aplicadas e testadas somente no PostgreSQL local.

A homologação com Storage real permanece pendente.

### Ordem obrigatória de implantação

As consultas de publicações realizadas pelo novo backend dependem da existência da tabela `public.publicacao_foto`.

As duas migrations devem ser aplicadas e verificadas antes da atualização do backend no ambiente correspondente.

A implantação deverá respeitar a seguinte ordem:

1. Validar a configuração do bucket privado.
2. Conferir o histórico das migrations e realizar dry-run.
3. Aplicar as migrations mediante autorização da equipe.
4. Confirmar a existência das tabelas e suas restrições.
5. Atualizar o backend.
6. Validar os endpoints existentes e os endpoints de fotos.
7. Homologar o aplicativo com o Storage real.

### Recuperação de imagens

O backend possui limites independentes de duas operações simultâneas de upload e quatro operações simultâneas de download por instância.

O aplicativo realiza até quatro novas tentativas automáticas de carregamento, com intervalos progressivos e variação aleatória.

### Recuperação de falhas na edição

Quando os dados da publicação já foram confirmados, o aplicativo mantém os campos textuais protegidos.

Fotografias definitivamente rejeitadas podem ser removidas ou substituídas.

Operações de resultado incerto preservam as chaves e os dados de envio para permitir reconciliação sem duplicação.

### Processamento operacional da fila de limpeza

Propõe-se executar o comando administrativo de limpeza a cada 15 minutos, utilizando o mesmo ambiente de banco e Storage do backend.

A configuração do agendamento, a identidade responsável pela execução e o monitoramento dos resultados deverão ser aprovados pela equipe responsável pela implantação.

O agendamento não está habilitado automaticamente nesta entrega.

### Evidências de homologação

Registrar o ambiente utilizado, a plataforma, a versão do aplicativo, o commit testado e os resultados de criação, consulta, substituição, remoção, recuperação de falhas e persistência após nova sessão.

Não considerar testes com Storage simulado como comprovação de integração com o Supabase remoto.

## 15. Escopo da entrega

Esta implementação corresponde ao recorte de
fotografias da Issue #297.

Os demais recortes, referentes aos documentos de
uso e privacidade e à validação de CEP, devem ser
acompanhados separadamente.

A referência da PR deve utilizar `Refs #297`,
sem encerrar automaticamente a issue conjunta.
