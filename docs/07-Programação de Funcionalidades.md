# Programação de Funcionalidades

<span style="color:red">Pré-requisitos: <a href="2-Especificação do Projeto.md"> Especificação do Projeto</a></span>, <a href="3-Projeto de Interface.md"> Projeto de Interface</a>, <a href="4-Metodologia.md"> Metodologia</a>, <a href="3-Projeto de Interface.md"> Projeto de Interface</a>, <a href="5-Arquitetura da Solução.md"> Arquitetura da Solução</a>

Implementação do sistema descritas por meio dos requisitos funcionais e/ou não funcionais. Deve relacionar os requisitos atendidos os artefatos criados (código fonte) além das estruturas de dados utilizadas e as instruções para acesso e verificação da implementação que deve estar funcional no ambiente de hospedagem.

Para cada requisito funcional, pode ser entregue um artefato desse tipo

> **Links Úteis**:
>
> - [Trabalhando com HTML5 Local Storage e JSON](https://www.devmedia.com.br/trabalhando-com-html5-local-storage-e-json/29045)
> - [JSON Tutorial](https://www.w3resource.com/JSON)
> - [JSON Data Set Sample](https://opensource.adobe.com/Spry/samples/data_region/JSONDataSetSample.html)
> - [JSON - Introduction (W3Schools)](https://www.w3schools.com/js/js_json_intro.asp)
> - [JSON Tutorial (TutorialsPoint)](https://www.tutorialspoint.com/json/index.htm)
## Referência aos padrões de codificação

Os padrões efetivamente utilizados e as convenções de organização, formatação, tratamento de erros, configuração e versionamento da Etapa 3 estão documentados na seção [Estratégia de Organização de Codificação](03-Metodologia.md#estratégia-de-organização-de-codificação). Esta referência deverá ser mantida durante o preenchimento completo deste documento na issue #121.


## Scripts SQL DML (Etapa 3)

A issue [#120](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/120) documenta exemplos de `INSERT`, `SELECT`, `UPDATE` e `DELETE` compativeis com o modelo fisico PostgreSQL/Supabase. Os scripts estao em [`src/supabase/dml/`](../src/supabase/dml/), com [instrucoes, ordem, pre-requisitos e limites](../src/supabase/dml/README.md).

A validacao automatizada usa exclusivamente PostgreSQL/PostGIS descartavel no GitHub Actions, aplica as migrations de `src/supabase/migrations/`, executa os scripts com `ON_ERROR_STOP=1` e faz `ROLLBACK`. Nao insere dados no Supabase compartilhado. Consultas de cadastro e perfil ja possuem implementacoes no backend Go; exemplos de publicacoes/interacoes demonstram o esquema e nao devem ser confundidos com funcionalidades de API/tela concluídas. As evidencias de execucao devem ser consultadas nos logs da workflow de seguranca do Supabase.

**Evidencia registrada:** [GitHub Actions #42404595758](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/actions/runs/42404595758), concluido com sucesso em 07/11/2026; os tres scripts DML retornaram `OK` apos `ROLLBACK`, e a regressao de seguranca tambem foi aprovada.
