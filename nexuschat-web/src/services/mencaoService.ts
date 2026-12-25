import { fetchAutenticado } from "@/services/authService";

// Menções a mim, ainda não lidas, em um chat.
export interface MencoesDoChat {
    chatId: string;
    servidorId: string;
    total: number;
}

export async function listarMencoes(): Promise<MencoesDoChat[]> {
    const response = await fetchAutenticado("/api/mensagem/mencoes");
    if (!response.ok) throw new Error("Não foi possível carregar as menções.");
    return response.json();
}

export async function lerMencoes(chatId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/mensagem/mencoes/${encodeURIComponent(chatId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível marcar as menções como lidas.");
}
