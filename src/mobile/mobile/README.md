# Bem Próximo — aplicativo mobile

Aplicativo do Bem Próximo em **React Native + Expo + TypeScript**, utilizando **Expo Router** para as rotas.

## Pré-requisitos

- Node.js e npm instalados e compatíveis com a versão de Expo do projeto;
- Android/iOS com ambiente de execução compatível, ou navegador para a versão web;
- Rede e dependências instaláveis. A disponibilidade do Expo Go depende da compatibilidade com as bibliotecas do projeto.


## Configuração da API Go

O aplicativo utiliza a variável `EXPO_PUBLIC_API_URL` para
acessar a API Go nos fluxos de cadastro, login e perfil.

Crie ou edite o arquivo `.env.local` na pasta `src/mobile/mobile`,
mantendo as demais variáveis de ambiente existentes.

Exemplo para dispositivo físico:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:8080
```

Substitua `192.168.1.10` pelo endereço IPv4 do computador que
está executando o backend.

### Endereços por ambiente

| Ambiente | URL de exemplo |
|---|---|
| Celular físico (Android/iOS) | `http://192.168.1.10:8080` |
| Emulador Android padrão | `http://10.0.2.2:8080` |
| Simulador iOS no mesmo Mac | `http://localhost:8080` |
| Navegador no mesmo computador | `http://localhost:8080` |

Em dispositivos físicos, o celular e o computador devem estar
em redes que permitam a comunicação entre eles.

`localhost` no celular aponta para o próprio dispositivo, não
para o computador que executa a API.

### Comportamento da configuração

- A URL é obrigatória e não possui fallback automático.
- A aplicação aceita URLs HTTP e HTTPS válidas.
- Barras finais são removidas automaticamente.
- Os serviços de cadastro/login e perfil usam o mesmo módulo.
- As chamadas GET/PATCH do perfil possuem timeout de 15 segundos.
- O timeout é informado de maneira diferente de uma falha de rede.

### Iniciar e validar

1. Inicie o backend Go na porta configurada (padrão: 8080).
2. Confirme que a API está acessível pelo endereço escolhido.
3. Inicie o Expo com `npx expo start --clear`.
4. Abra o aplicativo e teste cadastro/login e consulta/edição.
5. Se alterar `.env.local`, recarregue o aplicativo.

A URL da API é pública. Nunca coloque senhas, tokens privados,
chaves secretas ou a string de conexão do PostgreSQL em
variáveis `EXPO_PUBLIC_`.

O arquivo `.env.local` não deve ser versionado.

## Como executar

Na raiz do repositório, acesse a pasta correta do aplicativo (há uma pasta `mobile` dentro de `src/mobile`):

```bash
cd src/mobile/mobile
npm ci
npm start
```

O comando `npm start` inicia o servidor de desenvolvimento Expo. Escolha a plataforma disponibilizada pelo ambiente. Para tentar a execução web diretamente:

```bash
npm run web
```

Para checagem estática de tipos TypeScript:

```bash
npx tsc --noEmit
```

O `package.json` também declara `npm run lint` (`expo lint`). A presença do script não garante que a configuração de lint esteja completa ou que a verificação tenha passado; execute e registre o resultado no seu ambiente.

## Estrutura principal

- `src/app/`: rotas do Expo Router. `index.tsx` direciona para `boas-vindas` (tela pública), `autenticacao/` contém cadastro, login e recuperação de acesso, e `principal/index.tsx` é a tela Início do usuário autenticado.
- `src/modules/autenticacao/`: telas e implementação do fluxo visual de autenticação.
- `src/components/`, `src/styles/`, `src/types/` e `src/mocks/`: componentes comuns, estilos, contratos e dados simulados.
- `assets/`: recursos visuais da aplicação e do template original.

## Estado da implementação e integrações

Parte das telas e componentes é própria do Bem Próximo, mas ainda há material demonstrativo do template do Expo (por exemplo, `src/app/explore.tsx`). Não remova esses arquivos sem verificar referências e issues de tela.

O frontend pode conter fluxos visuais com mocks. **Uma tela navegável não implica cadastro, autenticação ou persistência integrados e homologados em ambiente real.** A configuração do backend Go/Supabase, portas, variáveis de ambiente e instruções do Docker estão no [README geral](../../README.md).

Para registrar uma validação da interface, informe o comando, plataforma, data, rotas verificadas e resultado, usando capturas quando necessário; se não executar, registre o impedimento em vez de informar aprovação.

## APK Android (distribuição interna)

O Bem Próximo pode ser instalado diretamente em um celular Android por meio de um APK assinado, sem Expo Go, Metro, emulador ou backend local. O aplicativo utiliza a API Go publicada no Render e o Supabase Cloud. O perfil `preview` em `eas.json` gera o APK; o perfil `production` gera um AAB para eventual publicação na Google Play.

### 1. Instalar um APK já gerado (sem compilar)

Para apenas utilizar ou avaliar o aplicativo, **não é necessário clonar o repositório, instalar Node.js, possuir uma conta no Expo ou configurar variáveis**.

1. Acesse o [build Android homologado](https://expo.dev/accounts/bem-proximo/projects/bem-proximo/builds/2f67b400-3ec9-4825-832a-99f1d965ce3f) ou obtenha com a equipe a cópia do arquivo `.apk` correspondente. O painel Expo indicou disponibilidade do artefato por 14 dias; preserve uma cópia para a entrega acadêmica. Membros autorizados também podem localizar o build em [Expo — Bem Próximo](https://expo.dev/accounts/bem-proximo/projects/bem-proximo), na seção **Builds**.
2. Abra o link no navegador do celular Android. Na página do build, use **Install** ou a opção de download do artefato. Se estiver no computador, envie o link de instalação ou o arquivo ao celular, ou leia o QR code com o aparelho.
3. Abra o arquivo `.apk` baixado. Se o Android solicitar autorização para instalar aplicativos dessa fonte, permita a instalação para o navegador ou gerenciador de arquivos utilizado. O caminho das configurações varia conforme o fabricante.
4. Confirme a instalação e abra **Bem Próximo** pela lista de aplicativos. Depois, desative a permissão de instalação de fontes desconhecidas se não precisar mais dela.
5. Conecte o aparelho à internet, faça login ou crie uma conta e utilize o aplicativo. Não é necessário manter o computador ligado.

Instale apenas o artefato disponibilizado pela equipe em um canal confiável. A página do projeto Expo pode exigir acesso à organização; o link compartilhável do APK depende das permissões de distribuição configuradas. Um AAB não é instalável diretamente pelo Android.

### 2. Pré-requisitos para gerar um novo APK

- Git, Node.js 24 (versão usada no CI mobile) e npm instalados;
- internet e acesso ao repositório;
- conta Expo com permissão de build no projeto `@bem-proximo/bem-proximo`, incluindo acesso às credenciais de assinatura quando necessário;
- acesso ao ambiente compartilhado do projeto ou orientação de um administrador para configurar as variáveis públicas, caso ainda não estejam cadastradas.

A compilação ocorre na infraestrutura do Expo (EAS Build). Não é necessário instalar Android Studio, SDK Android, Java, Xcode, Docker ou Go para esse build remoto. O avaliador que apenas instalar o APK não precisa de acesso ao painel Expo, Render ou Supabase.

### 3. Obter o código e instalar as dependências

Se ainda não tiver o projeto, execute em um terminal:

```bash
git clone https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo.git
cd pmv-ads-2026-2-e3-proj-mov-t4-bemproximo
git switch main
git pull origin main
cd src/mobile/mobile
npm ci
```

Se já tiver o repositório, entre na raiz, atualize a branch `main` e acesse `src/mobile/mobile`. Utilize a revisão estável que contém a configuração EAS (`eas.json` e `app.json`); enquanto a PR de preparação do APK ainda não estiver integrada à main, os mantenedores podem utilizar a branch `task-preparar-apk-android`. Para reproduzir um build anterior, obtenha o commit registrado na página daquele build. Não use `npm install` para atualizar dependências indiscriminadamente: `npm ci` reproduz o lockfile da revisão.

### 4. Confirmar a API pública e o projeto Expo

A API compartilhada está em:

```text
https://pmv-ads-2026-2-e3-proj-mov-t4-bemproximo.onrender.com
```

Acesse [o endpoint de saúde](https://pmv-ads-2026-2-e3-proj-mov-t4-bemproximo.onrender.com/health) no navegador e confirme HTTP 200 com `status: ok`, PostgreSQL e Supabase Auth conectados. Em caso de indisponibilidade, confirme o estado do serviço com a equipe. O APK não deve apontar para `localhost` ou para um IP da rede local.

Ainda na pasta `src/mobile/mobile`, autentique-se e confira o vínculo:

```bash
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

O projeto oficial deve corresponder a `@bem-proximo/bem-proximo`, com o ID `69980724-1c08-43cf-bb6e-0b6d5dd83fbc`. Se não tiver acesso, solicite um convite à organização. Não crie outro projeto EAS nem altere `owner`, `slug`, `projectId` ou o identificador Android para gerar o APK oficial.

### 5. Conferir as variáveis do ambiente preview

As variáveis públicas são incorporadas ao aplicativo no momento da compilação. No [painel de variáveis de ambiente do Expo](https://expo.dev/accounts/bem-proximo/projects/bem-proximo/environment-variables), selecione Preview. Se os valores já estiverem cadastrados para **Preview**, apenas confira-os. Caso estejam ausentes, um membro autorizado deve adicioná-los com visibilidade **Plain text**:

| Variável | Valor |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | `https://pmv-ads-2026-2-e3-proj-mov-t4-bemproximo.onrender.com` (sem `/health`) |
| `EXPO_PUBLIC_SUPABASE_URL` | `https://gfysqhlxzamqmylhohgj.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do projeto Supabase, obtida em **Settings → API Keys** ou com a equipe |
| `EXPO_PUBLIC_ACCOUNT_DELETION_ENABLED` | `false`, enquanto a exclusão de conta não estiver habilitada e homologada no backend |

Confira os nomes e valores do ambiente:

```bash
npx eas-cli@latest env:list --environment preview
```

O perfil `preview` usa o ambiente `preview`, mesmo quando a API está hospedada em produção. Configurar as variáveis somente em Production não atende ao build APK. Para um eventual AAB, configure também o ambiente `production`. Consulte [`.env.example`](.env.example) para desenvolvimento local; não é necessário criar um arquivo `.env.local` para compilar na nuvem se as variáveis já estiverem no EAS.

Nunca inclua `DATABASE_URL`, `SUPABASE_SECRET_KEY`, `GEOAPIFY_API_KEY`, senhas, tokens ou outras credenciais privadas no aplicativo. Variáveis `EXPO_PUBLIC_` são acessíveis a quem inspeciona o binário.

### 6. Validar e gerar o APK

Execute as verificações na pasta do aplicativo:

```bash
npm run lint
npx tsc --noEmit
npx expo-doctor
npm run test:cadastro
npm run test:foto-perfil
npm audit --omit=dev
```

Analise erros e alertas antes de distribuir novos builds. Um aviso de Xcode local não impede por si só um build Android remoto; não use `npm audit fix --force` nem altere o SDK sem avaliar compatibilidade. Registre os resultados reais das verificações, sem presumir aprovação.

Inicie a compilação:

```bash
npx eas-cli@latest build --platform android --profile preview
```

Confirme o projeto e use a assinatura Android existente. O identificador definitivo é `br.com.bemproximo.app` (versão inicial `1.0.0`, `versionCode: 1`). Se ainda não houver uma assinatura oficial, somente um mantenedor autorizado deve permitir ao EAS gerar a primeira keystore. Para novos lançamentos, preserve o identificador e a chave de assinatura e incremente `android.versionCode`. Não versione a keystore ou suas credenciais.

Acompanhe o build pelo terminal ou pela seção **Builds** do Expo. Ao concluir com sucesso, abra a página indicada, baixe o arquivo `.apk` e siga as instruções de instalação da seção 1. Registre o link do build e o commit de origem para permitir rastreabilidade. O EAS está sujeito às permissões e aos limites da conta utilizada.

### 7. Homologação e solução de problemas

Após instalar, teste em Android físico, de preferência sem Metro ou backend local: ícone, splash, abertura, cadastro e confirmação por código, login, recuperação de senha, perfil, publicações e fotos, doações, conversas e mapa/localização. Registre a data, o build, o commit, o modelo do aparelho, a versão Android e eventuais falhas.

| Sintoma | Verificação |
| --- | --- |
| Não encontra o projeto ou não tem permissão | Verifique `whoami`, `project:info` e o acesso à organização Expo. |
| Falha de comunicação com a API | Verifique internet, endpoint `/health` e as variáveis Preview utilizadas no build. |
| Android recusa a instalação | Confira se o arquivo é um APK compatível, se a fonte foi autorizada e se existe uma instalação com assinatura diferente. Não desinstale uma versão existente sem considerar a perda de dados locais. |
| APK não reflete mudanças no código ou nas variáveis | Confirme o commit e os valores do ambiente no build; mudanças nesses dados requerem um novo build para serem incorporadas ao APK. |

**Registro da primeira homologação (10/12/2026):**

| Item | Resultado |
| --- | --- |
| Build EAS | [2f67b400-3ec9-4825-832a-99f1d965ce3f](https://expo.dev/accounts/bem-proximo/projects/bem-proximo/builds/2f67b400-3ec9-4825-832a-99f1d965ce3f) — Succeeded |
| Perfil / ambiente | `preview` / `preview` |
| Artefato | APK Android para distribuição interna |
| Commit de origem | `5c3775150ded095da65a1007dc7a037139d0953f` |
| Versão | 1.0.0 (versionCode 1), Expo SDK 57 |
| Aparelho | Samsung Galaxy S22 Ultra |
| Sistema | Android 16 |
| Instalação e testes funcionais | Aprovados conforme relato da responsável; nenhuma falha relatada |
| Ambiente de execução | APK independente, sem Metro e sem backend local, conforme confirmação da responsável |
| Histórico de distribuição | Primeiro APK distribuído do projeto, conforme confirmação da responsável |

O APK homologado foi compilado antes das atualizações de dependências da PR #384, posteriormente integrada à branch de preparação do APK. A equipe optou por manter o instalador já homologado na entrega; o teste não comprova a execução das alterações posteriores. Preserve o arquivo original e o vínculo com seu commit.

Os assets Android usam o símbolo (mãos e coração) da logo oficial. O esquema de URL configurado é `bemproximo`; a confirmação e recuperação de conta utilizam código por e-mail. Verifique eventuais redirecionamentos externos antes de alterar esse esquema. A identidade nativa iOS, o AAB e a publicação na Play Store não fazem parte desta entrega Android.

### Referências oficiais

- [Expo — gerar APK para dispositivos Android](https://docs.expo.dev/build-reference/apk/)
- [Expo — distribuição interna e instalação](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/)
- [Expo — configurar variáveis de ambiente](https://docs.expo.dev/eas/environment-variables/manage/)
