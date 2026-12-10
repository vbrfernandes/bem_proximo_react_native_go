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

O projeto EAS está vinculado à organização `bem-proximo`, slug `bem-proximo`. O perfil `preview` produz um APK assinado e independente do Expo Go. O perfil `production` produz AAB para uma eventual publicação na Google Play. Mantenha o identificador Android e a chave de assinatura nas atualizações; incremente `android.versionCode` para novos lançamentos.

1. Confirme que a API Go hospedada está acessível por HTTPS, que `/health` retorna HTTP 200 e que o backend e as migrations do Supabase correspondem à versão do aplicativo. Não utilize IP local ou localhost no APK distribuído.
2. No painel do projeto Expo, configure as variáveis do ambiente `preview` (consulte `.env.example`): `EXPO_PUBLIC_API_URL` (URL pública da API, sem `/health`), `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `EXPO_PUBLIC_ACCOUNT_DELETION_ENABLED` (mantenha `false` até homologação e habilitação correspondente no backend). Use somente a chave publicável; nunca configure a chave secreta do Supabase, a string PostgreSQL ou credenciais administrativas no mobile. Configure o ambiente `production` separadamente se for gerar AAB.
3. A partir da raiz do repositório, na branch estável que será distribuída:

```bash
cd src/mobile/mobile
npm ci
npm run lint
npx tsc --noEmit
npx expo-doctor
npm run test:cadastro
npm run test:foto-perfil
npx eas-cli@latest login
npx eas-cli@latest project:info
npx eas-cli@latest build --platform android --profile preview
```

Confirme que `project:info` indica `@bem-proximo/bem-proximo` e o ID definido em `app.json`. No primeiro build, se ainda não existir uma chave de assinatura Android para o identificador do app, permita que o EAS gere e gerencie a chave. Não versione o keystore nem suas credenciais.

Quando o build terminar, baixe o APK pela página do Expo e instale em um Android físico. Valide com rede móvel, sem Metro nem backend local: ícone/splash, cadastro e confirmação por código, login, recuperação de senha, perfil, publicações e fotos, doações, conversas e mapa/localização, conforme funcionalidades da versão. Registre falhas e resultados antes de publicar o APK definitivo. O sucesso do build ou do health check, isoladamente, não comprova a integração de todos os fluxos.

Os novos assets Android usam um recorte do símbolo (mãos e coração) da logo já utilizada no aplicativo. A identidade do ícone nativo iOS não integra esta preparação Android.
