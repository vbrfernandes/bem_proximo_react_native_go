const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const id = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const outroId = "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
const conversaId = "cccccccc-cccc-4ccc-cccc-cccccccccccc";
const tick = () => new Promise(setImmediate);
const pendente = () => {
  let resolve, reject;
  const promise = new Promise((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
};
function carregar(arquivo, dependencias, globals = {}) {
  const exports = {};
  const codigo = ts.transpileModule(
    fs.readFileSync(path.resolve(__dirname, "../src", arquivo), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  vm.runInNewContext(codigo, {
    exports,
    AbortController,
    setTimeout,
    clearTimeout,
    require: (nome) => {
      if (!(nome in dependencias))
        throw new Error("Dependência inesperada: " + nome);
      return dependencias[nome];
    },
    ...globals,
  });
  return exports;
}
const apresentacao = carregar("modules/oportunidades/apresentacao.ts", {});
function tela(tipo = "oferta", consulta) {
  let parametros = { tipo, id },
    usuario = "conta-a",
    indiceEstado,
    indiceRef,
    efeito;
  const estados = [],
    refs = [],
    navegacoes = [],
    chamadas = [],
    consultas = [],
    alertas = [];
  const dados = () => ({
    ...parametros,
    categoria: "Alimentos",
    titulo: "Publicação real",
    descricao: "Descrição real",
    status: "ATIVA",
    autor_publico: "Horizonte Testes",
    instituicao_id: outroId,
    local: "Centro, BH",
    itens: [
      {
        id: outroId,
        nome: "Cesta",
        quantidade: 2,
        arrecadado: 1,
        disponivel: 1,
        unidade: "cestas",
        condicao: "NOVO",
      },
    ],
    ...(parametros.tipo === "campanha"
      ? {
          campanha: {
            inicio: "2026-11-01",
            fim: "2026-12-28",
            forma_entrega: "Retirada",
          },
        }
      : {}),
  });
  const jsx = (type, props) => ({ type, props });
  const api = carregar("app/oportunidades/[tipo]/[id].tsx", {
    react: {
      useCallback: (f) => f,
      useMemo: (fn) => fn(),
      useRef: (valor) => (refs[indiceRef++] ||= { current: valor }),
      useState: (valor) => {
        const i = indiceEstado++;
        if (!(i in estados)) estados[i] = valor;
        return [
          estados[i],
          (v) => {
            estados[i] = typeof v === "function" ? v(estados[i]) : v;
          },
        ];
      },
    },
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "Fragment" },
    "expo-router": {
      useLocalSearchParams: () => parametros,
      useFocusEffect: (f) => {
        efeito = f;
      },
      router: {
        push: (v) => navegacoes.push(v),
        canGoBack: () => false,
        replace: (v) => navegacoes.push(v),
        back: () => navegacoes.push("back"),
      },
    },
    "@/modules/instituicoes/FotoInstituicao": { FotoInstituicao: "FotoInstituicao" },
    "expo-symbols": { SymbolView: "SymbolView" },
    "react-native": {
      StyleSheet: { create: (v) => v },
      Alert: { alert: (...v) => alertas.push(v) },
      ...Object.fromEntries(
        [
          "ActivityIndicator",
          "Image",
          "Pressable",
          "ScrollView",
          "Text",
          "View",
        ].map((v) => [v, v]),
      ),
    },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
    "@/components/navigation/AppHeader": {
      AppHeader: ({ onBack, backLabel = "Voltar", backDisabled }) =>
        jsx("Pressable", { accessibilityLabel: backLabel, onPress: onBack, disabled: backDisabled }),
    },
    "@/components/ui/AppButton": { AppButton: "AppButton" },
    "@/modules/publicacao/components/GaleriaFotosPublicacao": {
      GaleriaFotosPublicacao: "GaleriaFotosPublicacao",
    },
    "@/modules/autenticacao/contexts/SessaoContext": {
      useSessao: () => ({ sessao: { user: { id: usuario } } }),
    },
    "@/modules/oportunidades/service": {
      consultarOportunidade: async (...args) => {
        consultas.push(args);
        return consulta ? consulta(...args) : dados();
      },
    },
    "@/modules/oportunidades/apresentacao": apresentacao,
    "@/modules/mensagens/services/conversas": {
      ConversasServiceError: Error,
      abrirConversaDaPublicacao: (id, signal) => {
        const p = pendente();
        chamadas.push({ id, signal, ...p });
        return p.promise;
      },
    },
    "@/styles/tokens": { UI: {}, spacing: {}, radius: {} },
    "../../../../assets/images/bem_proximo_imagens/logo_bem_proximo.png": {},
  });
  function render() {
    indiceEstado = 0;
    indiceRef = 0;
    return api.default();
  }
  function todos(no, predicado) {
    if (!no || typeof no !== "object") return [];
    const resultado = predicado(no) ? [no] : [];
    const filhos =
      typeof no.type === "function"
        ? [no.type(no.props)]
        : [no.props?.children].flat(Infinity);
    return resultado.concat(...filhos.map((filho) => todos(filho, predicado)));
  }
  render();
  return {
    chamadas,
    consultas,
    navegacoes,
    alertas,
    render,
    fotoAutor: () => todos(render(), n => n.type === "FotoInstituicao")[0]?.props,
    focar: () => efeito(),
    trocar: (tipo, novoId = outroId) => {
      parametros = { tipo, id: novoId };
      render();
    },
    trocarConta: () => {
      usuario = "conta-b";
      render();
    },
    botao: (label) =>
      todos(
        render(),
        (n) => n.type === "Pressable" && n.props.accessibilityLabel === label,
      )[0]?.props,
    texto: () =>
      todos(render(), (n) => n.type === "Text")
        .map((n) => [n.props.children].flat(Infinity).join(""))
        .join("\n"),
    denuncia: () =>
      todos(
        render(),
        (n) =>
          n.type === "Pressable" &&
          !n.props.accessibilityLabel &&
          typeof n.props.onPress === "function",
      )[0]?.props,
  };
}
for (const tipo of ["oferta", "pedido", "campanha"]) {
  test(`${tipo}: dados reais, responsável, rodapé e denúncia sem simulação`, async () => {
    const t = tela(tipo);
    t.focar();
    await tick();
    assert.match(t.texto(), /Publicado por/);
    assert.equal(t.fotoAutor().id, outroId, "foto deve pertencer à instituição autora, não à publicação ou à sessão");
    assert.match(t.texto(), /Horizonte Testes/);
    assert.doesNotMatch(
      t.texto(),
      /simulada|simulado|0 de 0|Perfil verificado/,
    );
    if (tipo === "campanha")
      assert.match(t.texto(), /1 de 2 cestas arrecadados/);
    t.botao("Voltar").onPress();
    assert.equal(t.navegacoes[0], "/principal/explorar");
    const label =
      tipo === "campanha"
        ? "Apoiar campanha"
        : tipo === "pedido"
          ? "Oferecer ajuda"
          : "Entrar em contato";
    const abrir = t.botao(label).onPress();
    await t.botao(label).onPress();
    if (tipo !== "campanha") await t.botao("Abrir chat").onPress();
    assert.equal(t.chamadas.length, 1);
    assert.equal(t.chamadas[0].id, id);
    assert.equal(t.botao(label).disabled, true);
    t.chamadas[0].resolve(conversaId);
    await abrir;
    await tick();
    assert.equal(t.navegacoes.at(-1).params.id, conversaId);
    t.denuncia().onPress();
    assert.equal(
      t.navegacoes.at(-1).pathname,
      "/oportunidades/[tipo]/[id]/denunciar",
    );
    assert.equal(t.navegacoes.at(-1).params.id, id);
    t.botao("Ver perfil de Horizonte Testes").onPress();
    assert.equal(t.navegacoes.at(-1).params.id, outroId);
    if (tipo !== "campanha") {
      assert.equal(
        t.botao("Telefone indisponível. Use o chat.").disabled,
        true,
      );
      assert.equal(t.botao("E-mail indisponível. Use o chat.").disabled, true);
    }
  });
}
test("resposta de contato antiga não navega nem libera uma tentativa posterior", async () => {
  const t = tela();
  const sair = t.focar();
  await tick();
  const antiga = t.botao("Entrar em contato").onPress();
  sair();
  t.trocar("pedido");
  t.focar();
  await tick();
  const atual = t.botao("Oferecer ajuda").onPress();
  t.chamadas[0].resolve(conversaId);
  await antiga;
  await tick();
  assert.equal(t.navegacoes.length, 0);
  assert.equal(t.botao("Oferecer ajuda").disabled, true);
  t.chamadas[1].resolve(conversaId);
  await atual;
  await tick();
  assert.equal(t.navegacoes.length, 1);
});
test("troca de conta aborta o contato anterior; falha permite tentar de novo", async () => {
  const t = tela();
  const sair = t.focar();
  await tick();
  const anterior = t.botao("Entrar em contato").onPress();
  t.trocarConta();
  sair();
  t.focar();
  await tick();
  t.chamadas[0].resolve(conversaId);
  await anterior;
  await tick();
  assert.equal(t.navegacoes.length, 0);
  const atual = t.botao("Entrar em contato").onPress();
  t.chamadas[1].reject(new Error("Falha"));
  await atual;
  await tick();
  assert.equal(t.alertas.length, 1);
  assert.equal(t.botao("Entrar em contato").disabled, false);
});
test("identificadores de mocks não consultam a API nem mostram publicações fictícias", async () => {
  const t = tela();
  t.trocar("pedido", "pedido-1");
  t.focar();
  await tick();
  assert.equal(t.consultas.length, 0);
  assert.match(t.texto(), /Publicação indisponível/);
});
test("resposta antiga de consulta não substitui a nova publicação", async () => {
  const antiga = pendente(),
    nova = pendente();
  let consultas = 0;
  const t = tela("oferta", () =>
    ++consultas === 1 ? antiga.promise : nova.promise,
  );
  const sair = t.focar();
  sair();
  t.trocar("pedido");
  t.focar();
  nova.resolve({
    id: outroId,
    tipo: "pedido",
    categoria: "Alimentos",
    itens: [],
    titulo: "Atual",
    status: "ATIVA",
  });
  await tick();
  antiga.resolve({
    id,
    tipo: "oferta",
    categoria: "Alimentos",
    itens: [],
    titulo: "Antiga",
    status: "ATIVA",
  });
  await tick();
  assert.equal(t.consultas[0][2].aborted, true);
  assert.match(t.texto(), /Atual/);
  assert.doesNotMatch(t.texto(), /Antiga/);
});
test("condição não é inventada quando um item não possui informação", () => {
  assert.equal(
    apresentacao.condicaoOferta([{ condicao: "NOVO" }, {}]),
    "Não informada",
  );
  assert.equal(
    apresentacao.condicaoOferta([{ condicao: "USADO_BOM_ESTADO" }]),
    "Bom estado",
  );
  assert.equal(
    apresentacao.condicaoOferta([
      { condicao: "NOVO" },
      { condicao: "SEMINOVO" },
    ]),
    "Varia por item",
  );
});
function servico(fetchResposta) {
  let chamadas = 0;
  const api = carregar(
    "modules/oportunidades/service.ts",
    {
      "@/config/api": {
        ErroConfiguracaoApi: class extends Error {},
        montarUrlApi: (rota) => "https://api.example.test" + rota,
      },
      "@/modules/autenticacao/services/supabaseClient": {
        supabase: {
          auth: {
            getSession: async () => ({
              data: { session: { access_token: "teste" } },
            }),
          },
        },
      },
    },
    {
      fetch: async (...args) => {
        chamadas++;
        return fetchResposta(...args);
      },
    },
  );
  return { ...api, chamadas: () => chamadas };
}
test("serviço recusa ID simulado antes de consultar a API", async () => {
  const s = servico(() => {
    throw new Error("Não deveria consultar");
  });
  await assert.rejects(
    s.consultarOportunidade("pedido", "pedido-1"),
    /inválido/,
  );
  assert.equal(s.chamadas(), 0);
});
test("serviço recusa resposta de outra publicação e HTTP 404 sem fallback", async () => {
  for (const resposta of [
    {
      ok: true,
      json: async () => ({ id: outroId, tipo: "pedido", itens: [] }),
    },
    { ok: false, status: 404, json: async () => null },
  ]) {
    const s = servico(async () => resposta);
    await assert.rejects(
      s.consultarOportunidade("pedido", id),
      /inválida|não encontrada/,
    );
    assert.equal(s.chamadas(), 1);
  }
});
test("serviço preserva condição, tamanho e UUID normalizado retornados pela API", async () => {
  const resposta = {
    id,
    tipo: "oferta",
    itens: [{ condicao: "NOVO", tamanho: "M" }],
  };
  const s = servico(async () => ({ ok: true, json: async () => resposta }));
  const dados = await s.consultarOportunidade("oferta", id.toUpperCase());
  assert.equal(dados.id, id);
  assert.equal(dados.itens[0].condicao, "NOVO");
  assert.equal(dados.itens[0].tamanho, "M");
});
