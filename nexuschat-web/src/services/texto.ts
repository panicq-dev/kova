export function contem(texto: string, busca: string): boolean {
    const simples = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    return simples(texto).includes(simples(busca.trim()));
}
