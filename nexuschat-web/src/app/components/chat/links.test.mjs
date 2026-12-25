// Rodar: node --test src/app/components/chat/links.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { enderecoDoLink, separarLinks } from "./links.ts";

const links = (texto) => separarLinks(texto).filter((_, i) => i % 2 === 1);

test("identifica os links e preserva o texto", () => {
    const casos = [
        ["veja https://a.com/x?y=1&z=2#b, ok?", ["https://a.com/x?y=1&z=2#b"]],
        ["(www.kova.com) e HTTP://B.com.", ["www.kova.com", "HTTP://B.com"]],
        ["https://pt.wikipedia.org/wiki/Rust_(linguagem)", ["https://pt.wikipedia.org/wiki/Rust_(linguagem)"]],
        ["http://localhost:3000/", ["http://localhost:3000/"]],
        ["https://a.com\nhttps://b.com", ["https://a.com", "https://b.com"]],
        ["oi, tudo bem? awww.que fofo www. https://", []],
        ["javascript:alert(1) data:text/html,x", []],
    ];
    for (const [texto, esperado] of casos) {
        assert.deepEqual(links(texto), esperado);
        assert.equal(separarLinks(texto).join(""), texto);
    }
});

test("www abre com https", () => {
    assert.equal(enderecoDoLink("www.kova.com"), "https://www.kova.com");
    assert.equal(enderecoDoLink("http://b.com"), "http://b.com");
});
