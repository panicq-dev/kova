// Letras que o nome de usuário aceita na API (padrão do Identity).
const NOME = "A-Za-z0-9._@+-";

// Nas posições ímpares ficam as menções (com o @); nas pares, o texto comum. Só vale o nome de quem está na lista.
export function separarMencoes(texto: string, nomes: string[]): string[] {
    if (nomes.length === 0 || !texto.includes("@")) return [texto];
    const opcoes = [...nomes]
        .sort((a, b) => b.length - a.length) // "ana.maria" antes de "ana"
        .map((n) => n.replace(/[.+-]/g, "\\$&"))
        .join("|");
    // Não vale no meio de e-mail nem no começo de outro nome; a pontuação que encerra a frase pode vir colada.
    return texto.split(new RegExp(`(?<![${NOME}])(@(?:${opcoes}))(?![._@+-]*[A-Za-z0-9])`, "gi"));
}

export function menciona(texto: string, nome: string): boolean {
    return separarMencoes(texto, nome ? [nome] : []).length > 1;
}

// O @ que está sendo digitado logo antes do cursor, ou null.
export function mencaoNoCursor(texto: string, cursor: number): { inicio: number; busca: string } | null {
    const achou = new RegExp(`(?<![${NOME}])@([${NOME}]*)$`).exec(texto.slice(0, cursor));
    return achou && { inicio: achou.index, busca: achou[1].toLowerCase() };
}
