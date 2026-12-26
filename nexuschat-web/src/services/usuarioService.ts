import { fetchAutenticado } from "@/services/authService";

import { Status, UsuarioResponse, Visual } from "@/types/usuario";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function buscarUsuario(nome: string): Promise<UsuarioResponse> {
    let response: Response;

    try {
        console.log("URL da API:", API_URL);
        console.log("Pesquisando usuário:", nome);

        response = await fetch(
            `${API_URL}/api/usuario/buscar-usuario?nomeDeUsuario=${encodeURIComponent(nome)}`,
            {
                method: "GET"
            }
        );
    } catch (error) {
        console.error("Erro na conexão com a API:", error);
        throw new Error("Falha de conexão com a API.");
    }

    if (!response.ok) {
        const mensagem = await response.text();

        console.error("STATUS HTTP:", response.status);
        console.error("MENSAGEM DA API:", mensagem);
        console.error("URL DA REQUISIÇÃO:", response.url);

        throw new Error(`Erro ao buscar usuário: HTTP ${response.status}`);
    }

    const resultado: UsuarioResponse = await response.json();

    console.log("Usuário encontrado:", resultado);

    return resultado;
}
// A rota exige login, por isso usa o fetchAutenticado.
export async function buscarUsuarioPorId(id: string): Promise<UsuarioResponse> {
    const response = await fetchAutenticado(`/api/usuario/${encodeURIComponent(id)}`);
    if (!response.ok) {
        throw new Error(`Erro ao buscar usuário: HTTP ${response.status}`);
    }
    return response.json();
}

// Campo vazio apaga o que estava salvo.
export async function salvarPerfil(perfil: { bio: string; pronomes: string; estampa: number } & Visual): Promise<void> {
    const response = await fetchAutenticado("/api/usuario/perfil", {
        method: "PUT",
        body: JSON.stringify(perfil),
    });
    if (!response.ok) throw new Error("Não foi possível salvar o perfil.");
}

// Recado vazio apaga o que estava salvo.
export async function salvarStatus(status: Status, recado: string): Promise<void> {
    const response = await fetchAutenticado("/api/usuario/status", {
        method: "PUT",
        body: JSON.stringify({ status, recado }),
    });
    if (!response.ok) throw new Error("Não foi possível mudar o status.");
}
