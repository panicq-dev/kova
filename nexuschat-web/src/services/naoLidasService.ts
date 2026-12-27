import { fetchAutenticado } from "@/services/authService";

export interface NaoLidas {
    // o chat do servidor ou, na conversa privada, o amigo
    conversaId: string;
    servidorId: string | null;
    total: number;
    mencoes: number;
}

export async function listarNaoLidas(): Promise<NaoLidas[]> {
    const response = await fetchAutenticado("/api/mensagem/nao-lidas");
    if (!response.ok) throw new Error("Não foi possível carregar as mensagens não lidas.");
    return response.json();
}

export async function marcarComoLida(conversaId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/mensagem/nao-lidas/${encodeURIComponent(conversaId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível marcar a conversa como lida.");
}
