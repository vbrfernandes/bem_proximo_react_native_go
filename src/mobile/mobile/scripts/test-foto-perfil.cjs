const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function ambiente(responder, id = 'conta-a', timers = { setTimeout, clearTimeout }) {
  const arquivo = path.join(__dirname, '../src/modules/perfil/services/fotoPerfil.ts');
  const codigo = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const dependencias = {
    'expo/fetch': { fetch: responder },
    'expo-file-system': { File: class extends Blob { constructor() { super(['imagem'], { type: 'image/png' }); } } },
    '@/config/api': { montarUrlApi: rota => 'https://api.test' + rota },
    '@/modules/autenticacao/services/supabaseClient': { supabase: { auth: {
      getSession: async () => ({ data: { session: { user: { id }, access_token: 'token-teste' } } }),
    } } },
  };
  vm.runInNewContext(codigo, { exports, AbortController, Blob, FormData, setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout,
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
    if (init.method === 'PUT') {
      const arquivo = init.body.get('foto');
      assert.ok(arquivo instanceof Blob, 'upload nativo deve usar File/Blob real');
      assert.ok(arquivo.size > 0);
    }
    return { ok: true, json: async () => ({ foto_perfil: 'nova.png' }) };
  });
  assert.equal(await api.salvarFoto('conta-a', asset), 'nova.png');
  assert.equal(await api.salvarFoto('conta-a', null), null);
  assert.deepEqual(chamadas, ['PUT', 'DELETE']);
});
test('erro da API preserva mensagem e impede sucesso', async () => {
  const api = ambiente(async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'Sessão expirada' } }) }));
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

const { runtime, todos, tick } = require('./helpers/hook-runtime.cjs');
function componenteFoto(selecionar, salvar = async () => 'versao.png', consultar = async () => 'reconciliada.png') {
  const alertas = [], alteradas = [];
  let ajustes = 0;
  const h = runtime('modules/perfil/components/FotoPerfil.tsx', 'FotoPerfil', {
    Picker: { launchImageLibraryAsync: opcoes => {
      assert.equal(opcoes.allowsEditing, true);
      assert.equal(opcoes.aspect.join(':'), '1:1');
      return selecionar(opcoes);
    } },
    Alert: { alert: (...args) => alertas.push(args) },
    Linking: { openSettings: async () => { ajustes++; } },
    SymbolView: 'SymbolView', Modal: 'Modal',
    validarFoto: ambiente().validarFoto,
    fonteFoto: async () => ({ uri: 'https://api.test/foto' }),
    salvarFoto: salvar, consultarVersaoFoto: consultar,
  });
  h.render({ id: 'conta-a', institucional: true, onAlterada: v => alteradas.push(v) });
  return { h, alertas, alteradas, get ajustes() { return ajustes; },
    botao: title => todos(h.render(), n => n.props?.title === title)[0],
    editar: () => todos(h.render(), n => n.props?.accessibilityLabel === 'Editar foto da instituição')[0].props.onPress(),
    modal: () => todos(h.render(), n => n.type === 'Modal')[0].props,
  };
}
test('foto institucional pré-visualiza, cancela e só envia após confirmação', async () => {
  const envios = [];
  const a = componenteFoto(async () => ({ canceled: false, assets: [asset] }), async (id, imagem) => {
    envios.push([id, imagem]); return 'nova.png';
  });
  a.editar(); await a.alertas.at(-1)[2][0].onPress();
  assert.equal(a.modal().visible, true);
  a.botao('Cancelar').props.onPress();
  assert.equal(a.modal().visible, false);
  assert.equal(envios.length, 0);
  a.editar(); await a.alertas.at(-1)[2][0].onPress();
  await a.botao('Confirmar').props.onPress();
  assert.equal(envios.length, 1);
  assert.equal(envios[0][0], 'conta-a');
  assert.equal(a.alteradas[0], 'nova.png');
  assert.equal(a.modal().visible, false);
});
test('permissão negada oferece ajustes e cancelamento da galeria não abre prévia', async () => {
  const negada = componenteFoto(async () => { throw { code: 'E_MISSING_PERMISSION' }; });
  negada.editar(); await negada.alertas.at(-1)[2][0].onPress();
  assert.equal(negada.alertas.at(-1)[0], 'Acesso às fotos');
  negada.alertas.at(-1)[2][1].onPress(); await tick();
  assert.equal(negada.ajustes, 1);
  const cancelada = componenteFoto(async () => ({ canceled: true }));
  cancelada.editar(); await cancelada.alertas.at(-1)[2][0].onPress();
  assert.equal(cancelada.modal().visible, false);
});
test('resposta de upload perdida preserva a prévia sem reenviar o arquivo', async () => {
  let envios = 0;
  const a = componenteFoto(async () => ({ canceled: false, assets: [asset] }), async () => {
    envios++; throw new Error('Conexão interrompida');
  });
  a.editar(); await a.alertas.at(-1)[2][0].onPress();
  await a.botao('Confirmar').props.onPress();
  assert.equal(envios, 1);
  assert.deepEqual(a.alteradas, []);
  assert.equal(a.modal().visible, true);
  assert.equal(a.botao('Confirmar').props.disabled, false);
});

test('avatar do próprio usuário reconsulta ao voltar ao foco e descarta foto removida', async () => {
  let versao = 'v1.png';
  const h = runtime('modules/perfil/components/AvatarProprio.tsx', 'Avatar', {
    SymbolView: 'SymbolView', Image: 'Image',
    obterPerfil: async () => ({ id: 'a', foto_perfil: versao }),
    fonteFoto: async id => ({ uri: 'https://api.test/usuarios/me/foto', headers: { Authorization: id } }),
  });
  h.render({ id: 'a', tamanho: 36 }); await tick();
  assert.equal(h.render().type, 'Image');
  assert.equal(h.render().props.source.headers.Authorization, 'a');
  h.desfocar(); versao = null; h.focar(); await tick();
  assert.equal(h.render().type, 'SymbolView');
});
test('avatar recusa resposta de perfil pertencente a outra conta', async () => {
  const h = runtime('modules/perfil/components/AvatarProprio.tsx', 'Avatar', {
    SymbolView: 'SymbolView', Image: 'Image',
    obterPerfil: async () => ({ id: 'b', foto_perfil: 'outra.png' }),
    fonteFoto: async () => assert.fail('não deve baixar a foto de outra conta'),
  });
  h.render({ id: 'a', tamanho: 36 }); await tick();
  assert.equal(h.render().type, 'SymbolView');
});


test('classifica rejeição, rede, servidor e resposta inválida', async () => {
  for (const [responder, tipo] of [
    [async () => ({ ok: false, status: 403, json: async () => ({ error: { message: 'Proibido' } }) }), 'definitivo'],
    [async () => { throw new TypeError('rede'); }, 'incerto'],
    [async () => ({ ok: false, status: 500, json: async () => ({}) }), 'incerto'],
    [async () => ({ ok: true, json: async () => ({}) }), 'incerto'],
  ]) {
    await assert.rejects(ambiente(responder).salvarFoto('conta-a', asset), e => e.tipo === tipo);
  }
  await assert.rejects(ambiente().salvarFoto('conta-a', { ...asset, mimeType: 'image/heic' }), e => e.tipo === 'definitivo');
});

test('remoção incerta não confirma alteração e libera carregamento', async () => {
  const alertas = [], alteradas = [];
  const h = runtime('modules/perfil/components/FotoPerfil.tsx', 'FotoPerfil', {
    Alert: { alert: (...args) => alertas.push(args) }, SymbolView: 'SymbolView', Modal: 'Modal',
    fonteFoto: async () => ({}), salvarFoto: async () => { throw new Error('incerto'); },
  });
  h.render({ id: 'conta-a', versao: 'antiga', onAlterada: v => alteradas.push(v) });
  todos(h.render(), n => n.props?.accessibilityLabel === 'Editar foto de perfil')[0].props.onPress();
  alertas.at(-1)[2][1].onPress();
  await alertas.at(-1)[2][1].onPress();
  assert.deepEqual(alteradas, []);
  assert.equal(todos(h.render(), n => n.props?.accessibilityLabel === 'Editar foto de perfil')[0].props.disabled, false);
});

test('foto institucional tenta novamente com limite e limpa timer', async () => {
  let chamadas = 0;
  const h = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async () => { chamadas++; throw new Error('rede'); },
  });
  h.render({ id: 'instituicao-a' });
  for (const atraso of [2000, 4000, 8000, 16000]) {
    await tick(); h.render(); h.disparar(atraso); h.render();
  }
  await tick(); h.render(); h.disparar(32000); h.render();
  assert.equal(chamadas, 5);
  h.desmontar(); h.disparar(32000);
  assert.equal(h.atrasadas, 0);
});

test('foto institucional inexistente mantém avatar e não repete carregamento', async () => {
  let fontes = 0, consultas = 0;
  const h = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async () => { fontes++; return { uri: 'foto', headers: { Authorization: 'token' } }; },
    fetch: async (uri, opcoes) => { consultas++; assert.equal(uri, 'foto'); assert.equal(opcoes.headers.Authorization, 'token'); return { status: 404 }; },
  });
  h.render({ id: 'a' }); await tick();
  todos(h.render(), n => n.type === 'Image')[0].props.onError();
  h.render(); await tick();
  assert.equal(todos(h.render(), n => n.type === 'SymbolView').length, 1);
  for (const atraso of [2000, 4000, 8000, 16000]) { h.disparar(atraso); h.render(); await tick(); }
  assert.equal(fontes, 1);
  assert.equal(consultas, 1);
});

test('falha temporária da imagem permite recuperação na próxima tentativa', async () => {
  let fontes = 0, consultas = 0;
  const h = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async () => { fontes++; return { uri: 'foto' }; },
    fetch: async () => { consultas++; throw new Error('rede'); },
  });
  h.render({ id: 'a' }); await tick();
  todos(h.render(), n => n.type === 'Image')[0].props.onError();
  h.render(); await tick(); h.render(); h.disparar(2000); h.render(); await tick();
  assert.equal(todos(h.render(), n => n.type === 'Image').length, 1);
  assert.equal(fontes, 2);
  assert.equal(consultas, 1);
});

test('desmontagem cancela verificação pendente da foto institucional', async () => {
  let signal, resolver;
  const h = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async () => ({ uri: 'foto' }),
    fetch: (uri, opcoes) => { signal = opcoes.signal; return new Promise(resolve => { resolver = resolve; }); },
  });
  h.render({ id: 'a' }); await tick();
  todos(h.render(), n => n.type === 'Image')[0].props.onError(); h.render();
  h.desmontar(); assert.equal(signal.aborted, true);
  resolver({ status: 404 }); await tick();
  assert.equal(h.atrasadas, 0);
});


test('timeout de upload e remoção aborta a requisição e deixa resultado incerto', async () => {
  for (const imagem of [asset, null]) {
    let disparar, limpo = false, chamadas = 0;
    const timers = {
      setTimeout: (fn, atraso) => { assert.equal(atraso, 45000); disparar = fn; return 1; },
      clearTimeout: id => { assert.equal(id, 1); limpo = true; },
    };
    const api = ambiente((url, init) => {
      chamadas++;
      assert.equal(init.method, imagem ? 'PUT' : 'DELETE');
      return new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(new Error('abortada'))));
    }, 'conta-a', timers);
    const operacao = api.salvarFoto('conta-a', imagem);
    await tick();
    disparar();
    await assert.rejects(operacao, e => e.tipo === 'incerto' && /Reabra ou atualize/.test(e.message));
    assert.equal(chamadas, 1);
    assert.equal(limpo, true);
  }
});

test('alteração concorrente não confirma upload incerto nem consulta versão', async () => {
  let versaoServidor = 'antiga.png', consultas = 0, envios = 0;
  const a = componenteFoto(async () => ({ canceled: false, assets: [asset] }), async () => {
    envios++;
    versaoServidor = 'outra-sessao.png';
    throw new Error('Resposta perdida');
  }, async () => { consultas++; return versaoServidor; });
  a.editar(); await a.alertas.at(-1)[2][0].onPress();
  await a.botao('Confirmar').props.onPress();
  assert.equal(versaoServidor, 'outra-sessao.png');
  assert.equal(consultas, 0);
  assert.equal(envios, 1);
  assert.deepEqual(a.alteradas, []);
  assert.equal(a.modal().visible, true);
  assert.equal(a.botao('Confirmar').props.disabled, false);
});

test('desmontagem cancela timer pendente da foto institucional', async () => {
  let chamadas = 0;
  const h = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async () => { chamadas++; throw new Error('rede'); },
  });
  h.render({ id: 'a' }); await tick(); h.render();
  h.desmontar(); h.disparar(2000);
  assert.equal(chamadas, 1);
  assert.equal(h.atrasadas, 0);
});

test('troca de sessão ou instituição recria imagem e cancela tentativa anterior', async () => {
  let sessao = { access_token: 'token-a' }, chamadas = [];
  const wrapper = runtime('modules/instituicoes/FotoInstituicao.tsx', 'FotoInstituicao', {
    useSessao: () => ({ sessao }),
  });
  const antigo = wrapper.render({ id: 'instituicao-a' });
  const h = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async id => { chamadas.push(id); throw new Error('rede'); },
  });
  h.render({ id: 'instituicao-a' }); await tick(); h.render();
  sessao = { access_token: 'token-b' };
  const novaSessao = wrapper.render({ id: 'instituicao-a' });
  assert.notEqual(novaSessao.key, antigo.key);
  const novaInstituicao = wrapper.render({ id: 'instituicao-b' });
  assert.notEqual(novaInstituicao.key, novaSessao.key);
  // O renderer React desmonta o filho quando a chave muda.
  h.desmontar(); h.disparar(2000);
  assert.deepEqual(chamadas, ['instituicao-a']);
  assert.equal(h.atrasadas, 0);
  const novo = runtime('modules/instituicoes/FotoInstituicao.tsx', 'Imagem', {
    SymbolView: 'SymbolView', fonteFotoInstituicao: async id => { chamadas.push(id); return { uri: id }; },
  });
  novo.render({ id: 'instituicao-b' }); await tick();
  assert.equal(todos(novo.render(), n => n.type === 'Image')[0].props.source.uri, 'instituicao-b');
  assert.deepEqual(chamadas, ['instituicao-a', 'instituicao-b']);
});
