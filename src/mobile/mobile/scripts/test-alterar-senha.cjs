const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
process.chdir(root);
const ts = require(path.join(root, "node_modules/typescript"));
const source = fs.readFileSync(
  "src/modules/perfil/services/alterarSenha.ts",
  "utf8",
);
const code = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const pending = () => new Promise(() => {});
const tick = () => new Promise((r) => setImmediate(r));
function fixture(options = {}) {
  let deadline,
    cleared = false,
    sdkOptions,
    calls = [],
    sessionCalls = 0;
  const session = {
    user: { id: "mock-user", email: "test@example.invalid" },
    access_token: "mock-token",
  };
  const shared = {
    auth: {
      getSession: async () => {
        sessionCalls++;
        if (options.sessionPromise) return options.sessionPromise;
        if (options.waitSession) return pending();
        return {
          data: { session: options.noSession ? null : session },
          error: null,
        };
      },
      getClaims: async () => ({
        data: {
          claims: {
            sub: "mock-user",
            session_id:
              options.changedSession && sessionCalls > 2
                ? "other"
                : "mock-session",
          },
        },
        error: null,
      }),
    },
  };
  const fetch = async (url, init) => {
    calls.push({ url, init });
    if (options.waitFetch) return pending();
    if (url.endsWith("/reauthenticate"))
      return options.waitReauth ? pending() : { ok: true };
    if (options.response)
      return {
        ok: false,
        status: options.response[0],
        json: async () => ({ code: options.response[1] }),
      };
    return { ok: true };
  };
  const sdk = {
    createClient: (url, key, opts) => {
      sdkOptions = opts;
      return {
        auth: {
          signInWithPassword: async () =>
            options.waitLogin
              ? pending()
              : options.wrongPassword
                ? { error: { code: "invalid_credentials" } }
                : { error: null, data: { user: session.user } },
          signOut: async () =>
            options.waitLogout ? pending() : { error: null },
        },
      };
    },
    isAuthRetryableFetchError: (error) =>
      error?.name === "AuthRetryableFetchError",
  };
  const context = {
    exports: {},
    AbortController,
    Error,
    fetch,
    process: {
      env: {
        EXPO_PUBLIC_SUPABASE_URL: "https://example.invalid",
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "mock",
      },
    },
    setTimeout: (fn, duration) => {
      assert.equal(duration, 20_000);
      deadline = fn;
      return 1;
    },
    clearTimeout: () => {
      cleared = true;
    },
    require: (id) =>
      id === "@supabase/supabase-js" ? sdk : { supabase: shared },
  };
  vm.runInNewContext(code, context);
  const controller = new AbortController();
  return {
    controller,
    run: (code) =>
      context.exports.alterarSenha(
        "old-mock",
        "new-mock",
        code,
        controller.signal,
      ),
    expire: () => deadline(),
    get cleared() {
      return cleared;
    },
    get calls() {
      return calls;
    },
    get sdkOptions() {
      return sdkOptions;
    },
  };
}
const tests = [];
function test(name, fn) {
  tests.push([name, fn]);
}
test("sucesso atualiza somente o Auth com token e senha atual", async () => {
  const f = fixture();
  assert.equal((await f.run()).status, "alterada");
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, "https://example.invalid/auth/v1/user");
  assert.equal(f.calls[0].init.headers.Authorization, "Bearer mock-token");
  assert.equal(JSON.parse(f.calls[0].init.body).current_password, "old-mock");
  assert.equal(f.cleared, true);
});
test("senha incorreta impede PUT", async () => {
  const f = fixture({ wrongPassword: true });
  assert.equal((await f.run()).status, "senha_atual_incorreta");
  assert.equal(f.calls.length, 0);
});
test("sessão ausente impede verificação e PUT", async () => {
  const f = fixture({ noSession: true });
  assert.equal((await f.run()).status, "sessao_expirada");
  assert.equal(f.calls.length, 0);
});
test("mudança de sessão impede PUT", async () => {
  const f = fixture({ changedSession: true });
  assert.equal((await f.run()).status, "sessao_expirada");
  assert.equal(f.calls.length, 0);
});
for (const [status, code, expected] of [
  [403, "session_not_found", "sessao_expirada"],
  [429, "over_request_rate_limit", "limite"],
  [400, "weak_password", "nova_senha_rejeitada"],
  [400, "same_password", "nova_senha_rejeitada"],
  [400, "current_password_mismatch", "senha_atual_incorreta"],
  [400, "reauthentication_not_valid", "codigo_invalido"],
])
  test(`erro ${code}`, async () => {
    assert.equal(
      (await fixture({ response: [status, code] }).run()).status,
      expected,
    );
  });
test("reautenticação solicita código com a mesma sessão", async () => {
  const f = fixture({ response: [400, "reauthentication_needed"] });
  const r = await f.run();
  assert.equal(r.status, "codigo_enviado");
  assert.equal(r.sessao.sessaoId, "mock-session");
  assert.equal(
    f.calls[1].url,
    "https://example.invalid/auth/v1/reauthenticate",
  );
});
test("código informado segue no nonce", async () => {
  const f = fixture();
  await f.run({
    valor: "123456",
    sessao: { usuarioId: "mock-user", sessaoId: "mock-session" },
  });
  assert.equal(JSON.parse(f.calls[0].init.body).nonce, "123456");
});
for (const option of ["waitSession", "waitLogin", "waitLogout", "waitFetch"]) {
  test(`timeout libera espera em ${option}`, async () => {
    const f = fixture({ [option]: true });
    const p = f.run();
    await tick();
    f.expire();
    assert.equal((await p).status, "tempo_limite");
    assert.equal(f.cleared, true);
  });
  test(`cancelamento libera espera em ${option}`, async () => {
    const f = fixture({ [option]: true });
    const p = f.run();
    await tick();
    f.controller.abort();
    assert.equal((await p).status, "conexao");
    assert.equal(f.cleared, true);
  });
}
test("cancelamento chega ao fetch do cliente verificador", async () => {
  const f = fixture({ waitLogin: true });
  const p = f.run();
  await tick();
  f.controller.abort();
  await p;
  await f.sdkOptions.global.fetch("https://example.invalid/probe", {
    method: "GET",
  });
  assert.equal(f.calls[0].init.signal.aborted, true);
});
test("sessão que retorna após timeout não continua a alteração", async () => {
  let resolveSession;
  const sessionPromise = new Promise((resolve) => {
    resolveSession = resolve;
  });
  const f = fixture({ sessionPromise });
  const p = f.run();
  await tick();
  f.expire();
  assert.equal((await p).status, "tempo_limite");
  resolveSession({
    data: {
      session: {
        user: { id: "mock-user", email: "test@example.invalid" },
        access_token: "mock-token",
      },
    },
    error: null,
  });
  await tick();
  assert.equal(f.sdkOptions, undefined);
  assert.equal(f.calls.length, 0);
});
test("timeout interrompe envio de reautenticação", async () => {
  const f = fixture({
    response: [400, "reauthentication_needed"],
    waitReauth: true,
  });
  const p = f.run();
  await tick();
  f.expire();
  assert.equal((await p).status, "tempo_limite");
  assert.equal(f.calls[1].init.signal.aborted, true);
});
// Um teste pendente deve falhar, em vez de deixar o Node encerrar com código zero.
const watchdog = setTimeout(() => {
  console.error("FAIL: cenário não terminou em 5 segundos");
  process.exit(1);
}, 5_000);
(async () => {
  let passed = 0;
  for (const [name, fn] of tests) {
    await fn();
    console.log("PASS", name);
    passed++;
  }
  console.log(
    `${passed}/${tests.length} cenários aprovados (Auth simulado; nenhuma credencial real alterada).`,
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(watchdog));
