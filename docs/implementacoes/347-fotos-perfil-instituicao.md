# Continuidade da PR #347 — foto de perfil e instituição

Data: 06/12/2026. Branch: `task-RF03-foto-perfil`. Referência: issue #343.

## Implementação

- Branch sincronizada com `release` (`3c7b2d2`), sem conflitos.
- A instituição usa a foto da conta CNPJ, editada em Meu perfil. A página institucional recebe `foto_perfil` e baixa a imagem por `GET /instituicoes/{id}/foto`, com Bearer Token e sem cache persistente. A rota só retorna foto de instituição ativa; não permite alteração por terceiros nem expõe fotos de contas pessoais.
- Prévia usa os botões e cores do aplicativo. Permissão negada oferece abrir ajustes, sem exigir permissão ampla antes do seletor nativo. Cancelamento não envia arquivo.
- Falha de envio reconsulta o próprio perfil para recuperar uma versão persistida sem repetir o upload. Erros de conexão e timeout orientam conferir o resultado.
- Testes de foto integrados ao script `test:foto-perfil` e ao Actions.
- Correções de lint já existentes no commit `e7a67c4` reaproveitadas e adaptadas à release e ao fluxo de fotos. Configuração e dependências de lint versionadas; testes de hooks e rascunhos integrados ao CI.

## Verificações executadas

| Verificação | Resultado |
| --- | --- |
| `npm ci --no-audit --no-fund` | Aprovado em instalação própria desta branch |
| `npm run lint -- --no-cache` | Aprovado, zero erros e avisos |
| `npx tsc --noEmit` | Aprovado |
| `node --test scripts/test-*.cjs` | 162 testes aprovados, sem falhas ou skips |
| `npm run test:foto-perfil` | 9 testes aprovados, incluindo prévia/cancelamento, permissão e recuperação |
| `go test ./...` | Aprovado; testes opt-in de banco não são habilitados neste comando |
| `go vet ./...` | Aprovado |
| Bootstrap de CI + 31 migrations em PostgreSQL 17/PostGIS descartável | Aprovado |
| Suítes `internal/perfil`, `internal/oportunidades`, `internal/httpapi` com banco real local | Aprovadas sequencialmente (`-p 1`) para evitar colisão do mesmo CNPJ fictício entre pacotes |

A integração verifica inclusão, substituição, falha preservando foto anterior, concorrência, limpeza, remoção idempotente, CPF e CNPJ. Os novos testes verificam foto institucional e impedem a exposição de fotos pessoais nessa rota.

## Supabase hospedado

Após autorização explícita da Anna, a migration foi aplicada ao projeto BemProximo (`gfysqhlxzamqmylhohgj`). A versão registrada pelo serviço foi `20261206234847`; o arquivo do repositório foi renomeado para essa mesma versão, preservando seu SQL, para evitar reaplicação sob outro identificador.

Verificação posterior confirmou: bucket `fotos-perfil` privado; limite de 5 MiB; somente JPEG/PNG; RLS habilitado nas duas tabelas; política restritiva para `anon` e `authenticated`; sem permissão de SELECT direto para `authenticated`. As referências de imagens de usuários não foram alteradas. O advisor não encontrou novo aviso de segurança além das tabelas deliberadamente fechadas por RLS sem políticas permissivas.

## Validações ainda não comprovadas

- Upload/download/remoção no Storage hospedado: falta `SUPABASE_SECRET_KEY` no arquivo de configuração local disponível. O teste opt-in `TestStoragePerfilReal` está preparado e usa somente objeto sintético, com limpeza ao final. Não foi marcado como aprovado.
- Homologação visual e persistência em nova sessão no iOS/Expo Go: existe simulador iPhone 16e/iOS 26.3, mas os serviços abertos estão em outro checkout e branch (`feat/304-padronizacao-telas`). É necessário servir esta branch para validar este código.
- Android: não executado neste ambiente; cobertura pela equipe.
- Fidelidade ao protótipo e validação final em dispositivo continuam pendentes de evidência. Foram reutilizados o cartão, os tokens e os botões existentes.

O desenvolvimento e os testes automatizados não representam aprovação global para merge. Nenhum teste por persona ou vídeo de dispositivo foi fabricado.

## Revisão adicional dos pontos de imagem

- Detalhes da doação: removido o placeholder literal “foto da doação”; a API retorna a capa atual da publicação vinculada e o mobile usa o componente autenticado existente, com nova tentativa e estado sem foto. Teste de regressão verifica o vínculo e a ausência de imagem.
- Cartões de instituições no Início e Explorar: integrados à rota autenticada da foto institucional. Sem imagem ou instituição indisponível, mantém ícone padrão. Troca de sessão remonta o componente e não usa cache persistente.
- Detalhes públicos e privados de publicações, galerias e editores já utilizavam os componentes reais de imagem. Meu perfil e página institucional já estavam integrados nesta branch.
- Avatares de outras pessoas em conversas, avaliações e participantes permanecem padrão, pois a regra da issue mantém fotos pessoais privadas. Não foi criada uma rota pública de fotos pessoais.
- Após configurar a chave administrativa local: teste opt-in de upload, download e remoção no bucket real aprovado; download de foto de campanha pelo aplicativo retornou HTTP 200. Isso não equivale, isoladamente, a aprovação visual.
- Verificações adicionais: lint e TypeScript aprovados; 163 testes mobile aprovados; testes Go do pacote de doações aprovados. Após retomar controle estável, a conferência visual foi executada no iPhone 16e/iOS 26.3: Perfil → Histórico → Em andamento → Natal com Esperança. A foto real da campanha apareceu na capa de Detalhes da doação, com o indicador Em negociação sobreposto, sem o placeholder anterior. Essa foi uma verificação técnica pelo agente, sem alteração de situação ou de dados da doação. Não houve gravação de vídeo nova.

## Homologação concluída no iOS — 06/07 de dezembro

Foto pessoal autorizada salva com recorte quadrado e preservada após recarga. Cancelamento da confirmação de remoção validado. Na conta institucional fictícia, inclusão, visualização pública autenticada, substituição e remoção executadas; ao final a instituição voltou a não ter foto, e a foto pessoal foi preservada. O registro detalhado e as evidências estão no complemento CT-06/CT-14 do Registro de Testes de Software.

O teste manual encontrou e corrigiu incompatibilidade real do multipart nativo (`Unsupported FormDataPart implementation`). O serviço agora usa File de expo-file-system com expo/fetch, como o fluxo existente de publicações. A seleção inclui recorte quadrado antes da prévia. Os atalhos do próprio perfil no Início e no Mapa foram integrados a AvatarProprio, com consulta ao retomar foco e isolamento por usuário; testes cobrem remoção e resposta de outra conta.

Os itens antes pendentes de configuração do Storage e homologação dos fluxos principais iOS foram exercitados. Permanecem as limitações explicitadas no registro (Android e cenários manuais adicionais); não se afirma aprovação global de todos os critérios ou merge.
