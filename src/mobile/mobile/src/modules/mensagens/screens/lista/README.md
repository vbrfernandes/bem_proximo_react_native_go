# UI-B06 — Estado Sem conexão (#247)

Componente reutilizável: `EstadoSemConexao.tsx`.

## Como usar em outras telas

```tsx
import { EstadoSemConexao } from '@/modules/comum/components/EstadoSemConexao';

// `carregando` é o estado da tentativa atual, vindo da própria tela.
if (erroDeRede) {
  return (
    <EstadoSemConexao
      aoTentarNovamente={() => void recarregarDados()}
      tentando={carregando}
    />
  );
}
```

- A tela dona dos dados implementa sua função `recarregarDados`, e não o componente visual.
- O componente não acessa backend, Supabase, localização ou rede por conta própria.
- Durante retry, mantenha o estado de erro visível e passe `tentando={true}`; só exiba sucesso depois de um retorno válido.
- Mantenha busca e filtros no estado da tela ao exibir um erro e repetir a tentativa.
- Se já houver dados úteis em tela, considere exibir aviso sem substituí-los por um erro de página inteira.

## Como testar hoje

Na aba Explorar, o controle `TESTE DE CONEXÃO (MOCK)` aparece somente em builds de desenvolvimento:

- **Normal**: carrega as publicações mockadas.
- **Falha 1 vez**: mostra Sem conexão e a primeira tentativa de retry se recupera.
- **Falha sempre**: todas as tentativas falham, o componente permanece em erro e o botão é reabilitado.

A tela Mensagens reutiliza o componente quando a API de conversas não responde (#224): para ver, desligue o backend e abra a aba Mensagens.

Esta issue não implementa detecção automática de rede nem persistência de preferências.
