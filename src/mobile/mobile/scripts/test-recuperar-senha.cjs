/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { setImmediate: esperarProximoCiclo } = require('node:timers/promises');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

const services = join(__dirname, '../src/modules/autenticacao/services');

function carregarServico(nome, dependencias) {
  const arquivo = join(services, nome + '.ts');
  const compilado = ts.transpileModule(readFileSync(arquivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  compileFunction(compilado, ['exports', 'require', 'process'], { filename: arquivo })(
    exports,
    (id) => dependencias[id] ?? require(id),
    { env: dependencias.env ?? process.env },
  );
  return exports;
}

test('o OTP de recuperação usa uma sessão isolada, descartada no encerramento', async (t) => {
  const sdk = require('@supabase/supabase-js');
  const chamadas = [];
  const usuario = { id: 'conta-de-teste', email: 'teste@example.com' };
  const erroAuth = (code, status) => Response.json({ code }, {
    status,
    headers: { 'x-supabase-api-version': '2024-01-01' },
  });
  const sessao = { access_token: 'token-de-teste', refresh_token: 'refresh-de-teste', expires_in: 3600, user: usuario };
  let codigoUsado = false;
  let sinalPendente;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const caminho = new URL(url).pathname;
    const corpo = options.body ? JSON.parse(options.body) : undefined;
    chamadas.push({ caminho, metodo: options.method, corpo });
    switch (caminho) {
      case '/auth/v1/recover':
        if (corpo.email === 'sem-resposta@example.com') {
          sinalPendente = options.signal;
          return new Promise(() => {});
        }
        if (corpo.email === 'corpo-pendente@example.com') {
          sinalPendente = options.signal;
          return { status: 200, text: () => new Promise(() => {}) };
        }
        if (corpo.email === 'limite@example.com') {
          return erroAuth('over_email_send_rate_limit', 429);
        }
        if (corpo.email === 'ausente@example.com') {
          return erroAuth('user_not_found', 404);
        }
        if (corpo.email === 'indisponivel@example.com') {
          return erroAuth('unexpected_failure', 503);
        }
        return Response.json({});
      case '/auth/v1/verify':
        if (codigoUsado || corpo.token !== '123456') {
          return erroAuth('otp_expired', 403);
        }
        codigoUsado = true;
        return Response.json(sessao);
      case '/auth/v1/user':
        assert.equal(new Headers(options.headers).get('Authorization'), 'Bearer token-de-teste');
        return Response.json(usuario);
      case '/auth/v1/logout':
        return new Response(null, { status: 204 });
      default:
        assert.fail('Chamada inesperada: ' + caminho);
    }
  });

  const ambiente = {
    EXPO_PUBLIC_SUPABASE_URL: 'https://example.test',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'chave-publicavel-de-teste',
  };
  const storage = new Map();
  const asyncStorage = {
    getItem: async (chave) => storage.get(chave) ?? null,
    setItem: async (chave, valor) => storage.set(chave, valor),
    removeItem: async (chave) => storage.delete(chave),
  };
  const client = carregarServico('supabaseClient', {
    env: ambiente,
    'react-native-url-polyfill/auto': {},
    '@react-native-async-storage/async-storage': { default: asyncStorage },
    'react-native': { Platform: { OS: 'web' } },
    '@supabase/supabase-js': {
      ...sdk,
      createClient: (_url, _chave, options) => sdk.createClient(
        ambiente.EXPO_PUBLIC_SUPABASE_URL,
        ambiente.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        { ...options, auth: { ...options.auth, autoRefreshToken: false } },
      ),
    },
  });
  const { criarRecuperacaoSenha, mensagemErroRecuperacao } = carregarServico('recuperarSenha', {
    './supabaseClient': client,
  });
  const recuperacao = criarRecuperacaoSenha();
  const eventos = [];
  const { data: { subscription } } = client.supabase.auth.onAuthStateChange((evento) => eventos.push(evento));
  t.after(() => subscription.unsubscribe());

  await recuperacao.enviar(usuario.email);
  await recuperacao.enviar('ausente@example.com');
  await assert.rejects(recuperacao.enviar('limite@example.com'), (erro) => (
    mensagemErroRecuperacao(erro, 'Erro').includes('Limite de tentativas')
  ));
  await assert.rejects(recuperacao.enviar('indisponivel@example.com'), (erro) => (
    mensagemErroRecuperacao(erro, 'Erro').includes('Falha de conexão')
  ));
  assert.equal(await recuperacao.verificar(usuario.email, '000000'), false);
  assert.equal(await recuperacao.salvar('NovaSenha123'), 'sessao_expirada');
  assert.equal(await recuperacao.verificar(usuario.email, '123456'), true);
  assert.equal((await client.supabase.auth.getSession()).data.session, null);
  assert.equal((await client.criarAuthRecuperacao().getSession()).data.session, null);
  assert.equal(storage.size, 0);
  assert.equal(await recuperacao.salvar('NovaSenha123'), 'salva');
  await recuperacao.encerrar();
  assert.equal(await recuperacao.salvar('NovaSenha123'), 'sessao_expirada');
  assert.equal(await recuperacao.verificar(usuario.email, '123456'), false);
  assert.ok(chamadasDe('/auth/v1/verify').every(({ corpo }) => corpo.type === 'recovery'));
  assert.deepEqual(chamadasDe('/auth/v1/user').map(({ metodo, corpo }) => ({ metodo, corpo })), [
    { metodo: 'PUT', corpo: { password: 'NovaSenha123', code_challenge: null, code_challenge_method: null } },
  ]);
  assert.equal(chamadasDe('/auth/v1/logout').length, 1);
  assert.deepEqual(eventos, ['INITIAL_SESSION']);

  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const email of ['sem-resposta@example.com', 'corpo-pendente@example.com']) {
    sinalPendente = undefined;
    const resultado = assert.rejects(recuperacao.enviar(email), (erro) => (
      mensagemErroRecuperacao(erro, 'Erro', 'Mensagem de conexão da etapa') === 'Mensagem de conexão da etapa'
    ));
    await esperarProximoCiclo();
    assert.equal(sinalPendente?.aborted, false);
    t.mock.timers.tick(15_000);
    await resultado;
    assert.equal(sinalPendente.aborted, true);
  }
  await recuperacao.enviar(usuario.email);

  function chamadasDe(caminho) {
    return chamadas.filter((chamada) => chamada.caminho === caminho);
  }
});
