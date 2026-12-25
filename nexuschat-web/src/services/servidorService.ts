import { fetchAutenticado } from "@/services/authService";

export interface Servidor {
    id: string;
    nome: string;
    codigoConvite: string | null;
    souDono: boolean;
}

export interface Cargo {
    id: string;
    nome: string;
}

export interface Membro {
    id: string;
    nome: string;
    cargos: Cargo[];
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

export async function listarMembros(codigoConvite: string): Promise<Membro[]> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(codigoConvite)}`);
    if (!response.ok) throw new Error("Não foi possível carregar os membros.");
    return response.json();
}

export async function renomearServidor(servidorId: string, nome: string): Promise<Servidor> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}`, {
        method: "PATCH",
        body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error("Não foi possível renomear o servidor.");
    return response.json();
}

export async function listarCargos(servidorId: string): Promise<Cargo[]> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/cargos`);
    if (!response.ok) throw new Error("Não foi possível carregar os cargos.");
    return response.json();
}

export async function criarCargo(servidorId: string, nome: string): Promise<Cargo> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/cargos`, {
        method: "POST",
        body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error("Não foi possível criar o cargo.");
    return response.json();
}

const urlCargoDoMembro = (servidorId: string, cargoId: string, membroId: string) =>
    `/api/servidor/${encodeURIComponent(servidorId)}/cargos/${encodeURIComponent(cargoId)}/membros/${encodeURIComponent(membroId)}`;

export async function atribuirCargo(servidorId: string, cargoId: string, membroId: string): Promise<void> {
    const response = await fetchAutenticado(urlCargoDoMembro(servidorId, cargoId, membroId), { method: "PUT" });
    if (!response.ok) throw new Error("Não foi possível atribuir o cargo.");
}

export async function removerCargo(servidorId: string, cargoId: string, membroId: string): Promise<void> {
    const response = await fetchAutenticado(urlCargoDoMembro(servidorId, cargoId, membroId), { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível tirar o cargo.");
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
