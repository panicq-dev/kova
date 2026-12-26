const LINK = /\b((?:https?:\/\/|www\.)(?:\([^\s<>"()]*\)|[^\s<>"()])*(?:\([^\s<>"()]*\)|[^\s<>"().,;:!?'\]}]))/gi;

export function separarLinks(texto: string): string[] {
    return texto.split(LINK);
}

export function enderecoDoLink(link: string): string {
    return /^www\./i.test(link) ? `https://${link}` : link;
}
