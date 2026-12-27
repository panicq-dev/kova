// shortcut: fica só neste navegador e só para mim; para os dois verem, falta uma coluna em Mensagens e um método no hub
const chave = (meuId: string) => `kova_fixadas_${meuId}`;

export function lerFixadas(meuId: string): string[] {
    try {
        return JSON.parse(localStorage.getItem(chave(meuId)) ?? "[]");
    } catch {
        return [];
    }
}

export function alternarFixada(meuId: string, mensagemId: string): string[] {
    const atuais = lerFixadas(meuId);
    const novas = atuais.includes(mensagemId) ? atuais.filter((id) => id !== mensagemId) : [...atuais, mensagemId];
    localStorage.setItem(chave(meuId), JSON.stringify(novas));
    return novas;
}
