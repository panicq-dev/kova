import { chatPrivado } from "@/services/chatPrivadoService";
import {fetchAutenticado} from "@/services/authService";
import {AmigoResponse, UsuarioResponse} from "@/types/usuario";

export interface SolicitacaoAmizadeResponse {
    sucesso: boolean,
    mensagem: string,
    codigo: string
}

export interface EnviarPedidoAmizadeRequest{
    destinatarioId:string
}

export async function enviarPedidoAmizade(destinatarioId: string | number): Promise<SolicitacaoAmizadeResponse> {
    const response = await fetchAutenticado("/api/amizade/enviar-pedido", {
        method: "POST",
        body: JSON.stringify({
            destinatarioId: String(destinatarioId)
        }),
    });

    const data: SolicitacaoAmizadeResponse = await response.json();

    if (!response.ok) {
        throw new Error(data.mensagem || "Erro ao enviar pedido de amizade.");
    }
    return data;
}

export async function listarAmigos(): Promise<AmigoResponse[]> {
    const response = await fetchAutenticado("/api/amizade/listar", {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error("Erro ao listar amigos.");
    }

    const data: AmigoResponse[] = await response.json();
    return data;
}

interface PedidoAmizadeResponse {
    amizadeId: string;
    solicitanteId: string;
    solicitanteNome: string;
    solicitanteEmail: string;
    criadoEm: string;
}

export async function listarPedidosRecebidos(): Promise<PedidoAmizadeResponse[]> {
    const response = await fetchAutenticado("/api/amizade/pedidos-recebidos", {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error("Erro ao listar pedidos.");
    }

    const data: PedidoAmizadeResponse[] = await response.json();
    return data;
}

export async function aceitarPedido(amizadeId: string): Promise<SolicitacaoAmizadeResponse> {
    const response = await fetchAutenticado("/api/amizade/aceitar-pedido", {
        method: "POST",
        body: JSON.stringify({ amizadeId }),
    });

    const data: SolicitacaoAmizadeResponse = await response.json();

    if (!response.ok) {
        throw new Error(data.mensagem || "Erro ao aceitar pedido.");
    }
    return data;
}

export async function recusarPedido(amizadeId: string): Promise<SolicitacaoAmizadeResponse> {
    // shortcut: a API recebe o destinatário pela query; o certo é ela ler do token.
    const destinatarioId = chatPrivado.getTokenInfo().userId;
    const response = await fetchAutenticado(
        `/api/amizade/recusar-pedido/${amizadeId}?destinatarioId=${encodeURIComponent(destinatarioId)}`, {
        method: "DELETE",
    });

    const data: SolicitacaoAmizadeResponse = await response.json();

    if (!response.ok) {
        throw new Error(data.mensagem || "Erro ao recusar pedido.");
    }
    return data;
}