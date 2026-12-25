// Rodar: node --test src/app/components/chat/mencoes.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { mencaoNoCursor, menciona, separarMencoes } from "./mencoes.ts";

const nomes = ["ana", "ana.maria", "edu", "c+d"];

test("acha só quem é membro e preserva o texto", () => {
    const casos = [
        ["@edu oi", ["@edu"]],
        ["oi @EDU, e (@ana)!", ["@EDU", "@ana"]],
        ["@ana.maria e @ana.", ["@ana.maria", "@ana"]],
        ["fim @edu... @edu", ["@edu", "@edu"]],
        ["@c+d @c-d", ["@c+d"]],
        ["@eduardo @edu.x @ninguem @ edu", []],
        ["fulano@edu e x@ana.com", []],
    ];
    for (const [texto, esperado] of casos) {
        const partes = separarMencoes(texto, nomes);
        assert.deepEqual(partes.filter((_, i) => i % 2 === 1), esperado, texto);
        assert.equal(partes.join(""), texto);
    }
});

test("sabe se menciona alguém", () => {
    assert.ok(menciona("oi @Edu!", "edu"));
    assert.ok(!menciona("oi edu", "edu"));
    assert.ok(!menciona("oi @", ""));
});

test("acha o @ no cursor", () => {
    assert.deepEqual(mencaoNoCursor("oi @Ed", 6), { inicio: 3, busca: "ed" });
    assert.deepEqual(mencaoNoCursor("@ depois", 1), { inicio: 0, busca: "" });
    assert.equal(mencaoNoCursor("oi @edu ", 8), null);
    assert.equal(mencaoNoCursor("a@b", 3), null);
});
