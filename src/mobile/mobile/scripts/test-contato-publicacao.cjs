/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

const caminho = join(__dirname, '../src/modules/mensagens/services/conversas.ts');
const codigo = ts.transpileModule(readFileSync(caminho, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

const publicacaoId = 'd0ef5612-663a-4068-bc28-de04469a4c5c';
const id = '8cb6a9b7-663e-4bfb-98bf-b48c8c616593';
const usuarioId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const participanteId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const conversa = {
  id,
  publicacao: { id: publicacaoId, titulo: 'Oferta', local: '' },
  participante: { usuario_id: participanteId, nome: 'Participante', perfil_verificado: false },
  criada_em: '2026-11-27T18:00:00Z',
  ultima_mensagem: null,
  nao_lidas: 0,
};

function carregar(requisitar, erroSessao = null) {
  const exports = {};
  let trocarSessao;
  const auth = {
    onAuthStateChange(callback) { trocarSessao = callback; },
    async getSession() {
      return { data: { session: { access_token: 'fixture', user: { id: usuarioId } } }, error: erroSessao };
    },
  };
  compileFunction(codigo, ['exports', 'require'], { filename: caminho })(
    exports,
    (modulo) => {
      if (modulo.endsWith('/apiPerfil')) return { requisitar };
      if (modulo.endsWith('/supabaseClient')) return { supabase: { auth } };
      throw new Error('Módulo inesperado: ' + modulo);
    },
  );
  return {
    ...exports,
    trocarConta: () => trocarSessao('SIGNED_IN', { user: { id: 'C' } }),
  };
}

function aguardarAborto(signal) {
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(new Error('Abortado')), { once: true });
  });
}

test('envia o ID da publicação e usa o ID retornado em chamadas repetidas', async () => {
  const api = carregar(async (rota, opcoes) => {
    assert.equal(rota, '/conversas');
    assert.equal(opcoes.method, 'POST');
    assert.deepEqual(JSON.parse(opcoes.body), { publicacao_id: publicacaoId });
    return { ok: true, dados: conversa };
  });
  assert.equal(await api.abrirConversaDaPublicacao(publicacaoId.toUpperCase()), id);
  assert.equal(await api.abrirConversaDaPublicacao(publicacaoId), id);
  assert.deepEqual(api.conversaEmCache(id), conversa);
});

test('rejeita resposta sem participante ou com vínculo inválido antes de armazenar', async () => {
  for (const dados of [
    null,
    { ...conversa, participante: undefined },
    { ...conversa, participante: { ...conversa.participante, usuario_id: 'inválido' } },
    { ...conversa, participante: { ...conversa.participante, usuario_id: usuarioId.toUpperCase() } },
    { ...conversa, participante: { ...conversa.participante, nome: null } },
    { ...conversa, publicacao: { ...conversa.publicacao, id: 'outra' } },
    { ...conversa, id: 'inválido' },
  ]) {
    const api = carregar(async () => ({ ok: true, dados }));
    await assert.rejects(api.abrirConversaDaPublicacao(publicacaoId), { motivo: 'servidor' });
    assert.equal(api.conversaEmCache(id), undefined);
  }
});

test('propaga erros da API e de conexão', async () => {
  for (const [erro, motivo] of [
    [{ codigo: 'PUBLICATION_NOT_FOUND' }, 'publicacao'],
    [{ codigo: 'UNAUTHENTICATED' }, 'sessao'],
    [{ codigo: 'FORBIDDEN' }, 'conta'],
    [{ codigo: 'VALIDATION_ERROR' }, 'validacao'],
    [{ tipo: 'conexao' }, 'conexao'],
  ]) {
    const api = carregar(async () => ({ ok: false, erro }));
    await assert.rejects(api.abrirConversaDaPublicacao(publicacaoId), { motivo });
  }
});

test('descarta a resposta quando a conta muda', async () => {
  const api = carregar(async () => {
    api.trocarConta();
    return { ok: true, dados: conversa };
  });
  await assert.rejects(api.abrirConversaDaPublicacao(publicacaoId), { motivo: 'sessao' });
  assert.equal(api.conversaEmCache(id), undefined);
});

test('aborta a requisição quando a tela perde o foco', async () => {
  const foco = new AbortController();
  const api = carregar(async (_, { signal }) => {
    const pendente = aguardarAborto(signal);
    foco.abort();
    return pendente;
  });
  await assert.rejects(api.abrirConversaDaPublicacao(publicacaoId, foco.signal), /cancelada/);
  assert.equal(api.conversaEmCache(id), undefined);
});

test('aborta em 15 segundos e permite nova tentativa', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let tentativas = 0;
  const iniciada = Promise.withResolvers();
  const api = carregar(async (_, { signal }) => {
    tentativas += 1;
    iniciada.resolve(signal);
    return tentativas === 1 ? aguardarAborto(signal) : { ok: true, dados: conversa };
  });

  const primeira = api.abrirConversaDaPublicacao(publicacaoId);
  const resultado = assert.rejects(primeira, /demorou demais/);
  const signal = await iniciada.promise;
  t.mock.timers.tick(14_999);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  await resultado;
  assert.equal(await api.abrirConversaDaPublicacao(publicacaoId), id);
});

test('rejeita UUID inválido e erro de sessão antes da requisição', async () => {
  const requisitar = async () => { assert.fail('Não deve requisitar a API'); };
  const api = carregar(requisitar);
  await assert.rejects(api.abrirConversaDaPublicacao('pedido-1'), { motivo: 'validacao' });
  const semSessao = carregar(requisitar, new Error('Falha na sessão'));
  await assert.rejects(semSessao.abrirConversaDaPublicacao(publicacaoId), { motivo: 'sessao' });
  assert.equal(semSessao.usuarioAtualId(), null);
});
