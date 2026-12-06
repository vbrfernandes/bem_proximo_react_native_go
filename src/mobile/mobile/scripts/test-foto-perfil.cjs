const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function ambiente(responder, id = 'conta-a') {
  const arquivo = path.join(__dirname, '../src/modules/perfil/services/fotoPerfil.ts');
  const codigo = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const dependencias = {
    '@/config/api': { montarUrlApi: rota => 'https://api.test' + rota },
    '@/modules/autenticacao/services/supabaseClient': { supabase: { auth: {
      getSession: async () => ({ data: { session: { user: { id }, access_token: 'token-teste' } } }),
    } } },
  };
  vm.runInNewContext(codigo, { exports, AbortController, FormData, setTimeout, clearTimeout,
    require: nome => dependencias[nome], fetch: responder });
  return exports;
}
const asset = { uri: 'file:///teste.png', fileName: 'teste.png', mimeType: 'image/png',
  width: 80, height: 80, fileSize: 40 };
test('valida formato, dimensões, pixels e bytes antes do envio', () => {
  const api = ambiente();
  api.validarFoto(asset);
  for (const invalido of [{ mimeType: 'image/heic' }, { width: 4097 }, { width: 4096, height: 4096 }, { fileSize: 5242881 }, { width: 0 }, { height: NaN }]) {
    assert.throws(() => api.validarFoto({ ...asset, ...invalido }));
  }
});
test('troca de conta impede envio com token do novo proprietário', async () => {
  const api = ambiente(() => assert.fail('requisição indevida'), 'conta-b');
  await assert.rejects(api.salvarFoto('conta-a', asset), /sessão mudou/);
});
test('substituição aguarda versão da API e remoção usa DELETE', async () => {
  const chamadas = [];
  const api = ambiente(async (url, init) => {
    chamadas.push(init.method);
    assert.equal(url, 'https://api.test/usuarios/me/foto');
    assert.equal(init.headers.Authorization, 'Bearer token-teste');
    assert.equal(init.headers['Content-Type'], undefined);
    return { ok: true, json: async () => ({ foto_perfil: 'nova.png' }) };
  });
  assert.equal(await api.salvarFoto('conta-a', asset), 'nova.png');
  assert.equal(await api.salvarFoto('conta-a', null), null);
  assert.deepEqual(chamadas, ['PUT', 'DELETE']);
});
test('erro da API preserva mensagem e impede sucesso', async () => {
  const api = ambiente(async () => ({ ok: false, json: async () => ({ error: { message: 'Sessão expirada' } }) }));
  await assert.rejects(api.salvarFoto('conta-a', asset), /Sessão expirada/);
});

test('reconsulta após resultado incerto recupera versão persistida', async () => {
  const api = ambiente(async (url, init) => {
    assert.equal(url, 'https://api.test/usuarios/me');
    assert.equal(init.headers.Authorization, 'Bearer token-teste');
    return { ok: true, json: async () => ({ id: 'conta-a', foto_perfil: 'confirmada.png' }) };
  });
  assert.equal(await api.consultarVersaoFoto('conta-a'), 'confirmada.png');
});
test('reconsulta recusa perfil de outra conta', async () => {
  const api = ambiente(async () => ({ ok: true, json: async () => ({ id: 'conta-b', foto_perfil: 'outra.png' }) }));
  await assert.rejects(api.consultarVersaoFoto('conta-a'), /inválida/);
});
