const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Executa os componentes reais com rede e ciclo de hooks controlados.
// Não simula um dispositivo nem verifica layout ou o renderer nativo.
function runtime(arquivo, alvo, dependencias = {}) {
  const slots = [];
  const timers = new Map();
  let indice = 0, mudou = false, desmontado = false, atrasadas = 0, proximoTimer = 0;
  let efeitos = [], props = {}, resultado, focado = true;
  const diferente = (a, b) => !a || !b || a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]));
  const memoizar = (fn, deps) => {
    const i = indice++;
    if (!slots[i] || diferente(slots[i].deps, deps)) slots[i] = { deps, valor: fn() };
    return slots[i].valor;
  };
  const agendarEfeito = (fn, deps) => {
    const i = indice++;
    if (!slots[i] || diferente(slots[i].deps, deps)) {
      const anterior = slots[i];
      slots[i] = { deps };
      efeitos.push(() => { anterior?.limpar?.(); slots[i].limpar = fn(); });
    }
  };
  const jsx = (type, props, key) => ({ type, props: props ?? {}, key });
  const contexto = {
    exports: {}, Error, AbortController, Set, Map, Promise,
    useMemo: memoizar,
    useCallback: (fn, deps) => memoizar(() => fn, deps),
    useState: (inicial) => {
      const i = indice++;
      if (!slots[i]) slots[i] = { valor: typeof inicial === 'function' ? inicial() : inicial };
      return [slots[i].valor, (proximo) => {
        if (desmontado) { atrasadas++; return; }
        const valor = typeof proximo === 'function' ? proximo(slots[i].valor) : proximo;
        if (!Object.is(valor, slots[i].valor)) { slots[i].valor = valor; mudou = true; }
      }];
    },
    useRef: (valor) => {
      const i = indice++;
      return slots[i] ??= { current: valor };
    },
    useEffect: agendarEfeito,
    useFocusEffect: (fn) => agendarEfeito(() => focado ? fn() : undefined, [fn, focado]),
    setTimeout: (fn, atraso) => { const id = ++proximoTimer; timers.set(id, { fn, atraso }); return id; },
    clearTimeout: (id) => timers.delete(id),
    setInterval: () => 1,
    clearInterval: () => {},
    require: (nome) => {
      if (nome.includes('assets/')) return 'asset-teste';
      if (nome === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      throw new Error(`Import não controlado: ${nome}`);
    },
    StyleSheet: { create: (v) => v },
    Platform: { OS: 'ios' },
    UI: {}, spacing: {}, styles: {},
    AppHeader: 'AppHeader', AppButton: 'AppButton', CabecalhoPublicacao: 'CabecalhoPublicacao', Image: 'Image',
    ActivityIndicator: 'ActivityIndicator', KeyboardAvoidingView: 'KeyboardAvoidingView',
    SafeAreaView: 'SafeAreaView', FlatList: 'FlatList', ScrollView: 'ScrollView',
    Pressable: 'Pressable', Text: 'Text', TextInput: 'TextInput', View: 'View',
    ...dependencias,
  };
  const caminho = path.resolve(__dirname, '../../src', arquivo);
  let codigo = fs.readFileSync(caminho, 'utf8');
  const fonte = ts.createSourceFile(caminho, codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  for (const no of [...fonte.statements].reverse()) {
    if (ts.isImportDeclaration(no)) codigo = codigo.slice(0, no.pos) + codigo.slice(no.end);
  }
  codigo += `\nexports.alvo = ${alvo};`;
  vm.runInNewContext(ts.transpileModule(codigo, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, contexto);
  return {
    render(novasProps = props) {
      props = novasProps;
      let rodadas = 0;
      do {
        if (++rodadas > 30) throw new Error('Renderização em ciclo');
        mudou = false;
        indice = 0;
        resultado = contexto.exports.alvo(props);
        const executar = efeitos;
        efeitos = [];
        executar.forEach((fn) => fn());
      } while (mudou);
      return resultado;
    },
    desfocar() { focado = false; return this.render(); },
    focar() { focado = true; return this.render(); },
    desmontar() { desmontado = true; slots.forEach((s) => s?.limpar?.()); },
    disparar(atraso) {
      for (const [id, timer] of [...timers]) if (timer.atraso === atraso) {
        timers.delete(id); timer.fn();
      }
    },
    get atrasadas() { return atrasadas; },
  };
}

function todos(no, predicado) {
  if (!no || typeof no !== 'object') return [];
  const filhos = Array.isArray(no) ? no : [no.props?.children, no.props?.ListHeaderComponent, no.props?.ListFooterComponent].flat(Infinity);
  return [...(predicado(no) ? [no] : []), ...filhos.flatMap((n) => todos(n, predicado))];
}
function pendente() {
  let resolve, reject;
  const promise = new Promise((r, j) => { resolve = r; reject = j; });
  return { promise, resolve, reject };
}
module.exports = { runtime, todos, pendente, tick: () => new Promise(setImmediate) };
