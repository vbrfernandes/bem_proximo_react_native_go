# Bem Próximo — aplicativo mobile

Aplicativo do Bem Próximo em **React Native + Expo + TypeScript**, utilizando **Expo Router** para as rotas.

## Pré-requisitos

- Node.js e npm instalados e compatíveis com a versão de Expo do projeto;
- Android/iOS com ambiente de execução compatível, ou navegador para a versão web;
- Rede e dependências instaláveis. A disponibilidade do Expo Go depende da compatibilidade com as bibliotecas do projeto.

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
