// node --test scripts/test-cadastro.cjs. Executa os serviços TS reais com I/O simulado.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const services = path.resolve(__dirname, '../src/modules/autenticacao/services');

function carregar(arquivo, dependencias, globals = {}) {
  const codigo = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(codigo, {
    exports, AbortController, setTimeout, clearTimeout,
    require: (nome) => {
      if (!(nome in dependencias)) throw new Error(`Dependência não simulada: ${nome}`);
      return dependencias[nome];
    }, ...globals,
  }, { filename: arquivo });
  return exports;
}

function ambiente(resposta = async () => ({ status: 204 }), opcoes = {}) {
  const eventos = [];
  const chamadas = [];
  const api = carregar(path.join(services, 'apiDocumento.ts'), {
    '@/config/api': { montarUrlApi: () => 'http://api.test/cadastro/validar-documento' },
  }, {
    fetch: async (_, init) => {
      eventos.push('consulta');
      chamadas.push(JSON.parse(init.body));
      return resposta(init);
    },
    ...(opcoes.timeout ? { setTimeout: (cb) => setTimeout(cb, 0) } : {}),
  });
  const validacoes = carregar(path.join(services, '../utils/validacoes.ts'), {});
  const cadastro = carregar(path.join(services, 'cadastro.ts'), {
    '@/modules/autenticacao/utils/validacoes': validacoes,
    './apiDocumento': api,
    './apiPerfil': {
      consultarMeuPerfil: async () => ({ ok: false, erro: { codigo: 'PROFILE_NOT_FOUND' } }),
      criarPerfil: async () => { eventos.push('perfil'); return opcoes.conflito ? { ok: false, erro: { codigo: 'DOCUMENT_ALREADY_EXISTS' } } : { ok: true }; },
      descartarIdentidadePendente: async () => { eventos.push('descarte'); return { ok: true }; },
    },
    './controleAcesso': { autorizarSessaoAtual: async () => {}, bloquearAcesso: () => {} },
    './rascunhoCadastro': {
      lerRascunho: async () => null,
      salvarRascunho: async () => true,
      apagarRascunho: async () => {},
    },
    './supabaseClient': { supabase: { auth: {
      signUp: async (args) => {
        eventos.push('signUp');
        assert.equal(args.options, undefined, 'documento não deve ir aos metadados do Auth');
        return { data: { user: { identities: [{}] }, session: opcoes.sessao ? { access_token: 'teste' } : null }, error: null };
      },
      signInWithPassword: async () => { eventos.push('retomada'); return { data: { session: { access_token: 'teste' } }, error: null }; },
      signOut: async () => ({ error: null }),
    } } },
  });
  return { ...cadastro, api, eventos, chamadas };
}

function dados(tipo) {
  return {
    tipo, email: 'teste@example.test', senha: 'Sintetica123', telefone: '',
    nomeCompleto: 'Pessoa Sintética', cpf: '529.982.247-25',
    razaoSocial: 'Organização Sintética', nomeFantasia: 'Teste', cnpj: '12.abc.345/01de-35',
    endereco: { cep: '30130009', logradouro: 'Rua Teste', numero: '1', bairro: 'Centro', cidade: 'Belo Horizonte', estado: 'MG' },
  };
}

for (const tipo of ['CPF', 'CNPJ']) {
  test(`${tipo}: duplicado bloqueia Auth e indica o campo`, async () => {
    const app = ambiente(async () => ({ status: 409, json: async () => ({ error: { code: 'DOCUMENT_ALREADY_EXISTS' } }) }));
    const resultado = await app.cadastrarConta(dados(tipo));
    assert.equal(resultado.status, 'erro');
    assert.equal(resultado.mensagem, `Este ${tipo} já está sendo utilizado por outra conta. Entre na sua conta ou recupere a senha.`);
    assert.equal(resultado.campos[tipo.toLowerCase()], resultado.mensagem);
    assert.deepEqual(app.eventos, ['consulta']);
  });
  test(`${tipo}: documento disponível consulta antes do Auth`, async () => {
    const app = ambiente();
    assert.equal((await app.cadastrarConta(dados(tipo))).status, 'confirmacao_pendente');
    assert.deepEqual(app.eventos, ['consulta', 'signUp']);
    assert.equal(app.chamadas[0].documento, tipo === 'CPF' ? '52998224725' : '12ABC34501DE35');
    assert.deepEqual(Object.keys(app.chamadas[0]).sort(), ['documento', 'tipo']);
  });
  test(`${tipo}: retomada não faz consulta nem outro signUp`, async () => {
    const app = ambiente();
    assert.equal((await app.cadastrarConta(dados(tipo), { retomarAntes: true })).status, 'concluido');
    assert.deepEqual(app.eventos, ['retomada', 'perfil']);
  });
  test(`${tipo}: conflito na persistência preserva descarte #214`, async () => {
    const app = ambiente(undefined, { sessao: true, conflito: true });
    assert.equal((await app.cadastrarConta(dados(tipo))).cadastroCancelado, true);
    assert.deepEqual(app.eventos, ['consulta', 'signUp', 'perfil', 'descarte']);
  });
}

for (const [nome, resposta] of [
  ['rede', async () => { throw new Error('offline'); }],
  ['servidor', async () => ({ status: 503, json: async () => ({}) })],
  ['sucesso inesperado', async () => ({ status: 200, json: async () => ({ disponivel: true }) })],
  ['JSON inválido', async () => ({ status: 409, json: async () => { throw new Error('json'); } })],
  ['corpo nulo', async () => ({ status: 409, json: async () => null })],
  ['limite', async () => ({ status: 429 })],
  ['documento inválido', async () => ({ status: 422, json: async () => ({ error: { code: 'VALIDATION_ERROR' } }) })],
]) {
  test(`${nome}: falha impede signUp nos dois tipos`, async () => {
    for (const tipo of ['CPF', 'CNPJ']) {
      const app = ambiente(resposta);
      assert.equal((await app.cadastrarConta(dados(tipo))).status, 'erro');
      assert.deepEqual(app.eventos, ['consulta']);
    }
  });
}

test('timeout aborta consulta e não chama Auth', async () => {
  const app = ambiente(({ signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('timeout')))), { timeout: true });
  assert.equal((await app.cadastrarConta(dados('CPF'))).status, 'erro');
  assert.deepEqual(app.eventos, ['consulta']);
});

test('tentativa substituída durante consulta não cria conta', async () => {
  let valida = true;
  const app = ambiente(async () => { valida = false; return { status: 204 }; });
  assert.equal((await app.cadastrarConta(dados('CPF'), { aindaValida: () => valida })).status, 'erro');
  assert.deepEqual(app.eventos, ['consulta']);
});

// A política de senha exibida no checklist de recuperação é a mesma usada no cadastro.
test('requisitos visuais e validação de senha concordam', () => {
  const { requisitosSenha, validarSenha } = carregar(path.join(services, '../utils/validacoes.ts'), {});
  for (const [senha, esperado] of [
    ['', false], ['Abc1234', false], ['abcdefgh1', false], ['ABCDEFGH1', false],
    ['Abcdefgh', false], ['Abcdefg1', true], ['Sintetica123', true],
  ]) {
    assert.equal(validarSenha(senha), esperado);
    assert.equal(requisitosSenha(senha).every((r) => r.cumprido), esperado);
  }
});
