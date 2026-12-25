// Aceita parênteses em pares (comuns na Wikipédia) e deixa de fora a pontuação que encerra a frase.
const LINK = /\b((?:https?:\/\/|www\.)(?:\([^\s<>"()]*\)|[^\s<>"()])*(?:\([^\s<>"()]*\)|[^\s<>"().,;:!?'\]}]))/gi;

// Nas posições ímpares ficam os links; nas pares, o texto comum.
export function separarLinks(texto: string): string[] {
    return texto.split(LINK);
}

export function enderecoDoLink(link: string): string {
    return /^www\./i.test(link) ? `https://${link}` : link;
}
