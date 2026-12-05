
/* global __dirname */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function carregar(arquivo, dependencias) {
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
          };
        },
      },

      '../services/fotos': {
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
  assert.equal(estado.fotos.length, 2);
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

function ambienteEdicao(modo) {
  const estados = [];
  const refs = [];

  let indiceEstado = 0;
  let indiceRef = 0;

  const envios = [];
  const persistidas = [];

  let salvamentos = 0;
  let falhouUmaVez = false;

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
    CabecalhoPublicacao: 'CabecalhoPublicacao',
    EditorFotosPublicacao: 'EditorFotosPublicacao',
    ConfirmarCancelamentoModal: 'ConfirmarCancelamentoModal',

    alteracoesFotosVazias: vazias,

    temAlteracoesFotos: (alteracoes) =>
      alteracoes.novas.length > 0 ||
      alteracoes.removidas.length > 0 ||
      Object.keys(alteracoes.substituicoes).length > 0,

    resultadoFotoIncerto,

    salvarEdicao: async () => {
      salvamentos++;
    },

    listarFotosProprias: async () =>
      [...persistidas],

    removerFoto: async () => {
      throw new Error('Remoção inesperada');
    },

    substituirFoto: async () => {
      throw new Error('Substituição inesperada');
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
      fotosIniciais: [],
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
    salvar,
    camposProtegidos,
    concluido,
    vazias,
    envios,
    persistidas,
    totalSalvamentos: () => salvamentos,
  };
}

test('edição permite corrigir foto rejeitada sem reenviar dados ou fotos confirmadas', async () => {
  const ambiente = ambienteEdicao('rejeitada');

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
