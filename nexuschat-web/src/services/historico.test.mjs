// Rodar: node --test src/services/historico.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { porNaFrente, recomecar } from "./historico.ts";

const m = (id, minuto) => ({ id, enviadaEm: `2026-01-01T10:${minuto}:00Z` });
const ids = (lista) => lista.map((x) => x.id).join("");

test("depois de uma queda, fica a página nova mais o que chegou ao vivo", () => {
    assert.equal(ids(recomecar([m("c", "03"), m("d", "04")], [m("a", "01"), m("c", "03"), m("e", "05")])), "cde");
    assert.equal(ids(recomecar([], [m("a", "01")])), "a");
});

test("mensagens antigas entram na frente, sem repetir", () => {
    assert.equal(ids(porNaFrente([m("a", "01"), m("b", "02")], [m("b", "02"), m("c", "03")])), "abc");
});
