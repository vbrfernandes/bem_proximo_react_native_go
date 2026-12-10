# Scripts SQL DML — DOC-BD01 / issue #120

Esta pasta apresenta exemplos **DML** (`INSERT`, `SELECT`, `UPDATE`, `DELETE`) para as estruturas da Etapa 4 do Bem Próximo. O **DDL** permanece exclusivamente nas migrations de `src/supabase/migrations/`; estes exemplos nao criam nem alteram tabelas.

## Seguranca e pre-requisitos

- **Somente testes em banco descartavel chamado `bemproximo_ci`.** Os arquivos bloqueiam outro nome de banco. Nao usar o banco compartilhado Supabase Cloud, producao ou dados reais.
- Requer PostgreSQL/PostGIS e **todas** as migrations de `src/supabase/migrations/` aplicadas, na ordem.
- A fixture `src/supabase/tests/fixtures/ci_auth.sql` prepara um `auth.users` minimo no banco descartavel; `ci_event_trigger.sql` prepara a simulacao de Cloud antes da migration de seguranca. A workflow de CI existente ja faz isso.
- Os scripts criam identidades **ficticias** no `auth.users` *dentro da transacao*, para satisfazer as FKs de `public.usuario`. Sao apenas testes de integridade PostgreSQL, nao criam senhas, sessoes, autenticacao real ou usuarios no Supabase Auth remoto.
- Cada arquivo e **independente**, abre `BEGIN`, executa DML e verificacoes (`RAISE EXCEPTION` em falhas), encerra com `ROLLBACK` e confere que os registros desapareceram.
- Os e-mails usam `example.org` e demais dados sao sintéticos para demonstracao; documentos numericos sao apenas dados de teste. Nao empregar como cadastros reais.

## Scripts e finalidade

| Ordem | Arquivo | Cenarios |
| --- | --- | --- |
| 1 | `01_contas_enderecos.sql` | PF, PJ, instituição, edição de perfil, troca de endereço principal, preferências, exclusão lógica e DELETE de endereço |
| 2 | `02_catalogo_publicacoes.sql` | Catálogo, publicações e itens; cancelamento com motivo, histórico e DELETE com cascata |
| 3 | `03_interacoes.sql` | Conversas, mensagens, negociação e confirmação; início de doação, denúncias, avaliações e duplicidade |
| 4 | `04_fotos.sql` | Fotos de publicações (metadados, ordem, tipo e tamanho), filas de limpeza do Storage, idempotência e operações de envio, bloqueio de doação com fotos pendentes e foto de perfil (troca e exclusão da conta) |

As operacoes de publicacoes e interacoes mostram o **modelo fisico**, nao comprovam que suas telas ou rotas HTTP ja foram finalizadas. Para cadastro e perfil, os repositórios Go e respectivos testes de integracao estao em `src/backend/internal/usuarios` e `src/backend/internal/perfil`.

## Execucao e evidencias

O GitHub Actions `Segurança das funções Supabase` prepara automaticamente um container `postgis/postgis:17-3.6`, aplica todas as migrations e executa os quatro arquivos com `psql -v ON_ERROR_STOP=1`. Os logs exibem consultas e a linha final `OK: ... ROLLBACK` de cada script. Qualquer erro ou `RAISE EXCEPTION` reprova o job.

Para testar manualmente em um **container PostgreSQL descartavel ja preparado com as migrations**, desde a raiz do repositorio:

```bash
for arquivo in src/supabase/dml/*.sql; do
  docker exec -i NOME_DO_CONTAINER psql -X -U postgres -d bemproximo_ci -v ON_ERROR_STOP=1 < "$arquivo"
done
```

**Nao usar `supabase db push` para esses exemplos.** Eles sao scripts demonstrativos reversiveis, nao migrations ou seeds persistentes. Os logs do job GitHub Actions constituem evidencias de execução apos uma corrida aprovada. Os arquivos SQL isoladamente nao comprovam que o teste foi executado.

## Evidencia verificada — 07/11/2026

[GitHub Actions, execucao #42404595758](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/actions/runs/42404595758): job **Migracoes e regressao dos triggers** concluido com sucesso em PostgreSQL/PostGIS descartavel. Os logs confirmam o `ROLLBACK` e os resultados dos três primeiros scripts:

- `OK: cadastro/perfil/endereco testados com ROLLBACK`;
- `OK: catalogo e publicacoes testados com ROLLBACK`;
- `OK: interacoes testadas com ROLLBACK`.

A verificacao de seguranca de funcoes, grants e triggers tambem foi aprovada na mesma execucao.

## Validação local — 29/11/2026

As 27 migrations, os três DML revisados e `src/supabase/tests/security_functions.sql` foram executados com `ON_ERROR_STOP=1` em PostgreSQL/PostGIS descartável (`postgis/postgis:17-3.6`), usando as fixtures da CI. Os três scripts concluíram com `OK` após `ROLLBACK`; a regressão de segurança também passou. Nenhum DML foi executado no banco compartilhado.

Os exemplos demonstram persistência e restrições do banco. Autorização, elegibilidade, transições e controle de saldo da API exigem seus próprios testes.

## Validação local — 10/12/2026

As 31 migrations e os quatro DML (incluindo `04_fotos.sql`) foram executados com `ON_ERROR_STOP=1` em PostgreSQL/PostGIS descartável (`postgis/postgis:17-3.6`), com as fixtures da CI. Os quatro scripts concluíram com `OK` após `ROLLBACK`. Nenhum DML foi executado no banco compartilhado. O `04_fotos.sql` não cria arquivos no Supabase Storage: o bucket e os objetos são tratados pela API.
