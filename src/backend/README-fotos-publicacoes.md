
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
- `20261205210000_fotos_recuperacao.sql`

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

## 13. Evidências históricas de testes locais

Registro anterior às correções finais da PR #330, em 05/12/2026.
Não representa a execução atual; consulte a seção 17.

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

Todas as migrations de fotos listadas na seção 4 devem ser aplicadas e verificadas antes da atualização do backend no ambiente correspondente.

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

## 16. Correções da revisão final da PR #330

### Criação e recuperação das fotos

Oferta, necessidade e campanha usam o mesmo `useEnvioPublicacao`.
Após a criação, os campos textuais continuam protegidos e o ID não muda.
O seletor exibe somente as seleções pendentes; as confirmadas contam separadamente
para o limite de cinco fotos e não são reenviadas. Uma seleção definitivamente
rejeitada pode ser removida e outra seleção recebe uma nova chave. Uma operação
incerta conserva a seleção e a chave até existir evidência conclusiva.

### Ciclo de vida e concorrência

`publicacao.fotos_pendentes` é persistido na criação somente quando solicitado
pelo aplicativo que selecionou fotos. Não é um novo status do domínio.
Criação sem fotos mantém o contrato anterior (campo ausente/false).
Uma publicação pendente aparece em Minhas publicações com o rótulo de envio
pendente, mas fica fora de oportunidades, detalhes públicos e leitura de fotos
por terceiros. Não permite abrir novas conversas nem iniciar doações.
Conversas preexistentes mantêm o acesso anterior, sem autorizar nova doação.

A finalização, as escritas de fotos e o início de doação disputam o bloqueio da
mesma linha de publicação. O trigger de inserção de doação reforça a regra para
escritas fora da API. Uma falha de finalização não publica o anúncio; repetir a
finalização não duplica dados. Nenhuma transação permanece aberta durante a
seleção de imagens. A restrição de edição após qualquer doação vinculada permanece.

`POST .../fotos/retomar` abre uma sessão de edição, incrementando `fotos_versao`
e devolvendo as fotos persistidas sob o mesmo bloqueio. O editor aguarda essa
consulta antes de habilitar alterações de fotos. Se falhar, libera o botão de
nova consulta; a consulta bem-sucedida exige revisão antes de salvar.
O aplicativo envia `X-Fotos-Versao` nas escritas/finalização e
`X-Envio-Inicial: true` nos uploads da criação. A versão e a condição inicial são
validadas no banco antes da gravação final. Outra sessão que retome a edição
invalida escritas antigas ainda não confirmadas, incluindo requisições que ainda
nem chegaram à reserva de Storage. Respostas registradas de operações já
confirmadas continuam disponíveis sem reexecutar a escrita.

Após fechar o aplicativo, o proprietário encontra a publicação e suas fotos
salvas na lista privada e pode abrir a edição para retomar. Seleções locais não
enviadas precisam ser selecionadas novamente; o backend não inventa sua persistência.
Salvar a edição finaliza o envio inicial; também é possível finalizar com as
fotos já salvas ou cancelar a publicação. Não existe timeout que publique
automaticamente um anúncio abandonado. Ele permanece privado e recuperável pelo
proprietário, respeitando as regras existentes de status/prazo e conta ativa.

### Reconciliação por evidência

`publicacao_foto_operacao` guarda operação, alvo, resultado e, em substituições,
hash do arquivo original. A confirmação é gravada na mesma transação da foto.
O registro de inclusão anterior, `publicacao_foto_envio`, permanece utilizado e
consultável para compatibilidade. A chave de inclusão removida nunca recria a foto.

`POST .../fotos/reconciliar/:chave` recebe `operacao` e `alvo` (vazio para inclusão;
UUID da foto para substituir/remover). Exige conta ativa e propriedade, inclusive
para confirmar ausência. Aguarda a escrita que já possui o bloqueio ou sela uma
chave ainda não gravada como `REJEITADA`, impedindo gravação por requisição tardia.
Uma remoção cuja ausência seja comprovada sob esse bloqueio é `CONFIRMADA`.
Não se infere persistência por quantidade, MIME, tamanho, ordem ou mera existência
do ID da foto. Substituições confirmadas não são reaplicadas sobre uma alteração
posterior de outra sessão. A interface consulta novamente a lista atual ao concluir.

Não apagar os registros de operações/idempotência enquanto a publicação existir.
Sua exclusão acompanha a publicação por FK com cascade. Eles não contêm o arquivo
nem expõem o caminho privado do Storage no JSON retornado.

| Resultado | Tratamento no mobile |
|---|---|
| Validação local antes do envio | Seleção corrigível, sem afirmar gravação |
| 400 BAD_REQUEST, 413 PHOTO_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE, 422 VALIDATION_ERROR | Rejeição da tentativa atual |
| 401 UNAUTHENTICATED / 403 FORBIDDEN | Não confirma escrita nem ausência; preserva operação anterior incerta |
| 404 PUBLICATION_NOT_FOUND | Não confirma exclusão; proprietário/sessão deve recuperar acesso |
| 404 PHOTO_NOT_FOUND | Remoção consulta o resultado autorizado; substituição rejeitada pode ser corrigida |
| 409 PHOTO_IDEMPOTENCY_CONFLICT / PHOTO_LIMIT_REACHED / conflitos de status ou doação | Não equivalem a timeout; operação anterior incerta ainda exige reconciliação |
| Timeout, rede, cancelamento, JSON/resposta inválida, 5xx | Resultado de escrita incerto; conserva chave |
| CONFIRMADA no diário | Consome a operação sem reenviar; consulta fotos atuais |
| REJEITADA no diário / PHOTO_OPERATION_REJECTED | Resultado conclusivo, permite remover ou selecionar novamente |
| PHOTO_SESSION_CONFLICT | Outra edição retomou a publicação; recarregar e revisar antes de salvar |
| Falha na consulta de reconciliação | RECONCILIATION_PENDING, sem liberar troca da operação incerta |

### Timeouts e cancelamento

| Operação | Limite por requisição |
|---|---|
| Upload | 90 segundos, preservado |
| Listagem, retomada, finalização e reconciliação | 20 segundos |
| Remoção | 30 segundos |

Uma escrita pode ser seguida de reconciliação de até 20 segundos: por exemplo,
remoção de até 30 + 20 segundos. O cancelamento externo encerra a espera e aborta
a requisição; uma escrita cancelada é reconciliada em nova tentativa ou cercada
pela versão persistida ao retomar em outra sessão.
Os limites cobrem a obtenção da sessão e a leitura da resposta. `AbortController`
alcança o fetch; a espera limitada também ignora conclusões tardias de getSession,
que não aceita sinal. Temporizadores e listeners são removidos em finally.
Troca de conta/logout e desmontagem cancelam as operações. Renovação do token da
mesma conta não cancela o contexto. Falha de rede não provoca logout.
O serviço HTTP compartilhado apenas encaminha os cabeçalhos extras solicitados
e rejeita resposta já cancelada antes de tratar 401; não ganhou timeout global.

### Contratos e implantação

Novas rotas autenticadas: `POST .../fotos/retomar`, `POST .../fotos/finalizar` e
`POST .../fotos/reconciliar/:chave`. O contrato completo consta em
`docs/15-Contratos da API.md`, seção 6.7.1. PUT e DELETE passam a usar chave
idempotente no aplicativo atualizado; chamadas legadas sem chave continuam
funcionando com as regras anteriores. As garantias de reconciliação dessas duas
operações e de versão entre sessões exigem o mobile atualizado. Clientes antigos
que criam sem `fotos_pendentes` não ativam a reserva do envio inicial.

Aplicar e verificar **todas** as migrations, incluindo
`20261205210000_fotos_recuperacao.sql`, antes de atualizar o backend; depois
atualizar o mobile. A migration nova acrescenta os dois campos à publicação,
o diário com RLS/privilégios restritos e o trigger de proteção das doações.
Não reescreve migrations anteriores nem modifica credenciais. Nenhuma migration
foi aplicada remotamente nesta execução. Planejar a distribuição do mobile com a
equipe, pois uma frota mista conserva o comportamento anterior nos clientes antigos.

A fila e o comando de limpeza de Storage continuam os mesmos, inclusive reservas
órfãs elegíveis após 24 horas e proteção de arquivos ainda vinculados. A proposta
de execução a cada 15 minutos depende de alinhamento sobre agendamento,
responsável operacional e monitoramento. Nenhum agendamento foi habilitado.

## 17. Evidências desta execução — 05/12/2026

Referência inicial: branch `task/297-fotos-publicacoes`, HEAD
`23724b2d8846057415bee3817574f42082fab447`, árvore limpa.
Após `git fetch origin --prune`, a comparação com `origin/release` mostrou
3 commits exclusivos do HEAD e nenhum exclusivo da release. PR #330 e issue #297
foram consultadas pelo conector GitHub, sem publicar ou resolver comentários.

O PostgreSQL real foi criado no container exclusivo `bemproximo-pr330-tests`,
imagem local já instalada `postgis/postgis:17-3.6`, porta `127.0.0.1:55434`, banco
`bemproximo_ci`. Nenhuma DATABASE_URL compartilhada foi utilizada. As migrations
finais foram reaplicadas sobre banco vazio; as roles locais já criadas foram
reaproveitadas no bootstrap. O bootstrap não é idempotente: as primeiras tentativas
de reaplicação encontraram schema/roles existentes, depois corrigidas somente
nesse banco descartável. Storage foi simulado exclusivamente nos testes. Ao terminar, o container exclusivo
foi parado, preservando seus dados; os outros containers não foram alterados.

| Verificação realmente executada | Resultado / código |
|---|---|
| `node --test scripts/test-fotos-publicacao.cjs` | 42/42, código 0 |
| `node --test scripts/test-*.cjs` | 125/125, código 0 |
| `node node_modules/typescript/bin/tsc --noEmit` e `npx --no-install tsc --noEmit` | Código 0, sem instalar pacotes |
| Migrations finais em PostgreSQL vazio | Código 0 |
| Integração de publicações/fotos | Código 0, incluindo testes anteriores e nova reconciliação |
| Integração de doações | Código 0 |
| Integração de oportunidades | Código 0 |
| Integração de conversas | Código 0 |
| Concorrência inicial/finalização/doação | 10 execuções, código 0, nas três modalidades |
| Concorrência HTTP existente | 10 execuções, código 0 |
| `go test -work ./... -count=1` | Código 1: testes HTTPS locais em auth/Storage falham por x509 |
| `go vet ./...` | Código 0 |
| `go mod verify` | Código 0, all modules verified |
| `go build -o <TEMP>/bemproximo-pr330-validacao.exe .` | Código 0, executável fora do repositório |
| Lint | Sem executável ESLint nem configuração local disponível; nenhuma instalação realizada |
| `git diff --check` | Código 0 |

A falha HTTPS ocorreu na linha de base anterior às alterações e foi reproduzida
em um programa temporário contendo apenas `httptest.NewTLSServer` e
`servidor.Client().Get`, sem importar código do projeto: `x509: certificate signed
by unknown authority`, código 1. A regressão geral Go **não está aprovada** neste
ambiente; não foi desabilitada a verificação TLS nem alterados os testes de Auth.

Os testes novos de PostgreSQL estão dentro das suítes que os workflows atuais já
executam. O teste mobile permanece em `test-fotos-publicacao.cjs`, também incluído
no workflow existente. A expectativa antiga de 11 rotas foi atualizada para 14
pelos três novos endpoints, com verificação individual de preservação das rotas
e autenticação. A expectativa do seletor após falha parcial passou de duas imagens
para uma pendente, acrescentando a prova de que a foto confirmada continua no banco.
Nenhum teste anterior foi removido ou teve sua proteção de integridade reduzida.

Não há evidência nova de Storage remoto, Android, iOS, fidelidade visual ao protótipo
ou GitHub Actions para essas alterações sem commit. São validações distintas e
pendentes. As contagens históricas de 102 resultados mobile e 19 testes de fotos
não devem ser apresentadas como esta execução.

### Roteiro de homologação posterior

1. Equipe confirma ambiente isolado e aplica as migrations antes do backend.
2. Conferir bucket privado, limites, credenciais exclusivamente no backend e RLS.
3. Em Android e iOS, criar oferta, necessidade e campanha com fotos reais.
4. Interromper rede, corrigir rejeição e recuperar resposta perdida sem duplicar.
5. De outra conta, tentar iniciar doação durante envio e durante finalização.
6. Fechar o app durante envio, reabrir Minhas publicações e retomar a edição;
   finalizar com fotos já salvas e repetir a finalização.
7. Abrir duas sessões do proprietário; confirmar que a antiga não sobrescreve
   a atual, que a revisão explícita permite recuperar e que terceiros são recusados.
8. Após doação, confirmar recusa de inclusão, substituição e remoção novas.
9. Validar orientação, metadados, fotos persistidas em nova sessão e protótipo.
10. Conferir fila de limpeza em consulta; execução/agendamento somente após
    alinhamento operacional. Registrar plataforma, versão, commit e resultados.

### Revisão técnica dos quatro comentários

| Comentário | Causa raiz | Correção e referências finais | Evidência | Risco residual / status |
|---|---|---|---|---|
| 01 — rejeição na criação | Mesmo bloqueio para texto e seletor; seleção original congelada depois da criação | `useEnvioPublicacao.ts:111`, `:257`, `:336`, `:347`; seletores de oferta, necessidade e campanha | Testes das três modalidades: ID/texto/fotos confirmadas preservados, nova chave e limite global | Homologação em aparelho pendente. ATENDIDO localmente |
| 02 — operação incerta permanente | Não existia evidência conclusiva por chave para substituir/remover, nem mecanismo de impedir uma escrita atrasada após consultar ausência | `services/fotos.ts:437`, `:458`; `fotos_recuperacao.go:64`, `:118`, `:220`; integração com edição | Diário real no PostgreSQL, respostas perdidas, remoção ausente, tombstones, hash, versão de sessão e ausência de sobrescrita posterior | Requer migration/backend/mobile novos; consulta indisponível mantém a pendência de forma segura. ATENDIDO localmente |
| 03 — doação durante envio inicial | Publicação criada já disponível; criação e fotos em requisições separadas sem reserva persistida | `fotos_recuperacao.go:175`; criação/repositórios de doações/oportunidades/conversas; migration nova | Upload e finalização com barreiras reais de locks; dez repetições nas três modalidades; gatilho, autorização, rollback e regras após doação | Implantação e frota mista exigem coordenação. ATENDIDO localmente |
| 04 — espera sem limite | Consultas/remoções sem orçamento de tempo; sessão também podia ficar pendente | `services/fotos.ts:384`, `:390`, `:419`, `:500`, `:506`; `useSessaoFotos.ts`; ponte HTTP existente | Timers determinísticos, sinais até HTTP, sessão tardia, cancelamento e liberação de controles no código real via VM | Transporte nativo Android/iOS ainda deve ser homologado. ATENDIDO localmente |

Os quatro ajustes têm implementação concreta e evidências locais. A entrega não
recebe aprovação integral de validação enquanto a regressão Go completa falhar
no HTTPS local e as homologações externas não forem executadas.

### Arquivos e preservação de escopo

- `docs/15-Contratos da API.md` e este README: contratos, implantação, recuperação e evidências.
- `internal/publicacoes/{modelos,validacao,repositorio,proprias}.go`: estado inicial persistido e leitura privada.
- `internal/publicacoes/fotos_{servico,recuperacao,repositorio}.go`: diário, resultados, versão de edição e visibilidade.
- `internal/httpapi/publicacoes_fotos*.go`: três rotas adicionais, contexto de chave/versão e seus testes.
- `internal/{doacoes,conversas,oportunidades}/repositorio.go`: proteção do envio pendente nos consumidores afetados.
- Testes PostgreSQL novos em `fotos_recuperacao_test.go` e `fotos_iniciais_integracao_test.go`, ligados às suítes já executadas pela CI.
- `useEnvioPublicacao.ts`, `useSessaoFotos.ts`, `services/fotos.ts`: recuperação, finalização e cancelamento compartilhados.
- Três telas de criação e `EditarPublicacaoScreen.tsx`: seletor independente, sessão de edição e retomada.
- `services/proprias.ts` e `types/api.ts`: estado privado e tipos do contrato.
- `apiPerfil.ts`: cabeçalhos adicionais e recusa de resposta cancelada antes de tratar 401, preservando os demais consumidores.
- `scripts/test-fotos-publicacao.cjs`: 23 novos testes (19 anteriores preservados; total 42).
- `20261205210000_fotos_recuperacao.sql`: única migration nova; anteriores inalteradas.

`package.json`, `package-lock.json`, `go.mod` e `go.sum` foram comparados com o
HEAD inicial e permanecem inalterados nesta execução. As diferenças históricas
da PR nesses arquivos em relação à release não foram modificadas. Nenhuma nova
dependência foi instalada. CEP, Termos e Política, estilos, navegação, credenciais
e workflows não receberam mudanças nesta correção.

As implementações anteriores de dois uploads/quatro downloads, recuperação
com quatro novas tentativas e variação aleatória, tentativa manual, validação,
EXIF, bucket privado, propriedade e limpeza persistente foram mantidas. Os testes
anteriores de fotos e de concorrência correspondentes permanecem aprovados;
não se declara aprovação global do backend diante da limitação HTTPS descrita.

### Comandos de validação executados

Os comandos Go abaixo foram executados a partir de `src/backend`, com resultado
na tabela anterior. Nos testes com PostgreSQL, a variável de teste apontou
explicitamente para o container desta execução, nunca para DATABASE_URL.

```powershell
go test -work ./... -count=1
go test -work ./internal/publicacoes -run '^TestIntegracaoPublicacoesPostgres$' -count=1
go test -work ./internal/doacoes -run '^TestIntegracaoDoacoesPostgres$' -count=1
go test -work ./internal/oportunidades -run '^TestIntegracao' -count=1
go test -work ./internal/conversas -run '^TestIntegracao' -count=1
go test -work ./internal/doacoes -run 'TestIntegracaoDoacoesPostgres/envio_inicial' -count=10
go test -work ./internal/httpapi -run '^TestFotosPublicacoes' -count=1
go test -work ./internal/httpapi -run '^TestFotosPublicacoesLimitamProcessamentoSimultaneo$' -count=10
go vet ./...
go mod verify
go build -o "$env:TEMP\bemproximo-pr330-validacao.exe" .
```

Variáveis exclusivas do PostgreSQL descartável:
`BEMPROXIMO_TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55434/bemproximo_ci?sslmode=disable`
e `BEMPROXIMO_TEST_DB_CONFIRM=sim`. Essa senha corresponde somente ao container de
CI criado nesta execução. Bootstrap e migrations foram enviados ao psql desse
container com `-X -v ON_ERROR_STOP=1`, em ordem de nome. `gofmt -w` foi executado
somente nos arquivos Go modificados/novos.

A partir de `src/mobile/mobile`:

```powershell
node node_modules/typescript/bin/tsc --noEmit
npx --no-install tsc --noEmit
node --test scripts/test-fotos-publicacao.cjs
node --test scripts/test-*.cjs
```

Auditoria Git: `git branch --show-current`, `git status --short`,
`git log -5 --oneline`, `git fetch origin --prune`,
`git rev-list --left-right --count HEAD...origin/release`,
`git diff --stat origin/release...HEAD`, `git diff --check`,
`git diff --stat`, `git diff --name-only` e inspeção dos arquivos novos.
O fetch inicialmente negado pelo sandbox foi repetido com sucesso com a
permissão necessária; não houve impedimento remoto conflitante.

### Respostas curtas sugeridas à revisora — não publicadas

1. A criação agora permite remover ou substituir seleções rejeitadas, mantendo o ID, os dados textuais e as fotos confirmadas. O limite considera as fotos salvas e pendentes, com cobertura nas três modalidades.
2. A reconciliação consulta um diário autorizado por chave e sela operações não gravadas contra respostas tardias. Inclusão, substituição e remoção recuperam resultados conclusivos sem duplicar ou sobrescrever outra sessão; falhas de consulta preservam a chave.
3. O envio inicial permanece privado e bloqueia novas doações até a finalização transacional. Uploads, finalização e início de doação compartilham o lock da publicação; os cenários concorrentes passaram dez vezes em PostgreSQL local real com Storage simulado.
4. Consultas possuem timeout de 20 segundos e remoções de 30 segundos, com AbortSignal até HTTP, limpeza de timers e descarte de respostas tardias. Uploads mantêm 90 segundos; escritas incertas são reconciliadas antes de liberar a seleção.

## 18. Entrega local e comandos para o responsável

As alterações ficam sem commit, push, merge, nova branch ou comentário publicado.
A branch e o HEAD inicial foram preservados. Há 25 arquivos rastreados modificados
e sete arquivos novos; os arquivos novos não aparecem em `git diff --stat` comum.

Mensagem sugerida de commit:
`fix(publicacoes): recupera fotos e protege envio inicial (#297)`.

Após revisar os arquivos e considerar as pendências de validação/homologação,
executar os comandos abaixo na raiz do repositório. Eles são instruções para o
responsável e não foram executados pelo agente.

```powershell
if ((git branch --show-current) -ne 'task/297-fotos-publicacoes') {
    throw 'Branch diferente da autorizada.'
}
git add -- @(
    'docs/15-Contratos da API.md',
    'src/backend/README-fotos-publicacoes.md',
    'src/backend/internal/conversas/repositorio.go',
    'src/backend/internal/doacoes/fotos_iniciais_integracao_test.go',
    'src/backend/internal/doacoes/repositorio.go',
    'src/backend/internal/doacoes/repositorio_integracao_test.go',
    'src/backend/internal/httpapi/publicacoes_fotos.go',
    'src/backend/internal/httpapi/publicacoes_fotos_recuperacao.go',
    'src/backend/internal/httpapi/publicacoes_fotos_recuperacao_test.go',
    'src/backend/internal/httpapi/publicacoes_fotos_test.go',
    'src/backend/internal/oportunidades/repositorio.go',
    'src/backend/internal/publicacoes/fotos_recuperacao.go',
    'src/backend/internal/publicacoes/fotos_recuperacao_test.go',
    'src/backend/internal/publicacoes/fotos_repositorio.go',
    'src/backend/internal/publicacoes/fotos_servico.go',
    'src/backend/internal/publicacoes/modelos.go',
    'src/backend/internal/publicacoes/proprias.go',
    'src/backend/internal/publicacoes/repositorio.go',
    'src/backend/internal/publicacoes/repositorio_postgres_ci_test.go',
    'src/backend/internal/publicacoes/validacao.go',
    'src/mobile/mobile/scripts/test-fotos-publicacao.cjs',
    'src/mobile/mobile/src/modules/autenticacao/services/apiPerfil.ts',
    'src/mobile/mobile/src/modules/publicacao/hooks/useEnvioPublicacao.ts',
    'src/mobile/mobile/src/modules/publicacao/hooks/useSessaoFotos.ts',
    'src/mobile/mobile/src/modules/publicacao/screens/campanha/CampanhaScreen.tsx',
    'src/mobile/mobile/src/modules/publicacao/screens/editar-publicacao/EditarPublicacaoScreen.tsx',
    'src/mobile/mobile/src/modules/publicacao/screens/oferta/OfertaScreen.tsx',
    'src/mobile/mobile/src/modules/publicacao/screens/preciso-receber/PrecisoReceberScreen.tsx',
    'src/mobile/mobile/src/modules/publicacao/services/fotos.ts',
    'src/mobile/mobile/src/modules/publicacao/services/proprias.ts',
    'src/mobile/mobile/src/types/api.ts',
    'src/supabase/migrations/20261205210000_fotos_recuperacao.sql'
)
if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar os arquivos.' }
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Revise o diff antes de continuar.' }
git diff --cached --stat
git commit -m "fix(publicacoes): recupera fotos e protege envio inicial (#297)"
if ($LASTEXITCODE -ne 0) { throw 'Commit não realizado.' }
git push origin task/297-fotos-publicacoes
```

### Git diff --stat final (arquivos rastreados)

```text
 docs/15-Contratos da API.md                        |  54 +++
 src/backend/README-fotos-publicacoes.md            | 433 ++++++++++++++++++++-
 src/backend/internal/conversas/repositorio.go      |   2 +-
 src/backend/internal/doacoes/repositorio.go        |   2 +-
 .../doacoes/repositorio_integracao_test.go         |   8 +-
 src/backend/internal/httpapi/publicacoes_fotos.go  |  11 +-
 .../internal/httpapi/publicacoes_fotos_test.go     |   5 +-
 src/backend/internal/oportunidades/repositorio.go  |   4 +-
 .../internal/publicacoes/fotos_repositorio.go      |   2 +-
 src/backend/internal/publicacoes/fotos_servico.go  |  48 +++
 src/backend/internal/publicacoes/modelos.go        |  33 +-
 src/backend/internal/publicacoes/proprias.go       |   4 +-
 src/backend/internal/publicacoes/repositorio.go    |  10 +-
 .../publicacoes/repositorio_postgres_ci_test.go    |   2 +
 src/backend/internal/publicacoes/validacao.go      |   8 +-
 .../mobile/scripts/test-fotos-publicacao.cjs       | 332 +++++++++++++++-
 .../src/modules/autenticacao/services/apiPerfil.ts |   3 +
 .../modules/publicacao/hooks/useEnvioPublicacao.ts |  65 +++-
 .../publicacao/screens/campanha/CampanhaScreen.tsx |   7 +-
 .../editar-publicacao/EditarPublicacaoScreen.tsx   |  88 ++++-
 .../publicacao/screens/oferta/OfertaScreen.tsx     |   7 +-
 .../preciso-receber/PrecisoReceberScreen.tsx       |   7 +-
 .../src/modules/publicacao/services/fotos.ts       | 369 ++++++++++++------
 .../src/modules/publicacao/services/proprias.ts    |   6 +
 src/mobile/mobile/src/types/api.ts                 |   3 +
 25 files changed, 1312 insertions(+), 201 deletions(-)
```

### Arquivos novos revisados

| Arquivo | Linhas |
|---|---|
| `src/backend/internal/doacoes/fotos_iniciais_integracao_test.go` | 194 |
| `src/backend/internal/httpapi/publicacoes_fotos_recuperacao.go` | 105 |
| `src/backend/internal/httpapi/publicacoes_fotos_recuperacao_test.go` | 75 |
| `src/backend/internal/publicacoes/fotos_recuperacao.go` | 243 |
| `src/backend/internal/publicacoes/fotos_recuperacao_test.go` | 194 |
| `src/mobile/mobile/src/modules/publicacao/hooks/useSessaoFotos.ts` | 23 |
| `src/supabase/migrations/20261205210000_fotos_recuperacao.sql` | 36 |

### Git status --short final

```text
 M "docs/15-Contratos da API.md"
 M src/backend/README-fotos-publicacoes.md
 M src/backend/internal/conversas/repositorio.go
 M src/backend/internal/doacoes/repositorio.go
 M src/backend/internal/doacoes/repositorio_integracao_test.go
 M src/backend/internal/httpapi/publicacoes_fotos.go
 M src/backend/internal/httpapi/publicacoes_fotos_test.go
 M src/backend/internal/oportunidades/repositorio.go
 M src/backend/internal/publicacoes/fotos_repositorio.go
 M src/backend/internal/publicacoes/fotos_servico.go
 M src/backend/internal/publicacoes/modelos.go
 M src/backend/internal/publicacoes/proprias.go
 M src/backend/internal/publicacoes/repositorio.go
 M src/backend/internal/publicacoes/repositorio_postgres_ci_test.go
 M src/backend/internal/publicacoes/validacao.go
 M src/mobile/mobile/scripts/test-fotos-publicacao.cjs
 M src/mobile/mobile/src/modules/autenticacao/services/apiPerfil.ts
 M src/mobile/mobile/src/modules/publicacao/hooks/useEnvioPublicacao.ts
 M src/mobile/mobile/src/modules/publicacao/screens/campanha/CampanhaScreen.tsx
 M src/mobile/mobile/src/modules/publicacao/screens/editar-publicacao/EditarPublicacaoScreen.tsx
 M src/mobile/mobile/src/modules/publicacao/screens/oferta/OfertaScreen.tsx
 M src/mobile/mobile/src/modules/publicacao/screens/preciso-receber/PrecisoReceberScreen.tsx
 M src/mobile/mobile/src/modules/publicacao/services/fotos.ts
 M src/mobile/mobile/src/modules/publicacao/services/proprias.ts
 M src/mobile/mobile/src/types/api.ts
?? src/backend/internal/doacoes/fotos_iniciais_integracao_test.go
?? src/backend/internal/httpapi/publicacoes_fotos_recuperacao.go
?? src/backend/internal/httpapi/publicacoes_fotos_recuperacao_test.go
?? src/backend/internal/publicacoes/fotos_recuperacao.go
?? src/backend/internal/publicacoes/fotos_recuperacao_test.go
?? src/mobile/mobile/src/modules/publicacao/hooks/useSessaoFotos.ts
?? src/supabase/migrations/20261205210000_fotos_recuperacao.sql
```

## 19. Dois novos apontamentos sobre o commit 26299de — 05/12/2026

Esta rodada preserva o relatório histórico acima e limita-se aos dois comentários novos da PR #330.
A branch permaneceu `task/297-fotos-publicacoes`, iniciada limpa e sincronizada com sua branch remota.

- **Visibilidade institucional:** a consulta própria do perfil considerava somente ATIVA. Foi acrescentado `AND NOT p.fotos_pendentes`, mantendo subtipos, vigência, ordenação, limite, campos públicos e avaliações. O teste PostgreSQL cobre oferta, necessidade e campanha, com e sem pendência, finalização pelo serviço existente e exclusão por pausa/expiração.
- **Substituição sem alvo:** a lista recuperada podia ocultar a foto original e seu controle, mantendo uma substituição impossível no estado local. O editor agora conserva a imagem em um cartão recuperável, com descarte explícito ou uso como nova foto. A capacidade considera fotos persistidas, remoções válidas e novas seleções; substituições válidas não ocupam vaga adicional. O reaproveitamento conserva o asset e gera outra chave via `novaChaveFoto`, sem upload antes de Salvar.
- A recuperação utiliza `reconciliarFoto` e o diário já existentes. Resultado confirmado ou encerramento conclusivo liberam a decisão, mantendo a imagem disponível; a operação antiga não é reaplicada. Falha de consulta preserva chave/seleção e oferece Verificar pendência. Nenhuma ausência em consulta falha é inferida. Versão, sessão, cancelamento e revisão explícita após conflito permanecem protegidos, sem retomada automática de versão.
- O salvamento utiliza um snapshot local consistente das operações, conservando as confirmações parciais e a ordem existente de remoções antes de substituições/inclusões. Uma substituição sem alvo interrompe a etapa de substituições até a decisão, sem executar o estado React anterior nem apagar outras pendências.

**Evidências desta rodada:** a linha de base executada foi de 42 testes de fotos e integração institucional aprovada. O teste novo reproduziu a exposição dos três subtipos antes da correção (código 1) e passou após a única condição SQL (código 0). A integração utilizou PostgreSQL real no container descartável já identificado `bemproximo-pr330-tests`, banco `bemproximo_ci`, porta local 55434, com as tabelas das três migrations existentes verificadas. Nenhuma migration foi aplicada nesta rodada; a finalização não realizou chamadas ao Storage.

Foram acrescentados 16 testes mobile aos 42 existentes, exercitando a tela e os controles reais do editor via VM: descarte, asset/chave, limite, demais operações, resultado incerto/confirmado, falhas de consulta, conflito, estado assíncrono, progresso parcial e resposta tardia cancelada.

| Comando / verificação executada | Resultado final |
|---|---|
| `node --test scripts/test-fotos-publicacao.cjs` | 58/58, código 0 |
| `node --test scripts/test-*.cjs` | 141/141, código 0 |
| `npx --no-install tsc --noEmit` | Código 0 |
| `go test -work ./internal/oportunidades -run '^TestIntegracaoPerfilInstitucionalPostgres$' -count=1 -v` | Código 0, incluindo os três subtipos |
| `go test -work ./internal/oportunidades -run '^TestIntegracao' -count=1` | Código 0 |
| `go test -work ./... -count=1` | Código 1: falha HTTPS local por x509 em Auth/Storage, também observada antes das correções; não houve desativação de TLS |
| `go vet ./...` / `go mod verify` / build com saída temporária fora do repositório | Código 0 em cada comando |
| gofmt somente nos dois arquivos Go alterados / `git diff --check` | Aprovados, código 0 |
| Lint | ESLint/configuração local indisponíveis; nenhuma instalação realizada |

A verificação Git confirmou dependências e `src/supabase` inalterados, nenhum arquivo excluído ou novo e nenhuma alteração em serviços de fotos, criação, autenticação ou outros recortes. Os seis arquivos desta rodada são o SQL institucional, seu teste existente, a tela compartilhada de edição, seu componente de fotos, o script existente de testes e esta nota. Não houve stage, commit, push ou publicação no GitHub.

**Limitações preservadas:** a regressão Go global não está aprovada neste ambiente devido ao HTTPS local. Permanecem pendentes a aplicação autorizada das três migrations nos ambientes de implantação, Storage real, Android/iOS, fidelidade ao protótipo e definição operacional da fila de limpeza. Estas pendências não receberam implementações adicionais nesta rodada.
