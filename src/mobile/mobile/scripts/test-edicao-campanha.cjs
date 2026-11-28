/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function carregar(arquivo) {
  const exports = {};
  const codigo = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(codigo, { exports, require: nome => carregar(path.resolve(path.dirname(arquivo), `${nome}.ts`)) });
  return exports;
}
const { validarCampanha, FORMAS_ENTREGA } = carregar(path.join(__dirname, '../src/modules/publicacao/utils/campanha.ts'));
function validar(formaEntrega, original) {
  return validarCampanha({
    titulo: 'Campanha de alimentos', descricao: 'Arrecadação para famílias da comunidade.',
    inicio: '01/12/2026', fim: '31/12/2026', formaEntrega, enderecoId: null,
    itens: [{ chave: '1', categoriaId: 'alimentos', nome: 'Arroz', quantidade: '2', unidade: 'kg', condicao: null }],
  }, new Set(['alimentos']), new Set(), original).erros;
}
test('edição preserva forma de entrega já cadastrada em texto livre', () => {
  assert.equal(validar('Ponto de coleta', 'Ponto de coleta').forma_entrega, undefined);
});
test('criação continua limitada às opções previstas e edição não aceita outro texto livre', () => {
  assert.ok(validar('Ponto de coleta').forma_entrega);
  assert.ok(validar('Outra entrega', 'Ponto de coleta').forma_entrega);
  for (const opcao of FORMAS_ENTREGA) assert.equal(validar(opcao.valor, 'Ponto de coleta').forma_entrega, undefined);
});
test('forma original vazia ou longa demais continua inválida', () => {
  assert.ok(validar('', '').forma_entrega);
  assert.ok(validar('a'.repeat(151), 'a'.repeat(151)).forma_entrega);
});
