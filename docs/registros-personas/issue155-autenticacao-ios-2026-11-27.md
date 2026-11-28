# Issue #155 — CT-04 e CT-05 — 27/11/2026

[Issue #155 — Registro dos testes de autenticação](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/issues/155), atribuída a `annanrod`.

## Sessão

| Campo | Registro |
| --- | --- |
| Requisito e caso de uso | RF-02 — Confirmação e autenticação; caso de uso documentado “Confirmar conta e autenticar”; ator Usuário. |
| Persona | Juliana Silva, pessoa física doadora, 38 anos, assistente administrativa, Rio de Janeiro, mãe de dois filhos. Familiaridade tecnológica não especificada no documento da persona. |
| Objetivo | Confirmar a conta e conseguir acesso para acompanhar suas doações; após tentativa com senha incorreta, iniciar a recuperação de acesso. |
| Método | Avaliação simulada por persona conduzida pelo agente. Não houve pesquisa com participante humano nem atribuição de satisfação ou emoções à persona. |
| Ambiente | 27/11/2026; simulador iPhone 16e, iOS 26.3, Expo Go; branch `release`, checkout `b404eba77470b807b9607eb4db73813554ebb18e`. Serviços já iniciados pela usuária; app reaberto após a troca para release. SHA servido não confirmado por um endpoint independente. |
| Pré-condições | Nova conta fictícia da mesma persona; caixa temporária exclusiva no Invertexto, CPF sintético gerado no 4Devs e endereço fictício no Rio. Cadastro preparado fora dos vídeos por ser pré-condição; termos aceitos após autorização específica da usuária. |
| Dados | Credencial exclusiva e temporária, sem senha, código ou token neste registro. Mesma persona em ambos os casos. Para a regravação final do CT-05, a identidade descartável foi recriada pelo painel administrativo, com o mesmo e-mail e confirmação automática; essa preparação não foi usada para aprovar o CT-04. Todas as identidades foram removidas ao encerrar; credenciais não salvas. |

## CT-04 — Confirmar e-mail e entrar com a conta

| Campo | Registro |
| --- | --- |
| Referência | CT-04, RF-02, issue #155; plano `docs/08-Plano de Testes de Software.md`. |
| Esperado | Confirmar o e-mail cadastrado e acessar o aplicativo com credenciais corretas. |
| Executado | Na tela Confirme seu e-mail, consultar mensagem de confirmação no Invertexto; inserir e confirmar o código real; observar acesso à tela inicial. Encerrar a sessão e realizar login independente com o mesmo e-mail e a senha correta. |
| Obtido | Código recebido e aceito; confirmação abriu a tela inicial com “Olá, Juliana!”. Após sair, login com credenciais corretas abriu novamente a tela inicial com “Olá, Juliana!”. Consulta de leitura ao Supabase, antes da limpeza, confirmou `email_confirmed_at` e `last_sign_in_at` preenchidos e perfil correspondente cadastrado. |
| Situação | **Aprovado** para confirmação e login válido no ambiente iOS executado. |
| Evidência | [Vídeo do CT-04](../evidencias-testes/issue155-ios-2026-11-27/ct04-confirmacao-login-ios-2026-11-27.mp4). |
| Edição da evidência | Vídeo reúne cinco segundos da tela anterior à confirmação e a gravação posterior à validação, seguida de logout e login independente. A leitura, entrada e envio do código real ficaram fora da gravação; há um corte entre a tela de confirmação e o resultado. O vídeo termina no retorno autenticado, antes do aviso nativo para salvar senha. Consulta ao Supabase foi de leitura e não foi filmada. |

## CT-05 — Senha incorreta e início da recuperação de acesso

| Campo | Registro |
| --- | --- |
| Referência | CT-05, RF-02, issue #155; plano `docs/08-Plano de Testes de Software.md`. |
| Esperado | Informar a falha de autenticação e permitir iniciar a recuperação de senha. |
| Executado | Sem sessão ativa, informar o e-mail de uma identidade existente da mesma persona e senha propositalmente incorreta; tocar Entrar; ler e fechar o alerta; abrir Esqueci minha senha; informar o e-mail e tocar Enviar código. |
| Obtido | App rejeitou o acesso com “Não foi possível entrar” e “E-mail ou senha incorretos.”. A opção Esqueci minha senha abriu Recuperar senha. A solicitação concluiu na tela Confirme o código, com mensagem neutra e reenvio temporariamente bloqueado com contagem regressiva. |
| Situação | **Aprovado** para a falha de autenticação e o início da recuperação previstos no CT-05. |
| Evidência | [Vídeo do CT-05](../evidencias-testes/issue155-ios-2026-11-27/ct05-login-incorreto-recuperacao-ios-2026-11-27.mp4). Regravação contínua do cenário, iniciada no login com e-mail e senha incorreta já preenchidos, encerrada na solicitação do código; senha oculta. A captura anterior com aviso sobreposto do iOS não integra esta evidência. |

## Conclusão da issue

CT-04 e CT-05 foram executados e registrados separadamente, com evidências de sucesso e erro. Nenhum bloqueio permaneceu no escopo dos dois casos documentados. A aprovação é restrita ao ambiente e aos resultados registrados; não declara cobertura Android. Os materiais publicados nesta sessão abrangem os dois casos da #155. O histórico de 08/11/2026 já existente nos documentos do projeto foi preservado.
