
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
