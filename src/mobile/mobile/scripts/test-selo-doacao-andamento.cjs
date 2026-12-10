const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const caminho = path.resolve(
  __dirname,
  "../src/modules/explorar/PublicacaoCard.tsx",
);
const codigo = fs.readFileSync(caminho, "utf8");

test("o card declara o campo doacoes_em_andamento", () => {
  assert.match(codigo, /doacoes_em_andamento\?: boolean/);
});

test("o card compacto mostra o selo de doação em andamento", () => {
  const compacto = codigo.split("// Apresentação original")[0];
  assert.match(compacto, /publicacao\.doacoes_em_andamento/);
  assert.match(compacto, /Doação em andamento/);
});

test("o card do Explorar mostra o selo de doação em andamento", () => {
  const explorar = codigo.split("// Apresentação original")[1];
  assert.match(explorar, /publicacao\.doacoes_em_andamento/);
  assert.match(explorar, /Doação em andamento/);
});