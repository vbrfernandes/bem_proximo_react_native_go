/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function carregar(arquivo, deps) {
  const exports = {};
  const codigo = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', arquivo), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(codigo, { exports, require: nome => {
    if (!(nome in deps)) throw new Error(`Dependência ausente: ${nome}`);
    return deps[nome];
  } });
  return exports;
}
function estado() {
  return carregar('modules/doacoes/doacoes.mock.ts', {
    react: { useSyncExternalStore: () => {} },
    '@/modules/explorar/explorar.mock': { publicacoesMock: [] },
  });
}
for (const status of ['CONCLUIDA', 'CANCELADA']) {
  test(`${status} preserva data e modalidade e não avança etapa`, () => {
    const api = estado();
    const id = 'doacao-teste-cesta';
    const chave = api.chaveSimulacao('conta-a', id);
    api.salvarCombinacaoSimulada(chave, { formaEntrega: 'Retirada combinada', dataCombinada: '30/11/2026' });
    assert.equal(api.confirmarDoacaoSimulada('conta-a', id, status, ''), true);
    const etapa = api.obterEtapaSimulada(chave);
    api.salvarCombinacaoSimulada(chave, { formaEntrega: 'Entrega combinada', dataCombinada: '01/12/2026' });
    api.limparCombinacaoSimulada(chave);
    api.salvarEtapaSimulada(chave, 1);
    assert.equal(api.obterCombinacaoSimulada(chave).dataCombinada, '30/11/2026');
    assert.equal(api.obterCombinacaoSimulada(chave).formaEntrega, 'Retirada combinada');
    assert.equal(api.obterEtapaSimulada(chave), etapa);
    assert.equal(api.obterSituacaoSimulada(chave), status);
    // A finalização de uma conta não bloqueia a negociação de outra.
    const outra = api.chaveSimulacao('conta-b', id);
    api.salvarCombinacaoSimulada(outra, { formaEntrega: 'Entrega combinada', dataCombinada: '01/12/2026' });
    assert.equal(api.obterCombinacaoSimulada(outra).dataCombinada, '01/12/2026');
  });
}
function tela() {
  const estados = [], navegacoes = [], alertas = [];
  let indice = 0;
  const jsx = (type, props) => ({ type, props });
  const api = carregar('app/doacoes/[id]/avaliar.tsx', {
    react: { useState: valor => {
      const i = indice++;
      if (!(i in estados)) estados[i] = valor;
      return [estados[i], v => { estados[i] = v; }];
    } },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'expo-router': {
      useLocalSearchParams: () => ({ id: 'doacao-concluida' }),
      router: { canGoBack: () => true, back: () => navegacoes.push('back'), replace: rota => navegacoes.push(rota) },
    },
    'expo-symbols': { SymbolView: 'SymbolView' },
    'react-native': { Alert: { alert: (titulo, mensagem, botoes, opcoes) => alertas.push({ titulo, mensagem, botoes, opcoes }) }, StyleSheet: { create: x => x }, Pressable: 'Pressable', Text: 'Text', View: 'View' },
    '@/components/ui/AppButton': { AppButton: 'AppButton' },
    '@/components/ui/FormularioFeedback': { CampoFeedback: 'CampoFeedback', FormularioFeedback: 'FormularioFeedback', estilosFeedback: {} },
    '@/mocks/doacoes': { useDoacoesSimuladas: () => [{ id: 'doacao-concluida', situacao: 'CONCLUIDA' }] },
    '@/modules/autenticacao/contexts/SessaoContext': { useSessao: () => ({ sessao: { user: { id: 'conta' } } }) },
    '@/modules/mensagens/components/Avatar': { Avatar: 'Avatar' },
    '@/styles/tokens': { UI: {}, spacing: {} },
  });
  return { estados, navegacoes, alertas, render: () => { indice = 0; return api.default(); } };
}
function encontrar(no, predicado) {
  if (!no || typeof no !== 'object') return;
  if (predicado(no)) return no;
  for (const filho of [no.props?.children].flat(Infinity)) {
    const resultado = encontrar(filho, predicado);
    if (resultado) return resultado;
  }
}
test('pular avaliação vai ao histórico mesmo com acompanhamento na pilha', () => {
  const t = tela();
  encontrar(t.render().props.rodape, n => n.type === 'Pressable').props.onPress();
  assert.deepEqual(t.navegacoes, ['/principal/perfil/historico']);
  assert.equal(t.alertas.length, 0);
});
test('enviar avaliação válida confirma antes de ir ao histórico; nota ausente permanece no formulário', () => {
  const t = tela();
  encontrar(t.render().props.rodape, n => n.type === 'AppButton').props.onPress();
  assert.deepEqual(t.navegacoes, []);
  assert.equal(t.alertas.length, 0);
  assert.match(t.render().props.erro, /Selecione uma nota/);
  const telaAtual = t.render();
  encontrar(telaAtual, n => n.props?.accessibilityLabel === '5 estrelas').props.onPress();
  encontrar(t.render().props.rodape, n => n.type === 'AppButton').props.onPress();
  assert.deepEqual(t.navegacoes, []);
  assert.equal(t.alertas.length, 1);
  assert.equal(t.alertas[0].titulo, 'Avaliação enviada');
  assert.equal(t.alertas[0].opcoes.cancelable, false);
  assert.match(t.render().props.sucesso, /Avaliação enviada/);
  const botao = t.alertas[0].botoes.find(b => b.text === 'Ver histórico');
  assert.ok(botao);
  botao.onPress();
  assert.deepEqual(t.navegacoes, ['/principal/perfil/historico']);
});

test('todas as etapas concluídas após confirmação; cancelamento não mantém etapa em andamento', () => {
  const api = estado();
  for (let i = 0; i < 4; i++) assert.equal(api.situacaoEtapaDoacao('CONCLUIDA', 3, i), 'Concluído');
  assert.equal(api.situacaoEtapaDoacao('CANCELADA', 1, 0), 'Concluído');
  for (let i = 1; i < 4; i++) assert.equal(api.situacaoEtapaDoacao('CANCELADA', 1, i), 'Cancelado');
  assert.equal(api.situacaoEtapaDoacao('AGUARDANDO_ENTREGA', 1, 1), 'Em andamento');
  assert.equal(api.situacaoEtapaDoacao('AGUARDANDO_ENTREGA', 1, 2), 'Pendente');
});
