/* global __dirname */
// Serviço real com I/O controlado, sem gravar dados em ambiente compartilhado.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const publicacao = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const usuario = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const responsavel = 'cccccccc-cccc-4ccc-cccc-cccccccccccc';
const conversaId = 'dddddddd-dddd-4ddd-dddd-dddddddddddd';
const resposta = () => ({
  id: conversaId,
  publicacao: { id: publicacao, titulo: 'Cestas', local: 'Centro' },
  participante: {
    usuario_id: responsavel,
    nome: 'Pessoa',
    perfil_verificado: false,
  },
});
const pendente = () => {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
function carregar(arquivo, dependencias, globals = {}) {
  const codigo = ts.transpileModule(
    fs.readFileSync(path.resolve(__dirname, '../src', arquivo), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
  const exports = {};
  vm.runInNewContext(codigo, {
    exports,
    AbortController,
    setTimeout,
    clearTimeout,
    require: (nome) => {
      if (!(nome in dependencias))
        throw new Error(`Dependência não simulada: ${nome}`);
      return dependencias[nome];
    },
    ...globals,
  });
  return exports;
}
function servico(requisitar, globals = {}) {
  let evento;
  const chamadas = [];
  const api = carregar(
    'modules/mensagens/services/conversas.ts',
    {
      '@/modules/autenticacao/services/apiPerfil': {
        requisitar: async (...args) => {
          chamadas.push(args);
          return requisitar(...args);
        },
      },
      '@/modules/autenticacao/services/supabaseClient': {
        supabase: {
          auth: {
            getSession: async () => ({
              data: {
                session: { user: { id: usuario }, access_token: 'sintetico' },
              },
            }),
            onAuthStateChange: (cb) => {
              evento = cb;
            },
          },
        },
      },
    },
    globals,
  );
  return { ...api, chamadas, trocarConta: () => evento('SIGNED_OUT', null) };
}
test('normaliza UUID e reabre a conversa retornada pela API', async () => {
  const api = servico(async () => ({ ok: true, dados: resposta() }));
  assert.equal(
    await api.abrirConversaDaPublicacao(publicacao.toUpperCase()),
    conversaId,
  );
  assert.equal(await api.abrirConversaDaPublicacao(publicacao), conversaId);
  assert.equal(api.chamadas[0][0], '/conversas');
  assert.equal(JSON.parse(api.chamadas[0][1].body).publicacao_id, publicacao);
  assert.equal(
    api.conversaEmCache(conversaId).participante.usuario_id,
    responsavel,
  );
  await assert.rejects(api.abrirConversaDaPublicacao('pedido-1'), {
    motivo: 'validacao',
  });
  assert.equal(api.chamadas.length, 2);
});
for (const [codigo, motivo] of [
  ['PUBLICATION_NOT_FOUND', 'publicacao'],
  ['VALIDATION_ERROR', 'validacao'],
  ['UNAUTHENTICATED', 'sessao'],
  ['FORBIDDEN', 'conta'],
]) {
  test(`erro ${codigo} não abre nem guarda conversa`, async () => {
    const api = servico(async () => ({
      ok: false,
      erro: { tipo: 'api', codigo },
    }));
    await assert.rejects(api.abrirConversaDaPublicacao(publicacao), { motivo });
    assert.equal(api.conversaEmCache(conversaId), undefined);
  });
}
for (const [nome, alterar] of [
  [
    'ID simulado',
    (c) => {
      c.id = 'pedido-1';
    },
  ],
  [
    'outra publicação',
    (c) => {
      c.publicacao.id = responsavel;
    },
  ],
  [
    'próprio participante',
    (c) => {
      c.participante.usuario_id = usuario;
    },
  ],
  [
    'participante inválido',
    (c) => {
      c.participante.usuario_id = 'invalido';
    },
  ],
]) {
  test(`rejeita ${nome} na resposta`, async () => {
    const c = resposta();
    alterar(c);
    const api = servico(async () => ({ ok: true, dados: c }));
    await assert.rejects(api.abrirConversaDaPublicacao(publicacao), {
      motivo: 'servidor',
    });
    assert.equal(api.conversaEmCache(conversaId), undefined);
  });
}
test('cancelamento e troca de conta descartam resposta tardia', async () => {
  for (const cancelar of [true, false]) {
    const espera = pendente();
    const api = servico(() => espera.promise);
    const controller = new AbortController();
    const abrir = api.abrirConversaDaPublicacao(publicacao, controller.signal);
    await new Promise(setImmediate);
    if (cancelar) controller.abort();
    else api.trocarConta();
    espera.resolve({ ok: true, dados: resposta() });
    await assert.rejects(abrir, { motivo: cancelar ? 'conexao' : 'sessao' });
    assert.equal(api.conversaEmCache(conversaId), undefined);
  }
});
test('timeout não simula sucesso e permite nova tentativa', async () => {
  let primeira = true;
  const api = servico(
    async (_rota, { signal }) => {
      if (!primeira) return { ok: true, dados: resposta() };
      primeira = false;
      await new Promise((resolve) =>
        signal.addEventListener('abort', resolve, { once: true }),
      );
      return { ok: false, erro: { tipo: 'conexao' } };
    },
    { setTimeout: (cb) => setTimeout(cb, 0) },
  );
  await assert.rejects(
    api.abrirConversaDaPublicacao(publicacao),
    /demorou demais/,
  );
  assert.equal(api.conversaEmCache(conversaId), undefined);
  assert.equal(await api.abrirConversaDaPublicacao(publicacao), conversaId);
});
function tela() {
  const refs = [],
    estados = [],
    navegacoes = [],
    chamadas = [];
  let indiceRef, indiceEstado, efeito;
  let parametros = { tipo: 'pedido', id: publicacao };
  const jsx = (type, props) => ({ type, props });
  const oportunidade = {
    id: publicacao,
    tipo: 'pedido',
    itens: [{ id: 'item-1', nome: 'Arroz', quantidade: 2, unidade: 'kg', categoria: 'Alimentos', prioridade: 'ALTA' }],
    categoria: 'Alimentos',
    descricao: '   ',
    titulo: 'Cestas',
    status: 'ATIVA',
    local: 'Centro',
  };
  const api = carregar('app/oportunidades/[tipo]/[id].tsx', {
    react: {
      useCallback: (f) => f,
      useRef: (valor) => (refs[indiceRef++] ||= { current: valor }),
      useState: (valor) => {
        const i = indiceEstado++;
        if (!(i in estados)) estados[i] = valor;
        return [
          estados[i],
          (v) => {
            estados[i] = typeof v === 'function' ? v(estados[i]) : v;
          },
        ];
      },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'expo-router': {
      router: { push: (v) => navegacoes.push(v) },
      useLocalSearchParams: () => parametros,
      useFocusEffect: (f) => {
        efeito = f;
      },
    },
    'react-native': {
      StyleSheet: { create: (v) => v },
      Alert: { alert: () => {} },
      ...Object.fromEntries(
        [
          'ActivityIndicator',
          'Image',
          'Pressable',
          'ScrollView',
          'Text',
          'View',
        ].map((v) => [v, v]),
      ),
    },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'expo-symbols': { SymbolView: 'SymbolView' },
    '@/components/ui/AppButton': { AppButton: 'AppButton' },
    '@/modules/autenticacao/contexts/SessaoContext': {
      useSessao: () => ({ sessao: { user: { id: usuario } } }),
    },
    '@/modules/doacoes/doacoes.mock': { prepararDoacaoSimulada: () => {} },
    '@/modules/mensagens/services/conversas': {
      ConversasServiceError: Error,
      abrirConversaDaPublicacao: (id, signal) => {
        const espera = pendente();
        chamadas.push({ id, signal, ...espera });
        return espera.promise;
      },
    },
    '@/modules/oportunidades/service': {
      consultarOportunidade: async () => oportunidade,
    },
    '@/styles/tokens': { UI: {}, spacing: {} },
    '@/assets/images/bem_proximo_imagens/logo_bem_proximo.png': {},
  });
  function render() {
    indiceRef = 0;
    indiceEstado = 0;
    return api.default();
  }
  function encontrar(no, predicado) {
    if (!no || typeof no !== 'object') return;
    if (predicado(no)) return no;
    for (const filho of [no.props?.children].flat(Infinity)) {
      const achado = encontrar(filho, predicado);
      if (achado) return achado;
    }
  }
  render();
  return {
    chamadas,
    navegacoes,
    focar: () => efeito(),
    trocarPublicacao: () => {
      parametros = { tipo: 'oferta', id: responsavel };
      render();
    },
    texto: (valor) => Boolean(encontrar(render(), (n) => n.type === 'Text' && [n.props.children].flat(Infinity).join('') === valor)),
    chat: () => encontrar(render(), (n) => n.type === 'Pressable' && n.props.accessibilityLabel === 'Abrir chat da publicação')?.props,
    contato: () =>
      encontrar(
        render(),
        (n) => n.type === 'Pressable' && n.props.accessibilityState && n.props.accessibilityLabel !== 'Abrir chat da publicação',
      )?.props,
    denuncia: () =>
      encontrar(
        render(),
        (n) => n.type === 'Pressable' && n.props.style?.alignSelf === 'center',
      )?.props,
  };
}
test('tela bloqueia toques repetidos, navega com ID real e preserva denúncia', async () => {
  const app = tela();
  app.focar();
  await new Promise(setImmediate);
  const botao = app.contato();
  const abrir = botao.onPress();
  await botao.onPress();
  assert.equal(app.chamadas.length, 1);
  assert.equal(app.contato().disabled, true);
  app.chamadas[0].resolve(conversaId);
  await abrir;
  await new Promise(setImmediate);
  assert.equal(app.navegacoes[0].pathname, '/conversa/[id]');
  assert.equal(app.navegacoes[0].params.id, conversaId);
  app.denuncia().onPress();
  assert.equal(
    app.navegacoes[1].pathname,
    '/oportunidades/[tipo]/[id]/denunciar',
  );
});
test('saída e mudança de publicação impedem navegação e liberação tardias', async () => {
  const app = tela();
  const sair = app.focar();
  await new Promise(setImmediate);
  const antiga = app.contato().onPress();
  sair();
  app.trocarPublicacao();
  app.focar();
  await new Promise(setImmediate);
  const atual = app.contato().onPress();
  app.chamadas[0].resolve(conversaId);
  await antiga;
  await new Promise(setImmediate);
  assert.equal(app.navegacoes.length, 0);
  assert.equal(app.contato().disabled, true);
  await app.contato().onPress();
  assert.equal(app.chamadas.length, 2);
  app.chamadas[1].resolve(conversaId);
  await atual;
  await new Promise(setImmediate);
  assert.equal(app.navegacoes.length, 1);
});

test('detalhes preservam dados e o botão de Chat é funcional', async () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/app/oportunidades/[tipo]/[id].tsx'), 'utf8');
  assert.ok(source.includes("item.categoria || 'Categoria não informada'"));
  assert.ok(source.includes('Prioridade: {item.prioridade}'));
  assert.ok(source.includes("detalhe.descricao?.trim() || 'Descrição não informada.'"));
  const app = tela();
  app.focar();
  await new Promise(setImmediate);
  assert.equal(app.texto('Descrição não informada.'), true);
  assert.equal(app.texto('2 kg · Alimentos'), true);
  assert.equal(app.texto('Prioridade: ALTA'), true);
  const props = app.chat();
  assert.equal(props.accessibilityRole, 'button');
  assert.equal(props.disabled, false);
  props.onPress();
  assert.equal(app.chamadas.length, 1);
  assert.equal(app.chat().disabled, true);
  app.chamadas[0].resolve(conversaId);
  await new Promise(setImmediate);
  assert.equal(app.navegacoes[0].params.id, conversaId);
});
