# CT-05 / TU-02 — Recuperação de acesso (registro parcial)

| Campo | Registro |
| --- | --- |
| Requisito/issues | RF-02 / #155; TU-02 / #236 |
| Data/ambiente | 10/12/2026; simulador iPhone 16e / iOS 26.3, Expo Go; backend Go 8091 saudável; Expo 8082 |
| Versões | Backend iniciado na release b4ad19131c7ae06f55ea581ab93ce243fff29ea6. Checkout servido pelo Metro na preparação: docs/video-apresentacao-projeto, 2bdfe52d5023d3c0345214feba521409637a37f2. Versões posteriores não foram retestadas nesta gravação |
| Massa | Conta PF de teste fornecida pela usuária. Máscaras de e-mail aplicadas; captura complementar de reenvio retirada por apontamento de exposição residual. Nenhuma senha ou código recebido por e-mail foi gravado |
| Obtido — inválido | Código fictício 000000 rejeitado com Código incorreto, expirado ou já utilizado. Confira o e-mail ou peça um novo código. A etapa de nova senha não foi liberada |
| Obtido — reenvio | Reenviar código exibiu Aguarde e voltou à etapa de código com contador; primeira observação após término mostrou 50s. Configuração do cliente usa 60s |
| Situação | PARCIAL no CT-05; recuperação concluída com etapa sensível manual não gravada e verificação posterior dos logins |
| Pendências | Código realmente expirado, reutilização e controle de outra conta ainda não executados. Mensagem conjunta do código inválido não comprova esses cenários |
| TU-02 | Sessão assistida: usuária informou ter validado o código e redefinido a senha pessoalmente, fora de gravação. Agente verificou depois o login com a nova senha e rejeição da anterior. Feedback real: tudo claro, sem dificuldade, satisfação 5/5. Tempo total e toques humanos não aferidos; não inventados. |

| Prévia clicável | Cenário | Resultado e arquivo |
| --- | --- | --- |
| [Assistir ao vídeo](../../videos-teste-CT-05/CT-05-01-codigo-invalido-reenvio-ios.mp4) | Código inválido e reenvio | PARCIAL global. [Assistir / baixar MP4](../../videos-teste-CT-05/CT-05-01-codigo-invalido-reenvio-ios.mp4) |

Cópia final 720 pixels de largura, 30 fps, sem áudio. Faixa preta em y=1000..1399 do original durante todo o vídeo para ocultar o endereço de e-mail; sem cortes temporais solicitados. Originais somente locais. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação.

## Continuação após redefinição manual

A usuária informou que conseguiu redefinir a senha. A definição e o código real ficaram fora da gravação. O agente conferiu o preenchimento exato das credenciais antes de gravar as tentativas, sem expor seus valores nas evidências.

| Cenário | Obtido | Situação |
| --- | --- | --- |
| Senha anterior | Não foi possível entrar / E-mail ou senha incorretos | APROVADO no cenário |
| Senha redefinida | Login abriu Início com Olá, Anna!, sessão ativa | APROVADO no cenário |
| TU-02, feedback | Usuária relatou que tudo ficou claro, não houve dificuldade; satisfação 5/5 | Recuperação concluída em sessão assistida, com etapa sensível manual não gravada |

| Prévia clicável | Cenário | Arquivo |
| --- | --- | --- |
| [Assistir ao vídeo](../../videos-teste-CT-05/CT-05-02-senha-anterior-ios.mp4) | Rejeição da senha anterior | [Assistir / baixar](../../videos-teste-CT-05/CT-05-02-senha-anterior-ios.mp4) |
| [Assistir ao vídeo](../../videos-teste-CT-05/CT-05-03-login-nova-senha-ios.mp4) | Login com senha redefinida e sessão ativa | [Assistir / baixar](../../videos-teste-CT-05/CT-05-03-login-nova-senha-ios.mp4) |

Tratamento adicional: vídeo 02 recebeu faixa opaca y=800..1099 do original para ocultar o e-mail. Vídeo 03 recebeu faixa y=800..1549 para ocultar o e-mail no login e no aviso de atualização do preenchimento automático; foto de perfil oculta em x=950..1149, y=150..359. O aviso do sistema foi dispensado por Agora Não, sem salvar a nova senha no preenchimento automático. Captura complementar de reenvio retirada desta entrega por apontamento de exposição residual; demais mídias não reinspecionadas nesta revisão. Não há valores de senha nem códigos reais neste registro. Originais somente locais. Revisão integral dos vídeos finais confirmada pela usuária em 10/12/2026, com autorização de publicação.

Feedback final da usuária: positivo, satisfação 5/5; vídeos finais integralmente revisados e publicação autorizada em 10/12/2026.

../../videos-teste-CT-05/CT-05-01-codigo-invalido-reenvio-ios.mp4: 87.366667 s; 649912 bytes.

../../videos-teste-CT-05/CT-05-02-senha-anterior-ios.mp4: 24.4 s; 215987 bytes.

../../videos-teste-CT-05/CT-05-03-login-nova-senha-ios.mp4: 62.3 s; 504995 bytes.


## Reavaliação de privacidade

A captura `screenshots/ct05-reenvio-sanitizado.png` foi retirada da árvore proposta para integração; o cenário permanece documentado pelo vídeo e pela matriz. Não foi possível confirmar se o endereço exposto é fictício nem reinspecionar as demais mídias. A retirada não apaga o blob dos commits anteriores: a exposição histórica permanece pendente de avaliação. Os demais arquivos binários permanecem inalterados; não houve nova execução.
