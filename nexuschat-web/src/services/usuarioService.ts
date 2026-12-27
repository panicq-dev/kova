import { fetchAutenticado } from "@/services/authService";

import { Status, UsuarioResponse, Visual } from "@/types/usuario";

export async function buscarUsuario(nome: string): Promise<UsuarioResponse> {
    const response = await fetchAutenticado(`/api/usuario/buscar-usuario?nomeDeUsuario=${encodeURIComponent(nome)}`);
    if (!response.ok) throw new Error(`Erro ao buscar usuário: HTTP ${response.status}`);
    return response.json();
}

export async function buscarUsuarioPorId(id: string): Promise<UsuarioResponse> {
    const response = await fetchAutenticado(`/api/usuario/${encodeURIComponent(id)}`);
    if (!response.ok) {
        throw new Error(`Erro ao buscar usuário: HTTP ${response.status}`);
    }
    return response.json();
}

export async function salvarPerfil(perfil: { bio: string; pronomes: string; estampa: number } & Visual): Promise<void> {
    const response = await fetchAutenticado("/api/usuario/perfil", {
        method: "PUT",
        body: JSON.stringify(perfil),
    });
    if (!response.ok) throw new Error("Não foi possível salvar o perfil.");
}

export async function salvarStatus(status: Status, recado: string): Promise<void> {
    const response = await fetchAutenticado("/api/usuario/status", {
        method: "PUT",
        body: JSON.stringify({ status, recado }),
    });
    if (!response.ok) throw new Error("Não foi possível mudar o status.");
}
