type Tecla = Pick<KeyboardEvent, "code" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey">;

const MODIFICADORES = /^(Control|Alt|Shift|Meta|OS)(Left|Right)?$/;

/** Combinação da tecla, "" enquanto só há modificadores e null se atrapalharia a digitação. */
export function atalhoDe(e: Tecla): string | null {
    if (!e.code || MODIFICADORES.test(e.code)) return "";
    if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d+$/.test(e.code)) return null;
    return [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta", e.code].filter(Boolean).join("+");
}

export function nomeDoAtalho(atalho: string): string {
    return atalho.replace(/\+(Key|Digit)(?=.$)/, "+").replaceAll("+", " + ") || "Sem atalho";
}
