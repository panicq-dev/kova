const NOME = "A-Za-z0-9._@+-";

export function separarMencoes(texto: string, nomes: string[]): string[] {
    if (nomes.length === 0 || !texto.includes("@")) return [texto];
    const opcoes = [...nomes]
        .sort((a, b) => b.length - a.length)
        .map((n) => n.replace(/[.+-]/g, "\\$&"))
        .join("|");
    return texto.split(new RegExp(`(?<![${NOME}])(@(?:${opcoes}))(?![._@+-]*[A-Za-z0-9])`, "gi"));
}

export function menciona(texto: string, nome: string): boolean {
    return separarMencoes(texto, nome ? [nome] : []).length > 1;
}

export function mencaoNoCursor(texto: string, cursor: number): { inicio: number; busca: string } | null {
    const achou = new RegExp(`(?<![${NOME}])@([${NOME}]*)$`).exec(texto.slice(0, cursor));
    return achou && { inicio: achou.index, busca: achou[1].toLowerCase() };
}
