// TS/TSX reais com primitivas nativas e I/O simulados; não substitui homologação nativa.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const raiz = path.resolve(__dirname, '../src');

function carregar(arquivo, dependencias = {}) {
  const codigo = ts.transpileModule(fs.readFileSync(path.join(raiz, arquivo), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(codigo, {
    exports,
    require: (nome) => {
      if (nome in dependencias) return dependencias[nome];
      if (nome.endsWith('.styles')) return { styles: {} };
      if (nome.endsWith('.png')) return {};
      // Somente utilitários puros do formulário; qualquer outro I/O não previsto falha.
      if (nome.startsWith('@/modules/') && nome.includes('/utils/')) return carregar(nome.slice(2) + '.ts', dependencias);
      throw new Error(`Dependência não simulada: ${nome}`);
    },
  }, { filename: arquivo });
  return exports;
}

function todos(no, predicado, ancestrais = []) {
  if (!no || typeof no !== 'object') return [];
  const encontrados = predicado(no, ancestrais) ? [no] : [];
  const filhos = typeof no.type === 'function' ? [no.type(no.props)] : [no.props?.children].flat(Infinity);
  return encontrados.concat(...filhos.map((filho) => todos(filho, predicado, [...ancestrais, no])));
}

const pf = 'modules/autenticacao/screens/cadastro-pessoa-fisica/CadastroPessoaFisicaScreen.tsx';
const org = 'modules/autenticacao/screens/cadastro-organizacao/CadastroOrganizacaoScreen.tsx';
const privacidade = 'modules/perfil/screens/privacidade-localizacao/PrivacidadeLocalizacaoScreen.tsx';
const leitor = 'modules/documentos/DocumentoScreen.tsx';
const fonte = () => carregar('modules/documentos/documentos.ts');

function tela(arquivo, documentos = fonte()) {
  const estados = [], navegacoes = [], efeitosExternos = [];
  let indice = 0, parametros = { tipo: 'ong' }, podeVoltar = true;
  const preferencias = { usar_localizacao: true, aparecer_mapa: false };
  const jsx = (type, props) => ({ type, props: props || {} });
  const api = carregar(arquivo, {
    react: { useState: (inicial) => {
      const i = indice++;
      if (!(i in estados)) estados[i] = typeof inicial === 'function' ? inicial() : inicial;
      return [estados[i], (valor) => { estados[i] = typeof valor === 'function' ? valor(estados[i]) : valor; }];
    } },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'expo-router': {
      useLocalSearchParams: () => parametros,
      router: {
        push: (rota) => navegacoes.push(rota),
        back: () => navegacoes.push('back'),
        replace: (rota) => navegacoes.push({ replace: rota }),
        canGoBack: () => podeVoltar,
      },
    },
    'expo-symbols': { SymbolView: 'SymbolView' },
    'react-native': {
      ...Object.fromEntries(['Image', 'KeyboardAvoidingView', 'Modal', 'Pressable', 'ScrollView', 'Text', 'TextInput', 'View', 'Switch'].map((n) => [n, n])),
      Platform: { OS: 'android' }, StyleSheet: { create: (v) => v },
      Alert: { alert: (...args) => efeitosExternos.push(args) },
      Linking: { openURL: (...args) => efeitosExternos.push(args) },
    },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '@/components/ui/AppButton': { AppButton: 'AppButton' },
    '@/components/navigation/AppHeader': { AppHeader: 'AppHeader' },
    '@/modules/enderecos/components/TituloTela': { TituloTela: 'TituloTela' },
    '@/modules/autenticacao/components/AuthField': { AuthField: 'AuthField' },
    '@/modules/autenticacao/hooks/useEnvioCadastro': { useEnvioCadastro: () => ({ enviando: false, enviar: (...args) => efeitosExternos.push(['envio', ...args]) }) },
    '@/modules/autenticacao/services/cadastro': { camposParaFormulario: () => ({}) },
    '@/modules/enderecos/hooks/useBuscaCep': { useBuscaCep: () => ({ limpar() {}, aoDigitarCep() {}, aoEditarCampo() {} }) },
    '@/modules/localizacao/LocalizacaoContext': { useLocalizacao: () => ({
      preferencias, carregando: false, salvando: false, erro: null,
      alterarUso: (...args) => efeitosExternos.push(args), alterarMapa: (...args) => efeitosExternos.push(args), atualizar: (...args) => efeitosExternos.push(args),
    }) },
    '@/styles/tokens': { UI: {}, spacing: {} },
    './documentos': documentos,
  });
  const render = () => { indice = 0; return api.default(); };
  const buscar = (predicado) => todos(render(), predicado);
  return {
    render, buscar, navegacoes, efeitosExternos, preferencias,
    parametros: (tipo) => { parametros = { tipo }; },
    semHistorico: () => { podeVoltar = false; },
    checkbox: () => buscar((n) => n.props.accessibilityRole === 'checkbox')[0].props,
    texto: () => buscar((n) => n.type === 'Text').map((n) => [n.props.children].flat(Infinity).join('')).join('\n'),
  };
}

for (const [nome, arquivo] of [['PF', pf], ['organização', org]]) {
  for (const marcado of [false, true]) {
    test(`${nome}: ambos os links preservam campos, endereço, erros e aceite ${marcado}`, async () => {
      const app = tela(arquivo);
      // Preenche todos os AuthFields reais (dados fictícios apenas neste teste).
      for (const campo of app.buscar((n) => n.type === 'AuthField')) campo.props.onChangeText(`Teste ${campo.props.kind} 123`);
      app.buscar((n) => n.props.accessibilityLabel === 'Selecionar cidade e bairro')[0].props.onPress();
      const endereco = { CEP: '30130010', Logradouro: 'Rua de teste', Número: '12', 'Complemento (opcional)': 'Teste', Bairro: 'Centro', Cidade: 'Belo Horizonte', 'UF (ex.: MG)': 'MG' };
      for (const campo of app.buscar((n) => n.type === 'TextInput')) campo.props.onChangeText(endereco[campo.props.accessibilityLabel]);
      app.buscar((n) => n.props.title === 'Confirmar localização')[0].props.onPress();
      assert.match(app.texto(), /Belo Horizonte/);
      if (marcado) app.checkbox().onPress();
      // Validação local gera erros reais sem envio: CPF/CNPJ e e-mail são inválidos.
      await app.buscar((n) => n.props.title === 'Criar conta')[0].props.onPress();
      assert.ok(app.buscar((n) => n.type === 'AuthField' && n.props.error).length > 0);
      assert.ok(!app.efeitosExternos.some((evento) => evento[0] === 'envio'));
      const efeitosAntes = JSON.stringify(app.efeitosExternos); // alerta de validação existente
      const snapshot = () => JSON.stringify({ campos: app.buscar((n) => ['AuthField', 'TextInput', 'Switch'].includes(n.type)).map((n) => ({ value: n.props.value, error: n.props.error })), texto: app.texto() });
      const antes = snapshot();
      assert.equal(app.checkbox().accessibilityState.checked, marcado);
      for (const tipo of ['termos', 'privacidade']) {
        const links = app.buscar((n, pais) => {
          if (n.props.accessibilityRole !== 'link') return false;
          // Os links não estão dentro do botão que alterna o aceite.
          assert.ok(!pais.some((p) => p.props.accessibilityRole === 'checkbox'));
          return true;
        });
        links[tipo === 'termos' ? 0 : 1].props.onPress();
        assert.equal(app.navegacoes.at(-1), `/documentos/${tipo}`);
        const documento = tela(leitor);
        documento.parametros(tipo);
        documento.buscar((n) => n.type === 'AppButton' && n.props.title === 'Voltar à tela anterior')[0].props.onPress();
        assert.equal(documento.navegacoes.at(-1), 'back');
        assert.equal(snapshot(), antes);
        assert.equal(app.checkbox().accessibilityState.checked, marcado);
        assert.equal(JSON.stringify(app.efeitosExternos), efeitosAntes);
      }
      app.checkbox().onPress();
      assert.equal(app.checkbox().accessibilityState.checked, !marcado);
    });
  }
}

test('tela 38: acessos aos mesmos documentos não alteram preferências nem fazem I/O', () => {
  const app = tela(privacidade);
  for (const titulo of ['Termos de uso', 'Política de privacidade']) {
    app.buscar((n) => n.type === 'Pressable' && n.props.accessibilityLabel === titulo)[0].props.onPress();
  }
  assert.deepEqual(app.navegacoes, ['/documentos/termos', '/documentos/privacidade']);
  assert.deepEqual(app.preferencias, { usar_localizacao: true, aparecer_mapa: false });
  assert.equal(app.efeitosExternos.length, 0);
});

test('produção: nenhum conteúdo, versão, data ou origem inventados; pendência sem retry fictício', () => {
  const documentos = fonte();
  const app = tela(leitor, documentos);
  for (const tipo of ['termos', 'privacidade']) {
    const d = documentos.DOCUMENTOS[tipo];
    for (const campo of ['conteudo', 'versao', 'data', 'origem']) assert.equal(d[campo], null);
    assert.equal(documentos.lerDocumento(tipo).status, 'pendente');
    app.parametros(tipo);
    assert.match(app.texto(), /Conteúdo oficial pendente/);
    assert.match(app.texto(), /não registra aceite/);
    assert.equal(app.buscar((n) => n.props.title === 'Tentar novamente').length, 0);
  }
});

// Conteúdo sintético exclusivamente para exercitar a leitura, nunca distribuído no app.
function publicar(documentos, tipo = 'termos', extra = {}) {
  documentos.DOCUMENTOS[tipo] = {
    tipo, titulo: `Documento sintético ${tipo}`, disponibilidade: 'publicado',
    conteudo: 'Texto sintético de teste.\n\n' + 'Parágrafo de teste.\n'.repeat(100),
    versao: 'teste-v2', data: 'data sintética', origem: 'fixture local de teste', ...extra,
  };
}

test('leitura integral preserva redação, versão/data/origem fornecidas e permite rolagem', () => {
  const documentos = fonte(); publicar(documentos);
  const app = tela(leitor, documentos); app.parametros('termos');
  const d = documentos.DOCUMENTOS.termos;
  assert.equal(documentos.lerDocumento('termos').documento, d);
  assert.ok(app.texto().includes(d.conteudo));
  for (const valor of [d.versao, d.data, d.origem]) assert.ok(app.texto().includes(valor));
  assert.equal(app.buscar((n) => n.type === 'ScrollView').length, 1);
  assert.equal(app.buscar((n) => n.type === 'TituloTela')[0].props.titulo, d.titulo);
  assert.equal(app.buscar((n) => n.props.selectable).length, 1);
  assert.equal(app.buscar((n) => n.type === 'SafeAreaView').length, 1);
});

test('metadados ausentes não recebem versão/data fictícias', () => {
  const documentos = fonte(); publicar(documentos, 'termos', { versao: null, data: null });
  const app = tela(leitor, documentos); app.parametros('termos');
  assert.doesNotMatch(app.texto(), /Versão:|Data:/);
});

for (const extra of [{ conteudo: '' }, { conteudo: '  ' }, { conteudo: null }, { origem: null }, { tipo: 'privacidade' }]) {
  test(`conteúdo inválido ${JSON.stringify(extra)}: erro claro e nova tentativa relê a fonte`, () => {
    const documentos = fonte(); publicar(documentos, 'termos', extra);
    const app = tela(leitor, documentos); app.parametros('termos');
    assert.match(app.texto(), /Não foi possível carregar/);
    const tentar = app.buscar((n) => n.props.title === 'Tentar novamente')[0].props.onPress;
    tentar(); assert.match(app.texto(), /Não foi possível carregar/);
    publicar(documentos);
    tentar(); assert.ok(app.texto().includes(documentos.DOCUMENTOS.termos.conteudo));
    assert.equal(app.buscar((n) => n.props.title === 'Tentar novamente').length, 0);
    assert.equal(app.efeitosExternos.length, 0);
  });
}

test('falha real de leitura pode ser repetida, sem manter documento anterior', () => {
  const documentos = fonte(); publicar(documentos);
  const original = documentos.DOCUMENTOS;
  documentos.DOCUMENTOS = new Proxy(original, { get() { throw new Error('Falha de leitura de teste'); } });
  assert.equal(documentos.lerDocumento('termos').status, 'erro');
  documentos.DOCUMENTOS = original;
  assert.equal(documentos.lerDocumento('termos').status, 'disponivel');
});

test('troca rápida e parâmetros inválidos nunca mostram conteúdo anterior ou de outro documento', () => {
  const documentos = fonte(); publicar(documentos);
  const app = tela(leitor, documentos); app.parametros('termos');
  assert.match(app.texto(), /Texto sintético de teste/);
  for (const tipo of ['privacidade', 'desconhecido', undefined, ['termos', 'privacidade'], '__proto__']) {
    app.parametros(tipo);
    assert.doesNotMatch(app.texto(), /Texto sintético de teste/);
    assert.equal(app.buscar((n) => n.props.title === 'Voltar à tela anterior').length, 1);
  }
});

test('retorno pelo cabeçalho e acesso direto sem histórico têm destinos seguros', () => {
  const app = tela(leitor); app.parametros('termos');
  const cabecalho = app.buscar((n, pais) => n.type === 'AppHeader' && !pais.some((p) => p.type === 'ScrollView'));
  assert.equal(cabecalho.length, 1);
  assert.equal(cabecalho[0].props.backLabel, 'Voltar à tela anterior');
  cabecalho[0].props.onBack();
  assert.equal(app.navegacoes.at(-1), 'back');
  app.semHistorico();
  app.buscar((n) => n.props.title === 'Voltar à tela anterior')[0].props.onPress();
  assert.deepEqual(app.navegacoes.at(-1), { replace: '/' });
});

test('estrutura: rota única pública no Stack, sem mudanças nos guards ou armazenamento do cadastro', () => {
  const layout = fs.readFileSync(path.join(raiz, 'app/_layout.tsx'), 'utf8');
  assert.ok(layout.indexOf('<Stack.Screen name="documentos/[tipo]" />') < layout.indexOf('<Stack.Protected'));
  assert.match(fs.readFileSync(path.join(raiz, 'app/documentos/[tipo].tsx'), 'utf8'), /modules\/documentos\/DocumentoScreen/);
  const leitorFonte = fs.readFileSync(path.join(raiz, leitor), 'utf8');
  assert.doesNotMatch(leitorFonte, /setAceitouTermos|enviar\(|SecureStore|AsyncStorage|fetch\(|BackHandler/);
  for (const arquivo of [pf, org, privacidade]) {
    const codigo = fs.readFileSync(path.join(raiz, arquivo), 'utf8');
    assert.match(codigo, /router\.push\('\/documentos\/termos'\)/);
    assert.match(codigo, /router\.push\('\/documentos\/privacidade'\)/);
  }
});
