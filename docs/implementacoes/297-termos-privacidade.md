# Issue #297 — recorte 2: Termos de uso e Política de privacidade

## Resultado e referência

Implementação local da infraestrutura de leitura e dos três pontos de acesso. **A disponibilização dos documentos oficiais permanece PENDENTE**: não foram encontrados textos integrais com evidência de autorização para publicação. O aplicativo informa essa pendência; não publica texto jurídico fictício, versão, data ou URL provisória.

Auditoria realizada em 05/12/2026. Branch `task/297-termos-privacidade`, HEAD inicial `d8d6643` (merge da PR #328). Árvore inicialmente limpa. `git fetch origin --prune` concluído; divergência `HEAD...origin/release`: `0 0`. Nenhuma alteração de release ou da branch de fotografias foi incorporada. Sem add, commit, push, merge, PR ou escrita remota.

## Auditoria e fontes consultadas

- Instruções: `src/mobile/mobile/AGENTS.md`; Expo `~57.0.30` e Router `~57.0.28` em package.json. Consultadas a [referência SDK 57](https://docs.expo.dev/versions/v57.0.0/), a [navegação do Router](https://docs.expo.dev/router/basics/navigation/) e a [geração de tipos de rotas](https://docs.expo.dev/router/reference/typed-routes/).
- [Issue #297](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/297) e [issue #248](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/248): lidas integralmente, ambas sem comentários. Exigem documentos aprovados, mas não fornecem seu conteúdo ou aprovação.
- Busca no GitHub por `repo:ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo is:issue (termos OR privacidade)` e equivalente `is:pull-request`: 15 issues e 15 PRs, sem texto jurídico aprovado identificado nos corpos retornados. A busca não constitui prova de inexistência em materiais privados ou não indexados.
- PRs diretamente relacionadas: [#259](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/259), [#131](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/131) e [#132](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/pull/132). Seus corpos e comentários de revisão referem-se às interfaces de privacidade e cadastro. A aprovação dessas interfaces não autoriza conteúdo jurídico; a #259 menciona avisos provisórios.
- Repositório: README raiz e mobile; buscas em arquivos, Markdown e documentação por termos, política e aceite, além de inventário de PDFs (nenhum localizado). Consultados `docs/04-Projeto de Interface.md`, `07-Programação de Funcionalidades.md`, `08-Plano de Testes de Software.md`, `09-Registro de Testes de Software.md`, referências de arquitetura, contratos e migrations. Nenhum documento institucional explicitamente vinculado como texto oficial foi identificado.
- Protótipo interativo vinculado em `docs/04`: tentativa de leitura sem sucesso pela ferramenta web. Inspecionada a imagem local `docs/img/interface/F-conta-e-perfil.png`, incluindo a tela 38. Os materiais locais descrevem os acessos, sem texto jurídico aprovado.
- Código: cadastros PF/organização e estilos; tela 38, layouts e rotas; `useEnvioCadastro`, `cadastro`, `rascunhoCadastro`, componentes compartilhados, tokens, módulo comum e testes existentes.

**Fonte oficial, evidência de aprovação, versão e data: não localizadas.** A equipe precisa entregar os textos autorizados, sua origem verificável e os metadados oficiais. Ausência de versão/data não será suprida com valores inventados.

## Diagnóstico anterior

Os cadastros mostravam os nomes dos documentos como texto em negrito dentro do Pressable que alternava o aceite, sem leitura. Na tela 38, cada acesso mostrava um Alert de indisponibilidade. Não existia fonte centralizada dos documentos.

PF e organização mantêm campos, validações, endereço e aceite em `useState`. O aceite começa desmarcado e é exigido pela validação local. `DadosCadastro`, o corpo de perfil e os contratos consultados não registram aceite, versão ou instante de aceite. O rascunho existente usa SecureStore após o cadastro aguardar confirmação de e-mail e não guarda senha; esse mecanismo não foi alterado nem usado para abrir documentos.

## Arquitetura e comportamento

Uma rota pública `/documentos/[tipo]`, registrada fora dos guards de autenticação, recebe exclusivamente `termos` ou `privacidade`. Os três acessos usam `router.push`, preservando a tela anterior na pilha. Cabeçalho e botão final usam `router.back`; entrada direta sem histórico retorna a `/`. O botão Android permanece sob responsabilidade do Stack existente, sem interceptação adicional.

A escolha de rota compartilhada reutiliza a navegação existente, evita três leitores ou modais duplicados e mantém o formulário montado. Nenhum dado de cadastro é passado na URL, salvo em novo armazenamento ou enviado para destinos externos. Não há alteração global da arquitetura de navegação.

`modules/documentos/documentos.ts` centraliza tipo, título, disponibilidade, conteúdo, versão, data e origem. Os dois registros produtivos estão `pendente`, com conteúdo e metadados nulos. Quando houver aprovação, inserir o texto integral e a origem, preencher somente os metadados oficialmente fornecidos e mudar a disponibilidade para `publicado`, com a evidência registrada nesta documentação. A distribuição local versionada dispensa rede, autenticação e backend, e exige uma entrega do app para atualizar o conteúdo.

`DocumentoScreen` reutiliza `CabecalhoTela`, `AppButton`, tokens e SafeArea. Oferece rolagem, texto selecionável e dimensionamento padrão de fontes. Exibe versão/data apenas se fornecidas e preserva o texto integral sem processamento ou truncamento. Não há necessidade de loading assíncrono para essa fonte síncrona.

Nos cadastros, o Pressable do checkbox foi separado dos links mantendo a mesma composição visual. O checkbox continua alternável por ação explícita, com rótulo acessível e área de toque ampliada. Abrir, voltar, rolar, fechar ou falhar na leitura não altera aceite nem envia cadastro. A falta de documentos não adiciona bloqueio geral; a validação anterior de aceite continua existente. O estado desmarcado ou previamente marcado é preservado durante a navegação.

As preferências de localização continuam independentes. Somente os dois callbacks de documentos da tela 38 foram trocados; consentimento, GPS, revogação, persistência, offline e ações restantes foram preservados.

## Persistência do aceite

O aceite encontrado é uma confirmação local de interface. **Não há evidência de aceite juridicamente persistido**, nem regra aprovada para guardar versão, data/hora, histórico ou exigir novo aceite em atualizações. Nenhum backend, contrato, migration ou banco foi alterado. A definição dessas regras é pendência da equipe; se exigir persistência, requer escopo próprio aprovado antes de qualquer alteração de banco.

## Falhas e nova tentativa

- `pendente`: explica que o conteúdo oficial não foi disponibilizado e que abrir não registra aceite. Não mostra botão de tentativa incapaz de obter um texto ainda não aprovado.
- `erro`: leitura lança exceção ou registro publicado está incompleto/inválido, incluindo conteúdo vazio ou ausência de origem. Mostra mensagem clara, retorno e `Tentar novamente`, que provoca nova leitura efetiva da fonte.
- `invalido`: tipo inexistente, ausente ou múltiplo recebe mensagem de documento não encontrado e retorno seguro.
- Cada render lê o tipo atual; trocar o tipo remonta a rolagem. Não há conteúdo guardado de outro documento, respostas tardias, timeout, cancelamento ou requisições artificiais. Não há repetição automática nem loading infinito.

## Arquivos e justificativas

Caminhos mobile relativos a `src/mobile/mobile/`.

| Arquivo | Tipo | Justificativa |
| --- | --- | --- |
| `src/app/_layout.tsx:46` | Modificado | Registrar uma rota pública de leitura no Stack existente. |
| `src/modules/autenticacao/screens/cadastro-pessoa-fisica/CadastroPessoaFisicaScreen.tsx:429` | Modificado | Separar links do checkbox e conectar os dois documentos, sem tocar nos handlers de cadastro/endereço. |
| `src/modules/autenticacao/screens/cadastro-organizacao/CadastroOrganizacaoScreen.tsx:551` | Modificado | Integração equivalente para organização. |
| `src/modules/perfil/screens/privacidade-localizacao/PrivacidadeLocalizacaoScreen.tsx:174` | Modificado | Substituir os avisos anteriores pelos acessos à leitura compartilhada. |
| `.github/workflows/mobile-typescript.yml:57` (raiz) | Modificado | Incluir somente a execução de `test-documentos.cjs`, não coberta pelos comandos anteriores. |
| `src/app/documentos/[tipo].tsx:1` | Novo | Entrada única da rota, delegando ao módulo. |
| `src/modules/documentos/documentos.ts:1` | Novo | Catálogo central e leitura local validada. |
| `src/modules/documentos/DocumentoScreen.tsx:12` | Novo | Leitor comum com metadados, retorno, indisponibilidade, erro e repetição. |
| `scripts/test-documentos.cjs:1` | Novo | Testes do código real TS/TSX com primitivas e I/O simulados, seguindo o padrão CJS existente. |
| `docs/implementacoes/297-termos-privacidade.md` (raiz) | Novo | Este relatório, fontes consultadas, limites, evidências e instruções de entrega. |

## Testes adicionados e limites da evidência

17 casos automatizados exercitam os dois documentos em PF e organização, aceite marcado/desmarcado, campos preenchidos e endereço confirmado, erros reais de validação preservados, ausência de envio ao abrir, preferências da tela 38, fonte única, pendência produtiva, leitura integral longa, metadados presentes/ausentes, registros inválidos, exceção de leitura, nova tentativa, troca de tipos e retorno com/sem histórico. Uma verificação estrutural confirma a rota fora dos guards e ausência de armazenamento/rede no leitor.

As telas TSX reais são executadas por transpileModule/VM, com React Native, hooks de estado e I/O simulados, como nos testes existentes. A preservação é exercitada mantendo a origem montada e simulando push/back; **não é um teste do navegador nativo nem do ciclo de vida real do Expo Router**. Não foram executados Android, iOS, leitor de tela, teclado web ou testes visuais da nova tela. O texto sintético longo e seus metadados existem exclusivamente no arquivo de testes.

### Linha de base

Na pasta mobile, antes das alterações: `npx --no-install tsc --noEmit` saiu 0; `node --test scripts/test-*.cjs` executou 83 testes, 83 aprovações, 0 falhas, 0 ignorados/cancelados, saída 0.

### TypeScript

Resultado final: `npx --no-install tsc --noEmit`, saída 0, sem diagnósticos. Checagens intermediárias encontraram seis referências ausentes no cache de tipos; regenerar `.expo/types/router.d.ts` com o gerador já instalado resolveu os diagnósticos, inclusive na última checagem. Arquivo gerado ignorado pelo Git, sem casts para ocultar erros nem alterações em dependências/configurações. Uma tentativa de tsc fora da pasta mobile foi cancelada e não é contada como validação.

Geração local utilizada, sem iniciar serviços:

```powershell
node -e "process.env.EXPO_ROUTER_APP_ROOT=require('path').resolve('src/app'); require(require.resolve('@expo/router-server/build/typed-routes',{paths:[require.resolve('@expo/cli/package.json')]})).regenerateDeclarations('.expo/types')"
```

### Cadastro

`node --test scripts/test-cadastro.cjs`: 18 testes, 18 aprovações, 0 falhas, 0 ignorados/cancelados, saída 0.

### Localização e privacidade

`node --test scripts/test-localizacao.cjs`: 15 testes, 15 aprovações, 0 falhas, 0 ignorados/cancelados, saída 0.

### Documentos

`node --test scripts/test-documentos.cjs`: 17 testes, 17 aprovações, 0 falhas, 0 ignorados/cancelados, saída 0. `node --check scripts/test-documentos.cjs`: saída 0.

Ao ampliar os testes com validação do formulário, quatro casos inicialmente contaram o Alert preexistente de validação como efeito da navegação. Corrigida a simulação para distinguir envio e comparar efeitos antes/depois da abertura. Nenhum teste existente ou expectativa de regressão foi removido/alterado.

### Regressão completa

`node --test scripts/test-*.cjs`: 100 testes, 100 aprovações, 0 falhas, 0 ignorados/cancelados, saída 0. Inclui a suíte preexistente e os 17 testes novos. A suíte cobre os serviços/fluxos disponíveis de cadastro, localização, recuperação de senha e demais funcionalidades; não representa homologação ponta a ponta de toda autenticação em dispositivos.

### Lint

Não executado: não há configuração ESLint no projeto nem pacote `eslint` instalado/resolúvel. O script `expo lint` existe, mas não foi usado para instalar ferramentas ou alterar configurações/dependências.

### Git e integridade

Executados `git diff --check`, `git diff --stat`, `git diff --name-only`, `git status --short`, `git diff --name-status`, inventário de novos arquivos e comparação dos arquivos de dependências com HEAD. Diff de dependências vazio; nenhum arquivo existente deletado. Verificação adicional de espaços finais e conflitos nos arquivos novos. Nenhuma alteração em backend, Supabase, .env, CEP, fotografias, estilos existentes, serviços de cadastro ou demais funcionalidades independentes. A revisão do diff confirma alterações restritas ao recorte. Não foram executados serviços, migrations ou testes contra Supabase remoto.

O workflow mobile recebeu apenas uma etapa com o teste novo; disparos, versões e etapas anteriores preservados. Checks remotos **não executados**, pois não houve push.

## Matriz dos cinco critérios

Caminhos mobile relativos a `src/mobile/mobile/`.

| Critério | Status | Arquivos e linhas | Evidências | Pendências |
| --- | --- | --- | --- | --- |
| Conteúdo oficial em destino estável | PENDENTE | `src/modules/documentos/documentos.ts:15`; `src/app/documentos/[tipo].tsx:1` | Destino local estável e catálogo preparados, ambos documentos explicitamente pendentes. | Textos integrais e autorização de publicação. |
| Integração dos três pontos de acesso | ATENDIDO | PF `:460` e `:468`; organização `:586` e `:594`; privacidade `:174` e `:180`; layout `:46` | Callbacks reais exercitados nos três pontos, mesmo destino e leitor; nenhuma transmissão de dados do cadastro. | Homologação nativa e conteúdo aprovado para leitura real. |
| Leitura e retorno sem perda de dados ou aceite automático | PARCIALMENTE ATENDIDO | PF `:429`; organização `:551`; `DocumentoScreen.tsx:19`; `test-documentos.cjs:95` | Testes simulados preservam campos, endereço confirmado, erros e aceite em ambos os estados; links fora do checkbox; retorno back. | Validar ciclo de vida, botão Android, gestos iOS e leitura de texto oficial nos dispositivos. |
| Versão, data e avaliação da persistência | PARCIALMENTE ATENDIDO | `documentos.ts:3`; `DocumentoScreen.tsx:31`; `cadastro.ts:36`; este relatório | Campos centralizados, metadados condicionais testados; confirmação local existente preservada e contratos investigados. | Versão/data oficiais e definição aprovada de registro/histórico/novo aceite. |
| Tratamento de falha e nova tentativa | ATENDIDO | `documentos.ts:32`; `DocumentoScreen.tsx:36`; `test-documentos.cjs:190` | Pendência diferenciada de erro; testes de conteúdo inválido, exceção, nova leitura e ausência de conteúdo anterior. | Homologação visual/nativa; repetir validação quando houver texto real. |

## Riscos e homologação pendente

O recorte não está pronto para ser declarado integralmente concluído enquanto faltarem os documentos autorizados. A equipe deve confirmar a regra de aceite/persistência. A infraestrutura estática permite leitura offline quando os textos forem publicados; atualização exige nova distribuição e identificação adequada da edição.

Homologar PF e organização com todos os campos/endereço/erros e aceite marcado/desmarcado, abrir ambos documentos, voltar por cabeçalho, botão Android e gesto iOS e continuar o cadastro. Validar que a tela 38 não muda preferências e que a leitura funciona antes da autenticação. Conferir dispositivos pequenos, fontes ampliadas, texto longo, rolagem, contraste, TalkBack/VoiceOver, teclado web e nova tentativa com falha controlada. Sem declaração de aprovação Android/iOS ou GitHub Actions nesta entrega.

## Estado final do Git

O diff comum lista somente arquivos rastreados. Os cinco arquivos novos são inspecionados separadamente e não constam nesse stat enquanto não houver staging.

```text
 .github/workflows/mobile-typescript.yml            |  3 +
 src/mobile/mobile/src/app/_layout.tsx              |  1 +
 .../CadastroOrganizacaoScreen.tsx                  | 68 +++++++++++++---------
 .../CadastroPessoaFisicaScreen.tsx                 | 60 +++++++++++--------
 .../PrivacidadeLocalizacaoScreen.tsx               | 12 +---
 5 files changed, 80 insertions(+), 64 deletions(-)
```

```text
 M .github/workflows/mobile-typescript.yml
 M src/mobile/mobile/src/app/_layout.tsx
 M src/mobile/mobile/src/modules/autenticacao/screens/cadastro-organizacao/CadastroOrganizacaoScreen.tsx
 M src/mobile/mobile/src/modules/autenticacao/screens/cadastro-pessoa-fisica/CadastroPessoaFisicaScreen.tsx
 M src/mobile/mobile/src/modules/perfil/screens/privacidade-localizacao/PrivacidadeLocalizacaoScreen.tsx
?? docs/implementacoes/297-termos-privacidade.md
?? src/mobile/mobile/scripts/test-documentos.cjs
?? src/mobile/mobile/src/app/documentos/
?? src/mobile/mobile/src/modules/documentos/
```

## Entrega manual — comandos sugeridos, não executados

Executar a partir da raiz, após revisar os arquivos:

```powershell
git add -- ".github/workflows/mobile-typescript.yml" "src/mobile/mobile/src/app/_layout.tsx" "src/mobile/mobile/src/app/documentos/[tipo].tsx" "src/mobile/mobile/src/modules/documentos/documentos.ts" "src/mobile/mobile/src/modules/documentos/DocumentoScreen.tsx" "src/mobile/mobile/src/modules/autenticacao/screens/cadastro-pessoa-fisica/CadastroPessoaFisicaScreen.tsx" "src/mobile/mobile/src/modules/autenticacao/screens/cadastro-organizacao/CadastroOrganizacaoScreen.tsx" "src/mobile/mobile/src/modules/perfil/screens/privacidade-localizacao/PrivacidadeLocalizacaoScreen.tsx" "src/mobile/mobile/scripts/test-documentos.cjs" "docs/implementacoes/297-termos-privacidade.md"
git commit -m "feat(documentos): integra leitura compartilhada de termos e privacidade (#297)"
git push -u origin task/297-termos-privacidade
```

## Sugestão de futura Pull Request

Base: `release`. Abrir como rascunho enquanto faltarem conteúdo aprovado e homologação.

Título: `feat(documentos): integrar acessos a termos e privacidade — #297 (recorte 2)`

Descrição sugerida:

> Os cadastros PF/organização exibiam os documentos sem acesso de leitura e a tela 38 mostrava avisos isolados. Esta alteração conecta os três pontos a uma rota pública e fonte local compartilhadas, separa links do checkbox e preserva o aceite explícito e os formulários. Inclui leitura integral, metadados condicionais, retorno, estado de conteúdo oficial pendente e tratamento de erro com nova leitura.
>
> Não foram encontrados textos jurídicos com aprovação para publicação; nenhum conteúdo, versão ou data foi inventado. A disponibilização oficial e a definição de persistência continuam pendentes. Backend, CEP, fotos e dependências preservados.
>
> Validação local: TypeScript sem erros; 100/100 testes, incluindo 17 novos. ESLint indisponível. Android/iOS e checks remotos pendentes. Consulte `docs/implementacoes/297-termos-privacidade.md` para fontes, matriz e limitações.
>
> Relacionada à #297, somente recorte 2, e à #248. Não encerra a issue conjunta.
