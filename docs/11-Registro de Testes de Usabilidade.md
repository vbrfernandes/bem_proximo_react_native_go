# Registro de Testes de Usabilidade

Baseado no [Plano de Testes de Usabilidade](10-Plano%20de%20Testes%20de%20Usabilidade.md). Acompanhamento: [issue #127](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/127).

## Sessão e personas

Em 08/11/2026, uma única pessoa operou o aplicativo no iPhone 16e simulado, com iOS 26.3, Expo Go 57.0.9 e código da `release` no commit `7c8662027b8864396e2301c3c002130c68bcd027`. As personas abaixo são **fictícias**, autorizadas para organizar as tarefas; não representam participantes recrutados, entrevistas nem opiniões coletadas.

| Persona simulada | Tarefa |
| --- | --- |
| Ana, pessoa física doadora, iniciante em aplicativos | Encontrar o cadastro CPF e entender os campos obrigatórios. |
| Instituto Horizonte, organização fictícia | Encontrar o cadastro CNPJ e identificar os campos obrigatórios. |
| Bruno, pessoa física com conta existente | Encontrar login e recuperação de senha. |

A gravação contínua tem 67 segundos, iniciada na tela de recuperação. Tempo por persona, quantidade de cliques por tarefa, satisfação e percentual de conclusão sem ajuda **não foram medidos**. Não houve feedback verbal de usuário real.

<video controls width="360" src="evidencias-testes/execucao-ios-release-2026-11-08.mp4"></video>

[Abrir a gravação da sessão](evidencias-testes/execucao-ios-release-2026-11-08.mp4).

Uma [gravação complementar](evidencias-testes/validacoes-cadastro-ios-2026-11-08.mp4) mostra a troca do tipo de organização de Empresa para ONG e mais mensagens de validação. A sessão continua sendo operada por uma única pessoa; ela não acrescenta feedback de participantes reais.

## Registro por cenário

### TU-01 — Cadastro de usuário

Tarefa planejada: escolher o tipo de conta e concluir um cadastro. A sessão cobriu escolha e tentativa de envio vazio; nenhuma conta foi criada.

| Persona | Tempo | Cliques | Conclusão | Erros de interação | Observação da sessão |
| --- | --- | --- | --- | --- | --- |
| Ana | Não aferido | Não aferido | **Parcial**: chegou ao formulário CPF. | Nenhum erro de navegação observado; o envio vazio foi intencional. | “Pessoa física” e campos principais estavam identificados. O aviso geral e as mensagens por campo orientaram a correção. |
| Instituto Horizonte | Não aferido | Não aferido | **Parcial**: chegou ao formulário CNPJ pela opção Empresa. | Nenhum erro de navegação observado; o envio vazio foi intencional. | Campos obrigatórios e mensagens apareceram após o envio vazio. |

O cadastro completo ainda depende de integração. Evidência: [vídeo](evidencias-testes/execucao-ios-release-2026-11-08.mp4), parte final.

### TU-02 — Acesso e recuperação de senha

Tarefa planejada: realizar login e localizar recuperação. A sessão cobriu a navegação e a validação do e-mail; login real não foi testado.

| Persona | Tempo | Cliques | Conclusão | Erros de interação | Observação da sessão |
| --- | --- | --- | --- | --- | --- |
| Bruno | Não aferido | Não aferido | **Parcial**: encontrou login e recuperação. | Nenhum erro de navegação observado; envios vazios e malformados foram intencionais. | “Esqueci minha senha” foi localizado. Os erros de e-mail vazio e formato inválido foram específicos. Um formato válido exibiu aviso de que o link ainda não é enviado. |

Login completo e envio do link continuam em implementação. Evidência: [vídeo](evidencias-testes/execucao-ios-release-2026-11-08.mp4), início.

## Cenários ainda indisponíveis

| Cenário | Situação |
| --- | --- |
| TU-03 — Localização de necessidades | Bloqueado: listagens reais ainda em implementação. |
| TU-04 — Pesquisa e filtros | Bloqueado: pesquisa e filtros ainda em implementação. |
| TU-05 — Detalhes e mapa | Bloqueado: detalhes e mapa ainda em implementação. |
| TU-06 — Criação de publicação | Bloqueado: necessidade e oferta ainda em implementação. |
| TU-07 — Criação de campanha | Bloqueado: campanha ainda em implementação. |
| TU-08 — Gerenciamento de publicações | Bloqueado: edição e cancelamento ainda em implementação. |
| TU-09 — Comunicação entre usuários | Bloqueado: mensagens ainda em implementação. |
| TU-10 — Acompanhamento de doações | Bloqueado: doações e histórico ainda em implementação. |
| TU-11 — Avaliação e reporte | Bloqueado: avaliações e denúncias ainda em implementação. |
| TU-12 — Gerenciamento de conta | Bloqueado nesta sessão: requer login de teste e integração do perfil para validação completa. |

## Avaliação

As rotas públicas permitiram chegar aos formulários previstos, e as mensagens de erro foram visíveis. A sessão mostra que o operador conseguiu localizar esses caminhos, mas não mede a facilidade de uso por público externo. Após a integração, repetir com participantes reais ou integrantes distintos, tarefas cronometradas, cliques contados, comentários registrados e nota de satisfação dada pelo próprio participante.
