const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const tick = async () => {
  for (let i = 0; i < 8; i++) await new Promise(setImmediate);
};
const pendente = () => {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
function carregar(file, deps, globals = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(
      fs.readFileSync(path.resolve(__dirname, "../src", file), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.ReactJSX,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
    {
      exports,
      require: (name) => {
        if (name === "@/modules/perfil/components/AvatarProprio") return { AvatarProprio: "AvatarProprio" };
        if (!(name in deps)) throw new Error(name);
        return deps[name];
      },
      AbortController,
      URLSearchParams,
      setTimeout,
      clearTimeout,
      ...globals,
    },
  );
  return exports;
}
function ambiente(storage = new Map()) {
  let index = 0,
    slots = [],
    effects = [],
    appState,
    offline = false,
    permission = "granted",
    enabled = true,
    gpsCalls = 0,
    gpsOpcoes = [],
    requests = [],
    gps,
    ask,
    token = "token",
    mutation;
  let server = { usar_localizacao: false, aparecer_mapa: false };
  const jsx = (type, props) => ({ type, props });
  const changed = (a, b) =>
    !a || a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]));
  const react = {
    createContext: () => ({ Provider: "Provider" }),
    useContext: () => null,
    useRef: (v) => {
      const i = index++;
      return (slots[i] ||= { current: v });
    },
    useState: (v) => {
      const i = index++;
      if (!(i in slots)) slots[i] = v;
      return [
        slots[i],
        (next) => {
          slots[i] = typeof next === "function" ? next(slots[i]) : next;
        },
      ];
    },
    useCallback: (f, deps) => {
      const i = index++;
      if (!slots[i] || changed(slots[i].deps, deps)) slots[i] = { f, deps };
      return slots[i].f;
    },
    useEffect: (f, deps) => {
      const i = index++;
      if (!slots[i] || changed(slots[i].deps, deps)) {
        effects.push(() => {
          slots[i]?.cleanup?.();
          slots[i] = { deps, cleanup: f() };
        });
      }
    },
  };
  react.useLayoutEffect = react.useEffect;
  const timers = new Map();
  let timerID = 0;
  const api = carregar(
    "modules/localizacao/LocalizacaoContext.tsx",
    {
      react,
      "react/jsx-runtime": { jsx, jsxs: jsx },
      "@react-native-async-storage/async-storage": {
        __esModule: true,
        default: {
          getItem: async (k) => storage.get(k) || null,
          setItem: async (k, v) => storage.set(k, v),
          removeItem: async (k) => storage.delete(k),
        },
      },
      "react-native": {
        AppState: {
          addEventListener: (_, f) => {
            appState = f;
            return { remove() {} };
          },
        },
      },
      "expo-location": {
        Accuracy: { Balanced: 3 },
        getForegroundPermissionsAsync: async () => ({ status: permission }),
        requestForegroundPermissionsAsync: async () =>
          ask ? ask.promise : { status: permission },
        hasServicesEnabledAsync: async () => enabled,
        getCurrentPositionAsync: async (opcoes) => {
          gpsCalls++;
          gpsOpcoes.push(opcoes.mayShowUserSettingsDialog);
          return gps
            ? gps.promise
            : {
                timestamp: Date.now(),
                coords: { latitude: -19.93, longitude: -43.93 },
              };
        },
      },
      "@/config/api": { montarUrlApi: (p) => p },
      "@/modules/autenticacao/contexts/SessaoContext": {
        useSessao: () => ({
          sessao: { user: { id: "conta-a" }, access_token: token },
        }),
      },
    },
    {
      fetch: async (url, opts) => {
        requests.push({ url, ...opts });
        if (offline) throw new Error("Sem conexão");
        if (opts.method === "PATCH") {
          if (mutation) await mutation.promise;
          server = { ...server, ...JSON.parse(opts.body) };
        }
        return { ok: true, json: async () => ({ ...server }) };
      },
      setTimeout: (f, ms) => {
        const id = ++timerID;
        timers.set(id, { f, ms });
        return id;
      },
      clearTimeout: (id) => timers.delete(id),
    },
  );
  function render() {
    index = 0;
    const root = api.LocalizacaoProvider({ children: null });
    const node = root.type(root.props);
    const pending = effects;
    effects = [];
    pending.forEach((f) => f());
    return node.props.value;
  }
  return {
    render,
    storage,
    requests,
    setToken: (v) => (token = v),
    setServer: (v) => (server = { ...server, ...v }),
    pendingMutation: () => (mutation = pendente()),
    setOffline: (v) => (offline = v),
    setPermission: (v) => (permission = v),
    setEnabled: (v) => (enabled = v),
    pendingGPS: () => (gps = pendente()),
    pendingPermission: () => (ask = pendente()),
    gpsOpcoes,
    get gpsCalls() {
      return gpsCalls;
    },
    get server() {
      return server;
    },
    appState: (v) => appState(v),
    expire: (ms) => {
      for (const [id, t] of timers) {
        if (Math.abs(t.ms - ms) < 50) {
          timers.delete(id);
          t.f();
        }
      }
    },
  };
}
test("consentimento começa desligado; visibilidade independe do GPS", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  assert.equal(v.preferencias.usar_localizacao, false);
  assert.equal(v.preferencias.aparecer_mapa, false);
  assert.equal(await v.obterPosicao(), null);
  assert.equal(a.gpsCalls, 0);
  await v.alterarMapa(true);
  v = a.render();
  assert.equal(v.preferencias.aparecer_mapa, true);
  assert.equal(v.preferencias.usar_localizacao, false);
  assert.equal(a.gpsCalls, 0);
  await v.alterarUso(true);
  v = a.render();
  assert.equal((await v.obterPosicao()).latitude, -19.93);
  v = a.render();
  assert.ok(v.posicao);
  a.expire(60000);
  assert.equal(a.render().posicao, null);
});
test("só o toque do usuário pode abrir o aviso de precisão do Android", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  await v.alterarUso(true);
  v = a.render();
  await v.obterPosicao();
  await v.obterPosicao({ pedirAjustes: true });
  assert.deepEqual([...a.gpsOpcoes], [false, true]);
});
test("revogação invalida resposta tardia do GPS", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  await v.alterarUso(true);
  v = a.render();
  const gps = a.pendingGPS();
  const consulta = v.obterPosicao();
  await tick();
  await v.alterarUso(false);
  gps.resolve({ timestamp: Date.now(), coords: { latitude: 1, longitude: 2 } });
  assert.equal(await consulta, null);
  v = a.render();
  assert.equal(v.posicao, null);
  assert.equal(v.preferencias.usar_localizacao, false);
});
test("permissão iniciada antes da revogação não reautoriza uso", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  const perm = a.pendingPermission();
  const ligando = v.alterarUso(true);
  await tick();
  await v.alterarUso(false);
  perm.resolve({ status: "granted" });
  assert.equal(await ligando, false);
  assert.equal(a.server.usar_localizacao, false);
});
test("revogação offline persiste veto e reconcilia em nova sessão", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  await v.alterarUso(true);
  v = a.render();
  a.setOffline(true);
  assert.equal(await v.alterarUso(false), false);
  v = a.render();
  assert.equal(v.preferencias.usar_localizacao, false);
  assert.ok(v.erro);
  const b = ambiente(a.storage);
  b.render();
  await tick();
  v = b.render();
  assert.equal(v.preferencias.usar_localizacao, false);
  assert.ok(
    b.requests.some(
      (r) =>
        r.method === "PATCH" && JSON.parse(r.body).usar_localizacao === false,
    ),
  );
  assert.equal(b.gpsCalls, 0);
});
test("permissão negada, GPS desligado e background mantêm posição descartada", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  a.setPermission("denied");
  assert.equal(await v.alterarUso(true), false);
  assert.equal(a.gpsCalls, 0);
  a.setPermission("granted");
  await v.alterarUso(true);
  v = a.render();
  a.setEnabled(false);
  assert.equal(await v.obterPosicao(), null);
  assert.equal(a.gpsCalls, 0);
  a.setEnabled(true);
  const gps = a.pendingGPS();
  const p = v.obterPosicao();
  await tick();
  a.appState("background");
  gps.resolve({ timestamp: Date.now(), coords: { latitude: 1, longitude: 2 } });
  assert.equal(await p, null);
});
test("GPS antigo e timeout não viram posição atual", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  await v.alterarUso(true);
  v = a.render();
  let gps = a.pendingGPS();
  let p = v.obterPosicao();
  await tick();
  gps.resolve({
    timestamp: Date.now() - 120000,
    coords: { latitude: 1, longitude: 2 },
  });
  assert.equal(await p, null);
  gps = a.pendingGPS();
  p = v.obterPosicao();
  await tick();
  a.expire(12000);
  assert.equal(await p, null);
  assert.equal(a.render().posicao, null);
});
test("revogar permissão nas configurações desativa preferência persistida ao retornar", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  await v.alterarUso(true);
  v = a.render();
  a.setPermission("denied");
  a.appState("active");
  await tick();
  v = a.render();
  assert.equal(v.preferencias.usar_localizacao, false);
  assert.equal(a.server.usar_localizacao, false);
  assert.equal(a.gpsCalls, 0);
});
test("HTML usa somente pontos públicos e Leaflet local, sem texto interpolado", () => {
  const jsx = (type, props) => ({ type, props });
  const api = carregar("modules/mapa/screens/mapa/MapaScreen.tsx", {
    react: {},
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "expo-router": {},
    "react-native": { StyleSheet: { create: (v) => v } },
    "react-native-safe-area-context": {},
    "react-native-webview": {},
    "@/components/navigation/AppHeader": {},
    "@/components/ui/AppButton": {},
    "expo-symbols": {},
    "@/modules/explorar/PublicacaoCard": {},
    "./mapa.styles": { styles: {} },
    "./EstadoMapa": {},
    "./iconesMapa": {
      iconesMapa: {
        roupa: "data:image/png;base64,roupa",
        cesta: "data:image/png;base64,cesta",
      },
    },
    "@/modules/explorar/FiltrosExplorar": {},
    "@/modules/localizacao/LocalizacaoContext": {},
    "@/modules/localizacao/CreditoGeocodificacao": {},
    "@/modules/oportunidades/service": {},
    "../../vendor/leaflet": {
      leafletJS: "/* bundled Leaflet */",
      leafletCSS: "/* bundled CSS */",
    },
    "@/styles/tokens": { UI: {}, radius: {}, spacing: {} },
  });
  const posicao = { latitude: -19.87654, longitude: -43.98765, timestamp: Date.now() };
  const exibida = api.PosicaoAtual({ posicao, autorizada: true });
  assert.match(exibida.props.children.props.children, /latitude -19\.87654, longitude -43\.98765/);
  assert.equal(api.PosicaoAtual({ posicao, autorizada: false }), null);
  assert.equal(api.PosicaoAtual({ posicao: null, autorizada: true }), null);
  assert.doesNotMatch(api.montarHtml([]), /-19\.87654|-43\.98765/);
  const html = api.montarHtml([
    {
      id: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
      tipo: "oferta",
      latitude: -19.93,
      longitude: -43.93,
      titulo: "</script><script>alert(1)</script>",
      descricao: "endereço privado",
    },
  ]);
  assert.match(html, /oferta:aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa/);
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(
    html,
    /script src=|unpkg|dados.posicao|centro|endereço privado|alert\(1\)|getCurrentPosition/,
  );
  assert.match(html, /tile.openstreetmap.org/);
  assert.match(html, /OpenStreetMap contributors/);
  assert.match(html, /data:image\/png;base64,cesta/);
  assert.doesNotMatch(html, /<path d=/);

  // Mesmo sem oportunidades, Leaflet precisa inicializar uma área navegável.
  // Nenhum marcador pode ser criado para preencher uma busca vazia.
  const areaInicial = [];
  const mensagens = [];
  const mapa = {
    attributionControl: { setPrefix() {} },
    setView: (coordenadas, zoom) => areaInicial.push({ coordenadas, zoom }),
    fitBounds: () =>
      assert.fail("Busca vazia não possui pontos para enquadrar"),
  };
  const camada = {
    on() {
      return this;
    },
    addTo() {
      return this;
    },
  };
  const htmlVazio = api.montarHtml([]);
  const scripts = [...htmlVazio.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  vm.runInNewContext(scripts.at(-1)[1], {
    window: {
      ReactNativeWebView: { postMessage: (m) => mensagens.push(JSON.parse(m)) },
    },
    L: {
      map: () => mapa,
      tileLayer: () => camada,
      marker: () => assert.fail("Busca vazia não deve inventar marcadores"),
    },
  });
  // Pontos públicos coincidentes precisam preservar a seleção de todos os UUIDs.
  const ids = ["oferta:primeira", "pedido:segunda"];
  const cliques = [];
  const icones = [];
  const registros = [];
  const htmlAgrupado = api.montarHtml(
    ids.map((id) => ({
      tipo: id.split(":")[0],
      id: id.split(":")[1],
      categoria: "Alimentos",
      latitude: -19.93,
      longitude: -43.93,
    })),
  );
  const scriptAgrupado = [
    ...htmlAgrupado.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),
  ].at(-1)[1];
  vm.runInNewContext(scriptAgrupado, {
    window: {
      ReactNativeWebView: { postMessage: (m) => registros.push(JSON.parse(m)) },
    },
    L: {
      map: () => ({ ...mapa, fitBounds() {} }),
      tileLayer: () => camada,
      divIcon: (opcoes) => {
        icones.push(opcoes);
        return opcoes;
      },
      marker: () => ({
        addTo() {
          return this;
        },
        on(_evento, callback) {
          cliques.push(callback);
          return this;
        },
      }),
    },
  });
  assert.equal(cliques.length, 1);
  assert.match(icones[0].html, /marcador-quantidade">2/);
  cliques[0]();
  cliques[0]();
  cliques[0]();
  assert.deepEqual(
    registros.map((m) => m.id),
    [ids[0], ids[1], ids[0]],
  );

  assert.equal(areaInicial.length, 1);
  assert.equal(areaInicial[0].coordenadas.length, 2);
  assert.ok(areaInicial[0].coordenadas.every(Number.isFinite));
  assert.ok(areaInicial[0].zoom > 0);
  assert.equal(mensagens.length, 0);
});

test("alterar uma preferência não restaura outra revogada em outra sessão", async () => {
  const a = ambiente();
  a.setServer({ usar_localizacao: true, aparecer_mapa: true });
  a.render();
  await tick();
  let v = a.render();
  a.setServer({ aparecer_mapa: false });
  await v.alterarUso(true);
  v = a.render();
  assert.equal(a.server.aparecer_mapa, false);
  assert.equal(v.preferencias.aparecer_mapa, false);
  assert.deepEqual(JSON.parse(a.requests.at(-1).body), {
    usar_localizacao: true,
  });
  a.setServer({ usar_localizacao: false });
  await v.alterarMapa(true);
  assert.equal(a.server.usar_localizacao, false);
  assert.deepEqual(JSON.parse(a.requests.at(-1).body), { aparecer_mapa: true });
});
test("reconciliação offline envia somente vetos e preserva revogações de outra sessão", async () => {
  const storage = new Map([
    [
      "localizacao-pendente:conta-a",
      JSON.stringify({ usar_localizacao: false }),
    ],
  ]);
  const a = ambiente(storage);
  a.render();
  await tick();
  const patch = a.requests.find((r) => r.method === "PATCH");
  assert.deepEqual(JSON.parse(patch.body), { usar_localizacao: false });
  assert.equal(a.server.aparecer_mapa, false);
});
test("renovar token durante salvamento libera controles e permite revogar com token novo", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  const gate = a.pendingMutation();
  const salvando = v.alterarMapa(true);
  await tick();
  assert.equal(a.render().salvando, true);
  a.setToken("token-renovado");
  a.render();
  await tick();
  assert.equal(a.render().salvando, true);
  gate.resolve();
  assert.equal(await salvando, true);
  v = a.render();
  assert.equal(v.salvando, false);
  assert.equal(await v.alterarMapa(false), true);
  v = a.render();
  assert.equal(v.salvando, false);
  assert.equal(a.server.aparecer_mapa, false);
  assert.equal(
    a.requests.at(-1).headers.Authorization,
    "Bearer token-renovado",
  );
});
test("renovar token durante permissão não invalida a operação nem prende controles", async () => {
  const a = ambiente();
  a.render();
  await tick();
  let v = a.render();
  const gate = a.pendingPermission();
  const ligando = v.alterarUso(true);
  await tick();
  a.setToken("token-novo");
  a.render();
  await tick();
  gate.resolve({ status: "granted" });
  assert.equal(await ligando, true);
  v = a.render();
  assert.equal(v.salvando, false);
  assert.equal(await v.alterarUso(false), true);
  assert.equal(a.server.usar_localizacao, false);
});

test("operação antiga não libera o bloqueio de uma revogação posterior", async () => {
  const a = ambiente();
  a.render();
  await tick();
  const primeira = a.pendingMutation();
  const ligando = a.render().alterarMapa(true);
  await tick();
  const segunda = a.pendingMutation();
  const revogando = a.render().alterarMapa(false);
  primeira.resolve();
  await tick();
  assert.equal(await ligando, false);
  assert.equal(a.render().salvando, true);
  segunda.resolve();
  assert.equal(await revogando, true);
  assert.equal(a.render().salvando, false);
  assert.equal(a.server.aparecer_mapa, false);
});

test("revogações offline simultâneas preservam os dois vetos", async () => {
  const a = ambiente();
  a.setServer({ usar_localizacao: true, aparecer_mapa: true });
  a.render();
  await tick();
  a.setOffline(true);
  const v = a.render();
  await Promise.all([v.alterarUso(false), v.alterarMapa(false)]);
  assert.deepEqual(JSON.parse(a.storage.get("localizacao-pendente:conta-a")), {
    usar_localizacao: false,
    aparecer_mapa: false,
  });
  assert.equal(a.render().salvando, false);
});

test("falha da primeira página descarta marcadores anteriores e paginação", () => {
  const jsx = (type, props) => ({ type, props });
  const api = carregar("modules/mapa/screens/mapa/MapaScreen.tsx", {
    react: {},
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "expo-router": {},
    "react-native": { StyleSheet: { create: (v) => v } },
    "react-native-safe-area-context": {},
    "react-native-webview": {},
    "@/components/navigation/AppHeader": {},
    "@/components/ui/AppButton": {},
    "expo-symbols": {},
    "@/modules/explorar/PublicacaoCard": {},
    "./mapa.styles": { styles: {} },
    "./EstadoMapa": {},
    "./iconesMapa": {
      iconesMapa: {
        roupa: "data:image/png;base64,roupa",
        cesta: "data:image/png;base64,cesta",
      },
    },
    "@/modules/explorar/FiltrosExplorar": {},
    "@/modules/localizacao/LocalizacaoContext": {},
    "@/modules/localizacao/CreditoGeocodificacao": {},
    "@/modules/oportunidades/service": {},
    "../../vendor/leaflet": {
      leafletJS: "/* bundled Leaflet */",
      leafletCSS: "/* bundled CSS */",
    },
    "@/styles/tokens": { UI: {}, radius: {}, spacing: {} },
  });
  const filtros = {
    tipo: "todos", categoria: "Todas", prioridade: "Todas",
    local: "Belo Horizonte", raioMetros: 5000, ordem: "proximidade",
  };
  const posicao = { latitude: -19.93, longitude: -43.93, timestamp: Date.now() };
  const ativo = api.estadoFiltrosMapa(filtros, "alimentos", posicao, true);
  assert.equal(ativo.filtrosAtivos, 2);
  assert.equal(ativo.consulta.distancia_maxima, 5000);
  assert.equal(ativo.consulta.ordem, "proximidade");
  assert.equal(ativo.raioSuspenso, false);
  for (const [gps, autorizada] of [[null, true], [posicao, false]]) {
    const suspenso = api.estadoFiltrosMapa(filtros, "alimentos", gps, autorizada);
    assert.equal(suspenso.filtrosAtivos, 1);
    assert.equal(suspenso.raioSuspenso, true);
    assert.equal(suspenso.consulta.distancia_maxima, undefined);
    assert.equal(suspenso.consulta.latitude, undefined);
    assert.equal(suspenso.consulta.ordem, "recentes");
    assert.equal(suspenso.consulta.localizacao, "Belo Horizonte");
    assert.equal(suspenso.consulta.busca, "alimentos");
  }
  const retomado = api.estadoFiltrosMapa(filtros, "alimentos", posicao, true);
  assert.equal(retomado.consulta.distancia_maxima, 5000);
  assert.equal(retomado.filtrosAtivos, 2);
  assert.equal(filtros.raioMetros, 5000);
  const pontos = [{id:"publicacao",tipo:"oferta",latitude:1,longitude:2}];
  const anterior = {chave:"grupo:1:0",grupo:"grupo",dados:pontos,proxima:2,erro:null};
  const falha = api.respostaMapaComErro(anterior,1,"grupo:1:1","grupo",null);
  assert.equal(falha.dados.length,0);
  assert.equal(falha.proxima,null);
  assert.equal(falha.chave,"grupo:1:1");
  assert.ok(falha.erro);
  const pagina = api.respostaMapaComErro(anterior,2,"grupo:2:0","grupo",null);
  assert.equal(pagina.dados,pontos);
  assert.equal(pagina.proxima,2);
  const outro = api.respostaMapaComErro(anterior,2,"outro:2:0","outro",null);
  assert.equal(outro.dados.length,0);
  assert.equal(outro.proxima,null);
});
