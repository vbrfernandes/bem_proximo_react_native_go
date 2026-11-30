/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const id = '550e8400-e29b-41d4-a716-446655440001';
function carregar({
  resposta = { ok: true, dados: { id } },
  sessao = true,
  executar,
} = {}) {
  const chamadas = [];
  const codigo = ts.transpileModule(
    fs.readFileSync(
      path.join(__dirname, '../src/modules/feedback/service.ts'),
      'utf8',
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const exports = {};
  vm.runInNewContext(codigo, {
    exports,
    AbortController,
    setTimeout,
    clearTimeout,
    require(nome) {
      if (nome === 'react') return {};
      if (nome === 'expo-router') return {};
      if (nome.endsWith('SessaoContext')) return {};
      if (nome.endsWith('supabaseClient'))
        return {
          supabase: {
            auth: {
              getSession: async () => ({
                data: {
                  session: sessao ? { access_token: 'token-da-sessao' } : null,
                },
              }),
            },
          },
        };
      if (nome.endsWith('apiPerfil'))
        return {
          requisitar: async (url, init) => {
            chamadas.push({
              url,
              ...init,
              corpo: init.body ? JSON.parse(init.body) : undefined,
            });
            return executar ? executar(url, init) : resposta;
          },
        };
      throw new Error(`Import inesperado: ${nome}`);
    },
  });
  return { service: exports, chamadas };
}
test('avaliação envia alvo, nota, comentário e feedback sem atribuir autor ou contraparte', async () => {
  const { service, chamadas } = carregar();
  const resultado = await service.avaliar(
    { doacao_id: id },
    { nota: 5, comentario: '', feedback: ['Pontual', 'Cordial'] },
  );
  assert.equal(resultado.id, id);
  assert.equal(chamadas[0].url, '/avaliacoes');
  assert.equal(chamadas[0].method, 'POST');
  assert.equal(chamadas[0].token, 'token-da-sessao');
  assert.deepEqual(chamadas[0].corpo, {
    doacao_id: id,
    nota: 5,
    comentario: '',
    feedback: ['Pontual', 'Cordial'],
  });
  await service.avaliar(
    { instituicao_id: id },
    { nota: 4, comentario: 'Ótimo', feedback: ['Boa organização'] },
  );
  assert.equal(chamadas[1].corpo.instituicao_id, id);
  assert.equal(chamadas[1].corpo.doacao_id, undefined);
});
test('denúncia usa publicação real e mantém doação apenas como contexto', async () => {
  const { service, chamadas } = carregar();
  await service.denunciar({
    publicacao_id: id,
    doacao_id: 'outra-doacao',
    motivo: 'Outro',
    descricao: '',
  });
  assert.equal(chamadas[0].url, '/denuncias');
  assert.equal(chamadas[0].corpo.publicacao_id, id);
  assert.equal(chamadas[0].corpo.doacao_id, 'outra-doacao');
  assert.equal(chamadas[0].corpo.descricao, '');
});
test('sem sessão não consulta nem grava', async () => {
  const { service, chamadas } = carregar({ sessao: false });
  await assert.rejects(service.denunciar({}), /sessão expirou/);
  assert.equal(chamadas.length, 0);
});
test('falha de rede, autorização, conflito e resposta inválida nunca confirmam envio', async () => {
  for (const resposta of [
    { ok: false, erro: { tipo: 'conexao' } },
    { ok: false, erro: { codigo: 'FORBIDDEN' } },
    { ok: false, erro: { codigo: 'FEEDBACK_CONFLICT' } },
    { ok: false, erro: { codigo: 'VALIDATION_ERROR' } },
    { ok: true, dados: {} },
    { ok: true, dados: { id: 'mock' } },
    { ok: true, dados: null },
  ]) {
    const { service } = carregar({ resposta });
    await assert.rejects(
      service.avaliar(
        { instituicao_id: id },
        { nota: 5, comentario: '', feedback: [] },
      ),
    );
  }
});
test('cancelamento antes do envio não grava; cancelamento em andamento alcança a requisição', async () => {
  const controller = new AbortController();
  controller.abort();
  const primeiro = carregar();
  await assert.rejects(
    primeiro.service.denunciar({}, controller.signal),
    /cancelada/,
  );
  assert.equal(primeiro.chamadas.length, 0);
  const andamento = new AbortController();
  let iniciou;
  const pronto = new Promise((resolve) => {
    iniciou = resolve;
  });
  const segundo = carregar({
    executar: async (_url, init) => {
      iniciou();
      await new Promise((resolve) =>
        init.signal.addEventListener('abort', resolve, { once: true }),
      );
      return { ok: false, erro: { tipo: 'conexao' } };
    },
  });
  const envio = segundo.service.denunciar({}, andamento.signal);
  await pronto;
  andamento.abort();
  await assert.rejects(envio);
  assert.equal(segundo.chamadas[0].signal.aborted, true);
});
