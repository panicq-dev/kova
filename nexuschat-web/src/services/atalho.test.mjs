// Rodar: node --test src/services/atalho.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { atalhoDe, nomeDoAtalho } from "./atalho.ts";

test("monta o atalho e recusa o que atrapalha a digitação", () => {
    const casos = [
        [{ code: "KeyM", altKey: true }, "Alt+KeyM", "Alt + M"],
        [{ code: "Digit1", ctrlKey: true, shiftKey: true }, "Ctrl+Shift+Digit1", "Ctrl + Shift + 1"],
        [{ code: "F8" }, "F8", "F8"],
        [{ code: "ArrowUp", altKey: true }, "Alt+ArrowUp", "Alt + ArrowUp"],
    ];
    for (const [tecla, atalho, nome] of casos) {
        assert.equal(atalhoDe(tecla), atalho);
        assert.equal(nomeDoAtalho(atalho), nome);
    }
    assert.equal(atalhoDe({ code: "KeyM" }), null);
    assert.equal(atalhoDe({ code: "KeyM", shiftKey: true }), null);
    assert.equal(atalhoDe({ code: "ControlLeft", ctrlKey: true }), "");
    assert.equal(nomeDoAtalho(""), "Sem atalho");
});
