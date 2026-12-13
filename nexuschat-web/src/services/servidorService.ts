import { fetchAutenticado } from "@/services/authService";

export interface Servidor {
    id: string;
    nome: string;
}

export async function listarServidores(): Promise<Servidor[]> {
    const response = await fetchAutenticado("/api/servidor");
    if (!response.ok) throw new Error("Não foi possível carregar os servidores.");
    return response.json();
}

export async function criarServidor(nome: string): Promise<Servidor> {
    const response = await fetchAutenticado("/api/servidor", {
        method: "POST",
        body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error("Não foi possível criar o servidor.");
    return response.json();
}

export interface Chat {
    id: string;
    nome: string;
    servidorId: string;
}

export async function listarChats(servidorId: string): Promise<Chat[]> {
    const response = await fetchAutenticado(`/api/chat?servidorId=${encodeURIComponent(servidorId)}`);
    if (!response.ok) throw new Error("Não foi possível carregar os chats.");
    return response.json();
}

export async function criarChat(nome: string, servidorId: string): Promise<Chat> {
    const response = await fetchAutenticado("/api/chat", {
        method: "POST",
        body: JSON.stringify({ nome, servidorId }),
    });
    if (!response.ok) throw new Error("Não foi possível criar o chat.");
    return response.json();
}
