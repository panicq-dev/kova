import { fetchAutenticado } from "@/services/authService";

export interface Anexo {
    id: string;
    nome: string;
    tipo: string;
    tamanho: number;
}

// Mesmos limites da API (Models/Anexo.cs).
export const TAMANHO_MAXIMO = 10 * 1024 * 1024;
export const MAXIMO_DE_ARQUIVOS = 10;

export async function enviarAnexos(
    destino: { chatId: string } | { destinatarioId: string },
    texto: string,
    arquivos: File[],
    respostaAId?: string,
): Promise<void> {
    const corpo = new FormData();
    Object.entries(destino).forEach(([campo, id]) => corpo.append(campo, id));
    if (texto) corpo.append("texto", texto);
    if (respostaAId) corpo.append("respostaAId", respostaAId);
    arquivos.forEach((a) => corpo.append("arquivos", a, a.name));

    const response = await fetchAutenticado("/api/mensagem/anexos", { method: "POST", body: corpo });
    if (!response.ok) throw new Error("Não foi possível enviar os anexos.");
}

export async function baixarAnexo(id: string): Promise<Blob> {
    const response = await fetchAutenticado(`/api/mensagem/anexo/${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error("Não foi possível baixar o anexo.");
    return response.blob();
}

export function salvarNoAparelho(dados: Blob, nome: string) {
    const url = URL.createObjectURL(dados);
    Object.assign(document.createElement("a"), { href: url, download: nome }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function tamanhoLegivel(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const [valor, unidade] = bytes < 1024 * 1024 ? [bytes / 1024, "KB"] : [bytes / 1024 / 1024, "MB"];
    return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${unidade}`;
}

export function resumo({ texto, anexos }: { texto: string; anexos: Anexo[] }): string {
    return [texto, ...anexos.map((a) => `📎 ${a.nome}`)].filter(Boolean).join(" ");
}
