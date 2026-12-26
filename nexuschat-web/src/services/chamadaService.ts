import { fetchAutenticado } from "@/services/authService";

export async function ligarPara(amigoId: string): Promise<{ url: string; token: string }> {
    const response = await fetchAutenticado(`/api/chamada/${encodeURIComponent(amigoId)}`, { method: "POST" });
    if (!response.ok) throw new Error("Não foi possível conectar à chamada.");
    return response.json();
}

export async function encerrarChamada(amigoId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/chamada/${encodeURIComponent(amigoId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível encerrar a chamada.");
}
