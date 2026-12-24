import { fetchAutenticado } from "@/services/authService";

export interface Servidor {
    id: string;
    nome: string;
    codigoConvite: string | null;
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

export async function entrarNoServidor(codigo: string): Promise<Servidor> {
    const response = await fetchAutenticado(`/api/servidor/entrar/${encodeURIComponent(codigo)}`, {
        method: "POST",
    });
    if (response.status === 404) throw new Error("Este convite não é válido.");
    if (!response.ok) throw new Error("Não foi possível entrar no servidor.");
    return response.json();
}

// Nomes de usuário dos membros.
export async function listarMembros(codigoConvite: string): Promise<string[]> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(codigoConvite)}`);
    if (!response.ok) throw new Error("Não foi possível carregar os membros.");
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
