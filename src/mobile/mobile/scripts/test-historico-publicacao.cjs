const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
function carregar(arquivo, dependencias) {
  const exports = {};
  const codigo = ts.transpileModule(
    fs.readFileSync(
      path.resolve(__dirname, "../src/modules/publicacao", arquivo),
      "utf8",
    ),
    {
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  vm.runInNewContext(codigo, {
    exports,
    Error,
    require: (nome) => {
      if (!(nome in dependencias))
        throw new Error("Dependência inesperada: " + nome);
      return dependencias[nome];
    },
  });
  return exports;
}
const evento = (
  id,
  situacao = "ATIVA",
  tipo = "STATUS",
  data = "2026-11-29T02:30:00Z",
) => ({
  id,
  tipo,
  status_anterior: "ATIVA",
  status_novo: situacao === "EM_ANDAMENTO" ? "ATIVA" : situacao,
  situacao_anterior: "ATIVA",
  situacao_nova: situacao,
  registrado_em: data,
  motivo: null,
});
function servico(responder, sessao = { access_token: "token-real" }) {
  return carregar("services/proprias.ts", {
    "@/modules/autenticacao/services/apiPerfil": { requisitar: responder },
    "@/modules/autenticacao/services/supabaseClient": {
      supabase: {
        auth: { getSession: async () => ({ data: { session: sessao } }) },
      },
    },
  });
}
const reais = servico(async () => {
  throw new Error("não chamar rede");
});
const utils = carregar("utils/acompanhamento.ts", {
  "../services/proprias": reais,
});
const dados = () => ({
  id: "pub-real",
  tipo: "OFERTA",
  titulo: "Arroz",
  status: "ATIVA",
  criado_em: "2026-11-28T12:00:00Z",
  atualizado_em: "2026-11-29T23:00:00Z",
  descricao: "Alimentos",
  itens: [],
  endereco_id: null,
  local: "",
  interessados: [],
  arrecadacao: [],
  doacoes_vinculadas: true,
  doacoes_em_andamento: true,
  historico_parcial: false,
  historico: [
    evento("1", "ATIVA", "CRIACAO"),
    evento("2", "EM_ANDAMENTO", "SITUACAO"),
  ],
});
test("serviço consome contrato privado, ordem, IDs e indicador parcial", async () => {
  const api = dados();
  const s = servico(async (rota, opcoes) => {
    assert.equal(rota, "/usuarios/me/publicacoes/pub-real");
    assert.equal(opcoes.token, "token-real");
    return { ok: true, dados: api };
  });
  const p = await s.buscarPropria("pub-real");
  assert.equal(p.historico, api.historico);
  assert.equal(p.historicoParcial, false);
  assert.equal(p.doacoesEmAndamento, true);
  assert.equal(p.atualizadoEm, api.atualizado_em);
});
test("erro, contrato ausente ou inválido e sessão expirada não viram histórico vazio", async () => {
  for (const historico of [
    undefined,
    null,
    {},
    [null],
    [{ id: "1" }],
    [{ ...evento("1"), motivo: {} }],
    [evento("1"), evento("1")],
  ]) {
    await assert.rejects(
      servico(async () => ({
        ok: true,
        dados: { ...dados(), historico },
      })).buscarPropria("pub"),
      /histórico/,
    );
  }
  await assert.rejects(
    servico(async () => ({
      ok: false,
      erro: { codigo: "INTERNAL_ERROR" },
    })).buscarPropria("pub"),
    /operação/,
  );
  await assert.rejects(
    servico(async () => {
      throw new Error("offline");
    }).buscarPropria("pub"),
    /offline/,
  );
  await assert.rejects(
    servico(async () => assert.fail("rede sem sessão"), null).buscarPropria(
      "pub",
    ),
    /sessão expirou/,
  );
});
test("estados repetidos preservam IDs sem criar etapas a partir do estado atual", () => {
  const historico = [
    evento("1", "ATIVA", "CRIACAO"),
    evento("2", "EM_ANDAMENTO", "SITUACAO"),
    evento("3"),
    evento("4", "EM_ANDAMENTO", "SITUACAO"),
    evento("5", "CONCLUIDA"),
  ];
  const h = utils.historicoPublicacao({ tipo: "oferta", historico });
  assert.equal(h.length, 5);
  assert.equal(h[1].rotulo, h[3].rotulo);
  assert.notEqual(h[1].id, h[3].id);
  assert.equal(h[4].rotulo, "Concluída");
  assert.equal(
    utils.historicoPublicacao({ tipo: "oferta", historico: [] }).length,
    0,
  );
  const direto = utils.historicoPublicacao({
    tipo: "pedido",
    historico: [evento("1", "ATIVA", "CRIACAO"), evento("2", "CONCLUIDA")],
  });
  assert.equal(direto.length, 2);
  assert.equal(direto[1].rotulo, "Atendido");
});
test("campanha, legado e motivo usam eventos comprovados", () => {
  const legacy = { ...evento("1", null, "CRIACAO_LEGADA"), status_novo: null };
  const h = utils.historicoPublicacao({
    tipo: "campanha",
    historico: [
      legacy,
      {
        ...evento("2", "CANCELADA"),
        registrado_em: null,
        motivo: "Outro motivo",
      },
    ],
  });
  assert.equal(h[0].rotulo, "Publicada");
  assert.equal(h[1].motivo, "Outro motivo");
  assert.equal(
    utils.historicoPublicacao({
      tipo: "campanha",
      historico: [evento("3", "CONCLUIDA")],
    })[0].rotulo,
    "Encerrada",
  );
  assert.equal(utils.formatarDataHistorico(h[1].data), "Data não informada");
});
test("datas respeitam São Paulo, datas civis e valores ausentes/inválidos", () => {
  assert.equal(
    utils.formatarDataHistorico("2026-11-29T02:30:00Z"),
    "28/11/2026",
  );
  assert.equal(
    utils.formatarDataHistorico("2026-11-29T03:00:00Z"),
    "29/11/2026",
  );
  assert.equal(
    utils.formatarDataHistorico("2026-11-29T00:15:00-03:00"),
    "29/11/2026",
  );
  assert.equal(utils.formatarDataHistorico("2026-11-29"), "29/11/2026");
  for (const d of [
    null,
    "",
    "inválida",
    "2026-02-30",
    "2026-02-30T12:00:00Z",
    "2026-11-29T02:00:00",
  ])
    assert.equal(utils.formatarDataHistorico(d), "Data não informada");
});
const tick = () => new Promise(setImmediate);
function pendente() {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
function hook() {
  const estados = [];
  let indice = 0,
    efeito,
    anterior,
    cleanup,
    usuario = "conta-a",
    id = "pub-a";
  const chamadas = [];
  const h = carregar("hooks/usePublicacaoPropria.ts", {
    "@/modules/autenticacao/contexts/SessaoContext": {
      useSessao: () => ({ sessao: usuario ? { user: { id: usuario } } : null }),
    },
    "expo-router": {
      useFocusEffect: (cb) => {
        efeito = cb;
      },
    },
    react: {
      useState: (inicial) => {
        const i = indice++;
        if (!(i in estados)) estados[i] = inicial;
        return [
          estados[i],
          (valor) => {
            estados[i] =
              typeof valor === "function" ? valor(estados[i]) : valor;
          },
        ];
      },
      useMemo: (fn) => fn(),
      useCallback: (cb, deps) => {
        cb.deps = deps;
        return cb;
      },
    },
    "../services/proprias": {
      buscarPropria: (p) => {
        const d = pendente();
        chamadas.push({ id: p, ...d });
        return d.promise;
      },
    },
  });
  const render = () => {
    indice = 0;
    const valor = h.usePublicacaoPropria(id);
    const deps = JSON.stringify(efeito.deps);
    if (deps !== anterior) {
      if (cleanup) cleanup();
      cleanup = efeito();
      anterior = deps;
    }
    return valor;
  };
  return {
    render,
    chamadas,
    conta: (u) => {
      usuario = u;
    },
    id: (p) => {
      id = p;
    },
    foco: () => {
      if (cleanup) cleanup();
      cleanup = efeito();
    },
    sair: () => {
      if (cleanup) cleanup();
    },
  };
}
test("hook rejeita respostas antigas na troca de ID e conta, preservando reload por foco", async () => {
  const h = hook();
  h.render();
  h.id("pub-b");
  h.render();
  h.chamadas[0].resolve({ id: "pub-a" });
  await tick();
  assert.equal(h.render().publicacao, null);
  h.chamadas[1].resolve({ id: "pub-b" });
  await tick();
  assert.equal(h.render().publicacao.id, "pub-b");
  h.conta("conta-b");
  assert.equal(h.render().publicacao, null);
  h.chamadas[2].resolve({ id: "pub-b", dono: "b" });
  await tick();
  assert.equal(h.render().publicacao.dono, "b");
  h.foco();
  assert.equal(h.chamadas.length, 4);
  h.conta(null);
  h.render();
  h.chamadas[3].resolve({ id: "pub-b" });
  await tick();
  const s = h.render();
  assert.equal(s.publicacao, null);
  assert.match(s.erro, /sessão expirou/);
  h.sair();
});
test("hook distingue erro, carregamento e retry e ignora resposta após perder foco", async () => {
  const h = hook();
  h.render();
  assert.equal(h.render().carregando, true);
  h.chamadas[0].reject(new Error("offline"));
  await tick();
  let s = h.render();
  assert.equal(s.erro, "offline");
  assert.equal(s.publicacao, null);
  s.recarregar();
  h.render();
  assert.equal(h.render().carregando, true);
  h.sair();
  h.chamadas[1].resolve({ id: "pub-a" });
  await tick();
  assert.equal(h.render().publicacao, null);
  h.foco();
  h.chamadas[2].resolve({ id: "pub-a" });
  await tick();
  assert.equal(h.render().publicacao.id, "pub-a");
});

function tela(consulta, router = {}) {
  const jsx = (type, props, key) => ({ type, props: props || {}, key });
  const screen = carregar("screens/detalhes/DetalhesPublicacaoScreen.tsx", {
    "@/assets/images/bem_proximo_imagens/logo_bem_proximo.png": 1,
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "@/components/navigation/AppHeader": { AppHeader: "AppHeader" },
    react: { useState: (valor) => [valor, () => {}] },
    "expo-router": {
      useLocalSearchParams: () => ({ id: "pub-real" }),
      router,
    },
    "expo-symbols": { SymbolView: "SymbolView" },
    "react-native": {
      ActivityIndicator: "Loading",
      Image: "Image",
      Pressable: "Pressable",
      ScrollView: "ScrollView",
      Text: "Text",
      View: "View",
      StyleSheet: { create: (x) => x },
    },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
    "@/components/ui/AppButton": { AppButton: "Button" },
    "@/modules/publicacao/services/proprias": reais,
    "../../hooks/usePublicacaoPropria": {
      usePublicacaoPropria: () => consulta,
    },
    "../../utils/acompanhamento": utils,
    "../../utils/campanha": { dataIsoParaFormulario: (x) => x },
    "../../utils/publicacao": { OPCOES_PRIORIDADE: [] },
    "@/styles/tokens": { UI: {} },
    "../../components/ConfirmarCancelamentoModal": {
      ConfirmarCancelamentoModal: "Modal",
    },
    "../../components/GaleriaFotosPublicacao": {
      GaleriaFotosPublicacao: "GaleriaFotosPublicacao",
    },
  });
  const nos = [];
  function visitar(no) {
    if (Array.isArray(no)) return no.forEach(visitar);
    if (no && typeof no === "object") {
      nos.push(no);
      visitar(no.props?.children);
    } else if (typeof no === "string") nos.push(no);
  }
  visitar(screen.default());
  return nos;
}
test("interface final mantém IDs repetidos e informa parcial/vazio sem síntese", () => {
  const p = {
    ...dados(),
    tipo: "oferta",
    categoria: "Alimentos",
    quantidadeTexto: "2 kg",
    interessados: [],
    totalInteressados: 0,
    historicoParcial: true,
    doacoesVinculadas: false,
    doacoesEmAndamento: false,
    historico: [evento("11", "PAUSADA"), evento("12"), evento("13", "PAUSADA")],
  };
  let nos = tela({ publicacao: p, carregando: false, erro: null });
  const eventos = nos.filter(
    (no) =>
      no.type === "View" && no.props.accessibilityLabel?.startsWith("Pausada"),
  );
  assert.equal(eventos.length, 2);
  assert.equal(eventos[0].key, "11");
  assert.equal(eventos[1].key, "13");
  assert.ok(
    nos.some(
      (no) => typeof no === "string" && no.includes("Histórico parcial"),
    ),
  );
  nos = tela({
    publicacao: { ...p, historico: [] },
    carregando: false,
    erro: null,
  });
  assert.ok(nos.includes("Nenhum evento registrado."));
});
test("interface distingue carregamento e erro com retry de histórico vazio", () => {
  assert.ok(
    tela({ carregando: true, publicacao: null }).some(
      (no) => no.type === "Loading",
    ),
  );
  const retry = () => {};
  const nos = tela({
    carregando: false,
    publicacao: null,
    erro: "Falha de rede",
    recarregar: retry,
  });
  assert.ok(nos.includes("Falha de rede"));
  assert.ok(
    nos.some(
      (no) =>
        no.type === "Button" &&
        no.props.title === "Tentar novamente" &&
        no.props.onPress === retry,
    ),
  );
  assert.ok(!nos.includes("Nenhum evento registrado."));
});

test("publicação não encontrada retorna diretamente a minhas publicações", () => {
  const navegacoes = [];
  const nos = tela({ carregando: false, publicacao: null }, {
    canGoBack: () => true,
    back: () => navegacoes.push("back"),
    replace: (rota) => navegacoes.push(rota),
  });
  const header = nos.find((no) => no.type === "AppHeader");
  assert.ok(header);
  header.props.onBack();
  assert.deepEqual(navegacoes, ["/publicacao/minhas"]);
});
