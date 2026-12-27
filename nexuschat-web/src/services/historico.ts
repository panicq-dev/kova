import type { MensagemSalva } from "@/services/chatPrivadoService";

// Mesmo tamanho da API (MensagemRepositorio.PorPagina).
export const POR_PAGINA = 50;

type Item = Pick<MensagemSalva, "id" | "enviadaEm">;

// Última página do servidor mais o que chegou ao vivo enquanto ela vinha. O que é mais antigo que ela sai,
// senão, depois de uma queda, ficaria um buraco no meio da conversa.
export function recomecar<T extends Item>(pagina: T[], atuais: T[]): T[] {
    const ultima = pagina.at(-1);
    const ids = new Set(pagina.map((m) => m.id));
    return [...pagina, ...atuais.filter((m) => !ids.has(m.id) && (!ultima || Date.parse(m.enviadaEm) >= Date.parse(ultima.enviadaEm)))];
}

export function porNaFrente<T extends Item>(antigas: T[], atuais: T[]): T[] {
    const ids = new Set(atuais.map((m) => m.id));
    return [...antigas.filter((m) => !ids.has(m.id)), ...atuais];
}
