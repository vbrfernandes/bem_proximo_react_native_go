

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
// Mesma implementação usada pelo React Native; não possui throwIfAborted.
const { AbortController } = require('abort-controller');

function carregar(arquivo, dependencias, contextoExtra = {}) {
  const exports = {};

  const codigo = ts.transpileModule(
    fs.readFileSync(
      path.resolve(
        __dirname,
        '../src/modules/publicacao',
        arquivo,
      ),
      'utf8',
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;

  vm.runInNewContext(codigo, {
    exports,
    Error,
    AbortController,
    setTimeout, clearTimeout,
    FormData: class { append() {} },
    ...contextoExtra,
    require: (nome) => {
      if (!(nome in dependencias)) {
        throw new Error(
          'Dependência inesperada: ' + nome,
        );
      }

      return dependencias[nome];
    },
  });

  return exports;
}

class PublicacaoServiceError extends Error {
  constructor(message, motivo) {
    super(message);
    this.motivo = motivo;
  }
}

function ambiente(opcoes = {}) {
  const estados = [];
  const refs = [];

  let indiceEstado = 0;
  let indiceRef = 0;

  const criacoes = [];
  const envios = [];
  const persistidas = [];

  const api = carregar(
    'hooks/useEnvioPublicacao.ts',
    {
      react: {
        useCallback: (fn) => fn,

        useRef: (valor) => {
          const i = indiceRef++;

          if (!(i in refs)) {
            refs[i] = { current: valor };
          }

          return refs[i];
        },

        useState: (valor) => {
          const i = indiceEstado++;

          if (!(i in estados)) {
            estados[i] =
              typeof valor === 'function'
                ? valor()
                : valor;
          }

          return [
            estados[i],
            (novo) => {
              estados[i] =
                typeof novo === 'function'
                  ? novo(estados[i])
                  : novo;
            },
          ];
        },
      },

      './useSessaoFotos': { useSessaoFotos: () => () => opcoes.signal ?? new AbortController().signal },
      '../services/publicacoes': {
        novoIdPublicacao: () =>
          '550e8400-e29b-41d4-a716-446655440001',

        PublicacaoServiceError,

        criarPublicacao: async (corpo) => {
          criacoes.push(corpo);

          if (opcoes.criar) {
            await opcoes.criar(corpo);
          }

          return {
            id: corpo.id,
            titulo: corpo.titulo,
            fotos: [],
            fotos_pendentes: corpo.fotos_pendentes,
          };
        },
      },

      '../services/fotos': {
        resultadoFotoIncerto: (...args) => resultadoFotoIncerto(...args),
        finalizarFotosIniciais: async (id) => { if (opcoes.finalizar) await opcoes.finalizar(id); return { id, fotos: [...persistidas], fotos_pendentes: false }; },
        adicionarFoto: async (id, foto) => {
          envios.push({
            id,
            chave: foto.chaveEnvio,
          });

          if (opcoes.enviar) {
            await opcoes.enviar(id, foto);
          }

          const registro = {
            id: foto.chaveEnvio,
            publicacao_id: id,
            ordem: persistidas.length + 1,
          };

          persistidas.push(registro);

          return registro;
        },

        listarFotosProprias: async () => {
          if (opcoes.listar) {
            await opcoes.listar();
          }

          return [...persistidas];
        },
      },
    },
  );

  function render() {
    indiceEstado = 0;
    indiceRef = 0;

    return api.useEnvioPublicacao();
  }

  return {
    render,
    criacoes,
    envios,
    persistidas,
  };
}

const corpo = {
  tipo: 'OFERTA',
  titulo: 'Publicação de teste',
};

const foto = (chave) => ({
  chaveEnvio: chave,
  asset: {
    uri: `file:///teste/${chave}.png`,
    width: 100,
    height: 100,
    mimeType: 'image/png',
  },
});

test('criação sem fotos não realiza uploads', async () => {
  const a = ambiente();

  const resultado = await a.render().enviar(corpo);

  assert.ok(resultado);
  assert.equal(a.criacoes.length, 1);
  assert.equal(a.envios.length, 0);
  assert.equal(resultado.fotos.length, 0);
});

test('criação confirma fotos persistidas pela API', async () => {
  const a = ambiente();

  a.render().setFotos([
    foto('foto-a'),
    foto('foto-b'),
  ]);

  const resultado = await a.render().enviar(corpo);

  assert.ok(resultado);
  assert.equal(a.criacoes.length, 1);
  assert.equal(a.envios.length, 2);
  assert.equal(resultado.fotos.length, 2);
  assert.equal(a.render().fotosEnviadas, 2);
});

test('falha parcial preserva fotos e repete somente o envio pendente', async () => {
  let falhar = true;

  const a = ambiente({
    enviar: async (_, selecionada) => {
      if (
        selecionada.chaveEnvio === 'foto-b' &&
        falhar
      ) {
        falhar = false;
        throw new Error('Falha de conexão');
      }
    },
  });

  a.render().setFotos([
    foto('foto-a'),
    foto('foto-b'),
  ]);

  const primeira =
    await a.render().enviar(corpo);

  assert.equal(primeira, null);

  const estado = a.render();

  assert.equal(estado.publicacaoCriada, true);
  assert.equal(estado.fotos.length, 1); // somente pendentes; a confirmada permanece no banco
  assert.equal(a.persistidas.length, 1);
  assert.equal(estado.fotosEnviadas, 1);

  assert.match(
    estado.erro,
    /publicação já foi criada/,
  );

  const resultado =
    await estado.repetirEnvioIncerto();

  assert.ok(resultado);
  assert.equal(a.criacoes.length, 1);

  assert.deepEqual(
    a.envios.map((envio) => envio.chave),
    ['foto-a', 'foto-b', 'foto-b'],
  );

  assert.equal(resultado.fotos.length, 2);
});

test('criação com resposta incerta preserva o ID original', async () => {
  let falhar = true;

  const a = ambiente({
    criar: async () => {
      if (falhar) {
        falhar = false;

        throw new PublicacaoServiceError(
          'Sem conexão',
          'conexao',
        );
      }
    },
  });

  a.render().setFotos([foto('foto-a')]);

  assert.equal(
    await a.render().enviar(corpo),
    null,
  );

  assert.equal(a.render().envioIncerto, true);
  assert.equal(a.envios.length, 0);

  const resultado =
    await a.render().repetirEnvioIncerto();

  assert.ok(resultado);
  assert.equal(a.criacoes.length, 2);

  assert.equal(
    a.criacoes[0].id,
    a.criacoes[1].id,
  );

  assert.equal(a.envios.length, 1);
});

test('falha na consulta final não confirma sucesso fictício', async () => {
  let falhar = true;

  const a = ambiente({
    listar: async () => {
      if (falhar) {
        falhar = false;
        throw new Error('Consulta indisponível');
      }
    },
  });

  a.render().setFotos([foto('foto-a')]);

  assert.equal(
    await a.render().enviar(corpo),
    null,
  );

  assert.equal(a.render().publicacaoCriada, true);

  const resultado =
    await a.render().repetirEnvioIncerto();

  assert.ok(resultado);
  assert.equal(a.criacoes.length, 1);
  assert.equal(a.envios.length, 1);
  assert.equal(resultado.fotos.length, 1);
});

test('dois envios simultâneos não criam duas publicações', async () => {
  let liberar;

  const a = ambiente({
    criar: () =>
      new Promise((resolve) => {
        liberar = resolve;
      }),
  });

  const estado = a.render();

  const primeira = estado.enviar(corpo);
  const segunda = await estado.enviar(corpo);

  assert.equal(segunda, null);
  assert.equal(a.criacoes.length, 1);

  liberar();

  assert.ok(await primeira);
  assert.equal(a.criacoes.length, 1);
});


const servicoFotosEdicao = carregar(
  'services/fotos.ts',
  {
    'expo-crypto': {},
    'expo-file-system': {},
    'expo/fetch': {},
    '@/config/api': {},
    '@/modules/autenticacao/services/apiPerfil': {},
    '@/modules/autenticacao/services/controleAcesso': {},
    '@/modules/autenticacao/services/supabaseClient': {},
  },
);

const {
  FotoPublicacaoError,
  resultadoFotoIncerto,
} = servicoFotosEdicao;

for (const tipo of ['OFERTA', 'NECESSIDADE', 'CAMPANHA']) {
  test(`${tipo}: criação corrige rejeição, preserva ID, texto e fotos confirmadas`, async () => {
    const a = ambiente({ enviar: async (_, f) => {
      if (f.chaveEnvio === 'rejeitada') throw new FotoPublicacaoError('Inválida', 'VALIDATION_ERROR', 422);
    } });
    a.render().setFotos([foto('confirmada'), foto('rejeitada')]);
    assert.equal(await a.render().enviar({ ...corpo, tipo }), null);
    const parcial = a.render();
    assert.equal(parcial.formularioBloqueado, true);
    assert.equal(parcial.fotosBloqueadas, false);
    assert.equal(parcial.fotosEnviadas, 1);
    assert.equal(parcial.fotos.length, 1);
    parcial.setFotos(Array.from({ length: 5 }, (_, i) => foto(`excesso-${i}`)));
    assert.equal(a.render().fotos.length, 1, 'limite inclui a confirmada');
    parcial.setFotos([foto('substituta')]);
    const final = await a.render().enviar({ ...corpo, tipo, titulo: 'Texto não deve ser reenviado' });
    assert.ok(final);
    assert.equal(a.criacoes.length, 1);
    assert.equal(a.criacoes[0].titulo, corpo.titulo);
    assert.equal(a.criacoes[0].fotos_pendentes, true);
    assert.equal(final.id, a.criacoes[0].id);
    assert.deepEqual(a.envios.map((e) => e.chave), ['confirmada', 'rejeitada', 'substituta']);
    assert.deepEqual(a.persistidas.map((f) => f.id), ['confirmada', 'substituta']);
    assert.equal(final.fotos_pendentes, false);
  });
}

test('criação incerta preserva seleção e impede finalização sem reconciliar', async () => {
  const a = ambiente({ enviar: async () => { throw new Error('Resposta perdida'); } });
  a.render().setFotos([foto('incerta')]);
  assert.equal(await a.render().enviar(corpo), null);
  assert.equal(a.render().fotosBloqueadas, true);
  a.render().setFotos([foto('outra')]);
  assert.equal(a.render().fotos[0].chaveEnvio, 'incerta');
  assert.equal(await a.render().concluirSemPendentes(), null);
});

test('falha na finalização repete só a finalização com publicação e fotos preservadas', async () => {
  let finais = 0;
  const a = ambiente({ finalizar: async () => { if (++finais === 1) throw new Error('Falha'); } });
  a.render().setFotos([foto('salva')]);
  assert.equal(await a.render().enviar(corpo), null);
  assert.ok(await a.render().repetirEnvioIncerto());
  assert.equal(a.criacoes.length, 1);
  assert.equal(a.envios.length, 1);
  assert.equal(finais, 2);
});

test('criação ignora resposta tardia após cancelamento ou troca de sessão e libera controles', async () => {
  const controller = new AbortController();
  let liberar;
  const a = ambiente({ signal: controller.signal,
    criar: () => new Promise((resolve) => { liberar = resolve; }) });
  const trabalho = a.render().enviar(corpo);
  controller.abort();
  liberar();
  assert.equal(await trabalho, null);
  assert.equal(a.render().publicacaoCriada, false);
  assert.equal(a.render().enviando, false);
});

function ambienteApiFotos(opcoes = {}) {
  const timers = new Map();
  const chamadas = [];
  const uploads = [];
  let proximoTimer = 0;
  const registro = { id: 'foto-persistida', publicacao_id: 'publicacao', tipo_mime: 'image/png',
    tamanho_bytes: 20, ordem: 1, criado_em: '2026-12-05T12:00:00Z' };
  const api = carregar('services/fotos.ts', {
    'expo-crypto': { randomUUID: () => 'chave-nova' },
    'expo-file-system': { File: class { size = 20; } },
    'expo/fetch': { fetch: async (url, init) => {
      uploads.push({ url, ...init });
      if (opcoes.upload) return opcoes.upload(url, init, registro);
      return { ok: true, status: 201, json: async () => registro };
    } },
    '@/config/api': { montarUrlApi: (p) => p },
    '@/modules/autenticacao/services/apiPerfil': { requisitar: async (url, init) => {
      chamadas.push({ url, ...init });
      if (opcoes.requisitar) return opcoes.requisitar(url, init, registro);
      if (url.includes('/reconciliar/')) return { ok: true, dados: { estado: 'CONFIRMADA', foto: registro } };
      return { ok: true, dados: { fotos: [registro] } };
    } },
    '@/modules/autenticacao/services/controleAcesso': { tratarNaoAutorizado: async () => {
      throw new Error('Não deve encerrar sessão por falha de rede');
    } },
    '@/modules/autenticacao/services/supabaseClient': { supabase: { auth: {
      getSession: opcoes.sessao ?? (async () => ({ data: { session: { access_token: 'token-teste' } } })),
    } } },
  }, {
    setTimeout: (fn, prazo) => { const id = ++proximoTimer; timers.set(id, { fn, prazo }); return id; },
    clearTimeout: (id) => timers.delete(id),
  });
  return { api, timers, chamadas, uploads, registro,
    expirar: () => { for (const { fn } of [...timers.values()]) fn(); } };
}

const drenar = () => new Promise((resolve) => setImmediate(resolve));

test('serviço real reconcilia upload persistido com resposta perdida sem reenviar arquivo', async () => {
  const a = ambienteApiFotos({ upload: async () => { throw new Error('Resposta perdida'); } });
  assert.equal((await a.api.adicionarFoto('publicacao', foto('original'))).id, a.registro.id);
  assert.equal(a.uploads.length, 1);
  assert.equal(a.chamadas.length, 1);
  assert.equal(JSON.parse(a.chamadas[0].body).operacao, 'adicionar');
  assert.equal(a.uploads[0].headers['Idempotency-Key'], 'original');
  assert.equal(a.timers.size, 0);
});

test('serviço real preserva chave quando consulta falha e depois reconcilia resposta definitiva', async () => {
  let consultas = 0;
  const a = ambienteApiFotos({ upload: async () => { throw new Error('Perdida'); },
    requisitar: async () => ++consultas === 1
      ? { ok: false, erro: { tipo: 'api', status: 401, codigo: 'UNAUTHENTICATED' } }
      : { ok: true, dados: { estado: 'REJEITADA', foto: null } } });
  await assert.rejects(a.api.adicionarFoto('publicacao', foto('mesma')), (e) =>
    a.api.resultadoFotoIncerto(e, false, 'adicionar') && e.codigo === 'RECONCILIATION_PENDING');
  await assert.rejects(a.api.adicionarFoto('publicacao', foto('mesma')), (e) =>
    !a.api.resultadoFotoIncerto(e, true, 'adicionar') && e.conclusivo);
  assert.equal(a.uploads.length, 1, 'segunda tentativa consulta o diário antes de qualquer reenvio');
});

test('serviço real reconcilia substituição pela chave sem inferir sucesso por ID existente', async () => {
  const a = ambienteApiFotos({ upload: async () => { throw new Error('Perdida'); } });
  assert.equal((await a.api.substituirFoto('publicacao', a.registro.id, foto('troca'))).id, a.registro.id);
  assert.equal(JSON.parse(a.chamadas[0].body).operacao, 'substituir');
  assert.equal(JSON.parse(a.chamadas[0].body).alvo, a.registro.id);
  assert.equal(a.uploads[0].method, 'PUT');
});

test('PHOTO_NOT_FOUND na remoção exige confirmação autorizada e encerra exclusão já concluída', async () => {
  const a = ambienteApiFotos({ requisitar: async (_, init) => init.method === 'DELETE'
    ? { ok: false, erro: { tipo: 'api', status: 404, codigo: 'PHOTO_NOT_FOUND' } }
    : { ok: true, dados: { estado: 'CONFIRMADA', foto: null } } });
  await a.api.removerFoto('publicacao', 'foto-ausente', 'chave-remocao');
  assert.equal(a.chamadas.length, 2);
  assert.equal(a.chamadas[0].headers['Idempotency-Key'], 'chave-remocao');
  assert.equal(a.chamadas[0].token, 'token-teste');
});

test('conflito de idempotência e rejeições HTTP não equivalem a resultado de consulta incerto', async () => {
  for (const [codigo, status] of [['PHOTO_IDEMPOTENCY_CONFLICT',409], ['PHOTO_NOT_FOUND',404],
    ['PUBLICATION_NOT_FOUND',404], ['FORBIDDEN',403], ['UNAUTHENTICATED',401]]) {
    const erro = new FotoPublicacaoError('Rejeitada', codigo, status);
    assert.equal(resultadoFotoIncerto(erro, false, 'substituir'), false);
    assert.equal(resultadoFotoIncerto(erro, true, 'substituir'), true);
  }
});

for (const operacao of ['consulta', 'remoção']) {
  test(`${operacao}: timeout aborta HTTP, limpa temporizadores e não aceita resposta tardia`, async () => {
    let liberar;
    let sinal;
    const a = ambienteApiFotos({ requisitar: async (url, init) => {
      if (url.includes('/reconciliar/')) throw new Error('Consulta indisponível');
      sinal = init.signal;
      return new Promise((resolve) => { liberar = resolve; });
    } });
    const trabalho = operacao === 'consulta' ? a.api.listarFotosProprias('publicacao')
      : a.api.removerFoto('publicacao', 'foto', 'remover');
    const rejeicao = assert.rejects(trabalho, (e) => ['PHOTO_TIMEOUT','RECONCILIATION_PENDING'].includes(e.codigo));
    await drenar();
    assert.equal([...a.timers.values()][0].prazo, operacao === 'consulta' ? 20000 : 30000);
    a.expirar();
    await rejeicao;
    assert.equal(sinal.aborted, true);
    liberar({ ok: true, dados: { fotos: [a.registro] } });
    await drenar();
    assert.equal(a.timers.size, 0);
  });

  test(`${operacao}: cancelamento durante sessão impede iniciar HTTP`, async () => {
    let liberar;
    const a = ambienteApiFotos({ sessao: () => new Promise((resolve) => { liberar = resolve; }) });
    const controller = new AbortController();
    const trabalho = operacao === 'consulta' ? a.api.listarFotosProprias('publicacao', controller.signal)
      : a.api.removerFoto('publicacao', 'foto', 'remover', controller.signal);
    const rejeicao = assert.rejects(trabalho);
    await drenar();
    controller.abort();
    await rejeicao;
    liberar({ data: { session: { access_token: 'tardio' } } });
    await drenar();
    assert.equal(a.chamadas.length, 0);
    assert.equal(a.timers.size, 0);
  });

  test(`${operacao}: cancelamento durante HTTP aborta requisição e não confirma gravação`, async () => {
    let sinal;
    const a = ambienteApiFotos({ requisitar: async (_, init) => {
      sinal = init.signal;
      return new Promise(() => {});
    } });
    const controller = new AbortController();
    const trabalho = operacao === 'consulta' ? a.api.listarFotosProprias('publicacao', controller.signal)
      : a.api.removerFoto('publicacao', 'foto', 'remover', controller.signal);
    const rejeicao = assert.rejects(trabalho, (e) => e.codigo === 'CANCELLED');
    await drenar();
    controller.abort();
    await rejeicao;
    assert.equal(sinal.aborted, true);
    assert.equal(a.chamadas.length, 1);
    assert.equal(a.timers.size, 0);
  });
}

test('mudança de conta e desmontagem abortam o sinal usado pelas operações reais', () => {
  let evento;
  let desmontar;
  let desinscrita = false;
  const ref = { current: new AbortController() };
  const api = carregar('hooks/useSessaoFotos.ts', {
    react: { useRef: () => ref, useEffect: (fn) => { desmontar = fn(); } },
    '@/modules/autenticacao/services/supabaseClient': { supabase: { auth: {
      onAuthStateChange: (fn) => { evento = fn; return { data: { subscription: { unsubscribe: () => { desinscrita = true; } } } }; },
    } } },
  });
  const signal = api.useSessaoFotos()();
  evento('INITIAL_SESSION', { user: { id: 'conta-a' } });
  evento('TOKEN_REFRESHED', { user: { id: 'conta-a' } });
  assert.equal(signal.aborted, false);
  evento('SIGNED_IN', { user: { id: 'conta-b' } });
  assert.equal(signal.aborted, true);
  desmontar();
  assert.equal(desinscrita, true);
});

test('retomada e finalização validam respostas reais e transportam a versão persistida', async () => {
  const a = ambienteApiFotos({ requisitar: async (url) => ({ ok: true, dados: {
    id: 'publicacao', fotos_versao: 3, fotos_pendentes: url.endsWith('/retomar'), fotos: [],
  } }) });
  assert.equal((await a.api.retomarFotos('publicacao')).fotos_versao, 3);
  assert.equal((await a.api.finalizarFotosIniciais('publicacao', undefined, 3)).fotos_pendentes, false);
  assert.equal(a.chamadas[1].headers['X-Fotos-Versao'], '3');
  await a.api.adicionarFoto('publicacao', foto('nova'), { inicial: true, versao: 3 });
  assert.equal(a.uploads[0].headers['X-Fotos-Versao'], '3');
  assert.equal(a.uploads[0].headers['X-Envio-Inicial'], 'true');
});

test('retomada ou finalização inválida não confirma sucesso nem libera publicação fictícia', async () => {
  for (const dados of [{}, { id: 'outra', fotos_versao: 1, fotos: [], fotos_pendentes: false },
    { id: 'publicacao', fotos_pendentes: true }]) {
    const a = ambienteApiFotos({ requisitar: async () => ({ ok: true, dados }) });
    await assert.rejects(a.api.retomarFotos('publicacao'), (e) => e.codigo === 'INVALID_RESPONSE');
    await assert.rejects(a.api.finalizarFotosIniciais('publicacao'), (e) => e.codigo === 'INVALID_RESPONSE');
  }
});

test('remontagem de efeitos em StrictMode cria um sinal utilizável sem reviver operações antigas', () => {
  let efeito;
  const ref = { current: new AbortController() };
  const api = carregar('hooks/useSessaoFotos.ts', {
    react: { useRef: () => ref, useEffect: (fn) => { efeito = fn; } },
    '@/modules/autenticacao/services/supabaseClient': { supabase: { auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    } } },
  });
  const obter = api.useSessaoFotos();
  const limpar = efeito();
  const antigo = obter();
  limpar();
  const limparNovo = efeito();
  assert.equal(antigo.aborted, true);
  assert.equal(obter().aborted, false);
  limparNovo();
});

test('foto inválida pode ser corrigida após rejeição', () => {
  const erro = new FotoPublicacaoError(
    'Foto inválida',
    'VALIDATION_ERROR',
    422,
  );

  assert.equal(
    resultadoFotoIncerto(erro, false, 'adicionar'),
    false,
  );

  assert.equal(
    resultadoFotoIncerto(erro, false, 'substituir'),
    false,
  );
});

test('arquivo acima do limite permite corrigir a seleção', () => {
  const erro = new FotoPublicacaoError(
    'Arquivo grande',
    'PHOTO_TOO_LARGE',
    413,
  );

  assert.equal(
    resultadoFotoIncerto(erro, false, 'adicionar'),
    false,
  );
});

test('falha de validação local permite remover a foto', () => {
  const erro = new FotoPublicacaoError(
    'Arquivo inválido',
  );

  assert.equal(
    resultadoFotoIncerto(erro, false, 'adicionar'),
    false,
  );
});

test('timeout e falhas de rede mantêm a operação pendente', () => {
  for (const codigo of [
    'UPLOAD_TIMEOUT',
    'CONNECTION_ERROR',
    'INVALID_RESPONSE',
  ]) {
    const erro = new FotoPublicacaoError(
      'Falha temporária',
      codigo,
    );

    assert.equal(
      resultadoFotoIncerto(erro, false, 'adicionar'),
      true,
    );
  }
});

test('HTTP 503 não confirma ausência de persistência', () => {
  const erro = new FotoPublicacaoError(
    'Serviço indisponível',
    'SERVICE_UNAVAILABLE',
    503,
  );

  assert.equal(
    resultadoFotoIncerto(erro, false, 'adicionar'),
    true,
  );
});

test('nova rejeição não descarta uma operação anteriormente incerta', () => {
  const erro = new FotoPublicacaoError(
    'Foto inválida',
    'VALIDATION_ERROR',
    422,
  );

  assert.equal(
    resultadoFotoIncerto(erro, true, 'adicionar'),
    true,
  );
});

let sequenciaChaveRecuperacao = 0;
const chaveRecuperacao = () => `550e8400-e29b-41d4-a716-${String(++sequenciaChaveRecuperacao).padStart(12, '0')}`;
const editorFotosReal = carregar('components/EditorFotosPublicacao.tsx', {
  react: { useRef: (v) => ({ current: v }), useState: (v) => [v, () => {}] },
  'react/jsx-runtime': {
    jsx: (tipo, props) => ({ tipo, props }), jsxs: (tipo, props) => ({ tipo, props }), Fragment: 'Fragment',
  },
  'expo-image': { Image: 'Image' }, 'expo-image-picker': {},
  'react-native': { Pressable: 'Pressable', Text: 'Text', View: 'View', StyleSheet: { create: (s) => s } },
  '@/styles/tokens': { UI: {}, radius: {} },
  '../services/fotos': { novaChaveFoto: chaveRecuperacao },
  './FotoPublicacaoImagem': { FotoPublicacaoImagem: 'FotoPublicacaoImagem' },
  './SeletorFotosPublicacao': { SeletorFotosPublicacao: 'SeletorFotosPublicacao' },
});

function controlesEditorFotos(props) {
  const arvore = editorFotosReal.EditorFotosPublicacao(props);
  const elementos = [];
  const percorrer = (no) => {
    if (Array.isArray(no)) return no.forEach(percorrer);
    if (!no || typeof no !== 'object') return;
    elementos.push(no);
    percorrer(no.props?.children);
  };
  percorrer(arvore);
  const texto = (no) => Array.isArray(no) ? no.map(texto).join('')
    : typeof no === 'string' ? no : no && typeof no === 'object' ? texto(no.props?.children) : '';
  return {
    textos: texto(arvore),
    botao: (rotulo) => elementos.find((no) => no.tipo === 'Pressable' && texto(no) === rotulo)?.props,
  };
}

function ambienteEdicao(modo, opcoes = {}) {
  const estados = [];
  const refs = [];

  let indiceEstado = 0;
  let indiceRef = 0;

  const envios = [];
  const substituicoes = [];
  const remocoes = [];
  const reconciliacoes = [];
  let retomadas = 0;
  const persistidas = [...(opcoes.fotos ?? [])];
  let finalizacoes = 0;

  let salvamentos = 0;
  let falhouUmaVez = false;
  let efeitoIniciado = false;

  const vazias = () => ({
    removidas: [],
    substituicoes: {},
    novas: [],
  });

  const arquivo = path.resolve(
    __dirname,
    '../src/modules/publicacao/screens/editar-publicacao/EditarPublicacaoScreen.tsx',
  );

  const fonte = ts.createSourceFile(
    arquivo,
    fs.readFileSync(arquivo, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  const funcao = fonte.statements.find(
    (no) =>
      ts.isFunctionDeclaration(no) &&
      no.name?.text === 'PaginaEdicao',
  );

  assert.ok(funcao, 'PaginaEdicao não encontrada');

  const jsx = (tipo, props) => ({
    tipo,
    props: props ?? {},
  });

  const contexto = {
    Error,
    exports: {},

    require: (nome) => {
      if (nome === 'react/jsx-runtime') {
        return {
          jsx,
          jsxs: jsx,
          Fragment: 'Fragment',
        };
      }

      throw new Error(
        'Dependência inesperada: ' + nome,
      );
    },

    useSessaoFotos: () => () => opcoes.signal ?? new AbortController().signal,
    useEffect: (fn) => { if (!efeitoIniciado) { efeitoIniciado = true; fn(); } },
    retomarFotos: async () => {
      retomadas++;
      const atual = opcoes.retomar ? await opcoes.retomar(retomadas) : undefined;
      return atual ?? { fotos: [...persistidas], fotos_versao: 1, fotos_pendentes: opcoes.pendente === true };
    },
    finalizarFotosIniciais: async () => { finalizacoes++; },
    FotoPublicacaoError,
    useContext: () => false,
    VisualEdicaoOfertaContext: {},

    useState: (valor) => {
      const i = indiceEstado++;

      if (!(i in estados)) {
        estados[i] =
          typeof valor === 'function'
            ? valor()
            : valor;
      }

      return [
        estados[i],
        (novo) => {
          estados[i] =
            typeof novo === 'function'
              ? novo(estados[i])
              : novo;
        },
      ];
    },

    useRef: (valor) => {
      const i = indiceRef++;

      if (!(i in refs)) {
        refs[i] = { current: valor };
      }

      return refs[i];
    },

    useSaidaComConfirmacao: () => () => {},
    voltar: () => {},

    UI: {},
    styles: {},
    edicaoStyles: {},
    visualStyles: {},

    Platform: { OS: 'android' },
    router: { dismissTo: () => {} },

    SafeAreaView: 'SafeAreaView',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    ScrollView: 'ScrollView',
    View: 'View',
    Text: 'Text',
    Pressable: 'Pressable',
    SymbolView: 'SymbolView',
    ActivityIndicator: 'ActivityIndicator',
    AppButton: 'AppButton',
    AvisoPublicacao: 'AvisoPublicacao',
    AppHeader: 'AppHeader',
    TituloPublicacao: 'TituloPublicacao',
    useEffectEvent: (fn) => fn,
    EditorFotosPublicacao: 'EditorFotosPublicacao',
    ConfirmarCancelamentoModal: 'ConfirmarCancelamentoModal',

    alteracoesFotosVazias: vazias,

    temAlteracoesFotos: (alteracoes) =>
      alteracoes.novas.length > 0 ||
      alteracoes.removidas.length > 0 ||
      Object.keys(alteracoes.substituicoes).length > 0,

    resultadoFotoIncerto,
    substituicoesSemAlvo: editorFotosReal.substituicoesSemAlvo,
    novaChaveFoto: chaveRecuperacao,
    reconciliarFoto: async (...args) => {
      reconciliacoes.push(args);
      if (opcoes.reconciliar) return opcoes.reconciliar(...args);
      throw new FotoPublicacaoError('Encerrada', 'PHOTO_OPERATION_REJECTED', 409, true);
    },

    salvarEdicao: async () => {
      salvamentos++;
    },

    listarFotosProprias: async (...args) => opcoes.listar ? opcoes.listar(...args) : [...persistidas],

    removerFoto: async (...args) => {
      remocoes.push(args);
      if (!opcoes.remover) throw new Error('Remoção inesperada');
      return opcoes.remover(...args);
    },

    substituirFoto: async (...args) => {
      substituicoes.push(args);
      if (!opcoes.substituir) throw new Error('Substituição inesperada');
      return opcoes.substituir(...args);
    },

    adicionarFoto: async (id, selecionada) => {
      const chave = selecionada.chaveEnvio;

      envios.push(chave);

      const existente = persistidas.find(
        (registro) => registro.id === chave,
      );

      // Simula recuperação idempotente.
      if (existente) return existente;

      if (
        modo === 'rejeitada' &&
        chave === 'foto-invalida'
      ) {
        throw new FotoPublicacaoError(
          'Imagem inválida',
          'VALIDATION_ERROR',
          422,
        );
      }

      const registro = {
        id: chave,
        publicacao_id: id,
        ordem: persistidas.length + 1,
      };

      persistidas.push(registro);

      if (
        modo === 'incerta' &&
        !falhouUmaVez
      ) {
        falhouUmaVez = true;

        // O servidor persistiu, mas a resposta
        // não chegou ao aplicativo.
        throw new FotoPublicacaoError(
          'Resposta perdida',
          'CONNECTION_ERROR',
        );
      }

      return registro;
    },
  };

  const codigo = ts.transpileModule(
    funcao.getText(fonte) +
      '\nexports.alvo = PaginaEdicao;',
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;

  vm.runInNewContext(codigo, contexto);

  function render() {
    indiceEstado = 0;
    indiceRef = 0;

    return contexto.exports.alvo({
      publicacaoId: 'publicacao-teste',
      fotosIniciais: opcoes.fotos ?? [],
      fotosPendentes: opcoes.pendente,
      titulo: 'Editar publicação',
      subtitulo: '',
      alterado: true,
      comErros: false,
      preparar: () => ({
        tipo: 'OFERTA',
        titulo: 'Título alterado',
      }),
      children: jsx('CamposTextuais', {}),
    });
  }

  function encontrar(no, condicao) {
    if (Array.isArray(no)) {
      for (const item of no) {
        const resultado = encontrar(
          item,
          condicao,
        );

        if (resultado) return resultado;
      }

      return undefined;
    }

    if (!no || typeof no !== 'object') {
      return undefined;
    }

    if (condicao(no)) return no;

    return encontrar(
      no.props?.children,
      condicao,
    );
  }

  function editor() {
    const componente = encontrar(
      render(),
      (no) =>
        no.tipo === 'EditorFotosPublicacao',
    );

    assert.ok(componente);

    return componente.props;
  }

  async function salvar() {
    const botao = encontrar(
      render(),
      (no) =>
        no.tipo === 'AppButton' &&
        [
          'Salvar alterações',
          'Tentar carregar fotos',
          'Tentar concluir alterações',
        ].includes(no.props.title),
    );

    assert.ok(botao);
    assert.equal(botao.props.disabled, false);

    botao.props.onPress();

    // Aguarda as promises dos serviços simulados.
    await new Promise(setImmediate);
  }

  function camposProtegidos() {
    return Boolean(
      encontrar(
        render(),
        (no) =>
          no.tipo === 'View' &&
          no.props.pointerEvents === 'none' &&
          encontrar(
            no.props.children,
            (filho) =>
              filho.tipo === 'CamposTextuais',
          ),
      ),
    );
  }

  function concluido() {
    return Boolean(
      encontrar(
        render(),
        (no) =>
          no.tipo === 'AvisoPublicacao' &&
          no.props.titulo === 'Alterações salvas',
      ),
    );
  }

  return {
    editor,
    real: () => controlesEditorFotos(editor()),
    substituicoes, remocoes, reconciliacoes,
    retomadas: () => retomadas,
    salvar,
    camposProtegidos,
    concluido,
    vazias,
    envios,
    persistidas,
    totalSalvamentos: () => salvamentos,
    totalFinalizacoes: () => finalizacoes,
  };
}

test('edição permite corrigir foto rejeitada sem reenviar dados ou fotos confirmadas', async () => {
  const ambiente = ambienteEdicao('rejeitada');
  ambiente.editor();
  await drenar();

  ambiente.editor().onChange({
    ...ambiente.vazias(),
    novas: [
      foto('foto-valida'),
      foto('foto-invalida'),
    ],
  });

  await ambiente.salvar();

  const editor = ambiente.editor();

  assert.equal(editor.desabilitado, false);
  assert.equal(ambiente.camposProtegidos(), true);
  assert.equal(ambiente.concluido(), false);

  assert.equal(
    editor.alteracoes.novas.length,
    1,
  );

  assert.equal(
    editor.alteracoes.novas[0].chaveEnvio,
    'foto-invalida',
  );

  // Usuário descarta a foto rejeitada
  // e seleciona outra com nova chave.
  editor.onChange({
    ...ambiente.vazias(),
    novas: [foto('foto-corrigida')],
  });

  await ambiente.salvar();

  assert.equal(ambiente.concluido(), true);
  assert.equal(ambiente.totalSalvamentos(), 1);
  assert.equal(ambiente.persistidas.length, 2);

  assert.deepEqual(
    ambiente.envios,
    [
      'foto-valida',
      'foto-invalida',
      'foto-corrigida',
    ],
  );
});

test('edição reconcilia upload persistido sem resposta usando a mesma chave', async () => {
  const ambiente = ambienteEdicao('incerta');
  ambiente.editor();
  await drenar();

  ambiente.editor().onChange({
    ...ambiente.vazias(),
    novas: [foto('foto-incerta')],
  });

  await ambiente.salvar();

  const editor = ambiente.editor();

  assert.equal(editor.desabilitado, true);
  assert.equal(ambiente.camposProtegidos(), true);
  assert.equal(ambiente.concluido(), false);

  // Uma tentativa de trocar a foto enquanto
  // o resultado é incerto deve ser ignorada.
  editor.onChange({
    ...ambiente.vazias(),
    novas: [foto('outra-foto')],
  });

  assert.equal(
    ambiente.editor().alteracoes.novas[0].chaveEnvio,
    'foto-incerta',
  );

  await ambiente.salvar();

  assert.equal(ambiente.concluido(), true);
  assert.equal(ambiente.totalSalvamentos(), 1);
  assert.equal(ambiente.persistidas.length, 1);

  assert.deepEqual(
    ambiente.envios,
    ['foto-incerta', 'foto-incerta'],
  );
});

test('editor recupera publicação interrompida e finaliza com as fotos salvas sem novo upload', async () => {
  const a = ambienteEdicao('normal', { pendente: true,
    fotos: [{ id: 'foto-salva', publicacao_id: 'publicacao-teste', ordem: 1 }] });
  assert.equal(a.editor().desabilitado, true);
  await drenar();
  assert.equal(a.editor().desabilitado, false);
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.totalFinalizacoes(), 1);
  assert.equal(a.envios.length, 0);
  assert.equal(a.persistidas.length, 1);
});

test('falha na retomada libera botão de nova consulta e exige revisão antes de salvar', async () => {
  let consultas = 0;
  const a = ambienteEdicao('normal', { retomar: async () => {
    if (++consultas === 1) throw new Error('Timeout');
  } });
  a.editor();
  await drenar();
  assert.equal(a.editor().desabilitado, true);
  await a.salvar(); // nova consulta; ainda não salva dados
  assert.equal(a.totalSalvamentos(), 0);
  assert.equal(a.editor().desabilitado, false);
  await a.salvar();
  assert.equal(a.totalSalvamentos(), 1);
  assert.equal(a.concluido(), true);
});

const registroRecuperacao = (id) => ({ id, publicacao_id: 'publicacao-teste', ordem: 1 });
async function editorComSubstituicao(opcoes = {}) {
  const a = ambienteEdicao('normal', { fotos: [registroRecuperacao('alvo')], ...opcoes });
  a.editor();
  await drenar();
  a.editor().onChange({ ...a.vazias(), substituicoes: { alvo: foto('chave-substituicao') } });
  return a;
}

test('alvo ausente permanece visível e o descarte permite concluir sem remover foto inexistente', async () => {
  const a = await editorComSubstituicao();
  a.persistidas.length = 0; // Outra sessão removeu a foto.
  await a.salvar();
  assert.equal(a.concluido(), false);
  assert.equal(a.substituicoes.length, 0, 'não executa a substituição baseada no estado anterior');
  assert.match(a.real().textos, /foto original não está mais disponível/);
  assert.equal(a.real().botao('Descartar substituição').disabled, false);
  assert.equal(a.reconciliacoes[0][1], 'chave-substituicao');
  assert.equal(a.editor().alteracoes.substituicoes.alvo.asset.uri, foto('chave-substituicao').asset.uri);
  a.real().botao('Descartar substituição').onPress();
  assert.equal(Object.keys(a.editor().alteracoes.substituicoes).length, 0);
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.totalSalvamentos(), 1, 'texto já confirmado não é reenviado');
  assert.equal(a.remocoes.length, 0);
  assert.equal(a.envios.length, 0);
});

test('reaproveitamento preserva asset, gera chave UUID nova e só inclui ao salvar', async () => {
  const a = await editorComSubstituicao();
  const asset = a.editor().alteracoes.substituicoes.alvo.asset;
  a.persistidas.length = 0;
  await a.salvar();
  a.real().botao('Usar como nova foto').onPress();
  const pendentes = a.editor().alteracoes;
  assert.equal(Object.keys(pendentes.substituicoes).length, 0);
  assert.equal(pendentes.novas[0].asset, asset);
  assert.notEqual(pendentes.novas[0].chaveEnvio, 'chave-substituicao');
  assert.match(pendentes.novas[0].chaveEnvio, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(a.envios.length, 0);
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.substituicoes.length, 0);
  assert.equal(a.envios.length, 1);
  assert.equal(a.persistidas.length, 1);
});

test('limite cheio impede conversão, mas mantém descarte e demais alterações', async () => {
  const fotos = ['alvo', 'a', 'b', 'c', 'd'].map(registroRecuperacao);
  const a = await editorComSubstituicao({ fotos });
  a.editor().onChange({ removidas: ['id-que-nao-existe'],
    substituicoes: { alvo: foto('orfã'), a: foto('valida') }, novas: [foto('nova-pendente')] });
  a.persistidas.splice(0, 1); // 4 persistidas + 1 nova = 5, remoção inválida não libera vaga.
  await a.salvar();
  const anterior = a.editor().alteracoes;
  assert.equal(a.real().botao('Usar como nova foto').disabled, true);
  assert.match(a.real().textos, /Limite de cinco fotos/);
  a.real().botao('Usar como nova foto').onPress(); // O handler também protege o limite.
  assert.equal(a.editor().alteracoes, anterior);
  a.real().botao('Descartar substituição').onPress();
  const atual = a.editor().alteracoes;
  assert.equal(atual.substituicoes.a, anterior.substituicoes.a);
  assert.equal(atual.novas, anterior.novas);
  assert.equal(atual.removidas, anterior.removidas);
  assert.equal(a.envios.length, 0);
});

test('remoção válida libera vaga; substituição válida não ocupa vaga adicional', () => {
  let atual;
  const alteracoes = { removidas: ['e'], substituicoes: { alvo: foto('orfã'), a: foto('valida') }, novas: [] };
  const controles = controlesEditorFotos({
    fotos: ['a', 'b', 'c', 'd', 'e'].map(registroRecuperacao), alteracoes,
    chavesRecuperaveis: ['orfã'], onChange: (v) => { atual = v; }, onSelecionandoChange() {},
  });
  assert.equal(controles.botao('Usar como nova foto').disabled, false);
  controles.botao('Usar como nova foto').onPress();
  assert.equal(atual.novas.length, 1);
  assert.equal(atual.removidas[0], 'e');
  assert.equal(atual.substituicoes.a, alteracoes.substituicoes.a);
  assert.equal(atual.novas[0].asset, alteracoes.substituicoes.alvo.asset);
});

test('descarte preserva e depois executa somente outras operações válidas', async () => {
  let a;
  a = await editorComSubstituicao({ fotos: ['alvo', 'valida', 'remover'].map(registroRecuperacao),
    remover: async (_, id) => { a.persistidas.splice(a.persistidas.findIndex((f) => f.id === id), 1); },
    substituir: async (_, id) => registroRecuperacao(id) });
  a.editor().onChange({ removidas: ['remover'], substituicoes: { alvo: foto('orfã'), valida: foto('troca-valida') }, novas: [foto('nova')] });
  a.persistidas.splice(0, 1);
  await a.salvar();
  assert.equal(a.remocoes.length, 1, 'remoção solicitada foi confirmada antes das substituições');
  assert.equal(a.editor().alteracoes.removidas.length, 0);
  a.real().botao('Descartar substituição').onPress();
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.remocoes.length, 1);
  assert.equal(a.substituicoes.length, 1);
  assert.equal(a.substituicoes[0][1], 'valida');
  assert.deepEqual(a.envios, ['nova']);
});

test('operação incerta exige reconciliação antes de liberar descarte ou nova chave', async () => {
  let a;
  let consultas = 0;
  a = await editorComSubstituicao({ substituir: async () => {
    a.persistidas.length = 0;
    throw new FotoPublicacaoError('Resposta perdida', 'RECONCILIATION_PENDING');
  }, reconciliar: async () => {
    if (++consultas === 1) throw new Error('Consulta indisponível');
    throw new FotoPublicacaoError('Encerrada', 'PHOTO_OPERATION_REJECTED', 409, true);
  } });
  await a.salvar();
  assert.equal(a.editor().desabilitado, true);
  assert.equal(a.real().botao('Descartar substituição').disabled, true);
  assert.equal(a.real().botao('Usar como nova foto').disabled, true);
  assert.equal(a.editor().alteracoes.substituicoes.alvo.chaveEnvio, 'chave-substituicao');
  assert.equal(a.real().botao('Verificar pendência').disabled, false);
  a.real().botao('Verificar pendência').onPress();
  await drenar();
  assert.equal(a.editor().desabilitado, false);
  assert.equal(a.real().botao('Usar como nova foto').disabled, false);
  assert.equal(a.editor().alteracoes.substituicoes.alvo.chaveEnvio, 'chave-substituicao');
  assert.equal(a.reconciliacoes.length, 2);
  assert.equal(a.reconciliacoes[0][1], a.reconciliacoes[1][1]);
  a.real().botao('Usar como nova foto').onPress();
  await a.salvar();
  assert.equal(a.substituicoes.length, 1, 'não reaplica a substituição antiga');
  assert.equal(a.envios.length, 1);
  assert.equal(a.concluido(), true);
});

test('substituição confirmada no diário mantém imagem para decisão sem reaplicar ou converter', async () => {
  const a = await editorComSubstituicao({ reconciliar: async () => registroRecuperacao('alvo') });
  const asset = a.editor().alteracoes.substituicoes.alvo.asset;
  a.persistidas.length = 0; // Removida após a confirmação da operação anterior.
  await a.salvar();
  assert.equal(a.concluido(), false);
  assert.equal(a.substituicoes.length, 0);
  assert.equal(a.envios.length, 0);
  assert.equal(a.reconciliacoes.length, 1);
  assert.equal(a.editor().alteracoes.substituicoes.alvo.asset, asset);
  assert.equal(a.real().botao('Descartar substituição').disabled, false);
  a.real().botao('Descartar substituição').onPress();
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.substituicoes.length, 0);
});

test('decisão sobre a confirmada preserva substituições válidas e não executa o alvo ausente', async () => {
  const a = await editorComSubstituicao({ fotos: ['alvo', 'valida'].map(registroRecuperacao),
    reconciliar: async () => registroRecuperacao('alvo'), substituir: async (_, id) => registroRecuperacao(id) });
  a.editor().onChange({ ...a.vazias(), substituicoes: { alvo: foto('confirmada'), valida: foto('nova-troca') } });
  a.persistidas.splice(0, 1);
  await a.salvar();
  assert.equal(a.substituicoes.length, 0);
  assert.equal(a.editor().alteracoes.substituicoes.valida.chaveEnvio, 'nova-troca');
  a.real().botao('Descartar substituição').onPress();
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.substituicoes.length, 1);
  assert.equal(a.substituicoes[0][1], 'valida');
});

for (const codigo of ['PHOTO_TIMEOUT', 'CANCELLED', 'FORBIDDEN', 'UNAUTHENTICATED']) {
  test(`falha ${codigo} na consulta não comprova ausência nem perde a seleção`, async () => {
    const a = await editorComSubstituicao({ listar: async () => {
      throw new FotoPublicacaoError('Falha na consulta', codigo);
    } });
    const antes = a.editor().alteracoes;
    await a.salvar();
    assert.equal(a.editor().alteracoes, antes);
    assert.equal(a.editor().fotos[0].id, 'alvo');
    assert.equal(a.reconciliacoes.length, 0);
    assert.equal(a.substituicoes.length, 0);
    assert.equal(a.concluido(), false);
  });
}

test('conflito mantém revisão explícita; retomada reconcilia alvo removido sem salvar automaticamente', async () => {
  let a;
  a = await editorComSubstituicao({ substituir: async () => {
    a.persistidas.length = 0;
    throw new FotoPublicacaoError('Outra sessão', 'PHOTO_SESSION_CONFLICT', 409);
  } });
  await a.salvar();
  assert.equal(a.retomadas(), 1, 'não renova versão automaticamente');
  await a.salvar(); // Botão existente de recarregar, com revisão antes de nova gravação.
  assert.equal(a.retomadas(), 2);
  assert.match(a.real().textos, /foto original não está mais disponível/);
  assert.equal(a.substituicoes.length, 1);
  a.real().botao('Descartar substituição').onPress();
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.substituicoes.length, 1);
});

test('remoção incerta continua reconciliável quando outra substituição perde seu alvo', async () => {
  let tentativas = 0;
  let a;
  a = await editorComSubstituicao({ fotos: ['remover', 'alvo'].map(registroRecuperacao),
    remover: async () => {
      if (++tentativas === 1) {
        a.persistidas.splice(0, 1);
        throw new FotoPublicacaoError('Resposta perdida', 'RECONCILIATION_PENDING');
      }
    } });
  a.editor().onChange({ removidas: ['remover'], substituicoes: { alvo: foto('orfã') }, novas: [] });
  await a.salvar();
  assert.equal(a.editor().desabilitado, true);
  a.persistidas.length = 0;
  await a.salvar();
  assert.equal(a.real().botao('Descartar substituição').disabled, false);
  assert.equal(a.editor().alteracoes.removidas.length, 0);
  assert.equal(a.remocoes[0][2], a.remocoes[1][2], 'chave da remoção original preservada');
  a.real().botao('Descartar substituição').onPress();
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.remocoes.length, 2);
});

test('resposta tardia da reconciliação cancelada não descarta nem converte a seleção', async () => {
  const controller = new AbortController();
  let liberar;
  const a = await editorComSubstituicao({ signal: controller.signal,
    reconciliar: () => new Promise((resolve) => { liberar = resolve; }) });
  a.persistidas.length = 0;
  const trabalho = a.salvar();
  await drenar();
  controller.abort();
  liberar(registroRecuperacao('alvo'));
  await trabalho;
  await drenar();
  assert.equal(a.editor().alteracoes.substituicoes.alvo.chaveEnvio, 'chave-substituicao');
  assert.equal(a.editor().alteracoes.novas.length, 0);
  assert.equal(a.concluido(), false);
  assert.equal(a.real().botao('Usar como nova foto').disabled, true);
});

test('PHOTO_NOT_FOUND após progresso parcial preserva somente operações ainda pendentes', async () => {
  let a;
  a = await editorComSubstituicao({ fotos: ['remover', 'valida', 'alvo'].map(registroRecuperacao),
    remover: async () => { a.persistidas.splice(0, 1); },
    substituir: async (_, id) => {
      if (id !== 'alvo') return registroRecuperacao(id);
      a.persistidas.splice(a.persistidas.findIndex((f) => f.id === id), 1);
      throw new FotoPublicacaoError('Não encontrada', 'PHOTO_NOT_FOUND', 404);
    } });
  a.editor().onChange({ removidas: ['remover'], substituicoes: { valida: foto('valida'), alvo: foto('orfã') }, novas: [foto('nova')] });
  await a.salvar();
  const pendentes = a.editor().alteracoes;
  assert.equal(pendentes.removidas.length, 0);
  assert.deepEqual(Object.keys(pendentes.substituicoes), ['alvo']);
  assert.equal(pendentes.novas[0].chaveEnvio, 'nova');
  a.real().botao('Descartar substituição').onPress();
  await a.salvar();
  assert.equal(a.concluido(), true);
  assert.equal(a.remocoes.length, 1);
  assert.equal(a.substituicoes.length, 2);
  assert.deepEqual(a.envios, ['nova']);
});

function ambienteCarregamentoFoto(opcoes = {}) {
  const estados = [];
  const refs = [];
  const efeitos = [];
  const temporizadores = new Map();

  let indiceEstado = 0;
  let indiceRef = 0;
  let indiceEfeito = 0;
  let proximoTimer = 0;

  let alterado = false;
  let efeitosPendentes = [];

  let token = 'token-teste';

  const arquivo = path.resolve(
    __dirname,
    '../src/modules/publicacao/components/FotoPublicacaoImagem.tsx',
  );

  const fonte = ts.createSourceFile(
    arquivo,
    fs.readFileSync(arquivo, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  const funcao = fonte.statements.find(
    (no) =>
      ts.isFunctionDeclaration(no) &&
      no.name?.text === 'ImagemAutenticada',
  );

  assert.ok(
    funcao,
    'ImagemAutenticada não encontrada',
  );

  const jsx = (tipo, props, key) => ({
    tipo,
    props: props ?? {},
    key,
  });

  const contexto = {
    exports: {},

    require: (nome) => {
      if (nome === 'react/jsx-runtime') {
        return {
          jsx,
          jsxs: jsx,
          Fragment: 'Fragment',
        };
      }

      throw new Error(
        'Dependência inesperada: ' + nome,
      );
    },

    useState: (valor) => {
      const i = indiceEstado++;

      if (!(i in estados)) {
        estados[i] =
          typeof valor === 'function'
            ? valor()
            : valor;
      }

      return [
        estados[i],
        (novo) => {
          const resultado =
            typeof novo === 'function'
              ? novo(estados[i])
              : novo;

          if (!Object.is(estados[i], resultado)) {
            estados[i] = resultado;
            alterado = true;
          }
        },
      ];
    },

    useRef: (valor) => {
      const i = indiceRef++;

      if (!(i in refs)) {
        refs[i] = { current: valor };
      }

      return refs[i];
    },

    useEffect: (executar, deps) => {
      const i = indiceEfeito++;

      const anterior = efeitos[i];

      const mudou =
        !anterior ||
        deps.length !== anterior.deps.length ||
        deps.some(
          (dep, j) =>
            !Object.is(dep, anterior.deps[j]),
        );

      if (!mudou) return;

      efeitosPendentes.push(() => {
        anterior?.limpar?.();

        efeitos[i] = {
          deps,
          limpar: executar(),
        };
      });
    },

    setTimeout: (executar, atraso) => {
      const id = ++proximoTimer;

      temporizadores.set(id, {
        executar,
        atraso,
      });

      return id;
    },

    clearTimeout: (id) => {
      temporizadores.delete(id);
    },

    Image: 'Image',
    View: 'View',
    Text: 'Text',
    Pressable: 'Pressable',
    SymbolView: 'SymbolView',

    styles: {},
    UI: {},

    urlConteudoFoto: (publicacaoId, fotoId) =>
      `https://api.example.org/publicacoes/${publicacaoId}/fotos/${fotoId}/conteudo`,
  };

  const codigo = ts.transpileModule(
    funcao.getText(fonte) +
      '\nexports.alvo = ImagemAutenticada;',
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;

  vm.runInNewContext(codigo, contexto);

  function render() {
    for (let ciclo = 0; ciclo < 20; ciclo++) {
      indiceEstado = 0;
      indiceRef = 0;
      indiceEfeito = 0;

      alterado = false;
      efeitosPendentes = [];

      const arvore = contexto.exports.alvo({
        publicacaoId: 'publicacao-teste',
        fotoId: 'foto-teste',
        permitirNovaTentativa:
          opcoes.permitirNovaTentativa ?? true,
        token,
      });

      for (const efeito of efeitosPendentes) {
        efeito();
      }

      if (!alterado) return arvore;
    }

    throw new Error(
      'Renderização não estabilizou',
    );
  }

  function encontrar(no, condicao) {
    if (Array.isArray(no)) {
      for (const item of no) {
        const resultado = encontrar(
          item,
          condicao,
        );

        if (resultado) return resultado;
      }

      return undefined;
    }

    if (!no || typeof no !== 'object') {
      return undefined;
    }

    if (condicao(no)) return no;

    return encontrar(
      no.props?.children,
      condicao,
    );
  }

  function componente(tipo) {
    return encontrar(
      render(),
      (no) => no.tipo === tipo,
    );
  }

  function falhar() {
    const imagem = componente('Image');

    assert.ok(imagem);

    imagem.props.onError();

    render();
  }

  function avancarTimer() {
    assert.equal(temporizadores.size, 1);

    const [id, timer] =
      temporizadores.entries().next().value;

    temporizadores.delete(id);

    timer.executar();

    render();

    return timer.atraso;
  }

  function desmontar() {
    for (const efeito of efeitos) {
      efeito?.limpar?.();
    }
  }

  return {
    render,
    componente,
    falhar,
    avancarTimer,
    desmontar,

    timers: () => temporizadores.size,

    trocarToken: (novoToken) => {
      token = novoToken;
      render();
    },
  };
}

test('card compacto recupera falha sem depender de botão manual', () => {
  const ambiente = ambienteCarregamentoFoto({
    permitirNovaTentativa: false,
  });

  const original =
    ambiente.componente('Image');

  assert.ok(original);

  ambiente.falhar();

  assert.equal(ambiente.timers(), 1);

  assert.equal(
    ambiente.componente('Text').props.children,
    'Carregando foto...',
  );

  const atraso = ambiente.avancarTimer();

  assert.ok(atraso >= 2000);
  assert.ok(atraso < 2500);

  const nova = ambiente.componente('Image');

  assert.ok(nova);

  assert.notEqual(nova.key, original.key);

  assert.equal(
    nova.props.source.headers.Authorization,
    'Bearer token-teste',
  );

  assert.equal(nova.props.cachePolicy, 'none');

  // Uma resposta antiga não pode invalidar
  // o carregamento mais recente.
  original.props.onError();

  assert.ok(ambiente.componente('Image'));
  assert.equal(ambiente.timers(), 0);
});

test('carregamento limita a quatro novas tentativas automáticas', () => {
  const ambiente = ambienteCarregamentoFoto({
    permitirNovaTentativa: false,
  });

  for (let i = 0; i < 4; i++) {
    ambiente.falhar();

    const atraso = ambiente.avancarTimer();

    const esperado = 2000 * 2 ** i;

    assert.ok(atraso >= esperado);
    assert.ok(atraso < esperado + 500);
  }

  ambiente.falhar();

  assert.equal(ambiente.timers(), 0);

  assert.equal(
    ambiente.componente('Text').props.children,
    'Foto indisponível',
  );

  assert.equal(
    ambiente.componente('Pressable'),
    undefined,
  );
});

test('tentativa manual reinicia o contador de carregamento', () => {
  const ambiente = ambienteCarregamentoFoto();

  for (let i = 0; i < 4; i++) {
    ambiente.falhar();
    ambiente.avancarTimer();
  }

  ambiente.falhar();

  const botao = ambiente.componente('Pressable');

  assert.ok(botao);

  let propagou = true;

  botao.props.onPress({
    stopPropagation: () => {
      propagou = false;
    },
  });

  assert.equal(propagou, false);

  assert.ok(ambiente.componente('Image'));

  ambiente.falhar();

  const atraso = ambiente.avancarTimer();

  assert.ok(atraso >= 2000);
  assert.ok(atraso < 2500);
});

test('renovação de sessão cancela tentativa antiga', () => {
  const ambiente = ambienteCarregamentoFoto();

  const original =
    ambiente.componente('Image');

  ambiente.falhar();

  assert.equal(ambiente.timers(), 1);

  ambiente.trocarToken('token-renovado');

  assert.equal(ambiente.timers(), 0);

  const atual = ambiente.componente('Image');

  assert.ok(atual);

  assert.equal(
    atual.props.source.headers.Authorization,
    'Bearer token-renovado',
  );

  original.props.onError();

  assert.ok(ambiente.componente('Image'));

  assert.equal(ambiente.timers(), 0);
});

test('desmontagem cancela novas tentativas de carregamento', () => {
  const ambiente = ambienteCarregamentoFoto();

  ambiente.falhar();

  assert.equal(ambiente.timers(), 1);

  ambiente.desmontar();

  assert.equal(ambiente.timers(), 0);
});
